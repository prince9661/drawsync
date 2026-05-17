import { useCallback, useEffect, useRef, useState } from 'react'
import { nanoid } from 'nanoid'
import { useToolStore, TOOLS } from '../store/useToolStore.js'
import { useAuthStore } from '../store/useAuthStore.js'
import { useRoomStore } from '../store/useRoomStore.js'
import { getSocket, incrementClock, mergeClock } from '../socket/socket.js'
import { DRAW, CANVAS, UNDO } from '../socket/events.js'
import { renderStroke, drawGrid, drawSelectionOverlay } from '../utils/drawingUtils.js'
import { throttle } from '../utils/throttle.js'
import { CURSOR } from '../socket/events.js'
import { useSelection } from './useSelection.js'

/**
 * Core canvas drawing engine.
 * Handles: rendering loop, pointer events, all tools, socket emit/receive,
 * zoom/pan integration, optimistic updates.
 *
 * @param {object} opts
 *   canvasRef    - ref to <canvas>
 *   transform    - { scale, x, y } from useZoomPan
 *   screenToWorld - fn(sx,sy) → {x,y}
 *   history      - { push, undo, redo, rejectUndo, canUndo, canRedo }
 *   roomId       - current room
 */
export function useCanvas({ canvasRef, transform, screenToWorld, history, roomId }) {
  const { tool, color, size, opacity, showGrid, bgColor } = useToolStore()
  const { user } = useAuthStore()
  const { setSavingState } = useRoomStore()

  // ── State ────────────────────────────────────────────────────────────────
  const [strokes, setStrokes] = useState([])          // committed world-space strokes

  // ── Selection ─────────────────────────────────────────────────────────────
  const selection = useSelection({ strokes, setStrokes, transform, user, roomId })
  const currentRef   = useRef(null)                   // in-progress stroke (not yet committed)
  const animRef      = useRef(null)
  const isDrawing    = useRef(false)
  const isPan        = useRef(false)                  // space+drag pan mode
  const lastPanPos   = useRef({ x: 0, y: 0 })

  // Text-input overlay state
  const [textInput, setTextInput] = useState(null)    // { x, y } screen pos or null

  // ── Refs for zero-restart rAF loop ─────────────────────────────────────
  // Every piece of state that changes during normal use gets mirrored to a ref
  // so the rAF effect can read it without needing to re-close-over state.
  const transformRef  = useRef(transform)
  const bgColorRef    = useRef(bgColor)
  const showGridRef   = useRef(showGrid)
  const strokesRef    = useRef(strokes)

  // Dirty flag: rAF only redraws when something has actually changed.
  // Eliminates 60fps canvas operations during idle (biggest CPU saving).
  const dirtyRef = useRef(true)

  useEffect(() => { transformRef.current = transform; dirtyRef.current = true }, [transform])
  useEffect(() => { bgColorRef.current   = bgColor;   dirtyRef.current = true }, [bgColor])
  useEffect(() => { showGridRef.current  = showGrid;  dirtyRef.current = true }, [showGrid])
  useEffect(() => { strokesRef.current   = strokes;   dirtyRef.current = true }, [strokes])

  // ── Rendering loop ───────────────────────────────────────────────────────
  // Depends ONLY on canvasRef — never restarts during pan/zoom/draw/toggle.
  // Dirty-flag: only executes Canvas2D draw calls when dirtyRef is true.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    const frame = () => {
      // Skip all canvas operations when nothing changed (idle = 0 draw calls).
      if (dirtyRef.current) {
        dirtyRef.current = false

        const t   = transformRef.current
        const bg  = bgColorRef.current
        const sel = selection.selectedIdRef?.current

        // Background
        ctx.fillStyle = bg
        ctx.fillRect(0, 0, canvas.width, canvas.height)

        // Grid
        if (showGridRef.current) drawGrid(ctx, canvas.width, canvas.height, t, bg)

        // All committed strokes + live selection in one transform block
        ctx.save()
        ctx.translate(t.x, t.y)
        ctx.scale(t.scale, t.scale)

        strokesRef.current.forEach(s => {
          if (s.strokeId !== sel) renderStroke(ctx, s, bg)
        })

        // Selected stroke: live drag ref, or committed position
        const liveDrag     = selection.dragStrokeRef?.current
        const liveSelected = liveDrag ?? selection.selectedStrokeRef?.current
        if (liveSelected) renderStroke(ctx, liveSelected, bg)

        // In-progress drawing stroke
        if (currentRef.current) renderStroke(ctx, currentRef.current, bg)

        ctx.restore()

        // Selection overlay (drawn in screen space)
        if (liveSelected) drawSelectionOverlay(ctx, liveSelected, t)
      }

      animRef.current = requestAnimationFrame(frame)
    }

    animRef.current = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(animRef.current)
  }, [canvasRef]) // ← single dep: never restarts

  // ── Canvas resize ────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      canvas.width  = width
      canvas.height = height
      dirtyRef.current = true // resize needs a redraw
    })
    ro.observe(canvas.parentElement)
    return () => ro.disconnect()
  }, [canvasRef])

  // ── Socket callbacks (exposed for useSocket hook to call) ────────────────
  const onInit = useCallback((initStrokes) => {
    setStrokes(initStrokes.filter((s) => !s.deleted))
  }, [])

  const onRemoteStroke = useCallback((stroke) => {
    if (stroke.userId === String(user?._id)) return // ignore own echoes
    mergeClock(stroke.vectorClock || {})
    setStrokes((prev) => [...prev, stroke])
  }, [user])

  const onConflictResolved = useCallback((resolved) => {
    setStrokes(resolved.filter((s) => !s.deleted))
  }, [])

  const onClear = useCallback(() => { setStrokes([]) }, [])

  const onUndoRejected = useCallback(({ strokeId }) => {
    history.rejectUndo(strokeId)
  }, [history])

  // ── Pointer helpers ──────────────────────────────────────────────────────
  const getWorldPos = useCallback((e) => {
    const rect = canvasRef.current.getBoundingClientRect()
    return screenToWorld(e.clientX - rect.left, e.clientY - rect.top)
  }, [canvasRef, screenToWorld])

  // Throttled cursor emit (30 fps)
  const emitCursor = useRef(
    throttle((pos) => {
      getSocket()?.emit(CURSOR.MOVE, { x: pos.x, y: pos.y, roomId })
    }, 33)
  ).current

  // ── Pointer events ───────────────────────────────────────────────────────
  const onPointerDown = useCallback((e) => {
    if (e.button !== 0) return
    const pos = getWorldPos(e)

    if (tool === TOOLS.PAN || isPan.current) return

    // SELECT tool — hit test, capture pointer if something was hit
    if (tool === TOOLS.SELECT) {
      const hit = selection.onPointerDown(pos.x, pos.y)
      if (hit) canvasRef.current?.setPointerCapture(e.pointerId)
      dirtyRef.current = true
      return
    }

    if (tool === TOOLS.TEXT) {
      if (textInput) return
      const existing = selection.getEditableStroke(pos.x, pos.y)
      if (existing) return
      setTextInput({ x: e.clientX, y: e.clientY, worldX: pos.x, worldY: pos.y })
      return
    }

    canvasRef.current.setPointerCapture(e.pointerId)
    isDrawing.current = true
    dirtyRef.current  = true
    currentRef.current = {
      strokeId: nanoid(),
      type: tool,
      points: [pos],
      color, size, opacity,
      userId: String(user?._id),
      roomId,
    }
  }, [tool, color, size, opacity, user, roomId, getWorldPos, canvasRef, textInput, selection])

  const onPointerMove = useCallback((e) => {
    const pos = getWorldPos(e)
    emitCursor(pos)

    // SELECT tool
    if (tool === TOOLS.SELECT) {
      selection.onPointerMove(pos.x, pos.y)
      dirtyRef.current = true // selection drag needs a redraw
      return
    }

    if (!isDrawing.current || !currentRef.current) return

    dirtyRef.current = true // active drawing needs a redraw

    const pts = currentRef.current.points
    // For shapes: only keep start+end; for pen: accumulate all points (O(1) push, not O(n) spread)
    const isShape = ['rect', 'circle', 'line', 'arrow'].includes(tool)
    if (isShape) {
      currentRef.current.points = [pts[0], pos]
    } else {
      pts.push(pos) // mutate in place — ref not used for React comparison
    }
  }, [tool, getWorldPos, emitCursor])

  const onPointerUp = useCallback(() => {
    // SELECT: finalize move/resize, capture result for history
    if (tool === TOOLS.SELECT) {
      const result = selection.onPointerUp()
      if (result) {
        // 'update' entry: undo restores oldStroke, redo restores newStroke
        history.push({ op: 'update', strokeId: result.strokeId, oldStroke: result.oldStroke, newStroke: result.newStroke })
      }
      return
    }
    if (!isDrawing.current || !currentRef.current) return
    isDrawing.current = false

    const stroke = { ...currentRef.current }
    currentRef.current = null

    if (stroke.points.length < 2 && !['pen'].includes(stroke.type)) return

    const vc = incrementClock(String(user?._id))
    stroke.vectorClock = vc

    setStrokes((prev) => [...prev, stroke])
    history.push({ op: 'add', strokeId: stroke.strokeId, stroke })  // 'add' entry

    setSavingState('saving')
    getSocket()?.emit(DRAW.STROKE, { stroke, roomId })
    setTimeout(() => setSavingState('saved'), 800)
  }, [tool, user, roomId, history, setSavingState, selection])

  // ── Text commit ──────────────────────────────────────────────────────────
  const commitText = useCallback((text) => {
    if (!textInput) return
    if (!text.trim()) { setTextInput(null); return }

    // If editing an existing stroke, replace it in-place
    if (textInput.editingId) {
      setStrokes((prev) => prev.map(s =>
        s.strokeId === textInput.editingId ? { ...s, text: text.trim() } : s
      ))
      // Re-emit the updated stroke
      const existing = strokes.find(s => s.strokeId === textInput.editingId)
      if (existing) {
        const updated = { ...existing, text: text.trim(), vectorClock: incrementClock(String(user?._id)) }
        getSocket()?.emit(DRAW.STROKE, { stroke: updated, roomId })
      }
      setTextInput(null)
      return
    }

    // New text stroke
    const stroke = {
      strokeId: nanoid(), type: 'text',
      points: [{ x: textInput.worldX, y: textInput.worldY }],
      color, size, opacity, text: text.trim(),
      userId: String(user?._id), roomId,
      vectorClock: incrementClock(String(user?._id)),
    }
    setStrokes((prev) => [...prev, stroke])
    history.push({ op: 'add', strokeId: stroke.strokeId, stroke })
    getSocket()?.emit(DRAW.STROKE, { stroke, roomId })
    setTextInput(null)
  }, [textInput, strokes, color, size, opacity, user, roomId, history])

  // ── Sticky note ──────────────────────────────────────────────────────────
  const placeSticky = useCallback((pos, text) => {
    const stroke = {
      strokeId: nanoid(), type: 'sticky',
      points: [pos], color, size, opacity, text,
      userId: String(user?._id), roomId,
      vectorClock: incrementClock(String(user?._id)),
    }
    setStrokes((prev) => [...prev, stroke])
    history.push({ op: 'add', strokeId: stroke.strokeId, stroke })
    getSocket()?.emit(DRAW.STROKE, { stroke, roomId })
  }, [color, size, opacity, user, roomId, history])

  // ── Undo: dispatch on entry.op ────────────────────────────────────────
  const handleUndo = useCallback(() => {
    const entry = history.undo()
    if (!entry) return
    const vc = incrementClock(String(user?._id))
    if (entry.op === 'add') {
      // Remove the stroke from canvas + server
      setStrokes((prev) => prev.filter((s) => s.strokeId !== entry.strokeId))
      getSocket()?.emit(UNDO.ACTION, { strokeId: entry.strokeId, roomId, vectorClock: vc })
    } else if (entry.op === 'update') {
      // Restore stroke to its pre-move/resize state
      setStrokes((prev) => prev.map((s) => s.strokeId === entry.strokeId ? entry.oldStroke : s))
      getSocket()?.emit(DRAW.STROKE, { stroke: { ...entry.oldStroke, vectorClock: vc }, roomId })
    }
  }, [history, user, roomId])

  // ── Redo: dispatch on entry.op ────────────────────────────────────────
  const handleRedo = useCallback(() => {
    const entry = history.redo()
    if (!entry) return
    const vc = incrementClock(String(user?._id))
    if (entry.op === 'add') {
      // Re-add the stroke
      setStrokes((prev) => [...prev, entry.stroke])
      getSocket()?.emit(DRAW.STROKE, { stroke: { ...entry.stroke, vectorClock: vc }, roomId })
    } else if (entry.op === 'update') {
      // Restore stroke to its post-move/resize state
      setStrokes((prev) => prev.map((s) => s.strokeId === entry.strokeId ? entry.newStroke : s))
      getSocket()?.emit(DRAW.STROKE, { stroke: { ...entry.newStroke, vectorClock: vc }, roomId })
    }
  }, [history, user, roomId])

  // ── Clear canvas ─────────────────────────────────────────────────────────
  const clearCanvas = useCallback(() => {
    setStrokes([])
    getSocket()?.emit(CANVAS.CLEAR, { roomId })
  }, [roomId])

  return {
    strokes, setStrokes,
    onPointerDown, onPointerMove, onPointerUp,
    onInit, onRemoteStroke, onConflictResolved, onClear, onUndoRejected,
    handleUndo, handleRedo, clearCanvas,
    textInput, commitText, setTextInput,
    placeSticky, isPan,
    selection,
  }
}
