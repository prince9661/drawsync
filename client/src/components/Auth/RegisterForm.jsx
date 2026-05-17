import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/useAuthStore.js'

const inputCls = 'w-full bg-white/[.06] border border-white/10 rounded-[10px] text-white px-4 py-2.5 text-[.95rem] font-[inherit] outline-none transition-all placeholder:text-white/25 focus:border-indigo-500/50 focus:shadow-[0_0_0_3px_rgba(99,102,241,.15)]'
const labelCls = 'text-[.8rem] font-medium text-white/60'

export default function RegisterForm() {
  const navigate = useNavigate()
  const { register, isLoading, error, clearError } = useAuthStore()
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [localErr, setLocalErr] = useState('')

  const onChange = (e) => { clearError(); setLocalErr(''); setForm((f) => ({ ...f, [e.target.name]: e.target.value })) }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (form.password.length < 6) { setLocalErr('Password must be at least 6 characters'); return }
    const r = await register(form)
    if (r.success) navigate('/dashboard')
  }

  const displayErr = localErr || error

  return (
    <form id="register-form" onSubmit={onSubmit} className="flex flex-col gap-4">
      {displayErr && (
        <div className="bg-rose-500/10 border border-rose-500/25 text-rose-300 rounded-[9px] px-4 py-2.5 text-[.85rem]">
          ⚠ {displayErr}
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="reg-username" className={labelCls}>Username</label>
        <input id="reg-username" name="username" className={inputCls} value={form.username} onChange={onChange} placeholder="coolartist" required minLength={3} maxLength={30} autoComplete="username" />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="reg-email" className={labelCls}>Email</label>
        <input id="reg-email" name="email" type="email" className={inputCls} value={form.email} onChange={onChange} placeholder="you@example.com" required autoComplete="email" />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="reg-password" className={labelCls}>Password</label>
        <input id="reg-password" name="password" type="password" className={inputCls} value={form.password} onChange={onChange} placeholder="Min 6 chars" required autoComplete="new-password" />
      </div>
      <button
        id="register-submit" type="submit"
        className="w-full py-3 rounded-[10px] bg-gradient-to-br from-indigo-500 to-violet-500 border-none text-white text-[.95rem] font-semibold flex items-center justify-center gap-2 cursor-pointer transition-[filter] mt-1 hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed"
        disabled={isLoading}
      >
        {isLoading ? <span className="w-4 h-4 border-2 border-white/25 border-t-white rounded-full animate-spin-fast" /> : 'Create account'}
      </button>
      <p className="text-center text-[.85rem] text-white/40">
        Have an account? <Link to="/login" className="text-indigo-400 no-underline hover:text-white">Sign in</Link>
      </p>
    </form>
  )
}
