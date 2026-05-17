import LoginForm from '../components/Auth/LoginForm.jsx'

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-8 relative bg-[radial-gradient(ellipse_at_50%_30%,rgba(99,102,241,.12)_0%,transparent_60%)] bg-[#0f0f13]">
      {/* ambient glow */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[radial-gradient(ellipse,rgba(99,102,241,.18)_0%,transparent_70%)] pointer-events-none" />

      <div className="w-full max-w-[420px] bg-[#16161e] border border-white/[.08] rounded-[20px] p-10 relative z-10 shadow-[0_20px_60px_rgba(0,0,0,.5)] flex flex-col gap-6 animate-slide-up">
        {/* Header */}
        <div className="text-center flex flex-col items-center gap-1.5">
          <span className="text-4xl gradient-text">⬡</span>
          <h1 className="text-2xl font-bold">Welcome back</h1>
          <p className="text-sm text-white/45">Sign in to your canvas</p>
        </div>
        <LoginForm />
      </div>
    </div>
  )
}
