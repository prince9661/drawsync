/**
 * Seed script — creates a test user and test room.
 * Run: node --env-file=.env scripts/seed.js
 */
import mongoose from 'mongoose'
import User from '../src/models/User.js'
import Room from '../src/models/Room.js'
import { generateRoomId } from '../src/utils/generateRoomId.js'

const MONGO_URI = process.env.MONGO_URI
if (!MONGO_URI) { console.error('MONGO_URI not set'); process.exit(1) }

await mongoose.connect(MONGO_URI)
console.log('✅ Connected to MongoDB')

// Clean up previous seed data
await User.deleteMany({ email: /^seed-/ })
await Room.deleteMany({ name: /^Seed/ })

const alice = await User.create({ username: 'Alice', email: 'seed-alice@drawsync.dev', passwordHash: 'password123' })
const bob   = await User.create({ username: 'Bob',   email: 'seed-bob@drawsync.dev',   passwordHash: 'password123' })

const room = await Room.create({
  roomId: generateRoomId(),
  name: 'Seed Room',
  owner: alice._id,
  members: [alice._id, bob._id],
})

console.log('✅ Created users: alice (seed-alice@drawsync.dev) and bob (seed-bob@drawsync.dev)')
console.log('✅ Created room:', room.name, '→ code:', room.roomId)
console.log('   Login: seed-alice@drawsync.dev / password123')

await mongoose.disconnect()
