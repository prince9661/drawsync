import { useRef, useEffect, useCallback, useState } from 'react'
import { useZoomPan } from '../../hooks/useZoomPan.js'
import { useHistory } from '../../hooks/useHistory.js'
import { useCanvas } from '../../hooks/useCanvas.js'
import { useSocket } from '../../hooks/useSocket.js'
import { useToolStore, TOOLS, KEY_TOOL_MAP } from '../../store/useToolStore.js'
import { exportToPng } from '../../utils/exportUtils.js'
import Cursors from '../Cursors/Cursors.jsx'

export default function Canvas({ roomId, onReady }) {
  const canvasRef = useRef(null)
  const containerRef = useRef(null)
  const { tool, setTool } = useToolStore()
  const bgColor = useToolStore((s) => s.bgColor)

  // Zoom/pan — single source of truth, exposed to parent via onReady
  const { transform, screenToWorld, zoom, startPan, movePan, endPan, isPanning, zoomIn, zoomOut, resetZoom } = useZoomPan(canvasRef)

  // Undo history
  const history = useHistory()

  // Drawing engine
  const {
    onPointerDown, onPointerMove, onPointerUp,
    onInit, onRemoteStroke, onConflictResolved, onClear, onUndoRejected,
    handleUndo, handleRedo, clearCanvas,
    textInput, commitText, setTextInput,
    isPan, selection,
  } = useCanvas({ canvasRef, transform, screenToWorld, history, roomId })

  // Cursors
  const [cursors, setCursors] = useState({})

  // Socket
  useSocket(roomId, {
    onInit,
    onStroke: onRemoteStroke,
    onConflictResolved,
    onClear,
    onUndoRejected,
    onUsers: () => {},
    onCursorMove: (c) => setCursors((prev) => ({ ...prev, [c.socketId]: c })),
    onCursorRemove: ({ socketId }) => setCursors((prev) => { const n = { ...prev }; delete n[socketId]; return n }),
  })

  // ctrlRef always holds the latest version of all control functions.
  // Exposed to parent via a stable proxy — avoids re-firing onReady on every zoom.
  const ctrlRef = useRef({})
  ctrlRef.current = { zoomIn, zoomOut, resetZoom, handleUndo, handleRedo, clearCanvas }

  // Effect 1: Fire ONCE with stable proxy functions (no re-render on pan/zoom).
  useEffect(() => {
    if (!onReady) return
    onReady({
      zoomIn:      () => ctrlRef.current.zoomIn(),
      zoomOut:     () => ctrlRef.current.zoomOut(),
      resetZoom:   () => ctrlRef.current.resetZoom(),
      handleUndo:  () => ctrlRef.current.handleUndo(),
      handleRedo:  () => ctrlRef.current.handleRedo(),
      clearCanvas: () => ctrlRef.current.clearCanvas(),
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onReady]) // ← fires ONCE: no more 60fps setCanvasCtrl during panning

  // Effect 2: Fire only when display-relevant values change.
  // scale only changes on zoom (not pan) — so panning = zero RoomPage re-renders.
  useEffect(() => {
    if (!onReady) return
    onReady({ scale: transform.scale, canUndo: history.canUndo, canRedo: history.canRedo })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onReady, transform.scale, history.canUndo, history.canRedo])

  // ── Keyboard shortcuts ───────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return

      // Tool shortcuts
      if (!e.ctrlKey && !e.metaKey && KEY_TOOL_MAP[e.key]) {
        setTool(KEY_TOOL_MAP[e.key])
        return
      }
      if (e.key === ' ') { e.preventDefault(); isPan.current = true; return }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); handleUndo(); return }
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') { e.preventDefault(); handleRedo(); return }
      // Selection shortcuts
      if ((e.ctrlKey || e.metaKey) && e.key === 'c') { e.preventDefault(); selection.copy(); return }
      if ((e.ctrlKey || e.metaKey) && e.key === 'v') { e.preventDefault(); selection.paste(); return }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selection.selectedId) {
        e.preventDefault(); selection.deleteSelected(); return
      }
    }
    const onKeyUp = (e) => { if (e.key === ' ') isPan.current = false }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKeyUp)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKeyUp) }
  }, [setTool, handleUndo, handleRedo, isPan, selection])

  // ── Pointer event coordination (pan vs draw) ─────────────────────────────
  const handlePointerDown = useCallback((e) => {
    if (isPan.current || tool === TOOLS.PAN) {
      startPan(e.clientX, e.clientY)
    } else {
      onPointerDown(e)
    }
  }, [tool, isPan, startPan, onPointerDown])

  const handlePointerMove = useCallback((e) => {
    if (isPan.current || tool === TOOLS.PAN) {
      movePan(e.clientX, e.clientY)
    } else {
      onPointerMove(e)
    }
  }, [tool, isPan, movePan, onPointerMove])

  const handlePointerUp = useCallback((e) => {
    endPan()
    onPointerUp(e)
  }, [endPan, onPointerUp])

  // pointerLeave: end pan/draw, but NOT select-drag (pointer capture keeps it alive)
  const handlePointerLeave = useCallback((e) => {
    endPan()
    if (tool !== TOOLS.SELECT) onPointerUp(e)
  }, [tool, endPan, onPointerUp])

  // ── Wheel: Ctrl+scroll = zoom, scroll = pan ──────────────────────────────
  const handleWheel = useCallback((e) => {
    e.preventDefault()
    const rect = canvasRef.current.getBoundingClientRect()
    if (e.ctrlKey || e.metaKey) {
      zoom(-e.deltaY, e.clientX - rect.left, e.clientY - rect.top)
    } else {
      // Scroll pan
      startPan(0, 0)
      movePan(-e.deltaX, -e.deltaY)
      endPan()
    }
  }, [zoom, startPan, movePan, endPan])

  useEffect(() => {
    const el = canvasRef.current
    if (!el) return
    el.addEventListener('wheel', handleWheel, { passive: false })
    return () => el.removeEventListener('wheel', handleWheel)
  }, [handleWheel])

  // ── Touch events (pinch + two-finger pan) ────────────────────────────────
  const lastTouches = useRef(null)
  const handleTouchStart = (e) => { lastTouches.current = Array.from(e.touches) }
  const handleTouchMove = (e) => {
    e.preventDefault()
    const touches = Array.from(e.touches)
    if (touches.length === 2 && lastTouches.current?.length === 2) {
      const [a, b] = touches
      const [pa, pb] = lastTouches.current
      const prevDist = Math.hypot(pa[0].clientX - pb[0].clientX, pa[0].clientY - pb[0].clientY)
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
      const rect = canvasRef.current.getBoundingClientRect()
      const cx = (a.clientX + b.clientX) / 2 - rect.left
      const cy = (a.clientY + b.clientY) / 2 - rect.top
      zoom(dist - prevDist, cx, cy)
    }
    lastTouches.current = touches
  }

  // Double-click: edit existing text/sticky stroke (works on any tool)
  const handleDoubleClick = useCallback((e) => {
    const rect = canvasRef.current.getBoundingClientRect()
    const { x: wx, y: wy } = screenToWorld(e.clientX - rect.left, e.clientY - rect.top)
    const hit = selection.getEditableStroke(wx, wy)
    if (!hit) return
    // Cancel any blank overlay opened by the first click, open edit overlay instead
    setTextInput({
      x: e.clientX, y: e.clientY,
      worldX: hit.points[0].x, worldY: hit.points[0].y,
      prefill: hit.text || '',
      editingId: hit.strokeId,
    })
  }, [canvasRef, screenToWorld, selection, setTextInput])

  const cursor = tool === TOOLS.PAN || isPan.current ? 'grab'
    : tool === TOOLS.ERASER ? 'cell'
    : tool === TOOLS.TEXT   ? 'text'
    : tool === TOOLS.SELECT ? (selection.selectedId ? 'move' : 'default')
    : 'crosshair'

  return (
    <div ref={containerRef} style={{ position: 'relative', flex: 1, overflow: 'hidden', background: bgColor, transition: 'background 300ms ease' }}>
      <canvas
        ref={canvasRef}
        id="drawing-canvas"
        style={{ display: 'block', width: '100%', height: '100%', cursor, touchAction: 'none' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onDoubleClick={handleDoubleClick}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
      />

      {/* Remote cursors overlay */}
      <Cursors cursors={cursors} transform={transform} />

      {/* Text input overlay — key forces remount when switching new↔edit */}
      {textInput && (
        <TextOverlay
          key={textInput.editingId ?? 'new'}
          position={textInput}
          onCommit={commitText}
          onCancel={() => setTextInput(null)}
        />
      )}
    </div>
  )
}

function TextOverlay({ position, onCommit, onCancel }) {
  const [val, setVal] = useState(position.prefill || '')
  const ref = useRef(null)

  // Focus and select-all on mount
  useEffect(() => {
    if (ref.current) {
      ref.current.focus()
      ref.current.select()
    }
  }, [])

  const commit = () => onCommit(val)

  return (
    <div
      style={{
        position: 'fixed', left: position.x, top: position.y,
        zIndex: 200, display: 'flex', flexDirection: 'column', gap: 4,
      }}
      // Prevent canvas from receiving clicks through this overlay
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
    >
      <textarea
        ref={ref}
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); commit() }
          if (e.key === 'Escape') onCancel()
        }}
        placeholder="Type here… (Enter to place, Esc to cancel)"
        rows={3}
        style={{
          background: 'rgba(15,15,19,0.97)',
          color: '#f1f5f9',
          border: '1.5px solid rgba(99,102,241,0.7)',
          borderRadius: 8,
          padding: '8px 12px',
          fontSize: 15,
          fontFamily: 'Inter, sans-serif',
          resize: 'both',
          outline: 'none',
          minWidth: 200,
          boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
        }}
      />
      <div style={{ display: 'flex', gap: 6 }}>
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={commit}
          style={{
            flex: 1, padding: '4px 0', borderRadius: 6, border: 'none',
            background: 'rgba(99,102,241,0.9)', color: '#fff',
            fontWeight: 600, fontSize: 12, cursor: 'pointer',
          }}
        >
          ✓ Place (Enter)
        </button>
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onCancel}
          style={{
            padding: '4px 10px', borderRadius: 6,
            border: '1px solid rgba(255,255,255,0.15)',
            background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.7)',
            fontSize: 12, cursor: 'pointer',
          }}
        >
          ✕
        </button>
      </div>
    </div>
  )
}
