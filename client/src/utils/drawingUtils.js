import { hexWithOpacity, contrastText } from './colorUtils.js'

/** Draw a dot grid on the given context */
export function drawGrid(ctx, width, height, transform, bgColor = '#0f0f13') {
  const { scale, x: tx, y: ty } = transform
  const spacing = 24
  const dotR = 1
  // Dark bg → light dots; white bg → dark dots
  const dotColor = bgColor === '#ffffff' ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.15)'

  ctx.save()
  ctx.fillStyle = dotColor

  // Calculate visible world bounds
  const startX = Math.floor(-tx / scale / spacing) * spacing
  const startY = Math.floor(-ty / scale / spacing) * spacing
  const endX = startX + Math.ceil(width / scale / spacing + 2) * spacing
  const endY = startY + Math.ceil(height / scale / spacing + 2) * spacing

  for (let wx = startX; wx < endX; wx += spacing) {
    for (let wy = startY; wy < endY; wy += spacing) {
      const sx = wx * scale + tx
      const sy = wy * scale + ty
      ctx.beginPath()
      ctx.arc(sx, sy, dotR, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

/** Apply stroke styles to context, adapting color for visibility against bgColor */
export function applyStrokeStyle(ctx, stroke, bgColor = '#0f0f13') {
  let strokeColor = stroke.color || '#fff'

  // If the stroke color is too close to the background, swap to a contrasting color
  const isLightBg = bgColor === '#ffffff'
  const isWhiteStroke = strokeColor === '#ffffff' || strokeColor === '#fff'
  const isBlackStroke = strokeColor === '#000000' || strokeColor === '#000'

  if (isLightBg && isWhiteStroke) {
    strokeColor = '#1e293b'  // white stroke on white bg → dark slate
  } else if (!isLightBg && isBlackStroke) {
    strokeColor = '#f1f5f9'  // black stroke on dark bg → near-white
  }

  ctx.strokeStyle = hexWithOpacity(strokeColor, stroke.opacity ?? 1)
  ctx.fillStyle   = hexWithOpacity(strokeColor, stroke.opacity ?? 1)
  ctx.lineWidth   = stroke.size || 4
  ctx.lineCap     = 'round'
  ctx.lineJoin    = 'round'
  ctx.globalAlpha = 1
}

/** Render a single stroke onto ctx (world-space, transform already applied) */
export function renderStroke(ctx, stroke, bgColor = '#0f0f13') {
  if (!stroke || stroke.deleted) return
  const pts = stroke.points || []

  ctx.save()
  applyStrokeStyle(ctx, stroke, bgColor)

  switch (stroke.type) {
    case 'pen':
      drawPen(ctx, pts, false)
      break
    case 'eraser':
      // Paint bg color directly — works on both dark and white backgrounds
      drawEraser(ctx, pts, bgColor)
      break
    case 'rect':
      drawRect(ctx, pts)
      break
    case 'circle':
      drawCircle(ctx, pts)
      break
    case 'line':
      drawLine(ctx, pts)
      break
    case 'arrow':
      drawArrow(ctx, pts)
      break
    case 'text':
      drawText(ctx, stroke)
      break
    case 'sticky':
      drawSticky(ctx, stroke, bgColor)
      break
    default:
      drawPen(ctx, pts, false)
  }

  ctx.restore()
}

/* ── Individual tool renderers ───────────── */

function drawPen(ctx, pts) {
  if (pts.length < 2) return
  ctx.beginPath()
  ctx.moveTo(pts[0].x, pts[0].y)
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2
    const my = (pts[i].y + pts[i + 1].y) / 2
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my)
  }
  ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y)
  ctx.stroke()
}

// Eraser paints the background color — correct on both dark and white canvas
function drawEraser(ctx, pts, bgColor) {
  if (pts.length < 2) return
  ctx.save()
  ctx.strokeStyle = bgColor
  ctx.beginPath()
  ctx.moveTo(pts[0].x, pts[0].y)
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2
    const my = (pts[i].y + pts[i + 1].y) / 2
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my)
  }
  ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y)
  ctx.stroke()
  ctx.restore()
}

