import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/useAuthStore.js'

const inputCls = 'w-full bg-white/[.06] border border-white/10 rounded-[10px] text-white px-4 py-2.5 text-[.95rem] font-[inherit] outline-none transition-all placeholder:text-white/25 focus:border-indigo-500/50 focus:shadow-[0_0_0_3px_rgba(99,102,241,.15)]'
const labelCls = 'text-[.8rem] font-medium text-white/60'

export default function LoginForm() {
  const navigate = useNavigate()
  const { login, isLoading, error, clearError } = useAuthStore()
  const [form, setForm] = useState({ email: '', password: '' })

  const onChange = (e) => { clearError(); setForm((f) => ({ ...f, [e.target.name]: e.target.value })) }

  const onSubmit = async (e) => {
    e.preventDefault()
    const r = await login(form)
    if (r.success) navigate('/dashboard')
  }

  return (
    <form id="login-form" onSubmit={onSubmit} className="flex flex-col gap-4">
      {error && (
        <div className="bg-rose-500/10 border border-rose-500/25 text-rose-300 rounded-[9px] px-4 py-2.5 text-[.85rem]">
          ⚠ {error}
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="login-email" className={labelCls}>Email</label>
        <input id="login-email" name="email" type="email" className={inputCls} value={form.email} onChange={onChange} placeholder="you@example.com" required autoComplete="email" />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="login-password" className={labelCls}>Password</label>
        <input id="login-password" name="password" type="password" className={inputCls} value={form.password} onChange={onChange} placeholder="••••••••" required autoComplete="current-password" />
      </div>
      <button
        id="login-submit" type="submit"
        className="w-full py-3 rounded-[10px] bg-gradient-to-br from-indigo-500 to-violet-500 border-none text-white text-[.95rem] font-semibold flex items-center justify-center gap-2 cursor-pointer transition-[filter] mt-1 hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed"
        disabled={isLoading}
      >
        {isLoading ? <span className="w-4 h-4 border-2 border-white/25 border-t-white rounded-full animate-spin-fast" /> : 'Sign in'}
      </button>
      <p className="text-center text-[.85rem] text-white/40">
        No account? <Link to="/register" className="text-indigo-400 no-underline hover:text-white">Register</Link>
      </p>
    </form>
  )
}
