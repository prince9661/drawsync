import { io } from 'socket.io-client'

const isProd = import.meta.env.PROD
const URL = import.meta.env.VITE_SERVER_URL || (isProd ? window.location.origin : 'http://localhost:5000')

let socket = null

/**
 * Vector clock — tracks causal ordering of operations.
 * Key = userId, Value = sequence number.
 * Increment MY counter on each outgoing operation.
 */
let vectorClock = {}

export const getVectorClock = () => ({ ...vectorClock })

export const incrementClock = (userId) => {
  vectorClock[userId] = (vectorClock[userId] || 0) + 1
  return { ...vectorClock }
}

export const mergeClock = (remote) => {
  for (const [k, v] of Object.entries(remote || {})) {
    vectorClock[k] = Math.max(vectorClock[k] || 0, v)
  }
}

export const resetClock = () => { vectorClock = {} }

export const connectSocket = (token) => {
  if (socket?.connected) return socket
  socket = io(URL, {
    auth: { token },
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  })
  return socket
}

export const disconnectSocket = () => {
  socket?.disconnect()
  socket = null
  resetClock()
}

export const getSocket = () => socket
