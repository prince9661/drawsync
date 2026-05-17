/** Compact stacked avatar presence bar */
export default function PresenceBar({ members }) {
  return (
    <div className="flex items-center">
      {members.slice(0, 6).map((m, i) => (
        <div
          key={m.socketId}
          title={m.username}
          className="w-7 h-7 rounded-full flex items-center justify-center text-[.65rem] font-bold text-white border-2 border-[#16161e] relative cursor-default"
          style={{ background: m.avatarColor, marginLeft: i ? -8 : 0, zIndex: 6 - i }}
        >
          {m.username?.[0]?.toUpperCase()}
        </div>
      ))}
      {members.length > 6 && (
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center text-[.6rem] font-bold text-white/70 bg-white/[.12] border-2 border-[#16161e]"
          style={{ marginLeft: -8 }}
        >
          +{members.length - 6}
        </div>
      )}
    </div>
  )
}
