import { Link } from 'react-router-dom'

const features = [
  {
    icon: '✏️',
    title: 'Real-time Drawing',
    desc: 'See every stroke as it happens. No lag, no refresh — pure live collaboration.',
  },
  {
    icon: '👥',
    title: 'Live Cursors',
    desc: "See exactly where your collaborators are with colored live cursor overlays.",
  },
  {
    icon: '🔒',
    title: 'Private Rooms',
    desc: 'Create invite-only rooms with a unique 8-char invite code. Your canvas, your team.',
  },
  {
    icon: '💾',
    title: 'Auto-Saved',
    desc: 'Every stroke is persisted. Re-open a room and the canvas is exactly as you left it.',
  },
]

export default function LandingPage() {
  return (
    <div className="landing">
      <nav className="landing-nav">
        <div className="container flex items-center justify-between" style={{ height: '100%' }}>
          <div className="logo">
            <span className="logo-icon">⬡</span>
            <span>DrawSync</span>
          </div>
          <div className="flex gap-3">
            <Link to="/login" className="btn btn-ghost">Sign in</Link>
            <Link to="/register" className="btn btn-primary">Get started</Link>
          </div>
        </div>
      </nav>

      <section className="hero-section">
        <div className="hero-glow" />
        <div className="container text-center animate-fade-in">
          <div className="badge" style={{ margin: '0 auto 1.5rem' }}>
            🎨 Real-time collaborative whiteboard
          </div>
          <h1 className="hero-title">
            Draw together,
            <br />
            <span className="gradient-text">in real-time</span>
          </h1>
          <p className="hero-sub">
            DrawSync brings your team onto one infinite canvas. Sketch, brainstorm,
            and design together — live, with zero setup.
          </p>
          <div className="flex gap-4 justify-center" style={{ flexWrap: 'wrap' }}>
            <Link to="/register" className="btn btn-primary" style={{ fontSize: '1rem', padding: '0.8rem 2rem' }}>
              Start drawing free →
            </Link>
            <Link to="/login" className="btn btn-ghost" style={{ fontSize: '1rem', padding: '0.8rem 2rem' }}>
              Sign in
            </Link>
          </div>
        </div>
      </section>

      <section className="features-section">
        <div className="container">
          <h2 className="text-center text-3xl font-bold" style={{ marginBottom: '3rem' }}>
            Everything you need to collaborate
          </h2>
          <div className="features-grid">
            {features.map((f) => (
              <div key={f.title} className="feature-card card animate-fade-in">
                <div className="feature-icon">{f.icon}</div>
                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>{f.title}</h3>
                <p className="text-muted text-sm">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="container text-center text-muted text-sm">
          <p>© 2026 DrawSync. Built with ❤️ and Socket.io</p>
        </div>
      </footer>

      <style>{`
        .landing {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          background: var(--gradient-bg);
        }
        .landing-nav {
          height: 64px;
          border-bottom: 1px solid var(--border);
          backdrop-filter: blur(12px);
          position: sticky;
          top: 0;
          z-index: 100;
          background: rgba(10, 10, 15, 0.8);
        }
        .logo {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 1.2rem;
          font-weight: 700;
          color: var(--text-100);
        }
        .logo-icon {
          font-size: 1.4rem;
          background: var(--gradient-accent);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .hero-section {
          flex: 1;
          display: flex;
          align-items: center;
          padding: 8rem 0 6rem;
          position: relative;
          overflow: hidden;
        }
        .hero-glow {
          position: absolute;
          top: 20%;
          left: 50%;
          transform: translateX(-50%);
          width: 600px;
          height: 300px;
          background: radial-gradient(ellipse, rgba(99,102,241,0.2) 0%, transparent 70%);
          pointer-events: none;
        }
        .hero-title {
          font-size: clamp(2.5rem, 6vw, 4.5rem);
          font-weight: 800;
          line-height: 1.1;
          margin-bottom: 1.5rem;
        }
        .gradient-text {
          background: var(--gradient-accent);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .hero-sub {
          font-size: 1.15rem;
          color: var(--text-300);
          max-width: 560px;
          margin: 0 auto 2.5rem;
          line-height: 1.7;
        }
        .features-section {
          padding: 6rem 0;
          background: var(--bg-800);
        }
        .features-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: 1.5rem;
        }
        .feature-card {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
          transition: transform var(--transition-slow);
        }
        .feature-card:hover {
          transform: translateY(-4px);
        }
        .feature-icon {
          font-size: 2rem;
          line-height: 1;
        }
        .landing-footer {
          padding: 2rem 0;
          border-top: 1px solid var(--border);
        }
      `}</style>
    </div>
  )
}
