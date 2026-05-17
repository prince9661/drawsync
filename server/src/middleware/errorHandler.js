import { ApiError } from '../utils/apiResponse.js'
import logger from '../utils/logger.js'

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (!(err instanceof ApiError)) {
    logger.error(err.message, err.stack)
    err = new ApiError(500, 'Internal Server Error')
  }
  res.status(err.statusCode).json({
    success: false,
    message: err.message,
    errors: err.errors,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  })
}
