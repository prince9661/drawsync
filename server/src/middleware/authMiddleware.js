import jwt from 'jsonwebtoken'
import { ApiError } from '../utils/ApiResponse.js'
import User from '../models/User.js'

/** Express middleware — verifies Bearer JWT */
export const verifyJWT = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1]
    if (!token) throw new ApiError(401, 'No token provided')
    const { _id } = jwt.verify(token, process.env.JWT_SECRET)
    const user = await User.findById(_id).select('-passwordHash')
    if (!user) throw new ApiError(401, 'User not found')
    req.user = user
    next()
  } catch (err) {
    next(err instanceof ApiError ? err : new ApiError(401, 'Invalid token'))
  }
}

/** Socket.io middleware — verifies JWT from handshake.auth.token */
export const socketAuth = async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token
    if (!token) return next(new Error('Unauthorized'))
    const { _id } = jwt.verify(token, process.env.JWT_SECRET)
    const user = await User.findById(_id).select('-passwordHash')
    if (!user) return next(new Error('Unauthorized'))
    socket.user = user
    next()
  } catch {
    next(new Error('Unauthorized'))
  }
}
