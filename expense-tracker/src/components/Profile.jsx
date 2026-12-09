import { useRef, useState } from 'react';
import Avatar from './Avatar';
import { updateProfile } from '../lib/auth';
import { PERIODS } from '../lib/finance';
import { resizeImage } from '../utils/image';
import { formatCurrency, formatDate } from '../utils/format';

export default function Profile({ user, data, onUserChange, onBack, startEditing = false }) {
  const [editing, setEditing] = useState(startEditing);
  const [form, setForm] = useState({ name: user.name, email: user.email, bio: user.bio });
  const [photo, setPhoto] = useState(user.photo);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef(null);
  const { plan, transactions } = data;

  const previewUser = { ...user, name: form.name || user.name, photo };
  const memberSince = user.createdAt ? formatDate(user.createdAt) : 'Before profiles were added';

  const pickPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setPhoto(await resizeImage(file));
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  const save = (e) => {
    e.preventDefault();
    try {
      onUserChange(updateProfile(user.id, { ...form, photo }));
      setEditing(false);
      setMessage('Profile updated.');
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  const cancel = () => {
    setForm({ name: user.name, email: user.email, bio: user.bio });
    setPhoto(user.photo);
    setError('');
    setEditing(false);
  };

  return (
    <div className="stack">
      <div className="topbar">
        <h2>My profile</h2>
        <button className="btn small" onClick={onBack}>Back</button>
      </div>
      {message && <p className="good">{message}</p>}

      <div className="two-col">
        <section className="card stack">
          {!editing ? (
            <div className="profile-view">
              <Avatar user={user} size={120} />
              <h2>{user.name}</h2>
              <p className="muted">{user.email}</p>
              <p className="bio">{user.bio || 'No bio yet. Add one to tell people about yourself.'}</p>
              <div className="member">Member since <strong>{memberSince}</strong></div>
              <button className="btn primary" onClick={() => { setMessage(''); setEditing(true); }}>
                Update profile
              </button>
            </div>
          ) : (
            <form className="stack" onSubmit={save}>
              <div className="photo-edit">
                <Avatar user={previewUser} size={120} />
                <div className="form-actions">
                  <button type="button" className="btn small" onClick={() => fileRef.current.click()}>Change photo</button>
                  {photo && <button type="button" className="btn small danger" onClick={() => setPhoto('')}>Remove</button>}
                </div>
                <small className="muted">JPG or PNG, max 2 MB</small>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickPhoto} />
              </div>

              <label>Full name
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label>Email
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </label>
              <label>Bio (optional)
                <textarea
                  rows="3"
                  maxLength="160"
                  placeholder="Tell us something about you..."
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                />
              </label>

              {error && <p className="error">{error}</p>}
              <div className="form-actions">
                <button type="button" className="btn" onClick={cancel}>Cancel</button>
                <button className="btn primary">Save changes</button>
              </div>
            </form>
          )}
        </section>

        <section className="card stack">
          <h3>Plan & activity</h3>
          {!plan ? (
            <p className="muted">No plan set yet. Create one to see it here.</p>
          ) : (
            <ul className="plain">
              <li>Tracking period: {PERIODS[plan.period]}</li>
              <li>Dates: {formatDate(plan.start)} – {formatDate(plan.end)}</li>
              <li>Expected income: {formatCurrency(plan.income)}</li>
              <li>Total budget: {formatCurrency(plan.budget)}</li>
              <li>Savings goal: {formatCurrency(plan.savingsGoal)}</li>
              <li>Reminder lead time: {plan.reminderDays} day(s)</li>
            </ul>
          )}
          <ul className="plain">
            <li>Transactions recorded: {transactions.length}</li>
            <li>Planned payments: {plan ? plan.payments.length : 0} ({plan ? plan.payments.filter((p) => p.paid).length : 0} paid)</li>
          </ul>
        </section>
      </div>
    </div>
  );
}