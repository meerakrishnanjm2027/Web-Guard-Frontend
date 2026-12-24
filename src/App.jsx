import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import Login from './components/Login'
import Scanner from './components/Scanner'

export default function App() {
  const [session, setSession] = useState(undefined) // undefined = still checking

  useEffect(() => {
    // Fires INITIAL_SESSION on subscribe, so no separate getSession() call is needed
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) {
    return <p role="status" className="grid min-h-screen place-items-center text-slate-400">Checking your session…</p>
  }

  // key resets dashboard state when a different user signs in
  return session ? <Scanner key={session.user.id} session={session} /> : <Login />
}
