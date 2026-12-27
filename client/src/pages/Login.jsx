import { useEffect, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/Button.jsx'
import { Input } from '../components/Input.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { ApiError } from '../lib/api.js'

function Squiggle() { return <svg className="login-squiggle" viewBox="0 0 180 54" fill="none" aria-hidden="true"><path d="M2 35c15 0 15-18 29-18s12 28 28 28 14-38 30-38 14 42 30 42 13-30 28-30 14 14 31 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg> }

export default function Login() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (user) navigate('/dashboard', { replace: true }) }, [user, navigate])
  if (user) return null
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true)
    try { await login(username, password); navigate('/dashboard', { replace: true }) }
    catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Unable to connect. Check your connection and try again.') }
    finally { setBusy(false) }
  }
  return <main className="login-screen">
    <section className="login-story"><div className="login-brand"><span className="brand-mark">G</span><span>FORM / CLUB</span></div><div className="story-copy"><p className="eyebrow">MEMBERSHIP, MADE SIMPLE</p><h1>Built around<br />showing up.</h1><p className="story-description">A quieter way to keep your gym moving. Members, attendance, and the details that matter — all in one place.</p><Squiggle /><div className="story-index"><span>01</span><span>FRONT DESK SYSTEM</span></div></div><div className="story-orbit orbit-one" /><div className="story-orbit orbit-two" /></section>
    <section className="login-side"><div className="login-backdrop-shape shape-one" /><div className="login-backdrop-shape shape-two" /><div className="login-card"><div className="mobile-brand"><span className="brand-mark">G</span><span>FORM / CLUB</span></div><p className="eyebrow">STAFF ACCESS</p><h2>Sign in</h2><p className="login-intro">Use your front desk account to continue.</p><form onSubmit={submit} className="login-form"><Input label="Username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Enter your username" required disabled={busy} /><Input label="Password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" required disabled={busy} />{error && <p className="login-error" role="alert">{error}</p>}<Button type="submit" loading={busy} className="login-submit">Continue <ArrowUpRight size={16} /></Button></form><p className="login-footnote">Authorized staff only <span>·</span> Single location</p></div><span className="login-corner-note">FORM / CLUB&nbsp;&nbsp; — &nbsp;&nbsp;EST. 2024</span></section>
  </main>
}
