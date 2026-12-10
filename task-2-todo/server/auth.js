import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'

const isProd = process.env.NODE_ENV === 'production'
const COOKIE_NAME = 'session'
const COOKIE_OPTS = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
}

function getSecret() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing in server/.env')
  return process.env.JWT_SECRET
}

// Reads the session cookie from the request header (no cookie-parser needed)
function readSession(req) {
  const header = req.headers.cookie || ''
  const part = header.split(';').map(c => c.trim()).find(c => c.startsWith(`${COOKIE_NAME}=`))
  if (!part) return null
  try {
    return jwt.verify(decodeURIComponent(part.slice(COOKIE_NAME.length + 1)), getSecret())
  } catch {
    return null
  }
}

function setSession(res, user) {
  const token = jwt.sign({ sub: user.id, email: user.email }, getSecret(), { expiresIn: '7d' })
  res.cookie(COOKIE_NAME, token, COOKIE_OPTS)
}

export function registerAuth(app, getDb, save) {
  app.post('/api/auth/signup', async (req, res) => {
    try {
      const db = getDb()
      db.users ??= {}

      const email = String(req.body?.email ?? '').trim().toLowerCase()
      const password = String(req.body?.password ?? '')
      const name = String(req.body?.name ?? '').trim().slice(0, 40)

      if (!/^\S+@\S+\.\S+$/.test(email)) {
        return res.status(400).json({ error: 'Valid email dya.' })
      }
      if (password.length < 8) {
        return res.status(400).json({ error: 'Password require 8 characters cha asava.' })
      }
      if (db.users[email]) {
        return res.status(409).json({ error: 'This email is already registered.' })
      }

      const user = {
        id: crypto.randomUUID(),
        email,
        name: name || email.split('@')[0],
        passwordHash: await bcrypt.hash(password, 10),
      }
      db.users[email] = user
      save()

      setSession(res, user)
      res.json({ user: { name: user.name, email: user.email } })
    } catch (err) {
      console.error('signup failed:', err)
      res.status(500).json({ error: 'Server madhe error aala. Terminal check kara.' })
    }
  })

  app.post('/api/auth/login', async (req, res) => {
    try {
      const db = getDb()
      db.users ??= {}

      const email = String(req.body?.email ?? '').trim().toLowerCase()
      const password = String(req.body?.password ?? '')
      const user = db.users[email]

      // Same message for wrong email or wrong password
      const ok = user && (await bcrypt.compare(password, user.passwordHash))
      if (!ok) {
        return res.status(401).json({ error: 'Email kinva password chukicha aahe.' })
      }

      setSession(res, user)
      res.json({ user: { name: user.name, email: user.email } })
    } catch (err) {
      console.error('login failed:', err)
      res.status(500).json({ error: 'Server madhe error aala. Terminal check kara.' })
    }
  })

  app.get('/api/auth/me', (req, res) => {
    const session = readSession(req)
    const user = session && getDb().users?.[session.email]
    if (!user) return res.status(401).json({ user: null })
    res.json({ user: { name: user.name, email: user.email } })
  })

  app.patch('/api/auth/profile', (req, res) => {
    try {
      const session = readSession(req)
      const db = getDb()
      const user = session && db.users?.[session.email]
      if (!user) return res.status(401).json({ error: 'Pehle login kara.' })

      const name = String(req.body?.name ?? '').trim().slice(0, 40)
      if (!name) return res.status(400).json({ error: 'Naav rikame nasave.' })

      user.name = name
      save()
      res.json({ user: { name: user.name, email: user.email } })
    } catch (err) {
      console.error('profile update failed:', err)
      res.status(500).json({ error: 'Server madhe error aala. Terminal check kara.' })
    }
  })

  app.post('/api/auth/logout', (req, res) => {
    res.clearCookie(COOKIE_NAME, COOKIE_OPTS)
    res.json({ ok: true })
  })
}
