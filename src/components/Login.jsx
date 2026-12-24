import { useState } from 'react'
import { supabase } from '../lib/supabase'

export function Logo({ className = 'size-8' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={`text-emerald-400 ${className}`} aria-hidden="true">
      <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </svg>
  )
}

export default function Login() {
  const [error, setError] = useState('')

  async function signIn() {
    setError('')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) setError(error.message)
  }

  return (
    <main className="grid min-h-screen place-items-center p-4">
      <div className="w-full max-w-sm rounded-2xl border border-cyan-400/30 bg-slate-950/60 p-8 text-center shadow-[0_0_60px_-20px] shadow-cyan-400/50">
        <Logo className="mx-auto size-14" />
        <h1 className="mt-4 text-3xl font-bold tracking-tight">WebGaurd</h1>
        <p className="mt-2 text-slate-400">Check a link for phishing before you trust it.</p>
        <button onClick={signIn} className="mt-8 w-full rounded-lg bg-white px-4 py-3 font-semibold text-slate-900 transition hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400">
          Sign in with Google
        </button>
        {error && <p role="alert" className="mt-4 text-sm text-red-400">{error}</p>}
      </div>
    </main>
  )
}
