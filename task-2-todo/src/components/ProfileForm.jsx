import { useState } from 'react'

const API = import.meta.env.VITE_API_URL ?? ''

export default function ProfileForm({ user, onSaved, onCancel }) {
  const [name, setName] = useState(user.name)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const res = await fetch(`${API}/api/auth/profile`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Save zhale nahi.')
      onSaved(data.user)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="acct-edit" onSubmit={save} noValidate>
      <label className="acct-label" htmlFor="profile-name">Name</label>
      <input
        id="profile-name"
        value={name}
        maxLength={40}
        onChange={(e) => {
          setName(e.target.value)
          setError('')
        }}
      />

      <label className="acct-label" htmlFor="profile-email">Email (login ID, badalta yet nahi)</label>
      <input id="profile-email" value={user.email} disabled />

      {error && <p className="error" role="alert">{error}</p>}

      <div className="acct-edit-actions">
        <button type="button" onClick={onCancel}>Cancel</button>
        <button type="submit" disabled={busy || !name.trim()}>
          {busy ? 'Saving...' : 'Save'}
        </button>
      </div>
    </form>
  )
}