import { useEffect, useState } from 'react';
import AuthScreen from './components/AuthScreen';
import PeriodSetup from './components/PeriodSetup';
import Dashboard from './components/Dashboard';
import Profile from './components/Profile';
import Avatar from './components/Avatar';
import { currentUser, loadUserData, logout, saveUserData } from './lib/auth';
import { PERIODS } from './lib/finance';
import { formatDate } from './utils/format';
import './App.css';

export default function App() {
  const [user, setUser] = useState(() => currentUser());
  const [data, setData] = useState(() => (user ? loadUserData(user.id) : null));
  const [view, setView] = useState('home'); // 'home' | 'dashboard' | 'profile'
  const [startEdit, setStartEdit] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const hasPlan = !!data?.plan;

  useEffect(() => {
    if (user && data) saveUserData(user.id, data);
  }, [user, data]);

  const signIn = (u) => {
    setUser(u);
    setData(loadUserData(u.id));
    setView('home');
  };

  const signOut = () => {
    logout();
    setUser(null);
    setData(null);
    setView('home');
    setMenuOpen(false);
  };

  const openProfile = (edit = false) => {
    setStartEdit(edit);
    setView('profile');
    setMenuOpen(false);
  };

  // Starting a new plan clears the old plan AND its transactions,
  // so the new dashboard starts empty.
  const newPlan = () => {
    if (
      data?.plan &&
      !window.confirm('Start a new plan? This clears your current plan and all its transactions.')
    ) {
      return;
    }
    setData({ plan: null, transactions: [] });
    setView('home');
    setMenuOpen(false);
  };

  let content;
  if (!user) {
    content = <AuthScreen onAuth={signIn} />;
  } else if (view === 'profile') {
    content = (
      <Profile
        user={user}
        data={data}
        onUserChange={setUser}
        onBack={() => setView('home')}
        startEditing={startEdit}
      />
    );
  } else if (!hasPlan) {
    content = (
      <PeriodSetup
        onSave={(plan) => {
          // Brand-new plan: start with no transactions
          setData({ plan, transactions: [] });
          setView('dashboard');
        }}
      />
    );
  } else if (view === 'dashboard') {
    content = (
      <Dashboard
        user={user}
        data={data}
        onUpdate={setData}
        onNewPeriod={newPlan}
        onLogout={signOut}
        onProfile={() => openProfile(false)}
      />
    );
  } else {
    content = (
      <section className="card stack center home-card">
        <h2>Your {PERIODS[data.plan.period].toLowerCase()} plan is active</h2>
        <p className="muted">{formatDate(data.plan.start)} – {formatDate(data.plan.end)}</p>
        <div className="form-actions center-actions">
          <button className="btn primary" onClick={() => setView('dashboard')}>Open Dashboard</button>
          <button className="btn" onClick={newPlan}>Create new plan</button>
        </div>
      </section>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <svg width="40" height="40" viewBox="0 0 44 44" aria-hidden="true">
            <rect x="4" y="12" width="36" height="26" rx="6" fill="#0f766e" />
            <rect x="26" y="21" width="14" height="10" rx="3" fill="#5eead4" />
            <circle cx="31" cy="26" r="2" fill="#fff" />
            <rect x="8" y="6" width="22" height="10" rx="3" fill="#fbbf24" />
          </svg>
          <strong>Expense</strong>
        </div>

        {user && (
          <>
            <nav className="header-nav">
              <button className={`nav-tab ${view === 'home' ? 'active' : ''}`} onClick={() => setView('home')}>
                Home
              </button>
              <button
                className={`nav-tab ${view === 'dashboard' ? 'active' : ''}`}
                disabled={!hasPlan}
                title={hasPlan ? '' : 'Create a plan on Home first'}
                onClick={() => setView('dashboard')}
              >
                Dashboard
              </button>
            </nav>

            <div className="user-menu">
              <button className="user-chip" onClick={() => setMenuOpen((o) => !o)}>
                <Avatar user={user} size={40} />
                <span className="chev">▾</span>
              </button>
              {menuOpen && (
                <div className="dropdown">
                  <div className="dropdown-head">
                    <Avatar user={user} size={44} />
                    <div>
                      <strong>{user.name}</strong>
                      <small>{user.email}</small>
                    </div>
                  </div>
                  <button onClick={() => openProfile(true)}>Update profile</button>
                  <button onClick={() => openProfile(false)}>My profile</button>
                  <button onClick={signOut}>Log out</button>
                </div>
              )}
            </div>
          </>
        )}
      </header>
      <main>{content}</main>
    </div>
  );
}