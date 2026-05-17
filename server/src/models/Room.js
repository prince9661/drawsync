import mongoose from 'mongoose'

const roomSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isPublic: { type: Boolean, default: false },
    // Set of stroke _id strings that have been erased — persisted for OT idempotency
    deletedStrokeIds: { type: [String], default: [] },
  },
  { timestamps: true }
)

// Ensure owner is always in members — no async needed, use sync style without next()
roomSchema.pre('save', function () {
  const ownerStr = String(this.owner)
  if (!this.members.map(String).includes(ownerStr)) {
    this.members.push(this.owner)
  }
})

const Room = mongoose.model('Room', roomSchema)
export default Room