function drawRect(ctx, pts) {
  if (pts.length < 2) return
  const [a, b] = [pts[0], pts[pts.length - 1]]
  ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y)
}

function drawCircle(ctx, pts) {
  if (pts.length < 2) return
  const [a, b] = [pts[0], pts[pts.length - 1]]
  const rx = Math.abs(b.x - a.x) / 2
  const ry = Math.abs(b.y - a.y) / 2
  const cx = a.x + (b.x - a.x) / 2
  const cy = a.y + (b.y - a.y) / 2
  ctx.beginPath()
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
  ctx.stroke()
}

function drawLine(ctx, pts) {
  if (pts.length < 2) return
  const [a, b] = [pts[0], pts[pts.length - 1]]
  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x, b.y)
  ctx.stroke()
}

function drawArrow(ctx, pts) {
  if (pts.length < 2) return
  const [a, b] = [pts[0], pts[pts.length - 1]]
  const angle = Math.atan2(b.y - a.y, b.x - a.x)
  const len = 16

  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  ctx.lineTo(b.x, b.y)
  ctx.stroke()

  // Arrowhead
  ctx.beginPath()
  ctx.moveTo(b.x, b.y)
  ctx.lineTo(b.x - len * Math.cos(angle - Math.PI / 6), b.y - len * Math.sin(angle - Math.PI / 6))
  ctx.moveTo(b.x, b.y)
  ctx.lineTo(b.x - len * Math.cos(angle + Math.PI / 6), b.y - len * Math.sin(angle + Math.PI / 6))
  ctx.stroke()
}

function drawText(ctx, stroke) {
  const pt = stroke.points?.[0]
  if (!pt) return
  ctx.font = `${stroke.size * 4}px Inter, sans-serif`
  ctx.fillText(stroke.text || '', pt.x, pt.y)
}

function drawSticky(ctx, stroke, bgColor = '#0f0f13') {
  const pt = stroke.points?.[0]
  if (!pt) return
  const W = 180, H = 140, R = 8

  ctx.save()
  ctx.fillStyle = hexWithOpacity(stroke.color, 0.85)
  ctx.beginPath()
  ctx.roundRect(pt.x, pt.y, W, H, R)
  ctx.fill()

  ctx.fillStyle = contrastText(stroke.color)
  ctx.font = '13px Inter, sans-serif'
  const words = (stroke.text || '').split(' ')
  let line = ''
  let y = pt.y + 24
  for (const word of words) {
    const test = line + word + ' '
    if (ctx.measureText(test).width > W - 20 && line) {
      ctx.fillText(line.trim(), pt.x + 10, y)
      line = word + ' '
      y += 18
      if (y > pt.y + H - 10) break
    } else { line = test }
  }
  if (line) ctx.fillText(line.trim(), pt.x + 10, y)
  ctx.restore()
}

/* ── Selection helpers ───────────────────────────────────────── */

/** Returns { x, y, w, h } bounding box for any stroke (world coords) */
export function getBoundingBox(stroke) {
  if (!stroke) return null
  const pts = stroke.points || []
  if (!pts.length) return null
  const pad = Math.max((stroke.size || 4) / 2, 6)

  if (stroke.type === 'text') {
    const pt = pts[0]
    const fs = (stroke.size || 4) * 4
    const tw = Math.max((stroke.text || '').length * fs * 0.55, 20)
    return { x: pt.x, y: pt.y - fs, w: tw, h: fs * 1.5 }
  }
  if (stroke.type === 'sticky') {
    return { x: pts[0].x, y: pts[0].y, w: 180, h: 140 }
  }
  const xs = pts.map(p => p.x)
  const ys = pts.map(p => p.y)
  return {
    x: Math.min(...xs) - pad, y: Math.min(...ys) - pad,
    w: Math.max(...xs) - Math.min(...xs) + pad * 2,
    h: Math.max(...ys) - Math.min(...ys) + pad * 2,
  }
}

