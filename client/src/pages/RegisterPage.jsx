import RegisterForm from '../components/Auth/RegisterForm.jsx'

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-8 relative bg-[radial-gradient(ellipse_at_50%_30%,rgba(168,85,247,.12)_0%,transparent_60%)] bg-[#0f0f13]">
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[radial-gradient(ellipse,rgba(168,85,247,.18)_0%,transparent_70%)] pointer-events-none" />

      <div className="w-full max-w-[420px] bg-[#16161e] border border-white/[.08] rounded-[20px] p-10 relative z-10 shadow-[0_20px_60px_rgba(0,0,0,.5)] flex flex-col gap-6 animate-slide-up">
        <div className="text-center flex flex-col items-center gap-1.5">
          <span className="text-4xl gradient-text">⬡</span>
          <h1 className="text-2xl font-bold">Create account</h1>
          <p className="text-sm text-white/45">Start collaborating in seconds</p>
        </div>
        <RegisterForm />
      </div>
    </div>
  )
}
