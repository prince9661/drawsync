import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/useAuthStore.js'
import { useRoomStore } from '../store/useRoomStore.js'
import RoomCard from '../components/Dashboard/RoomCard.jsx'
import CreateRoomModal from '../components/Dashboard/CreateRoomModal.jsx'

const btnPrimary = 'px-4 py-2 rounded-[9px] text-sm font-semibold cursor-pointer border-none bg-gradient-to-br from-indigo-500 to-violet-500 text-white flex items-center gap-1.5 transition-[filter] hover:brightness-110'
const btnGhost  = 'px-4 py-2 rounded-[9px] text-sm font-semibold cursor-pointer bg-white/[.06] border border-white/10 text-white/70 flex items-center gap-1.5 transition-all hover:bg-white/[.12] hover:text-white'

export default function DashboardPage() {
  const navigate  = useNavigate()
  const { user, logout } = useAuthStore()
  const { rooms, fetchRooms, joinRoom } = useRoomStore()
  const [showModal, setShowModal] = useState(false)
  const [joinCode,  setJoinCode]  = useState('')
  const [joinErr,   setJoinErr]   = useState('')

  useEffect(() => { fetchRooms() }, [fetchRooms])

  const handleJoin = async (e) => {
    e.preventDefault()
    if (!joinCode.trim()) return
    try {
      const room = await joinRoom(joinCode.trim().toUpperCase())
      navigate(`/room/${room.roomId}`)
    } catch (err) {
      setJoinErr(err.response?.data?.message || 'Room not found')
    }
  }

  return (
    <div className="min-h-screen bg-[#0f0f13] flex flex-col">
      {/* ── Nav ─────────────────────────────── */}
      <nav className="h-[60px] bg-[#16161e] border-b border-white/[.07] flex items-center justify-between px-6 sticky top-0 z-50">
        <div className="flex items-center gap-2 text-xl font-bold">
          <span className="gradient-text">⬡</span>
          <span>DrawSync</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div
              className="w-[30px] h-[30px] rounded-full flex items-center justify-center text-xs font-bold text-white"
              style={{ background: user?.avatarColor }}
            >
              {user?.username?.[0]?.toUpperCase()}
            </div>
            <span className="text-sm">{user?.username}</span>
          </div>
          <button
            id="logout-btn"
            className="px-3.5 py-1 rounded-[7px] text-[.8rem] font-semibold bg-white/[.06] border border-white/10 text-white/60 cursor-pointer transition-all hover:bg-white/[.12] hover:text-white"
            onClick={logout}
          >
            Sign out
          </button>
        </div>
      </nav>

      {/* ── Main ─────────────────────────────── */}
      <main className="flex-1 px-6 py-10 flex flex-col gap-7 max-w-[1200px] mx-auto w-full">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-[1.8rem] font-extrabold">Your Rooms</h1>
            <p className="text-[.85rem] text-white/40 mt-0.5">Create or join a collaborative whiteboard</p>
          </div>
          <div className="flex gap-3 flex-wrap">
            {/* Join by code */}
            <form onSubmit={handleJoin} className="flex items-center gap-2 flex-wrap relative">
              <input
                id="join-code-input"
                className="bg-white/[.06] border border-white/10 rounded-[9px] text-white px-3.5 py-2 text-[.85rem] font-mono tracking-widest outline-none w-[140px] transition-colors focus:border-indigo-500/50 placeholder:text-white/30"
                placeholder="Room code"
                value={joinCode}
                onChange={(e) => { setJoinErr(''); setJoinCode(e.target.value) }}
                maxLength={6}
              />
              {joinErr && <span className="absolute top-full left-0 text-[.72rem] text-red-400 mt-0.5">{joinErr}</span>}
              <button id="join-submit" type="submit" className={btnGhost}>Join</button>
            </form>
            <button id="create-room-btn" className={btnPrimary} onClick={() => setShowModal(true)}>+ New room</button>
          </div>
        </div>

        {rooms.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 py-16 text-center text-white/50">
            <div className="text-5xl">🎨</div>
            <h2 className="text-[1.4rem] text-white/80">No rooms yet</h2>
            <p className="text-[.9rem]">Create your first room to start drawing</p>
            <button className={btnPrimary} onClick={() => setShowModal(true)}>+ Create room</button>
          </div>
        ) : (
          <div className="grid gap-5" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))' }}>
            {rooms.map((r) => <RoomCard key={r.roomId} room={r} />)}
          </div>
        )}
      </main>

      {showModal && <CreateRoomModal onClose={() => setShowModal(false)} />}
    </div>
  )
}
