import { useState, useEffect, useRef, useCallback } from 'react'
import './App.css'
import TaskForm from './components/TaskForm'
import TaskItem from './components/TaskItem'
import CalendarView from './components/CalendarView'
import ReminderPanel from './components/ReminderPanel'
import NotificationSettings from './components/NotificationSettings'
import SoundSettings from './components/SoundSettings'
import HeaderMenu from './components/HeaderMenu'
import HelpModal from './components/HelpModal'
import AccountPanel from './components/AccountPanel'
import AuthForm from './components/AuthForm'
import { loadTasks } from './utils/storage'
import { getReminders } from './utils/reminders'
import { getCurrentSubscription, syncTasks } from './utils/push'
import { playChime } from './utils/sound'
import { toISO, toHM } from './utils/dates'
import { loadLists, validateListName, LISTS_KEY, PROTECTED_LIST, LIST_NAME_MAX } from './utils/lists'

const API = import.meta.env.VITE_API_URL ?? ''

const STORAGE_KEY = 'todo-tasks'
const THEME_KEY = 'todo-theme'
const SOUND_KEY = 'todo-sound'
const USER_NAME_KEY = 'todo-user-name'
const USER_EMAIL_KEY = 'todo-user-email'
const GOOGLE_USER_KEY = 'todo-google-user'

const VIEW_TITLES = {
  all: 'All tasks',
  starred: 'Starred',
  pending: 'Pending',
  completed: 'Completed',
  calendar: 'Calendar',
}

