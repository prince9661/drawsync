import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/useAuthStore.js'
import { useRoomStore } from '../store/useRoomStore.js'
import { useSocket } from '../hooks/useSocket.js'
import Canvas from '../components/Canvas/Canvas.jsx'
import Toolbar from '../components/Toolbar/Toolbar.jsx'
import Sidebar from '../components/Sidebar/Sidebar.jsx'
import RoomTopbar from '../components/Room/RoomTopbar.jsx'
import { exportToPng } from '../utils/exportUtils.js'

export default function RoomPage() {
  const { roomId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const { currentRoom, setCurrentRoom, members, setMembers, savingState, joinRoom } = useRoomStore()

  // ── Controls hoisted from Canvas via onReady ──────────────────────────────
  // Functions → ref (never cause re-renders of this page or its children).
  // Display values (scale, canUndo, canRedo) → state (only these change rarely).
  const canvasFns = useRef({
    zoomIn: () => { },
    zoomOut: () => { },
    resetZoom: () => { },
    handleUndo: () => { },
    handleRedo: () => { },
    clearCanvas: () => { },
  })
  const [displayCtrl, setDisplayCtrl] = useState({ scale: 1, canUndo: false, canRedo: false })

  // Stable wrappers — empty deps, read from ref.
  // Child components (Toolbar, RoomTopbar) never receive new function props.
  const onZoomIn = useCallback(() => canvasFns.current.zoomIn(), [])
  const onZoomOut = useCallback(() => canvasFns.current.zoomOut(), [])
  const onResetZoom = useCallback(() => canvasFns.current.resetZoom(), [])
  const onUndo = useCallback(() => canvasFns.current.handleUndo(), [])
  const onRedo = useCallback(() => canvasFns.current.handleRedo(), [])
  const onClear = useCallback(() => canvasFns.current.clearCanvas(), [])

  // handleReady: called by Canvas when controls change.
  // Functions → stored in ref (no re-render).
  // Display values → update state (minimal re-render only when they differ).
  const handleReady = useCallback((ctrl) => {
    // Store any function-bearing update into the ref silently
    const fnKeys = ['zoomIn', 'zoomOut', 'resetZoom', 'handleUndo', 'handleRedo', 'clearCanvas']
    const hasFns = fnKeys.some(k => k in ctrl)
    if (hasFns) Object.assign(canvasFns.current, ctrl)

    // Only update display state when display-relevant keys arrive
    if ('scale' in ctrl || 'canUndo' in ctrl || 'canRedo' in ctrl) {
      setDisplayCtrl(prev => ({
        scale: ctrl.scale ?? prev.scale,
        canUndo: ctrl.canUndo ?? prev.canUndo,
        canRedo: ctrl.canRedo ?? prev.canRedo,
      }))
    }
  }, [])

  // Load room on mount
  useEffect(() => {
    if (!roomId) return
    joinRoom(roomId).catch(() => navigate('/dashboard'))
  }, [roomId, joinRoom, navigate])

  // Sync members via socket
  useSocket(roomId, {
    onUsers: (u) => setMembers(u),
    onUserJoined: () => { },
    onUserLeft: () => { },
  })

  const handleExport = useCallback(() => {
    const canvas = document.getElementById('drawing-canvas')
    if (canvas) exportToPng(canvas)
  }, [])

  if (!user) { navigate('/login'); return null }

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#0f0f13' }}>
      <RoomTopbar
        room={currentRoom}
        members={members}
        savingState={savingState}
        scale={displayCtrl.scale}
        onZoomIn={onZoomIn}
        onZoomOut={onZoomOut}
        onResetZoom={onResetZoom}
      />
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        <Toolbar
          onUndo={onUndo}
          onRedo={onRedo}
          onClear={onClear}
          onExport={handleExport}
          canUndo={displayCtrl.canUndo}
          canRedo={displayCtrl.canRedo}
        />
        {/* Canvas owns zoom/pan/history — exposes controls via onReady */}
        <Canvas roomId={roomId} onReady={handleReady} />
        <Sidebar members={members} currentUserId={String(user._id)} />
      </div>
    </div>
  )
}
