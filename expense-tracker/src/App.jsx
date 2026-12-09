import { useEffect, useState } from 'react';
import AuthScreen from './components/AuthScreen';
import PeriodSetup from './components/PeriodSetup';
import Dashboard from './components/Dashboard';
import Profile from './components/Profile';
import Avatar from './components/Avatar';
import { currentUser, loadUserData, logout, saveUserData } from './lib/auth';
import './App.css';

export default function App() {
  const [user, setUser] = useState(() => currentUser());
  const [data, setData] = useState(() => (user ? loadUserData(user.id) : null));
  const [view, setView] = useState('home');
  const [startEdit, setStartEdit] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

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
  } else if (!data.plan) {
    content = <PeriodSetup onSave={(plan) => setData({ ...data, plan })} />;
  } else {
    content = (
      <Dashboard
        user={user}
        data={data}
        onUpdate={setData}
        onNewPeriod={() => setData({ ...data, plan: null })}
        onLogout={signOut}
        onProfile={() => openProfile(false)}
      />
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Smart Expense Tracker</h1>
        {user && (
          <div className="user-menu">
            <button className="user-chip" onClick={() => setMenuOpen((o) => !o)}>
              <Avatar user={user} size={40} />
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
        )}
      </header>
      <main>{content}</main>
    </div>
  );
}