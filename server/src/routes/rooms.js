import { Router } from 'express'
import Room from '../models/Room.js'
import Stroke from '../models/Stroke.js'
import { generateRoomId } from '../utils/generateRoomId.js'
import { ApiResponse, ApiError } from '../utils/ApiResponse.js'
import { verifyJWT } from '../middleware/authMiddleware.js'

const router = Router()
router.use(verifyJWT)

const safe = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

// POST /api/rooms — create
router.post('/', safe(async (req, res) => {
  const { name } = req.body
  if (!name?.trim()) throw new ApiError(400, 'Room name required')
  const room = await Room.create({ roomId: generateRoomId(), name: name.trim(), owner: req.user._id })
  await room.populate('owner', 'username avatarColor')
  res.status(201).json(new ApiResponse(201, room, 'Room created'))
}))

// GET /api/rooms — list rooms user belongs to
router.get('/', safe(async (req, res) => {
  const rooms = await Room.find({ members: req.user._id })
    .populate('owner', 'username avatarColor')
    .sort({ updatedAt: -1 })
  res.json(new ApiResponse(200, rooms))
}))

// GET /api/rooms/:roomId — get one room (join if not member)
router.get('/:roomId', safe(async (req, res) => {
  const room = await Room.findOne({ roomId: req.params.roomId })
    .populate('owner', 'username avatarColor')
    .populate('members', 'username avatarColor')
  if (!room) throw new ApiError(404, 'Room not found')

  // Auto-join if not already a member
  if (!room.members.map((m) => String(m._id)).includes(String(req.user._id))) {
    room.members.push(req.user._id)
    await room.save()
    await room.populate('members', 'username avatarColor')
  }
  res.json(new ApiResponse(200, room))
}))

// PATCH /api/rooms/:roomId — rename (owner only)
router.patch('/:roomId', safe(async (req, res) => {
  const room = await Room.findOne({ roomId: req.params.roomId })
  if (!room) throw new ApiError(404, 'Room not found')
  if (String(room.owner) !== String(req.user._id)) throw new ApiError(403, 'Owner only')
  if (req.body.name) room.name = req.body.name.trim()
  await room.save()
  res.json(new ApiResponse(200, room, 'Room updated'))
}))

// DELETE /api/rooms/:roomId — delete room + strokes (owner only)
router.delete('/:roomId', safe(async (req, res) => {
  const room = await Room.findOne({ roomId: req.params.roomId })
  if (!room) throw new ApiError(404, 'Room not found')
  if (String(room.owner) !== String(req.user._id)) throw new ApiError(403, 'Owner only')
  await Room.deleteOne({ roomId: req.params.roomId })
  await Stroke.deleteMany({ roomId: req.params.roomId })
  res.json(new ApiResponse(200, {}, 'Room deleted'))
}))

export default router
