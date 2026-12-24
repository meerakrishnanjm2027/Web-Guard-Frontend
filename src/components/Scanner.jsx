import { useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { supabase } from '../lib/supabase'
import { Logo } from './Login'

// Adds https:// when missing and rejects anything that isn't a web address
function normalizeUrl(input) {
  const text = input.trim()
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`)
    return ['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.') ? url.href : null
  } catch {
    return null
  }
}

function Spinner() {
  return <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
}

function ResultCard({ result }) {
  const bad = result.is_phishing
  return (
    <section role="alert" className={`rounded-xl border p-5 ${bad ? 'border-red-500 bg-red-950' : 'border-emerald-500 bg-emerald-950'}`}>
      <h2 className="text-2xl font-bold">{bad ? '🚨 PHISHING DETECTED' : '✅ SAFE'}</h2>
      <p className="mt-1 break-all text-sm text-slate-300">{result.url}</p>
      <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-3">
        <div><dt className="text-sm text-slate-300">Vulnerability score</dt><dd className="text-3xl font-semibold">{result.vulnerability_score}</dd></div>
        <div><dt className="text-sm text-slate-300">Risk rank</dt><dd className="text-3xl font-semibold">{result.risk_rank}</dd></div>
      </dl>
    </section>
  )
}

export default function Scanner({ session }) {
  const { user } = session
  const [url, setUrl] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [scanning, setScanning] = useState(false)
  const [history, setHistory] = useState([])
  const [historyState, setHistoryState] = useState('loading')

  const loadHistory = useCallback(async () => {
    const { data, error } = await supabase
      .from('scans').select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10)
    if (!error) setHistory(data)
    setHistoryState(error ? 'error' : 'ready')
  }, [user.id])

  useEffect(() => { loadHistory() }, [loadHistory])

  async function handleScan(e) {
    e.preventDefault()
    setError('')
    setResult(null)
    const target = normalizeUrl(url)
    if (!target) return setError('Enter a valid web address, such as example.com.')

    setScanning(true)
    try {
      const { data: body } = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}/api/scan`,
        { url: target, user_id: user.id },
        { headers: { Authorization: `Bearer ${session.access_token}` }, timeout: 30000 },
      )
      // Never show SAFE unless the API explicitly says so
      if (body?.status !== 'success' || typeof body.data?.is_phishing !== 'boolean') {
        throw new Error('Unexpected response')
      }
      setResult({ ...body.data, url: target })
      await loadHistory()
    } catch {
      setError('The scan did not finish, so this link is unverified. Try again.')
    } finally {
      setScanning(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-5">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xl font-bold"><Logo />WebGaurd</div>
        <button onClick={() => supabase.auth.signOut()} className="rounded-lg border border-slate-600 px-4 py-2 text-sm hover:border-cyan-400 hover:text-cyan-300">Logout</button>
      </header>

      <main className="mt-12 space-y-8">
        <form onSubmit={handleScan}>
          <label htmlFor="url" className="text-2xl font-semibold">Which link do you want to check?</label>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input id="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste a URL" inputMode="url" autoCapitalize="none" spellCheck="false" required
              className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 font-mono outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/40" />
            <button disabled={scanning} className="flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-6 py-3 font-semibold text-slate-950 hover:bg-emerald-300 disabled:opacity-60">
              {scanning && <Spinner />}{scanning ? 'Scanning…' : 'Scan URL'}
            </button>
          </div>
          {error && <p role="alert" className="mt-3 text-red-400">{error}</p>}
        </form>

        {result && <ResultCard result={result} />}

        <section>
          <h2 className="mb-3 text-lg font-semibold">Scan history</h2>
          {historyState === 'loading' && <p className="flex items-center gap-2 text-slate-400"><Spinner />Loading history</p>}
          {historyState === 'error' && <p className="text-red-400">History could not be loaded. Refresh to try again.</p>}
          {historyState === 'ready' && history.length === 0 && <p className="text-slate-400">No scans yet. Paste a link above to start.</p>}
          {history.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-slate-700">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-slate-950 text-cyan-300">
                  <tr>{['URL', 'Risk Rank', 'Vulnerability Score', 'Date'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {history.map((s) => (
                    <tr key={s.id}>
                      <td className="max-w-64 truncate px-4 py-3 font-mono" title={s.url}>{s.url}</td>
                      <td className="px-4 py-3">{s.risk_rank}</td>
                      <td className="px-4 py-3">{s.vulnerability_score}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-400">{new Date(s.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
