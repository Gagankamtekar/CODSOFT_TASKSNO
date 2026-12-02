// Browser side of Web Push: service worker, permission, and subscription.

// In development the Vite proxy forwards /api to the server, so this can stay empty.
// In production set VITE_API_URL to your deployed server.
const API = import.meta.env.VITE_API_URL ?? ''

export function isPushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

// Called once from main.jsx
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return
  const register = () =>
    navigator.serviceWorker.register('/sw.js').catch(err => console.error('SW failed', err))

  if (document.readyState === 'complete') register()
  else window.addEventListener('load', register)
}

// Sends a request to the push server and returns the parsed JSON body.
// Throws a readable Error for network failures, non-2xx responses, and bad JSON.
async function request(path, options = {}, action) {
  let res
  try {
    res = await fetch(`${API}${path}`, options)
  } catch {
    throw new Error(`${action}: the push server is not reachable. Is it running?`)
  }

  const body = await res.text().catch(() => '')
  const isJson = (res.headers.get('content-type') ?? '').includes('application/json')

  let data = null
  if (body && isJson) {
    try {
      data = JSON.parse(body)
    } catch {
      throw new Error(`${action}: the server returned invalid JSON.`)
    }
  }

  if (!res.ok) {
    // Prefer the server's own error message, then fall back to raw text or status text
    const serverMessage = data?.error || body.slice(0, 200) || res.statusText || 'Unknown error'
    throw new Error(`${action} (${res.status}): ${serverMessage}`)
  }

  return data ?? {}
}

// Confirms the server reported success in its response body
function assertOk(data, action) {
  if (data?.ok !== true) {
    throw new Error(`${action}: the server did not confirm the request.`)
  }
}

// Returns the current push subscription, or null
export async function getCurrentSubscription() {
  if (!isPushSupported()) return null
  const reg = await navigator.serviceWorker.ready
  return reg.pushManager.getSubscription()
}

// Must run from a click handler, because browsers only show the permission prompt after a user action
export async function enablePush() {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    throw new Error('Notification permission was not granted.')
  }

  const reg = await navigator.serviceWorker.ready
  const existing = await reg.pushManager.getSubscription()
  if (existing) return existing

  const data = await request('/api/push/public-key', {}, 'Could not load the push key')
  if (typeof data.key !== 'string' || data.key.trim() === '') {
    throw new Error('Could not load the push key: the server returned no valid key.')
  }

  return reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(data.key),
  })
}

export async function disablePush(subscription) {
  if (!subscription?.endpoint) {
    throw new Error('Cannot disable push: no active subscription was found.')
  }

  const data = await request(
    '/api/push/unsubscribe',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: subscription.endpoint }),
    },
    'Failed to unsubscribe'
  )
  assertOk(data, 'Failed to unsubscribe')

  await subscription.unsubscribe()
}

// Sends the subscription and a copy of the tasks to the server
export async function syncTasks(subscription, tasks) {
  if (!subscription?.endpoint) {
    throw new Error('Cannot sync tasks: no active subscription.')
  }

  const data = await request(
    '/api/push/subscribe',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription,
        tzAhead: -new Date().getTimezoneOffset(), // minutes ahead of UTC
        tasks,
      }),
    },
    'Failed to sync tasks'
  )
  assertOk(data, 'Failed to sync tasks')

  return data
}

function urlBase64ToUint8Array(base64) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const b64 = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(b64)
  return Uint8Array.from(raw, c => c.charCodeAt(0))
}