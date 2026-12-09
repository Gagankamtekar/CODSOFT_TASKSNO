import { useState } from 'react';
import { PERIODS, SUGGESTED_CATEGORIES, periodRange } from '../lib/finance';
import { formatCurrency } from '../utils/format';

const PERIOD_OPTIONS = [
  { key: 'daily', title: 'Daily', hint: "Track today's expenses", icon: 'clock' },
  { key: 'monthly', title: 'Monthly', hint: 'Track this calendar month', icon: 'clock' },
  { key: 'yearly', title: 'Yearly', hint: 'Track this calendar year', icon: 'chart' },
];

function PeriodIcon({ icon }) {
  return (
    <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true">
      <rect x="10" y="14" width="46" height="46" rx="8" fill="#ecfdf8" stroke="#0f766e" strokeWidth="3" />
      <rect x="10" y="14" width="46" height="12" rx="6" fill="#0f766e" />
      <rect x="20" y="8" width="4" height="12" rx="2" fill="#0f766e" />
      <rect x="42" y="8" width="4" height="12" rx="2" fill="#0f766e" />
      <circle cx="52" cy="52" r="11" fill="#1e3a5f" />
      {icon === 'clock' ? (
        <path d="M52 46v6l4 3" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      ) : (
        <path d="M48 56v-4M52 56v-8M56 56v-6" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      )}
    </svg>
  );
}

const HINTS = { daily: 'Today only', monthly: 'This calendar month', yearly: 'This calendar year' };
const blankPayment = () => ({ name: '', category: '', amount: '', dueDate: '' });

export default function PeriodSetup({ onSave }) {
  const [period, setPeriod] = useState('daily');
  const [form, setForm] = useState({ income: '', budget: '', savingsGoal: '', reminderDays: '3' });
  const [planned, setPlanned] = useState({}); // { categoryName: amountAsString }
  const [custom, setCustom] = useState('');
  const [payments, setPayments] = useState([]);
  const [error, setError] = useState('');

  const categoryNames = Object.keys(planned);
  const income = Number(form.income) || 0;
  const budget = Number(form.budget) || 0;
  const savingsGoal = Number(form.savingsGoal) || 0;
  const overPlanned = budget + savingsGoal > income && income > 0;
  const plannedTotal = Object.values(planned).reduce((t, v) => t + (Number(v) || 0), 0);

  const addCategory = (name) => {
    const clean = name.trim();
    if (!clean) return;
    if (planned[clean] !== undefined) return setError(`"${clean}" is already added.`);
    setPlanned({ ...planned, [clean]: '' });
    setError('');
  };

  const removeCategory = (name) => {
    const next = { ...planned };
    delete next[name];
    setPlanned(next);
  };

  const setAmount = (name, value) => setPlanned({ ...planned, [name]: value });

  const updatePayment = (i, patch) =>
    setPayments(payments.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));

  const submit = (e) => {
    e.preventDefault();
    if (!(budget > 0)) return setError('Enter a total budget greater than 0.');
    if (income < 0 || savingsGoal < 0) return setError('Income and savings goal cannot be negative.');
    if (categoryNames.length === 0) return setError('Add at least one spending category.');
    if (payments.some((p) => !p.name || !(Number(p.amount) > 0) || !p.dueDate)) {
      return setError('Each planned payment needs a name, amount and due date.');
    }
    setError('');
    onSave({
      ...periodRange(period),
      period,
      income,
      budget,
      savingsGoal,
      reminderDays: Number(form.reminderDays) || 3,
      categories: Object.fromEntries(categoryNames.map((c) => [c, Number(planned[c]) || 0])),
      payments: payments.map((p) => ({
        ...p,
        category: p.category || categoryNames[0],
        id: crypto.randomUUID(),
        amount: Number(p.amount),
        paid: false,
      })),
    });
  };

  return (
    <form className="card stack" onSubmit={submit}>
      <h2>Set up your {PERIODS[period].toLowerCase()} plan</h2>

      <div className="period-cards">
        {PERIOD_OPTIONS.map((o) => {
          const on = o.key === period;
          return (
            <button type="button" key={o.key} className={`period-card ${on ? 'active' : ''}`} onClick={() => setPeriod(o.key)}>
              <PeriodIcon icon={o.icon} />
              <strong>{o.title}</strong>
              <span className="muted">{o.hint}</span>
              <span className={`pick-pill ${on ? 'on' : ''}`}>{on ? '✓ Selected' : 'Choose Period'}</span>
            </button>
          );
        })}
      </div>

      <div className="grid-3">
        <label>Expected income<input type="number" min="0" value={form.income} onChange={(e) => setForm({ ...form, income: e.target.value })} /></label>
        <label>Total budget<input type="number" min="0" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} /></label>
        <label>Savings goal<input type="number" min="0" value={form.savingsGoal} onChange={(e) => setForm({ ...form, savingsGoal: e.target.value })} /></label>
      </div>
      {overPlanned && <p className="warn">Budget plus savings goal is more than your expected income.</p>}

      <fieldset>
        <legend>Planned spending by category</legend>
        <p className="muted">Suggested categories (click to add):</p>
        <div className="chips">
          {SUGGESTED_CATEGORIES.map((c) => (
            <button type="button" key={c} className="chip" disabled={planned[c] !== undefined} onClick={() => addCategory(c)}>
              + {c}
            </button>
          ))}
        </div>

        {categoryNames.length > 0 && (
          <div className="grid-3">
            {categoryNames.map((c) => (
              <div key={c} className="amount-cell">
                <span className="cat-head">
                  {c}
                  <button type="button" className="x" onClick={() => removeCategory(c)} aria-label={`Remove ${c}`}>✕</button>
                </span>
                <span className="rupee">
                  <span>₹</span>
                  <input type="number" min="0" value={planned[c]} onChange={(e) => setAmount(c, e.target.value)} />
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="custom-row">
          <input
            placeholder="Custom category name"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addCategory(custom);
                setCustom('');
              }
            }}
          />
          <button type="button" className="btn small" onClick={() => { addCategory(custom); setCustom(''); }}>
            + Add custom category
          </button>
        </div>
      </fieldset>

      <fieldset>
        <legend>Planned payments</legend>
        {payments.map((p, i) => (
          <div className="payment-row" key={i}>
            <input placeholder="Name, e.g. House rent" value={p.name} onChange={(e) => updatePayment(i, { name: e.target.value })} />
            <select value={p.category || categoryNames[0] || ''} onChange={(e) => updatePayment(i, { category: e.target.value })}>
              {categoryNames.map((c) => <option key={c}>{c}</option>)}
            </select>
            <input type="number" min="0" placeholder="Amount" value={p.amount} onChange={(e) => updatePayment(i, { amount: e.target.value })} />
            <input type="date" value={p.dueDate} onChange={(e) => updatePayment(i, { dueDate: e.target.value })} />
            <button type="button" className="btn small danger" onClick={() => setPayments(payments.filter((_, idx) => idx !== i))}>Remove</button>
          </div>
        ))}
        <button type="button" className="btn small" onClick={() => setPayments([...payments, blankPayment()])}>+ Add payment</button>
      </fieldset>

      <label>Remind me this many days before a payment is due
        <input type="number" min="0" value={form.reminderDays} onChange={(e) => setForm({ ...form, reminderDays: e.target.value })} />
      </label>

      {error && <p className="error">{error}</p>}
      <p className="muted">Planned categories total {formatCurrency(plannedTotal)}.</p>
      <div className="form-actions">
        <button className="btn primary">Create my dashboard</button>
      </div>
    </form>
  );
}