import Stroke from '../models/Stroke.js'
import logger from './logger.js'

/**
 * StrokeBuffer — batches stroke upserts into MongoDB every 500ms per room.
 *
 * Key design decisions:
 *  - Deduplicates by strokeId: if the same stroke arrives multiple times
 *    (e.g. original draw + move update), only the latest wins.
 *  - Uses bulkWrite with upsert:true so both new strokes AND updates
 *    to existing strokes (move/resize) work without duplicate-key errors.
 */
class StrokeBuffer {
  constructor() {
    // Map<roomId, Map<strokeId, stroke>>  — deduplicates in memory
    this._pending = new Map()
    // Map<roomId, NodeJS.Timeout>
    this._timers = new Map()
  }

  /** Queue a stroke for buffered upsert */
  add(stroke) {
    const { roomId, strokeId } = stroke
    if (!this._pending.has(roomId)) this._pending.set(roomId, new Map())
    // Later arrival overwrites earlier — only latest state is persisted
    this._pending.get(roomId).set(strokeId, stroke)

    // Schedule a flush if not already scheduled
    if (!this._timers.has(roomId)) {
      const timer = setTimeout(() => this._flush(roomId), 500)
      this._timers.set(roomId, timer)
    }
  }

  /** Force-flush all pending rooms (e.g. on graceful shutdown) */
  async flushAll() {
    const rooms = Array.from(this._pending.keys())
    await Promise.all(rooms.map((r) => this._flush(r)))
  }

  async _flush(roomId) {
    this._timers.delete(roomId)
    const strokeMap = this._pending.get(roomId)
    this._pending.delete(roomId)
    if (!strokeMap || strokeMap.size === 0) return

    const strokes = Array.from(strokeMap.values())

    try {
      // bulkWrite upsert: insert if new, replace if already exists
      const ops = strokes.map((s) => ({
        replaceOne: {
          filter: { strokeId: s.strokeId },
          replacement: s,
          upsert: true,
        },
      }))
      await Stroke.bulkWrite(ops, { ordered: false })
      logger.debug(`StrokeBuffer: flushed ${strokes.length} strokes for room ${roomId}`)
    } catch (err) {
      logger.error(`StrokeBuffer: flush error for room ${roomId}:`, err.message)
    }
  }
}

// Singleton
export const strokeBuffer = new StrokeBuffer()