function App() {
  const [tasks, setTasks] = useState(() => loadTasks(STORAGE_KEY))
  const [lists, setLists] = useState(() => loadLists())
  const [newListName, setNewListName] = useState('')
  const [listError, setListError] = useState('')
  const [search, setSearch] = useState('')
  const [view, setView] = useState('all') // all | starred | pending | completed | calendar
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [completedOpen, setCompletedOpen] = useState(true)
  const [helpOpen, setHelpOpen] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)

  // Account details saved in this browser
  const [userName, setUserName] = useState(() => localStorage.getItem(USER_NAME_KEY) ?? '')
  const [userEmail, setUserEmail] = useState(() => localStorage.getItem(USER_EMAIL_KEY) ?? '')

  // Google account details (null when signed out)
  const [googleUser, setGoogleUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(GOOGLE_USER_KEY))
    } catch {
      return null
    }
  })

  // Email/password account from the server session (null when signed out)
  const [authUser, setAuthUser] = useState(null)

  const [darkMode, setDarkMode] = useState(() => localStorage.getItem(THEME_KEY) === 'dark')

  // Reminder sound is on unless the user turned it off
  const [soundOn, setSoundOn] = useState(() => localStorage.getItem(SOUND_KEY) !== 'off')

  // Current time, refreshed every 30 seconds so reminders and snoozes update
  const [now, setNow] = useState(() => Date.now())

  // This browser's push subscription (null when notifications are off)
  const [subscription, setSubscription] = useState(null)

  // Keys of the reminders shown last time, used to detect new ones
  const prevKeysRef = useRef(null)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
  }, [tasks])

  useEffect(() => {
    document.body.classList.toggle('dark', darkMode)
    localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light')
  }, [darkMode])

  useEffect(() => {
    localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off')
  }, [soundOn])

  useEffect(() => {
    localStorage.setItem(USER_NAME_KEY, userName)
  }, [userName])

  useEffect(() => {
    localStorage.setItem(USER_EMAIL_KEY, userEmail)
  }, [userEmail])

  useEffect(() => {
    if (googleUser) localStorage.setItem(GOOGLE_USER_KEY, JSON.stringify(googleUser))
    else localStorage.removeItem(GOOGLE_USER_KEY)
  }, [googleUser])

  // Check whether an email session cookie already exists
  useEffect(() => {
    fetch(`${API}/api/auth/me`, { credentials: 'include' })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data?.user) setAuthUser(data.user)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30 * 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    getCurrentSubscription()
      .then(setSubscription)
      .catch(() => setSubscription(null))
  }, [])

  useEffect(() => {
    if (!subscription) return
    syncTasks(subscription, tasks).catch(err => console.error('Could not sync tasks', err))
  }, [subscription, tasks])

  useEffect(() => {
    localStorage.setItem(LISTS_KEY, JSON.stringify(lists))
  }, [lists])

  const handleGoogleSignIn = useCallback((user) => setGoogleUser(user), [])

  const signOutGoogle = () => {
    window.google?.accounts?.id?.disableAutoSelect()
    setGoogleUser(null)
  }

  const signOutEmail = async () => {
    await fetch(`${API}/api/auth/logout`, { method: 'POST', credentials: 'include' }).catch(() => {})
    setAuthUser(null)
  }

  // Signs out whichever account is active
  const handleSignOut = () => {
    if (googleUser) signOutGoogle()
    if (authUser) signOutEmail()
  }

  // Called after the profile form saves a new name
  const handleProfileSaved = (user) => setAuthUser(user)

  const addTask = (newTask) =>
    setTasks(prev => [{ id: crypto.randomUUID(), completed: false, snoozedUntil: null, starred: false, ...newTask }, ...prev])

  const toggleTask = (id) =>
    setTasks(prev => prev.map(t => (t.id === id ? { ...t, completed: !t.completed } : t)))

  const updateTask = (id, changes) =>
    setTasks(prev => prev.map(t => (t.id === id ? { ...t, ...changes } : t)))

  const deleteTask = (id) =>
    setTasks(prev => prev.filter(t => t.id !== id))

  const toggleStar = (id) =>
    setTasks(prev => prev.map(t => (t.id === id ? { ...t, starred: !t.starred } : t)))

  const addList = (e) => {
    e.preventDefault()
    const error = validateListName(newListName, lists)
    if (error) {
      setListError(error)
      return
    }
    setLists(prev => [...prev, newListName.trim()])
    setNewListName('')
    setListError('')
  }

  const deleteList = (name) => {
    if (name === PROTECTED_LIST) return
    const count = tasks.filter(t => t.category === name).length
    const message = count
      ? `Delete "${name}"? Its ${count} task(s) will move to ${PROTECTED_LIST}.`
      : `Delete "${name}"?`
    if (!window.confirm(message)) return

    setLists(prev => prev.filter(n => n !== name))
    setTasks(prev => prev.map(t => (t.category === name ? { ...t, category: PROTECTED_LIST } : t)))
    if (categoryFilter === name) setCategoryFilter('all')
  }

  const snoozeTask = (id, ms) => updateTask(id, { snoozedUntil: Date.now() + ms })
  const completeTask = (id) => updateTask(id, { completed: true, snoozedUntil: null })
  const starredCount = tasks.filter(t => t.starred).length

  const current = new Date(now)
  const reminders = getReminders(tasks, {
    todayISO: toISO(current),
    nowMs: now,
    nowTime: toHM(current),
  })

  // One key per visible reminder, e.g. "task-id:now"
  const reminderKeys = [
    ...reminders.now.map(t => `${t.id}:now`),
    ...reminders.overdue.map(t => `${t.id}:overdue`),
    ...reminders.today.map(t => `${t.id}:today`),
    ...reminders.tomorrow.map(t => `${t.id}:tomorrow`),
  ]
  const reminderKeyString = reminderKeys.join('|')

  // Play the chime when a reminder appears that wasn't shown before
  useEffect(() => {
    const prev = prevKeysRef.current
    prevKeysRef.current = reminderKeys

    // First load: don't ring for reminders that already existed
    if (prev === null) return

    const hasNew = reminderKeys.some(key => !prev.includes(key))
    if (hasNew && soundOn) playChime()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reminderKeyString, soundOn])

  // Filters
  const matches = (t) =>
    t.title.toLowerCase().includes(search.toLowerCase()) &&
    (categoryFilter === 'all' || t.category === categoryFilter) &&
    (view !== 'starred' || t.starred)

  const pendingAll = tasks.filter(t => !t.completed)
  const completedAll = tasks.filter(t => t.completed)
  const pendingCount = pendingAll.length
  const completedCount = completedAll.length

  const pendingList = view === 'completed' || view === 'calendar' ? [] : pendingAll.filter(matches)
  const completedList = view === 'pending' || view === 'calendar' ? [] : completedAll.filter(matches)
  const nothingShown = view !== 'calendar' && pendingList.length === 0 && completedList.length === 0

  const selectView = (key) => {
    setView(key)
    setSidebarOpen(false)
  }

  const selectCategory = (cat) => {
    setCategoryFilter(cat)
    setSidebarOpen(false)
  }

  const focusNewTask = () => {
    document.getElementById('new-task-title')?.focus()
    setSidebarOpen(false)
  }

  const renderTask = (task) => (
    <TaskItem
      key={task.id}
      task={task}
      existingTitles={tasks.filter(t => t.id !== task.id).map(t => t.title)}
      onToggle={toggleTask}
      onUpdate={updateTask}
      onDelete={deleteTask}
      onToggleStar={toggleStar}
      lists={lists}
    />
  )

  const navItems = [
    { key: 'all', label: 'All tasks', icon: '✓', count: tasks.length },
    { key: 'starred', label: 'Starred', icon: '★', count: starredCount },
    { key: 'pending', label: 'Pending', icon: '○', count: pendingCount },
    { key: 'completed', label: 'Completed', icon: '✔', count: completedCount },
    { key: 'calendar', label: 'Calendar', icon: '▦', count: null },
  ]

  // Signed-in account: Google takes priority over email, then local details
  const signedInUser = googleUser || authUser
  const displayName = signedInUser?.name || userName.trim() || 'Your name'
  const displayEmail = signedInUser?.email || userEmail.trim() || 'No email added'
  const nameForInitial = signedInUser?.name || userName.trim()
  const initial = nameForInitial ? nameForInitial[0].toUpperCase() : 'U'

  const renderAvatar = (sizeClass = '') =>
    googleUser?.picture ? (
      <img
        src={googleUser.picture}
        alt=""
        referrerPolicy="no-referrer"
        className={`avatar avatar-photo ${sizeClass}`}
      />
    ) : (
      <span className={`avatar ${sizeClass}`}>{initial}</span>
    )

  return (
    <div className={`app ${sidebarOpen ? 'sidebar-open' : ''}`}>
      <header className="topbar">
        <button
          className="icon-btn menu-btn"
          aria-label="Toggle menu"
          onClick={() => setSidebarOpen(o => !o)}
        >
          ☰
        </button>

        <div className="brand">
          <img
            src="/logo-header.png"
            alt=""
            className="brand-logo-icon"
            width="40"
            height="40"
          />
          <span className="brand-text">My To-Do List</span>
        </div>

        <input
          type="search"
          id="task-search"
          name="search"
          className="top-search"
          placeholder="Search tasks"
          aria-label="Search tasks"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="header-actions">
          <button
            type="button"
            className="icon-btn"
            aria-label="Help"
            title="Help"
            onClick={() => setHelpOpen(true)}
          >
            ?
          </button>

          <button
            type="button"
            className="icon-btn"
            aria-label="Toggle dark mode"
            title="Toggle dark mode"
            onClick={() => setDarkMode(!darkMode)}
          >
            {darkMode ? '☀️' : '🌙'}
          </button>

          <HeaderMenu
            label="Account"
            panelClassName="account-panel"
            trigger={renderAvatar()}
          >
            {({ close }) => (
              <AccountPanel
                onClose={close}
                googleUser={googleUser}
                authUser={authUser}
                onGoogleSignIn={handleGoogleSignIn}
                onOpenAuth={() => {
                  close()
                  setAuthOpen(true)
                }}
                onSignOut={handleSignOut}
                onUpdateProfile={handleProfileSaved}
                displayName={displayName}
                displayEmail={displayEmail}
                avatar={renderAvatar('acct-avatar')}
                userName={userName}
                setUserName={setUserName}
                userEmail={userEmail}
                setUserEmail={setUserEmail}
                stats={{ total: tasks.length, completed: completedCount, pending: pendingCount }}
              />
            )}
          </HeaderMenu>
        </div>
      </header>

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />

      {authOpen && (
        <div className="modal-overlay" onClick={() => setAuthOpen(false)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="Sign in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h2>Sign in</h2>
              <button
                type="button"
                className="icon-btn"
                aria-label="Close sign in"
                onClick={() => setAuthOpen(false)}
              >
                ✕
              </button>
            </div>
            <AuthForm
              onSignedIn={(user) => setAuthUser(user)}
              onClose={() => setAuthOpen(false)}
            />
          </div>
        </div>
      )}

      <div className="shell">
        <aside className="sidebar">
          <button className="create-btn" onClick={focusNewTask}>
            <span className="create-plus">+</span> Create
          </button>

          <nav className="nav" aria-label="Task views">
            {navItems.map(item => (
              <button
                key={item.key}
                className={`nav-item ${view === item.key ? 'active' : ''}`}
                onClick={() => selectView(item.key)}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
                {item.count !== null && <span className="nav-count">{item.count}</span>}
              </button>
            ))}
          </nav>
          <div className="sidebar-heading">Lists</div>
          <nav className="nav" aria-label="Filter by list">
            {['all', ...lists].map(list => (
              <div key={list} className="list-row">
                <button
                  className={`nav-item ${categoryFilter === list ? 'active' : ''}`}
                  onClick={() => selectCategory(list)}
                >
                  <span className="nav-icon">#</span>
                  <span className="nav-label">{list === 'all' ? 'All lists' : list}</span>
                </button>
                {list !== 'all' && list !== PROTECTED_LIST && (
                  <button
                    className="list-delete"
                    aria-label={`Delete list ${list}`}
                    title="Delete list"
                    onClick={() => deleteList(list)}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </nav>

          <form className="new-list-form" onSubmit={addList}>
            <input
              value={newListName}
              onChange={(e) => {
                setNewListName(e.target.value)
                setListError('')
              }}
              placeholder="New list name"
              aria-label="New list name"
              maxLength={LIST_NAME_MAX}
            />
            <button type="submit">Add</button>
            {listError && <p className="error" role="alert">{listError}</p>}
          </form>

          <div className="sidebar-heading">Settings</div>
          <div className="sidebar-settings">
            <NotificationSettings subscription={subscription} onChange={setSubscription} />
            <SoundSettings soundOn={soundOn} onChange={setSoundOn} />
          </div>
        </aside>

        <main className="main">
          <section className="panel">
            <div className="panel-head">
              <h2>
                {VIEW_TITLES[view]}
                {categoryFilter !== 'all' && <span className="subtle"> · {categoryFilter}</span>}
              </h2>
              <span className="subtle">{pendingCount} pending · {completedCount} completed</span>
            </div>

            <ReminderPanel
              reminders={reminders}
              onSnooze={snoozeTask}
              onComplete={completeTask}
            />

            <div className="add-task">
              <TaskForm
                onAdd={addTask}
                existingTitles={tasks.map(t => t.title)}
                lists={lists}
              />
            </div>

            {view === 'calendar' ? (
              <CalendarView tasks={tasks} onToggle={toggleTask} />
            ) : (
              <>
                {pendingList.length > 0 && (
                  <ul className="task-list">{pendingList.map(renderTask)}</ul>
                )}

                {(view === 'all' || view === 'starred') && completedList.length > 0 && (
                  <div className="completed-section">
                    <button
                      className="completed-toggle"
                      aria-expanded={completedOpen}
                      onClick={() => setCompletedOpen(o => !o)}
                    >
                      {completedOpen ? '▾' : '▸'} Completed ({completedList.length})
                    </button>
                    {completedOpen && (
                      <ul className="task-list">{completedList.map(renderTask)}</ul>
                    )}
                  </div>
                )}

                {view === 'completed' && completedList.length > 0 && (
                  <ul className="task-list">{completedList.map(renderTask)}</ul>
                )}

                {nothingShown && <p className="empty">No tasks yet. Add your first one above and make today a great one.</p>}
              </>
            )}
          </section>
        </main>
      </div>
    </div>
  )
}

export default App