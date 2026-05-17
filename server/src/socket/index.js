import { socketAuth } from '../middleware/authMiddleware.js'
import { roomHandler } from './roomHandler.js'
import { drawHandler } from './drawHandler.js'
import { cursorHandler } from './cursorHandler.js'
import logger from '../utils/logger.js'

export function initSocket(io) {
  io.use(socketAuth)

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id} (${socket.user.username})`)

    roomHandler(io, socket)
    drawHandler(io, socket)
    cursorHandler(io, socket)

    socket.on('disconnect', (reason) => {
      logger.info(`Socket disconnected: ${socket.id} — ${reason}`)
    })
  })
}
