import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#0f0f13', gap: '1rem', textAlign: 'center', padding: '2rem' }}>
      <div style={{ fontSize: '4rem' }}>🎨</div>
      <h1 style={{ fontSize: '5rem', fontWeight: 800, background: 'linear-gradient(135deg,#6366f1,#a855f7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>404</h1>
      <p style={{ color: 'rgba(255,255,255,.5)', fontSize: '1.1rem' }}>This canvas doesn't exist.</p>
      <Link to="/" style={{ padding: '.7rem 1.5rem', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', color: '#fff', borderRadius: '10px', fontWeight: 600, textDecoration: 'none' }}>← Home</Link>
    </div>
  )
}
