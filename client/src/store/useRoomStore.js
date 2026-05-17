import { create } from 'zustand'
import { API } from './useAuthStore.js'

export const useRoomStore = create((set, get) => ({
  rooms: [],
  currentRoom: null,
  members: [],
  savingState: 'saved', // 'saving' | 'saved'
  isLoading: false,
  error: null,

  fetchRooms: async () => {
    set({ isLoading: true })
    try {
      const { data } = await API.get('/rooms')
      set({ rooms: data.data, isLoading: false })
    } catch {
      set({ isLoading: false })
    }
  },

  createRoom: async (name) => {
    const { data } = await API.post('/rooms', { name })
    const room = data.data
    set((s) => ({ rooms: [room, ...s.rooms] }))
    return room
  },

  joinRoom: async (roomId) => {
    const { data } = await API.get(`/rooms/${roomId}`)
    const room = data.data
    set((s) => {
      const exists = s.rooms.find((r) => r.roomId === room.roomId)
      return { rooms: exists ? s.rooms : [room, ...s.rooms], currentRoom: room }
    })
    return room
  },

  deleteRoom: async (roomId) => {
    await API.delete(`/rooms/${roomId}`)
    set((s) => ({ rooms: s.rooms.filter((r) => r.roomId !== roomId) }))
  },

  renameRoom: async (roomId, name) => {
    const { data } = await API.patch(`/rooms/${roomId}`, { name })
    set((s) => ({ rooms: s.rooms.map((r) => r.roomId === roomId ? data.data : r), currentRoom: data.data }))
  },

  setCurrentRoom: (room) => set({ currentRoom: room }),
  setMembers: (members) => set({ members }),
  setSavingState: (savingState) => set({ savingState }),
}))
