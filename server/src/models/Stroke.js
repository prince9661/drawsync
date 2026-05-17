import mongoose from 'mongoose'

const pointSchema = new mongoose.Schema({ x: Number, y: Number }, { _id: false })

const strokeSchema = new mongoose.Schema(
  {
    // Unique client-generated ID (used for OT referencing)
    strokeId: { type: String, required: true, unique: true, index: true },
    roomId:   { type: String, required: true, index: true },
    userId:   { type: String, required: true },

    // Drawing data
    type:     { type: String, enum: ['pen','eraser','rect','circle','line','arrow','text','sticky'], default: 'pen' },
    points:   [pointSchema],   // pen: many points; shapes: [start, end]; text: [position]
    color:    { type: String, default: '#ffffff' },
    size:     { type: Number, default: 4 },
    opacity:  { type: Number, default: 1, min: 0, max: 1 },
    text:     { type: String, default: '' },  // for text / sticky

    // OT — vector clock snapshot at time of creation
    // Stored as plain object { userId: sequenceNumber }
    vectorClock: { type: Map, of: Number, default: {} },

    // Soft-delete flag (set by OT erase instead of removing doc)
    deleted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
)

const Stroke = mongoose.model('Stroke', strokeSchema)
export default Stroke
