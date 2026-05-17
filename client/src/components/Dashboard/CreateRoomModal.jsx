import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useRoomStore } from '../../store/useRoomStore.js'

export default function CreateRoomModal({ onClose }) {
  const navigate = useNavigate()
  const { createRoom } = useRoomStore()
  const [name,    setName]    = useState('')
  const [loading, setLoading] = useState(false)
  const [err,     setErr]     = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    try {
      const room = await createRoom(name.trim())
      navigate(`/room/${room.roomId}`)
    } catch (e) {
      setErr(e.response?.data?.message || 'Failed to create room')
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-[200]"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-[#1a1a24] border border-white/10 rounded-2xl p-8 w-full max-w-[400px] flex flex-col gap-5">
        <h2 className="text-[1.3rem] font-bold">New Room</h2>

        {err && (
          <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-lg px-3.5 py-2.5 text-[.85rem]">
            ⚠ {err}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            id="room-name-input"
            autoFocus
            className="bg-white/[.06] border border-white/10 rounded-[10px] text-white px-4 py-2.5 text-[.95rem] outline-none transition-colors focus:border-indigo-500/50 placeholder:text-white/30"
            placeholder="Room name…"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            required
          />
          <div className="flex gap-3 justify-end">
            <button
              type="button"
              className="px-5 py-2.5 rounded-[9px] text-sm font-semibold cursor-pointer border border-white/10 bg-white/[.06] text-white/70 transition-all hover:bg-white/[.12]"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              id="create-room-submit"
              type="submit"
              className="px-5 py-2.5 rounded-[9px] text-sm font-semibold cursor-pointer bg-gradient-to-br from-indigo-500 to-violet-500 text-white border-none flex items-center gap-2 transition-[filter] hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading}
            >
              {loading
                ? <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin-fast" />
                : 'Create →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
