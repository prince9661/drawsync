import 'dotenv/config'
import http from 'http'
import { Server } from 'socket.io'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import path from 'path'
import { fileURLToPath } from 'url'

import { validateEnv } from './utils/validateEnv.js'
import { connectDB, disconnectDB } from './config/db.js'
import { strokeBuffer } from './utils/strokeBuffer.js'
import { initSocket } from './socket/index.js'
import authRouter from './routes/auth.js'
import roomsRouter from './routes/rooms.js'
import { errorHandler } from './middleware/errorHandler.js'
import logger from './utils/logger.js'

validateEnv()

const app = express()
app.use(helmet())
app.use(cors({ origin: process.env.CORS_ORIGIN, credentials: true }))
app.use(express.json({ limit: '2mb' }))

app.get('/health', (_, res) => res.json({ status: 'ok' }))
app.use('/api/auth', authRouter)
app.use('/api/rooms', roomsRouter)
app.use(errorHandler)

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../../client/dist')))

  app.use((req, res) => {
    res.sendFile(path.join(__dirname, '../../client/dist/index.html'))
  })
}

const httpServer = http.createServer(app)
const io = new Server(httpServer, {
  cors: { origin: process.env.CORS_ORIGIN, credentials: true },
})

initSocket(io)

const PORT = Number(process.env.PORT) || 5000

connectDB()
  .then(() => {
    httpServer.listen(PORT, () => {
      logger.info(`🚀 Server on port ${PORT}`)
    })
  })
  .catch((err) => {
    console.error('Database connection failed:', err)
    process.exit(1)
  })

// ── Graceful shutdown ────────────────────
const shutdown = async (signal) => {
  logger.info(`${signal} received — shutting down…`)
  await strokeBuffer.flushAll()
  await disconnectDB()
  process.exit(0)
}
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT',  () => shutdown('SIGINT'))

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err)
})

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err)
})