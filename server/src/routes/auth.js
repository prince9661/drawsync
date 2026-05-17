import { Router } from 'express'
import User from '../models/User.js'
import { generateToken } from '../utils/generateToken.js'
import { ApiResponse, ApiError } from '../utils/ApiResponse.js'
import { verifyJWT } from '../middleware/authMiddleware.js'

const router = Router()

const safe = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

// POST /api/auth/register
router.post('/register', safe(async (req, res) => {
  const { username, email, password } = req.body
  if (!username || !email || !password) throw new ApiError(400, 'All fields required')
  if (password.length < 6) throw new ApiError(400, 'Password must be ≥ 6 chars')

  const exists = await User.findOne({ $or: [{ email }, { username }] })
  if (exists) throw new ApiError(409, 'Email or username already taken')

  const user = await User.create({ username, email, passwordHash: password })
  const token = generateToken({ _id: user._id, email: user.email })

  res.status(201).json(new ApiResponse(201, {
    token,
    user: { _id: user._id, username: user.username, email: user.email, avatarColor: user.avatarColor },
  }, 'Registered successfully'))
}))

// POST /api/auth/login
router.post('/login', safe(async (req, res) => {
  const { email, password } = req.body
  if (!email || !password) throw new ApiError(400, 'Email and password required')

  const user = await User.findOne({ email })
  if (!user || !(await user.comparePassword(password))) throw new ApiError(401, 'Invalid credentials')

  const token = generateToken({ _id: user._id, email: user.email })
  res.json(new ApiResponse(200, {
    token,
    user: { _id: user._id, username: user.username, email: user.email, avatarColor: user.avatarColor },
  }, 'Login successful'))
}))

// GET /api/auth/me
router.get('/me', verifyJWT, (req, res) => {
  res.json(new ApiResponse(200, req.user, 'Current user'))
})

export default router
