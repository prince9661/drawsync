import Stroke from '../models/Stroke.js'
import Room from '../models/Room.js'
import logger from '../utils/logger.js'

// In-memory: Map<roomId, Map<socketId, userInfo>>
const roomUsers = new Map()

export function roomHandler(io, socket) {
  const { user } = socket

  socket.on('room:join', async (roomId) => {
    socket.join(roomId)
    if (!roomUsers.has(roomId)) roomUsers.set(roomId, new Map())
    roomUsers.get(roomId).set(socket.id, {
      userId: String(user._id), username: user.username,
      avatarColor: user.avatarColor, socketId: socket.id,
    })

    // Replay non-deleted strokes to the joining client
    try {
      const strokes = await Stroke.find({ roomId, deleted: false }).sort({ createdAt: 1 }).lean()
      socket.emit('canvas:init', { strokes })
    } catch (err) {
      logger.error('canvas:init error:', err.message)
    }

    // Notify room of updated user list
    const users = Array.from(roomUsers.get(roomId).values())
    io.to(roomId).emit('room:users', users)
    socket.to(roomId).emit('user:joined', {
      userId: String(user._id), username: user.username, avatarColor: user.avatarColor,
    })

    logger.info(`${user.username} joined room ${roomId}`)
  })

  socket.on('room:leave', (roomId) => leaveRoom(io, socket, roomId))

  socket.on('disconnect', () => {
    for (const [roomId, users] of roomUsers.entries()) {
      if (users.has(socket.id)) leaveRoom(io, socket, roomId)
    }
  })
}

function leaveRoom(io, socket, roomId) {
  socket.leave(roomId)
  const users = roomUsers.get(roomId)
  if (!users) return
  users.delete(socket.id)
  if (users.size === 0) roomUsers.delete(roomId)
  else io.to(roomId).emit('room:users', Array.from(users.values()))
  socket.to(roomId).emit('user:left', { userId: String(socket.user?._id), socketId: socket.id })
}
