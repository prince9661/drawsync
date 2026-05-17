import { useCallback, useEffect, useRef, useState } from 'react'

const MIN_SCALE = 0.25
const MAX_SCALE = 4.0
const ZOOM_STEP = 0.1

/**
 * Manages canvas zoom and pan transform.
 * Returns the transform and helpers for the canvas rendering loop.
 */
export function useZoomPan(canvasRef) {
  const [transform, setTransform] = useState({ scale: 1, x: 0, y: 0 })
  const isPanning = useRef(false)
  const lastPan = useRef({ x: 0, y: 0 })

  // Mirror transform to a ref so screenToWorld is stable (no deps on transform state).
  // This prevents the entire getWorldPos → onPointerMove chain from recreating every frame.
  const transformRef = useRef(transform)
  useEffect(() => { transformRef.current = transform }, [transform])

  /** Convert screen coords to world coords — STABLE (reads from ref, no dep on transform). */
  const screenToWorld = useCallback((sx, sy) => {
    const t = transformRef.current
    return { x: (sx - t.x) / t.scale, y: (sy - t.y) / t.scale }
  }, []) // ← empty deps: never recreated

  const zoom = useCallback((delta, pivotX, pivotY) => {
    setTransform((t) => {
      const factor = delta > 0 ? 1 + ZOOM_STEP : 1 - ZOOM_STEP
      const newScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, t.scale * factor))
      const ratio = newScale / t.scale
      // Zoom toward pivot point
      return {
        scale: newScale,
        x: pivotX - ratio * (pivotX - t.x),
        y: pivotY - ratio * (pivotY - t.y),
      }
    })
  }, [])

  const startPan = useCallback((sx, sy) => {
    isPanning.current = true
    lastPan.current = { x: sx, y: sy }
  }, [])

  const movePan = useCallback((sx, sy) => {
    if (!isPanning.current) return
    setTransform((t) => ({
      ...t,
      x: t.x + sx - lastPan.current.x,
      y: t.y + sy - lastPan.current.y,
    }))
    lastPan.current = { x: sx, y: sy }
  }, [])

  const endPan = useCallback(() => { isPanning.current = false }, [])

  const resetZoom = useCallback(() => setTransform({ scale: 1, x: 0, y: 0 }), [])

  const zoomIn  = useCallback(() => {
    const c = canvasRef.current
    zoom(1, c ? c.width / 2 : 500, c ? c.height / 2 : 400)
  }, [zoom, canvasRef])

  const zoomOut = useCallback(() => {
    const c = canvasRef.current
    zoom(-1, c ? c.width / 2 : 500, c ? c.height / 2 : 400)
  }, [zoom, canvasRef])

  return { transform, screenToWorld, zoom, startPan, movePan, endPan, resetZoom, zoomIn, zoomOut, isPanning }
}
