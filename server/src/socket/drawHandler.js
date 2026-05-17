import Stroke from '../models/Stroke.js'
import Room from '../models/Room.js'
import { strokeBuffer } from '../utils/strokeBuffer.js'
import logger from '../utils/logger.js'

/* ─────────────────────────────────────────
   Vector Clock helpers
   ───────────────────────────────────────── */

/** Merge two vector clocks (element-wise max) */
const mergeClock = (a, b) => {
  const merged = { ...a }
  for (const [k, v] of Object.entries(b)) {
    merged[k] = Math.max(merged[k] || 0, v)
  }
  return merged
}

/**
 * Returns true if clock A happened-before clock B.
 * A < B iff every entry in A ≤ B, and at least one entry is strictly <
 */
const happensBefore = (a, b) => {
  let anyLess = false
  for (const [k, v] of Object.entries(a)) {
    if ((b[k] || 0) < v) return false   // b missing or smaller → A does NOT happen-before
    if ((b[k] || 0) > v) anyLess = true
  }
  for (const [k, v] of Object.entries(b)) {
    if (!(k in a) && v > 0) anyLess = true
  }
  return anyLess
}

/** Two clocks are concurrent when neither happened-before the other */
const isConcurrent = (a, b) => !happensBefore(a, b) && !happensBefore(b, a)

/* ─────────────────────────────────────────
   In-flight erase tracker (per room)
   Used to detect concurrent conflicting erases
   ───────────────────────────────────────── */
// Map<roomId, { sessionId, strokeIds[], vectorClock }[]>
const inflight = new Map()

const getInflight = (roomId) => inflight.get(roomId) || []
const addInflight = (roomId, op) => {
  if (!inflight.has(roomId)) inflight.set(roomId, [])
  inflight.get(roomId).push(op)
  // Clean up after 3s
  setTimeout(() => {
    const list = inflight.get(roomId) || []
    const idx = list.findIndex((o) => o.sessionId === op.sessionId)
    if (idx !== -1) list.splice(idx, 1)
  }, 3000)
}

/* ─────────────────────────────────────────
   drawHandler
   ───────────────────────────────────────── */
export function drawHandler(io, socket) {
  const { user } = socket

  /* ── draw:stroke ─────────────────────────
     Client sends a completed stroke.
     We buffer it to DB and broadcast to room.
  ──────────────────────────────────────── */
  socket.on('draw:stroke', (data) => {
    const { stroke, roomId } = data
    if (!stroke || !roomId) return

    // Attach server fields
    stroke.userId = String(user._id)
    stroke.roomId = roomId

    // Buffer to MongoDB (500ms batches)
    strokeBuffer.add(stroke)

    // Broadcast to everyone else in the room
    socket.to(roomId).emit('draw:stroke', stroke)
  })

  /* ── draw:erase ──────────────────────────
     OT erase with vector clock conflict detection.

     Algorithm:
     1. Check sessionId idempotency (don't apply twice)
     2. Collect concurrent in-flight erases
     3. If concurrent erases share strokeIds → union them (OT transform)
     4. Apply union erase to DB (soft-delete)
     5. Broadcast conflict:resolved with remaining stroke list
  ──────────────────────────────────────── */
  socket.on('draw:erase', async (data) => {
    const { strokeIds, vectorClock, sessionId, roomId } = data
    if (!strokeIds?.length || !roomId) return

    try {
      const room = await Room.findOne({ roomId })
      if (!room) return

      // 1. Idempotency — skip if already applied
      const alreadyDeleted = strokeIds.every((id) => room.deletedStrokeIds.includes(id))
      if (alreadyDeleted) return

      // 2. Detect concurrent conflicting erases
      const pending = getInflight(roomId)
      let finalIds = new Set(strokeIds.filter((id) => !room.deletedStrokeIds.includes(id)))

      for (const op of pending) {
        if (op.sessionId === sessionId) continue
        if (isConcurrent(vectorClock, op.vectorClock)) {
          const overlap = op.strokeIds.filter((id) => strokeIds.includes(id))
          if (overlap.length > 0) {
            // OT rule: erase(A) ⊕ erase(B) = erase(A ∪ B)
            op.strokeIds.forEach((id) => finalIds.add(id))
            logger.debug(`OT conflict resolved in room ${roomId}: union erase of ${finalIds.size} strokes`)
          }
        }
      }

      // Track this op for concurrent detection by others arriving late
      addInflight(roomId, { sessionId, strokeIds: Array.from(finalIds), vectorClock })

      // 3. Apply to DB — soft-delete
      const toDelete = Array.from(finalIds).filter((id) => !room.deletedStrokeIds.includes(id))
      if (toDelete.length) {
        await Stroke.updateMany({ strokeId: { $in: toDelete } }, { $set: { deleted: true } })
        await Room.updateOne({ roomId }, { $addToSet: { deletedStrokeIds: { $each: toDelete } } })
      }

      // 4. Get remaining non-deleted strokes for conflict:resolved
      const remaining = await Stroke.find({ roomId, deleted: false }).lean()

      // 5. Broadcast resolved state to ALL clients (including sender)
      io.to(roomId).emit('conflict:resolved', { resolvedStrokes: remaining })
    } catch (err) {
      logger.error('draw:erase error:', err.message)
    }
  })

  /* ── canvas:clear ────────────────────────
     Clears all strokes for the room.
  ──────────────────────────────────────── */
  socket.on('canvas:clear', async ({ roomId }) => {
    if (!roomId) return
    try {
      await Stroke.updateMany({ roomId }, { $set: { deleted: true } })
      const allIds = await Stroke.find({ roomId }, 'strokeId').lean()
      await Room.updateOne(
        { roomId },
        { $set: { deletedStrokeIds: allIds.map((s) => s.strokeId) } }
      )
      io.to(roomId).emit('canvas:clear')
    } catch (err) {
      logger.error('canvas:clear error:', err.message)
    }
  })

  /* ── undo:action ─────────────────────────
     Server validates the undo (stroke might already be gone).
     If stroke exists → delete it, broadcast.
     If stroke gone → reject (client pops undo stack silently).
  ──────────────────────────────────────── */
  socket.on('undo:action', async ({ strokeId, roomId, vectorClock: vc }) => {
    if (!strokeId || !roomId) return
    try {
      const stroke = await Stroke.findOne({ strokeId, deleted: false })
      if (!stroke) {
        // Stroke already erased by someone else
        socket.emit('undo:rejected', { strokeId })
        return
      }
      await Stroke.updateOne({ strokeId }, { $set: { deleted: true } })
      await Room.updateOne({ roomId }, { $addToSet: { deletedStrokeIds: strokeId } })
      io.to(roomId).emit('draw:erase', { strokeIds: [strokeId] })
    } catch (err) {
      logger.error('undo:action error:', err.message)
    }
  })
}
