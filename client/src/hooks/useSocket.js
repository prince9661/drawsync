import { useEffect, useRef } from 'react'
import { getSocket } from '../socket/socket.js'
import { CANVAS, DRAW, ROOM, USER, CURSOR, UNDO, CONFLICT } from '../socket/events.js'

/**
 * Subscribes to socket events for a given room.
 * All callbacks are kept in a ref so they don't cause re-subscription on render.
 */
export function useSocket(roomId, callbacks) {
  const cbRef = useRef(callbacks)
  cbRef.current = callbacks

  useEffect(() => {
    const socket = getSocket()
    if (!socket || !roomId) return

    // Join room
    socket.emit(ROOM.JOIN, roomId)

    const on = (event, handler) => socket.on(event, (...args) => handler(...args))

    on(CANVAS.INIT,       (d) => cbRef.current.onInit?.(d.strokes))
    on(DRAW.STROKE,       (s) => cbRef.current.onStroke?.(s))
    on(CONFLICT.RESOLVED, (d) => cbRef.current.onConflictResolved?.(d.resolvedStrokes))
    on(CANVAS.CLEAR,      ()  => cbRef.current.onClear?.())
    on(ROOM.USERS,        (u) => cbRef.current.onUsers?.(u))
    on(USER.JOINED,       (u) => cbRef.current.onUserJoined?.(u))
    on(USER.LEFT,         (u) => cbRef.current.onUserLeft?.(u))
    on(CURSOR.MOVE,       (c) => cbRef.current.onCursorMove?.(c))
    on(CURSOR.REMOVE,     (c) => cbRef.current.onCursorRemove?.(c))
    on(UNDO.REJECTED,     (d) => cbRef.current.onUndoRejected?.(d))

    return () => {
      socket.emit(ROOM.LEAVE, roomId)
      socket.off(CANVAS.INIT)
      socket.off(DRAW.STROKE)
      socket.off(CONFLICT.RESOLVED)
      socket.off(CANVAS.CLEAR)
      socket.off(ROOM.USERS)
      socket.off(USER.JOINED)
      socket.off(USER.LEFT)
      socket.off(CURSOR.MOVE)
      socket.off(CURSOR.REMOVE)
      socket.off(UNDO.REJECTED)
    }
  }, [roomId])
}
