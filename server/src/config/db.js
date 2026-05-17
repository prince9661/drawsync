import mongoose from 'mongoose'
import logger from '../utils/logger.js'

const MAX_RETRIES = 5
const RETRY_DELAY_MS = 3000

async function connectWithRetry(uri, attempt = 1) {
  try {
    const conn = await mongoose.connect(uri)
    logger.info(`MongoDB connected → ${conn.connection.host}`)
  } catch (err) {
    if (attempt >= MAX_RETRIES) {
      logger.error(`MongoDB: failed after ${MAX_RETRIES} attempts. Exiting.`)
      process.exit(1)
    }
    logger.warn(`MongoDB: attempt ${attempt} failed. Retrying in ${RETRY_DELAY_MS}ms…`)
    await new Promise((r) => setTimeout(r, RETRY_DELAY_MS))
    return connectWithRetry(uri, attempt + 1)
  }
}

export async function connectDB() {
  await connectWithRetry(process.env.MONGO_URI)
}

/** Graceful shutdown — close DB connection cleanly */
export async function disconnectDB() {
  await mongoose.connection.close()
  logger.info('MongoDB connection closed.')
}
