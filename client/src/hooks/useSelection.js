import { useCallback, useEffect, useRef, useState } from 'react'
import { nanoid } from 'nanoid'
import {
  getBoundingBox, hitTestStroke, hitTestHandle, resizeStrokePoints,
} from '../utils/drawingUtils.js'
import { getSocket, incrementClock } from '../socket/socket.js'
import { DRAW } from '../socket/events.js'

export function useSelection({ strokes, setStrokes, transform, user, roomId }) {
  const [selectedId, setSelectedId] = useState(null)
  const [clipboard,  setClipboard]  = useState([])

  // ── Stable refs (never recreated) ───────────────────────────────────────
  const drag            = useRef(null)      // drag state: { mode, start, snap, handleId?, bb? }
  const dragStrokeRef   = useRef(null)      // live visual during drag (read by rAF loop)
  const selectedIdRef   = useRef(null)      // mirrors selectedId for rAF loop
  const selectedIdState = useRef(null)      // mirrors selectedId for callbacks (avoids stale closure)
  const selectedStrokeRef = useRef(null)    // mirrors selectedStroke for rAF loop

  useEffect(() => {
    selectedIdRef.current   = selectedId
    selectedIdState.current = selectedId
  }, [selectedId])

  const selectedStroke = strokes.find(s => s.strokeId === selectedId) ?? null
  useEffect(() => { selectedStrokeRef.current = selectedStroke }, [selectedStroke])

  // ── Hit test ──────────────────────────────────────────────────────────────
  const findAt = useCallback((wx, wy) => {
    for (let i = strokes.length - 1; i >= 0; i--) {
      if (!strokes[i].deleted && hitTestStroke(strokes[i], wx, wy)) return strokes[i]
    }
    return null
  }, [strokes])

  // ── Pointer down ──────────────────────────────────────────────────────────
  const onPointerDown = useCallback((wx, wy) => {
    dragStrokeRef.current = null

    // Current selected stroke from ref (not state — avoids stale closure)
    const curSel = selectedStrokeRef.current

    // Check resize handles on selected stroke first
    if (curSel) {
      const bb = getBoundingBox(curSel)
      const handle = bb ? hitTestHandle(bb, wx, wy, transform.scale) : null
      if (handle) {
        drag.current = {
          mode: 'resize', start: { x: wx, y: wy },
          snap: JSON.parse(JSON.stringify(curSel)),
          handleId: handle.id, bb,
          activeId: curSel.strokeId,
        }
        return curSel  // ← tells canvas to setPointerCapture
      }
    }

    // General hit test
    const hit = findAt(wx, wy)
    setSelectedId(hit?.strokeId ?? null)

    if (hit) {
      drag.current = {
        mode: 'move', start: { x: wx, y: wy },
        snap: JSON.parse(JSON.stringify(hit)),
        activeId: hit.strokeId,
      }
      return hit  // ← tells canvas to setPointerCapture
    }

    drag.current = null
    return null  // ← no capture (clicking empty space)
  }, [findAt, transform.scale])  // selectedStrokeRef is stable, not needed in deps

  // ── Pointer move — updates ref only, zero state updates ──────────────────
  const onPointerMove = useCallback((wx, wy) => {
    const ds = drag.current
    if (!ds) return
    const dx = wx - ds.start.x
    const dy = wy - ds.start.y

    // Minimum drag threshold (3px in screen space → convert to world)
    const minMove = 3 / (transform.scale || 1)
    if (Math.abs(dx) < minMove && Math.abs(dy) < minMove) return

    const { snap, mode, handleId, bb } = ds
    let newPts
    if (mode === 'move') {
      newPts = snap.points.map(p => ({ x: p.x + dx, y: p.y + dy }))
    } else {
      newPts = resizeStrokePoints(snap, bb, handleId, dx, dy)
    }
    if (newPts) {
      dragStrokeRef.current = { ...snap, points: newPts }
    }
  }, [transform.scale])  // no selectedId dep — uses drag.current.activeId

  // ── Pointer up — commit ref to state once ────────────────────────────────
  const onPointerUp = useCallback(() => {
    const ds = drag.current
    drag.current = null
    if (!ds) { dragStrokeRef.current = null; return null }

    const committed = dragStrokeRef.current
    dragStrokeRef.current = null

    if (!committed) return null  // no real movement — nothing to commit

    setStrokes(prev => prev.map(s => s.strokeId === ds.activeId ? committed : s))
    const vc = incrementClock(String(user?._id))
    getSocket()?.emit(DRAW.STROKE, { stroke: { ...committed, vectorClock: vc }, roomId })

    // Return before/after so useCanvas can push an 'update' history entry
    return { strokeId: ds.activeId, oldStroke: ds.snap, newStroke: committed }
  }, [user, roomId, setStrokes])  // no selectedId dep — uses ds.activeId

  // ── Copy / Paste / Delete ─────────────────────────────────────────────────
  const copy = useCallback(() => {
    if (selectedStroke) setClipboard([selectedStroke])
  }, [selectedStroke])

  const paste = useCallback(() => {
    clipboard.forEach(orig => {
      const newStroke = {
        ...orig, strokeId: nanoid(),
        points: orig.points.map(p => ({ x: p.x + 20, y: p.y + 20 })),
        vectorClock: incrementClock(String(user?._id)),
        userId: String(user?._id),
      }
      setStrokes(prev => [...prev, newStroke])
      getSocket()?.emit(DRAW.STROKE, { stroke: newStroke, roomId })
      setSelectedId(newStroke.strokeId)
    })
  }, [clipboard, user, roomId, setStrokes])

  const deleteSelected = useCallback(() => {
    const id = selectedIdState.current
    if (!id) return
    const vc = incrementClock(String(user?._id))
    getSocket()?.emit('draw:erase', { strokeIds: [id], roomId, vectorClock: vc })
    setStrokes(prev => prev.filter(s => s.strokeId !== id))
    setSelectedId(null)
    drag.current = null
    dragStrokeRef.current = null
  }, [user, roomId, setStrokes])

  const getEditableStroke = useCallback((wx, wy) => {
    const hit = findAt(wx, wy)
    return (hit && (hit.type === 'text' || hit.type === 'sticky')) ? hit : null
  }, [findAt])

  return {
    selectedId, setSelectedId, selectedStroke,
    dragStrokeRef, selectedStrokeRef, selectedIdRef,
    clipboard,
    onPointerDown, onPointerMove, onPointerUp,
    copy, paste, deleteSelected, getEditableStroke,
  }
}
