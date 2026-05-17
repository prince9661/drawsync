import logger from './logger.js'

const REQUIRED = ['PORT', 'MONGO_URI', 'JWT_SECRET', 'CORS_ORIGIN']

export function validateEnv() {
  const missing = REQUIRED.filter((k) => !process.env[k])
  if (missing.length) {
    logger.error(`Missing required env vars: ${missing.join(', ')}`)
    process.exit(1)
  }
  logger.info('Environment variables validated ✓')
}
