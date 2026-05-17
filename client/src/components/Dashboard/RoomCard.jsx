import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useRoomStore } from '../../store/useRoomStore.js'
import { useAuthStore } from '../../store/useAuthStore.js'

export default function RoomCard({ room }) {
  const navigate  = useNavigate()
  const { deleteRoom } = useRoomStore()
  const { user }  = useAuthStore()
  const [copied, setCopied] = useState(false)
  const isOwner = String(room.owner?._id || room.owner) === String(user?._id)

  const copy = (e) => {
    e.stopPropagation()
    navigator.clipboard.writeText(`${window.location.origin}/room/${room.roomId}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDelete = async (e) => {
    e.stopPropagation()
    if (!window.confirm(`Delete "${room.name}"? This cannot be undone.`)) return
    await deleteRoom(room.roomId)
  }

  return (
    <div
      id={`room-card-${room.roomId}`}
      onClick={() => navigate(`/room/${room.roomId}`)}
      className="bg-[#16161e] border border-white/[.07] rounded-[14px] p-5 cursor-pointer flex flex-col gap-3 transition-all duration-150 hover:border-indigo-500/40 hover:-translate-y-0.5"
    >
      {/* live indicator */}
      <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_6px_#22c55e]" />

      <div className="flex items-center gap-2">
        <h3 className="text-base font-semibold flex-1 overflow-hidden text-ellipsis whitespace-nowrap">{room.name}</h3>
        {isOwner && (
          <span className="text-[.65rem] font-bold bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded-full px-2 py-px">
            Owner
          </span>
        )}
      </div>

      <div className="flex justify-between text-[.75rem] text-white/40">
        <span>{room.members?.length ?? 1} member{room.members?.length !== 1 ? 's' : ''}</span>
        <span>{new Date(room.updatedAt).toLocaleDateString()}</span>
      </div>

      <div className="font-mono tracking-widest text-[.85rem] text-indigo-400 bg-indigo-500/10 rounded-md px-2 py-1 text-center">
        {room.roomId}
      </div>

      <div className="flex gap-1.5">
        <button
          id={`open-${room.roomId}`}
          className="flex-1 px-3 py-1.5 rounded-[7px] text-[.78rem] font-semibold cursor-pointer border border-indigo-500/40 bg-indigo-500/20 text-indigo-400 transition-all hover:bg-indigo-500/35 hover:text-white"
          onClick={(e) => { e.stopPropagation(); navigate(`/room/${room.roomId}`) }}
        >
          Open →
        </button>
        <button
          id={`copy-${room.roomId}`}
          className="px-3 py-1.5 rounded-[7px] text-[.78rem] font-semibold cursor-pointer border border-white/10 bg-white/[.06] text-white/60 transition-all hover:bg-white/[.12] hover:text-white"
          onClick={copy}
        >
          {copied ? '✓' : '⎘'}
        </button>
        {isOwner && (
          <button
            id={`del-${room.roomId}`}
            className="px-3 py-1.5 rounded-[7px] text-[.78rem] font-semibold cursor-pointer border border-rose-500/20 bg-rose-500/10 text-red-400 transition-all hover:bg-rose-500/20"
            onClick={handleDelete}
          >
            🗑
          </button>
        )}
      </div>
    </div>
  )
}
