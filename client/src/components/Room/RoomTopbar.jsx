import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useRoomStore } from '../../store/useRoomStore.js'

const iconBtn = 'w-[30px] h-[30px] bg-white/[.06] border border-white/[.08] rounded-md text-white/70 cursor-pointer text-base flex items-center justify-center transition-all hover:bg-white/[.12] hover:text-white'

export default function RoomTopbar({ room, members, savingState, onZoomIn, onZoomOut, onResetZoom, scale }) {
  const navigate = useNavigate()
  const { renameRoom } = useRoomStore()
  const [copied, setCopied] = useState(false)
  const [renaming, setRenaming] = useState(false)
  const [nameVal, setNameVal] = useState(room?.name || '')

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const submitRename = async (e) => {
    e?.preventDefault()
    if (nameVal.trim()) await renameRoom(room.roomId, nameVal.trim())
    setRenaming(false)
  }

  return (
    <div className="h-[52px] bg-[#16161e] border-b border-white/[.07] flex items-center justify-between px-4 gap-4 flex-shrink-0 z-20">
      {/* Left */}
      <div className="flex items-center gap-2.5">
        <button id="back-btn" className={iconBtn} onClick={() => navigate('/dashboard')} title="Dashboard">←</button>
        <span className="text-[1.3rem] gradient-text">⬡</span>

        {renaming ? (
          <form onSubmit={submitRename}>
            <input
              autoFocus
              value={nameVal}
              onChange={(e) => setNameVal(e.target.value)}
              onBlur={submitRename}
              className="bg-white/[.08] border border-indigo-500/50 rounded-md text-white px-2 py-0.5 text-[.9rem] outline-none"
            />
          </form>
        ) : (
          <span
            className="font-semibold text-[.9rem] cursor-pointer"
            onDoubleClick={() => setRenaming(true)}
            title="Double-click to rename"
          >
            {room?.name}
          </span>
        )}

        <span className={`text-[.7rem] ${savingState === 'saving' ? 'text-amber-400' : 'text-green-400'}`}>
          {savingState === 'saving' ? '⏳ Saving…' : '✓ Saved'}
        </span>
      </div>

      {/* Center zoom */}
      <div className="flex items-center gap-2.5">
        <button className={iconBtn} onClick={onZoomOut} title="Zoom out">−</button>
        <span
          className="text-[.75rem] font-semibold cursor-pointer min-w-[42px] text-center text-white/70 hover:text-white"
          onClick={onResetZoom} title="Reset zoom"
        >
          {Math.round(scale * 100)}%
        </span>
        <button className={iconBtn} onClick={onZoomIn} title="Zoom in">+</button>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2.5">
        {/* Presence avatars */}
        <div className="flex items-center">
          {members.slice(0, 5).map((m, i) => (
            <div
              key={m.socketId}
              className="w-[26px] h-[26px] rounded-full flex items-center justify-center text-[.65rem] font-bold text-white border-2 border-[#16161e] cursor-default"
              style={{ background: m.avatarColor, zIndex: 5 - i, marginLeft: i ? -8 : 0 }}
              title={m.username}
            >
              {m.username?.[0]?.toUpperCase()}
            </div>
          ))}
          {members.length > 5 && (
            <div className="w-[26px] h-[26px] rounded-full flex items-center justify-center text-[.6rem] font-bold text-white/70 bg-white/[.15] border-2 border-[#16161e]" style={{ marginLeft: -8 }}>
              +{members.length - 5}
            </div>
          )}
        </div>

        <button
          id="copy-link-btn"
          className="px-3 py-1 rounded-md text-[.75rem] font-semibold bg-indigo-500/20 border border-indigo-500/40 text-indigo-400 cursor-pointer transition-all hover:bg-indigo-500/35 hover:text-white"
          onClick={copyLink}
        >
          {copied ? '✓ Copied!' : '🔗 Invite'}
        </button>
      </div>
    </div>
  )
}
