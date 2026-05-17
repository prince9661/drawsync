export default function Sidebar({ members, currentUserId }) {
  return (
    <aside className="sidebar">
      <div className="sb-header">
        <span className="sb-title">Online</span>
        <span className="sb-count">{members.length}</span>
      </div>
      <div className="sb-list">
        {members.map((m) => (
          <div key={m.socketId} className="sb-member">
            <div className="sb-avatar" style={{ background: m.avatarColor }}>
              {m.username?.[0]?.toUpperCase()}
            </div>
            <div className="sb-info">
              <span className="sb-name">
                {m.username}
                {m.userId === currentUserId && <span className="sb-you"> (you)</span>}
              </span>
              <span className="sb-status"><span className="sb-dot" /> Active</span>
            </div>
          </div>
        ))}
      </div>
      <style>{`
        .sidebar {
          width: 200px; background: #16161e;
          border-left: 1px solid rgba(255,255,255,0.07);
          display: flex; flex-direction: column;
          flex-shrink: 0; overflow-y: auto;
        }
        .sb-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 1rem; border-bottom: 1px solid rgba(255,255,255,0.07);
        }
        .sb-title { font-size: .7rem; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: rgba(255,255,255,.4); }
        .sb-count {
          background: rgba(99,102,241,.2); color: #818cf8;
          border: 1px solid rgba(99,102,241,.3);
          border-radius: 99px; font-size: .65rem; font-weight: 700;
          padding: 1px 7px;
        }
        .sb-list { display: flex; flex-direction: column; padding: .5rem 0; }
        .sb-member {
          display: flex; align-items: center; gap: .6rem;
          padding: .4rem 1rem; transition: background 120ms;
        }
        .sb-member:hover { background: rgba(255,255,255,.04); }
        .sb-avatar {
          width: 30px; height: 30px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          font-size: .75rem; font-weight: 700; color: #fff; flex-shrink: 0;
        }
        .sb-info { display: flex; flex-direction: column; overflow: hidden; }
        .sb-name { font-size: .8rem; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .sb-you { color: rgba(255,255,255,.4); font-weight: 400; }
        .sb-status { display: flex; align-items: center; gap: 4px; font-size: .65rem; color: #22c55e; }
        .sb-dot { width: 5px; height: 5px; border-radius: 50%; background: #22c55e; animation: pulse 2s infinite; }
        @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: .4; } }
      `}</style>
    </aside>
  )
}