/** Returns true if world point (wx,wy) hits the stroke */
export function hitTestStroke(stroke, wx, wy) {
  if (stroke.deleted) return false
  const bb = getBoundingBox(stroke)
  if (!bb) return false
  // Pen/eraser: proximity to any segment
  if (stroke.type === 'pen' || stroke.type === 'eraser') {
    const tol = Math.max((stroke.size || 4) * 0.8, 8)
    return stroke.points.some(p => Math.abs(p.x - wx) < tol && Math.abs(p.y - wy) < tol)
  }
  return wx >= bb.x && wx <= bb.x + bb.w && wy >= bb.y && wy <= bb.y + bb.h
}

/** Returns 8 handle {x,y,id} around a bounding box */
export function getResizeHandles(bb) {
  const { x, y, w, h } = bb
  return [
    { x,         y,         id: 'nw' }, { x: x+w/2, y,         id: 'n'  },
    { x: x+w,   y,         id: 'ne' }, { x: x+w,   y: y+h/2,  id: 'e'  },
    { x: x+w,   y: y+h,   id: 'se' }, { x: x+w/2, y: y+h,   id: 's'  },
    { x,         y: y+h,   id: 'sw' }, { x,         y: y+h/2,  id: 'w'  },
  ]
}

/** Returns handle {x,y,id} or null if (wx,wy) is near a handle */
export function hitTestHandle(bb, wx, wy, scale = 1) {
  const tol = 10 / scale
  for (const h of getResizeHandles(bb)) {
    if (Math.abs(h.x - wx) < tol && Math.abs(h.y - wy) < tol) return h
  }
  return null
}

/** Draw dashed selection box + resize handles (in world space, already transformed) */
export function drawSelectionOverlay(ctx, stroke, transform) {
  const bb = getBoundingBox(stroke)
  if (!bb) return
  const inv = 1 / transform.scale
  ctx.save()
  ctx.translate(transform.x, transform.y)
  ctx.scale(transform.scale, transform.scale)

  // Dashed border
  ctx.strokeStyle = '#6366f1'
  ctx.lineWidth = 1.5 * inv
  ctx.setLineDash([5 * inv, 3 * inv])
  ctx.strokeRect(bb.x - 3 * inv, bb.y - 3 * inv, bb.w + 6 * inv, bb.h + 6 * inv)
  ctx.setLineDash([])

  // Handles
  const hs = 7 * inv
  for (const h of getResizeHandles(bb)) {
    ctx.fillStyle = '#fff'
    ctx.strokeStyle = '#6366f1'
    ctx.lineWidth = 1.5 * inv
    ctx.beginPath()
    ctx.rect(h.x - hs / 2, h.y - hs / 2, hs, hs)
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}

/** Resize a stroke's points given handle drag delta */
export function resizeStrokePoints(stroke, bb, handleId, dx, dy) {
  const pts = stroke.points
  if (!pts.length) return pts
  // 2-point shapes: just move the anchors
  if (['rect','circle','line','arrow'].includes(stroke.type)) {
    const p0 = { ...pts[0] }, p1 = { ...pts[pts.length - 1] }
    if (handleId.includes('n')) p0.y += dy
    if (handleId.includes('s')) p1.y += dy
    if (handleId.includes('w')) p0.x += dx
    if (handleId.includes('e')) p1.x += dx
    return [p0, p1]
  }
  // Multi-point (pen, sticky, text): scale all points within new bb
  let nx = bb.x, ny = bb.y, nr = bb.x + bb.w, nb = bb.y + bb.h
  if (handleId.includes('n')) ny += dy
  if (handleId.includes('s')) nb += dy
  if (handleId.includes('w')) nx += dx
  if (handleId.includes('e')) nr += dx
  const nw = Math.max(nr - nx, 10), nh = Math.max(nb - ny, 10)
  const sx = bb.w > 0 ? nw / bb.w : 1, sy = bb.h > 0 ? nh / bb.h : 1
  return pts.map(p => ({ x: nx + (p.x - bb.x) * sx, y: ny + (p.y - bb.y) * sy }))
}
