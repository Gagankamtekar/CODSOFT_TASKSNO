import { useState } from 'react'

const API = import.meta.env.VITE_API_URL ?? ''
const SERVER_DOWN = 'The server is not running. Please run "npm run dev" inside the server/ folder.'

export default function AuthForm({ onSignedIn, onClose }) {
  const [mode, setMode] = useState('signin') // 'signin' | 'signup'
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const update = (field) => (e) => {
    setForm(prev => ({ ...prev, [field]: e.target.value }))
    setError('')
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')

    let res
    try {
      res = await fetch(`${API}/api/auth/${mode === 'signup' ? 'signup' : 'login'}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
    } catch {
      // Network failure: the request never reached any server
      setError(SERVER_DOWN)
      setBusy(false)
      return
    }

    // When the push server is down, the Vite proxy replies without JSON
    const isJson = (res.headers.get('content-type') ?? '').includes('application/json')
    if (!isJson) {
      setError(SERVER_DOWN)
      setBusy(false)
      return
    }

    const data = await res.json().catch(() => ({}))
    setBusy(false)

    if (!res.ok) {
      setError(data.error || `Kahitari chukle (status ${res.status}).`)
      return
    }

    onSignedIn(data.user)
    onClose()
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <div className="auth-tabs">
        <button type="button" className={mode === 'signin' ? 'active' : ''} onClick={() => setMode('signin')}>
          Sign in
        </button>
        <button type="button" className={mode === 'signup' ? 'active' : ''} onClick={() => setMode('signup')}>
          Create account
        </button>
      </div>

      {mode === 'signup' && (
        <input placeholder="Name" value={form.name} onChange={update('name')} maxLength={40} />
      )}
      <input type="email" placeholder="Email" value={form.email} onChange={update('email')} required />
      <input type="password" placeholder="Password (kimaan 8)" value={form.password} onChange={update('password')} />

      {error && <p className="error" role="alert">{error}</p>}

      <button type="submit" className="auth-submit" disabled={busy}>
        {busy ? 'Thamba...' : mode === 'signup' ? 'Create account' : 'Sign in'}
      </button>
    </form>
  )
}