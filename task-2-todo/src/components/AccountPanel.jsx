import { useEffect, useRef, useState } from 'react'
import ProfileForm from './ProfileForm'

// Google OAuth Web client ID, set in the project's .env file
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''
const GOOGLE_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'

// Loads Google's sign-in script once and resolves when it is ready
function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve()

  return new Promise((resolve, reject) => {
    let script = document.querySelector(`script[src="${GOOGLE_SCRIPT_SRC}"]`)
    if (!script) {
      script = document.createElement('script')
      script.src = GOOGLE_SCRIPT_SRC
      script.async = true
      script.defer = true
      document.head.appendChild(script)
    }
    script.addEventListener('load', () => resolve())
    script.addEventListener('error', () => reject(new Error('Could not load Google sign-in.')))
  })
}

// Reads name, email and picture from Google's ID token (JWT payload).
// Display only. Real verification would happen on a server.
function parseCredential(jwt) {
  const base64 = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
  const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0))
  const payload = JSON.parse(new TextDecoder().decode(bytes))
  return {
    name: payload.name ?? '',
    email: payload.email ?? '',
    picture: payload.picture ?? '',
  }
}

// Google's official sign-in button
function GoogleSignIn({ onSignedIn }) {
  const slotRef = useRef(null)

  useEffect(() => {
    let cancelled = false

    loadGoogleScript()
      .then(() => {
        if (cancelled || !slotRef.current) return
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => onSignedIn(parseCredential(response.credential)),
        })
        const isDark = document.body.classList.contains('dark')
        window.google.accounts.id.renderButton(slotRef.current, {
          theme: isDark ? 'filled_black' : 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'pill',
          width: 260,
        })
      })
      .catch(err => console.error(err))

    return () => { cancelled = true }
  }, [onSignedIn])

  return <div ref={slotRef} />
}

export default function AccountPanel({
  onClose,
  googleUser,
  authUser,
  onGoogleSignIn,
  onOpenAuth,
  onSignOut,
  onUpdateProfile,
  displayName,
  displayEmail,
  avatar,
  userName,
  setUserName,
  userEmail,
  setUserEmail,
  stats,
}) {
  const [expanded, setExpanded] = useState(false)
  const [editing, setEditing] = useState(false)

  const signedIn = Boolean(googleUser || authUser)
  const isEmailUser = Boolean(authUser) && !googleUser
  // Local name/email fields are only for people who are not signed in
  const canEditLocal = !signedIn

  const openGoogleAccount = () => {
    window.open('https://myaccount.google.com/', '_blank', 'noopener,noreferrer')
  }

  // Google user: pencil opens Google's account page.
  // Email user: pencil opens the profile edit form.
  // Signed out: pencil toggles the local edit form.
  const onEditClick = () => {
    if (googleUser) openGoogleAccount()
    else setEditing(e => !e)
  }

  return (
    <div className="acct">
      <div className="acct-head">
        <button type="button" className="acct-close" aria-label="Close account" onClick={onClose}>
          ✕
        </button>
      </div>

      <div className="acct-card">
        <div className="acct-user">
          <div className="acct-avatar-wrap">
            {avatar}
            <button
              type="button"
              className="acct-edit-badge"
              aria-label="Edit account"
              onClick={onEditClick}
              title="Edit"
            >
              ✎
            </button>
          </div>

          <div className="acct-id">
            <strong>{displayName}</strong>
            <span>{displayEmail}</span>
          </div>

          <button
            type="button"
            className="acct-chevron"
            aria-expanded={expanded}
            aria-label={expanded ? 'Hide details' : 'Show details'}
            onClick={() => setExpanded(x => !x)}
          >
            {expanded ? '⌃' : '⌄'}
          </button>
        </div>

        {expanded && (
          <div className="acct-stats">
            <div><strong>{stats.total}</strong><span>Total</span></div>
            <div><strong>{stats.completed}</strong><span>Completed</span></div>
            <div><strong>{stats.pending}</strong><span>Pending</span></div>
          </div>
        )}
      </div>

      {isEmailUser && editing && (
        <ProfileForm
          user={authUser}
          onSaved={(user) => {
            onUpdateProfile(user)
            setEditing(false)
          }}
          onCancel={() => setEditing(false)}
        />
      )}

      {canEditLocal && editing && (
        <div className="acct-edit">
          <label className="acct-label" htmlFor="acct-name">Name</label>
          <input
            id="acct-name"
            name="userName"
            placeholder="Add your name"
            value={userName}
            maxLength={40}
            onChange={(e) => setUserName(e.target.value)}
          />

          <label className="acct-label" htmlFor="acct-email">Email</label>
          <input
            id="acct-email"
            name="userEmail"
            type="email"
            placeholder="Add your email"
            value={userEmail}
            maxLength={80}
            onChange={(e) => setUserEmail(e.target.value)}
          />

          <button type="button" className="acct-done" onClick={() => setEditing(false)}>
            Done
          </button>
        </div>
      )}

      <div className="acct-menu">
        {signedIn ? (
          <>
            <button
              type="button"
              className="acct-row-btn"
              disabled
              title="Only one account at a time"
            >
              <span className="acct-row-icon">+</span>
              Add another account
            </button>
            <div className="acct-divider" />
            <button type="button" className="acct-row-btn" onClick={onSignOut}>
              <span className="acct-row-icon">⇥</span>
              Sign out
            </button>
          </>
        ) : (
          <>
            {GOOGLE_CLIENT_ID ? (
              <div className="acct-signin">
                <GoogleSignIn onSignedIn={onGoogleSignIn} />
              </div>
            ) : (
              <p className="acct-hint">
                Google sign-in setup nahi. .env madhe VITE_GOOGLE_CLIENT_ID theva.
              </p>
            )}
            <div className="acct-divider" />
            <button type="button" className="acct-row-btn" onClick={onOpenAuth}>
              <span className="acct-row-icon">✉</span>
              Sign in with email
            </button>
          </>
        )}
      </div>

      {googleUser && (
        <button type="button" className="acct-manage" onClick={openGoogleAccount}>
          <span className="g-logo">G</span>
          Manage your Google Account
        </button>
      )}

      {isEmailUser && (
        <button type="button" className="acct-manage" onClick={() => setEditing(e => !e)}>
          Edit profile
        </button>
      )}

      {!signedIn && (
        <button type="button" className="acct-manage" onClick={() => setEditing(e => !e)}>
          Manage your Account
        </button>
      )}
    </div>
  )
}