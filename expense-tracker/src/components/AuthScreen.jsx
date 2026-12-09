import { useState } from 'react';
import { login, signup } from '../lib/auth';

export default function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isSignup = mode === 'signup';

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (isSignup && form.password.length < 8) return setError('Password must be at least 8 characters.');
    setBusy(true);
    try {
      onAuth(isSignup ? await signup(form) : await login(form));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card auth">
      <h2>{isSignup ? 'Create your account' : 'Welcome back'}</h2>
      <form onSubmit={submit} className="stack">
        {isSignup && (
          <label>Name
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
        )}
        <label>Email
          <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        <label>Password
          <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn primary" disabled={busy}>{isSignup ? 'Sign up' : 'Log in'}</button>
      </form>
      <p className="muted center">
        {isSignup ? 'Already have an account?' : 'New here?'}{' '}
        <button className="link" onClick={() => { setMode(isSignup ? 'login' : 'signup'); setError(''); }}>
          {isSignup ? 'Log in' : 'Sign up'}
        </button>
      </p>
    </section>
  );
}