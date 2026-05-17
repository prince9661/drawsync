/** Renders SVG cursor overlays for all remote users */
export default function Cursors({ cursors, transform }) {
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      {Object.values(cursors).map((c) => {
        // Convert world coords to screen coords
        const sx = c.x * transform.scale + transform.x
        const sy = c.y * transform.scale + transform.y
        return (
          <div
            key={c.socketId}
            style={{
              position: 'absolute',
              left: sx, top: sy,
              transform: 'translate(-2px, -2px)',
              transition: 'left 60ms linear, top 60ms linear',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M3 2L14 9L9 10.2L6.5 15.5L3 2Z" fill={c.avatarColor} stroke="rgba(0,0,0,.5)" strokeWidth="1" />
            </svg>
            <span style={{
              marginLeft: 4,
              background: c.avatarColor,
              color: '#fff',
              fontSize: '0.6rem',
              fontWeight: 700,
              padding: '1px 6px',
              borderRadius: 4,
              whiteSpace: 'nowrap',
            }}>
              {c.username}
            </span>
          </div>
        )
      })}
    </div>
  )
}
