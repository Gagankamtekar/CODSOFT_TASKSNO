import express from 'express'
import cors from 'cors'
import webpush from 'web-push'
import fs from 'node:fs'
import { getReminders } from '../src/utils/reminders.js'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import cookieParser from 'cookie-parser'
import { registerAuth } from './auth.js'

const PORT = process.env.PORT || 4000
const DATA_FILE = new URL('./data.json', import.meta.url)
const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT = 'mailto:you@example.com' } = process.env

const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173'
const JWT_SECRET = process.env.JWT_SECRET


if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
  console.error('Missing VAPID keys. Run: npx web-push generate-vapid-keys, then copy them into server/.env')
  process.exit(1)
}
webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY)

// Reminder times in the user's local time
const DAILY_HOUR = 9      // overdue and due-today alerts
const EVENING_HOUR = 18   // due-tomorrow alerts

// Simple JSON file storage. Fine for a learning project, use a real database later.
function load() {
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))
    return {
      subscriptions: parsed.subscriptions ?? {},
      users: parsed.users ?? {},
    }
  } catch {
    return { subscriptions: {}, users: {} }
  }
}
function save() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2))
}
let db = load()

// Keep only the fields the reminder logic needs
function sanitizeTasks(tasks) {
  if (!Array.isArray(tasks)) return []
  return tasks.slice(0, 500).filter(t => t && typeof t === 'object').map(t => ({
    id: String(t.id),
    title: String(t.title ?? '').slice(0, 100),
    dueDate: typeof t.dueDate === 'string' ? t.dueDate : '',
    dueTime: typeof t.dueTime === 'string' ? t.dueTime : '',
    completed: t.completed === true,
    snoozedUntil: typeof t.snoozedUntil === 'number' ? t.snoozedUntil : null,
  }))
}

function messageFor(task, kind) {
  const timeText = task.dueTime ? ` at ${task.dueTime}` : ''
  const messages = {
    now: ['🔔 Task due now', `"${task.title}" is due${timeText}.`],
    overdue: ['⚠️ Overdue task', `"${task.title}" was due ${task.dueDate}.`],
    today: ['📅 Due today', `"${task.title}" is due today${timeText}.`],
    tomorrow: ['⏰ Due tomorrow', `"${task.title}" is due tomorrow${timeText}.`],
  }
  const [title, body] = messages[kind]
  return { title, body, tag: `${task.id}-${kind}`, url: '/' }
}

const app = express()
app.use(cors({
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  credentials: true,
}))
app.use(express.json({ limit: '200kb' }))

registerAuth(app, () => db, save)

app.get('/api/push/public-key', (req, res) => {
  res.json({ key: VAPID_PUBLIC_KEY })
})

app.get('/api/health', (req, res) => {
  res.json({ ok: true })
})

app.post('/api/push/subscribe', (req, res) => {
  const { subscription, tzAhead = 0, tasks } = req.body ?? {}
  if (!subscription?.endpoint) return res.status(400).json({ error: 'Missing subscription' })

  const existing = db.subscriptions[subscription.endpoint]
  db.subscriptions[subscription.endpoint] = {
    subscription,
    tzAhead: Number(tzAhead) || 0,
    tasks: sanitizeTasks(tasks),
    sent: existing?.sent ?? {},
  }
  save()
  res.json({ ok: true })
})

app.post('/api/push/unsubscribe', (req, res) => {
  const { endpoint } = req.body ?? {}
  delete db.subscriptions[endpoint]
  save()
  res.json({ ok: true })
})

async function checkReminders() {
  const nowMs = Date.now()

  for (const [endpoint, entry] of Object.entries(db.subscriptions)) {
    const local = new Date(nowMs + entry.tzAhead * 60 * 1000)
    const todayISO = local.toISOString().slice(0, 10)
    const hour = local.getUTCHours()
    const nowTime = `${String(local.getUTCHours()).padStart(2, '0')}:${String(local.getUTCMinutes()).padStart(2, '0')}`

    const reminders = getReminders(entry.tasks, { todayISO, nowMs, nowTime })
    const due = []

    // "Due now" fires at the task's time, whatever the hour
    reminders.now.forEach(t => due.push([t, 'now']))

    if (hour >= DAILY_HOUR) {
      reminders.overdue.forEach(t => due.push([t, 'overdue']))
      reminders.today.forEach(t => due.push([t, 'today']))
    }
    if (hour >= EVENING_HOUR) {
      reminders.tomorrow.forEach(t => due.push([t, 'tomorrow']))
    }

    for (const [task, kind] of due) {
      // Including the snooze time means each snooze gets its own notification
      const key = `${todayISO}:${task.id}:${kind}:${task.snoozedUntil ?? 0}`
      if (entry.sent[key]) continue

      try {
        await webpush.sendNotification(entry.subscription, JSON.stringify(messageFor(task, kind)))
        entry.sent[key] = true
      } catch (err) {
        if (err.statusCode === 404 || err.statusCode === 410) {
          delete db.subscriptions[endpoint]
          break
        }
        console.error('Push failed:', err.statusCode, err.body)
      }
    }

    if (db.subscriptions[endpoint]) {
      for (const k of Object.keys(entry.sent)) {
        if (!k.startsWith(todayISO)) delete entry.sent[k]
      }
    }
  }
  save()
}

const COOKIE_OPTS = { httpOnly: true, secure: true, sameSite: 'none', maxAge: 7 * 24 * 3600 * 1000 }

function issueSession(res, user) {
  const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' })
  res.cookie('session', token, COOKIE_OPTS)
}

app.post('/api/auth/signup', async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase()
  const password = String(req.body?.password ?? '')
  const name = String(req.body?.name ?? '').trim().slice(0, 40)

  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Valid email dya.' })
  if (password.length < 8) return res.status(400).json({ error: 'Password require 8 characters cha asava.' })
  if (db.users[email]) return res.status(409).json({ error: 'This email is already registered.' })

  const user = {
    id: crypto.randomUUID(),
    email,
    name: name || email.split('@')[0],
    passwordHash: await bcrypt.hash(password, 10),
  }
  db.users[email] = user
  save()
  issueSession(res, user)
  res.json({ user: { name: user.name, email: user.email } })
})

app.post('/api/auth/login', async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase()
  const password = String(req.body?.password ?? '')
  const user = db.users[email]

  // Same message for wrong email or wrong password, so attackers can't tell which
  const ok = user && (await bcrypt.compare(password, user.passwordHash))
  if (!ok) return res.status(401).json({ error: 'The email or password is incorrect.' })

  issueSession(res, user)
  res.json({ user: { name: user.name, email: user.email } })
})

app.get('/api/auth/me', (req, res) => {
  try {
    const payload = jwt.verify(req.cookies.session, JWT_SECRET)
    const user = db.users[payload.email]
    if (!user) throw new Error('gone')
    res.json({ user: { name: user.name, email: user.email } })
  } catch {
    res.status(401).json({ user: null })
  }
})

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('session', COOKIE_OPTS)
  res.json({ ok: true })
})

setInterval(() => {
  checkReminders().catch(err => console.error('Reminder check failed', err))
}, 60 * 1000)

app.listen(PORT, () => {
  console.log(`Push server running on http://localhost:${PORT}`)
})