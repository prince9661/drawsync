import { create } from 'zustand'
import axios from 'axios'
import { connectSocket, disconnectSocket, resetClock } from '../socket/socket.js'

const isProd = import.meta.env.PROD
const API = axios.create({ baseURL: `${import.meta.env.VITE_SERVER_URL || (isProd ? window.location.origin : 'http://localhost:5000')}/api` })

// Store token in memory but initialize from localStorage
let _token = localStorage.getItem('drawsync_token') || null

// Reconnect socket if token exists on load
if (_token) {
  // connectSocket needs to happen after store is created or in a component, 
  // but doing it here is fine since socket.js imports are already resolved
  connectSocket(_token)
}

API.interceptors.request.use((cfg) => {
  if (_token) cfg.headers.Authorization = `Bearer ${_token}`
  return cfg
})

export { API }

export const useAuthStore = create((set) => ({
  user: JSON.parse(localStorage.getItem('drawsync_user') || 'null'),
  isLoading: false,
  error: null,

  login: async ({ email, password }) => {
    set({ isLoading: true, error: null })
    try {
      const { data } = await API.post('/auth/login', { email, password })
      _token = data.data.token
      localStorage.setItem('drawsync_token', _token)
      localStorage.setItem('drawsync_user', JSON.stringify(data.data.user))
      connectSocket(_token)
      set({ user: data.data.user, isLoading: false })
      return { success: true }
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed'
      set({ error: msg, isLoading: false })
      return { success: false, message: msg }
    }
  },

  register: async ({ username, email, password }) => {
    set({ isLoading: true, error: null })
    try {
      const { data } = await API.post('/auth/register', { username, email, password })
      _token = data.data.token
      localStorage.setItem('drawsync_token', _token)
      localStorage.setItem('drawsync_user', JSON.stringify(data.data.user))
      connectSocket(_token)
      set({ user: data.data.user, isLoading: false })
      return { success: true }
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed'
      set({ error: msg, isLoading: false })
      return { success: false, message: msg }
    }
  },

  logout: () => {
    _token = null
    localStorage.removeItem('drawsync_token')
    localStorage.removeItem('drawsync_user')
    disconnectSocket()
    resetClock()
    set({ user: null, error: null })
  },

  clearError: () => set({ error: null }),
}))
