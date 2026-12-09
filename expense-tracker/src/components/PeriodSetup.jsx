import { useState } from 'react';
import { EXPENSE_CATEGORIES, PERIODS, periodRange } from '../lib/finance';
import { formatCurrency } from '../utils/format';

const OPTIONS = [
  { key: 'daily', title: 'Daily', hint: "Track today's expenses", badge: 'clock' },
  { key: 'monthly', title: 'Monthly', hint: 'Track this calendar month', badge: 'clock' },
  { key: 'yearly', title: 'Yearly', hint: 'Track this calendar year', badge: 'chart' },
];

const HINTS = { daily: 'Today only', monthly: 'This calendar month', yearly: 'This calendar year' };
const blankPayment = () => ({ name: '', category: 'Bills', amount: '', dueDate: '' });

function PeriodIcon({ badge }) {
  return (
    <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true">
      <rect x="10" y="14" width="46" height="46" rx="8" fill="#ecfdf8" stroke="#0f766e" strokeWidth="3" />
      <rect x="10" y="14" width="46" height="12" rx="6" fill="#0f766e" />
      <rect x="20" y="8" width="4" height="12" rx="2" fill="#0f766e" />
      <rect x="42" y="8" width="4" height="12" rx="2" fill="#0f766e" />
      <circle cx="52" cy="52" r="11" fill="#1e3a5f" />
      {badge === 'clock' ? (
        <path d="M52 46v6l4 3" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      ) : (
        <path d="M48 56v-4M52 56v-8M56 56v-6" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      )}
    </svg>
  );
}

export default function PeriodSetup({ onSave }) {
  const [picked, setPicked] = useState('daily');
  const [period, setPeriod] = useState(null);
  const [form, setForm] = useState({ income: '', budget: '', savingsGoal: '', reminderDays: '3' });
  const [planned, setPlanned] = useState(Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c, ''])));
  const [payments, setPayments] = useState([]);
  const [error, setError] = useState('');

  if (!period) {
    return (
      <section className="picker">
        <div className="picker-head">
          <h2>How do you want to <span className="accent">track expenses?</span></h2>
          <p className="muted">Your dashboard is built around the period you choose.</p>
        </div>

        <div className="period-cards">
          {OPTIONS.map((o) => {
            const active = picked === o.key;
            return (
              <button key={o.key} className={`period-card ${active ? 'active' : ''}`} onClick={() => setPicked(o.key)}>
                <PeriodIcon badge={o.badge} />
                <strong>{o.title}</strong>
                <span className="muted">{o.hint}</span>
                <span className={`pick-pill ${active ? 'on' : ''}`}>
                  {active ? '✓ Selected' : 'Choose Period'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="continue-row">
          <button className="btn primary" onClick={() => setPeriod(picked)}>Continue</button>
        </div>

        <div className="tip">
          <strong>Smart Tip!</strong>
          <span>You can change your tracking period later from the Change period button.</span>
        </div>
      </section>
    );
  }

  const income = Number(form.income) || 0;
  const budget = Number(form.budget) || 0;
  const savingsGoal = Number(form.savingsGoal) || 0;
  const overPlanned = budget + savingsGoal > income && income > 0;

  const updatePayment = (i, patch) =>
    setPayments(payments.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));

  const submit = (e) => {
    e.preventDefault();
    if (!(budget > 0)) return setError('Enter a total budget greater than 0.');
    if (income < 0 || savingsGoal < 0) return setError('Income and savings goal cannot be negative.');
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
      categories: Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c, Number(planned[c]) || 0])),
      payments: payments.map((p) => ({ ...p, id: crypto.randomUUID(), amount: Number(p.amount), paid: false })),
    });
  };

  return (
    <form className="card stack" onSubmit={submit}>
      <h2>Set up your {PERIODS[period].toLowerCase()} plan</h2>
      <p className="muted">{HINTS[period]}</p>

      <div className="grid-3">
        <label>Expected income<input type="number" min="0" value={form.income} onChange={(e) => setForm({ ...form, income: e.target.value })} /></label>
        <label>Total budget<input type="number" min="0" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} /></label>
        <label>Savings goal<input type="number" min="0" value={form.savingsGoal} onChange={(e) => setForm({ ...form, savingsGoal: e.target.value })} /></label>
      </div>
      {overPlanned && <p className="warn">Budget plus savings goal is more than your expected income.</p>}

      <fieldset>
        <legend>Planned spending by category</legend>
        <div className="grid-3">
          {EXPENSE_CATEGORIES.map((c) => (
            <label key={c}>{c}
              <input type="number" min="0" value={planned[c]} onChange={(e) => setPlanned({ ...planned, [c]: e.target.value })} />
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Planned payments</legend>
        {payments.map((p, i) => (
          <div className="payment-row" key={i}>
            <input placeholder="Name, e.g. House rent" value={p.name} onChange={(e) => updatePayment(i, { name: e.target.value })} />
            <select value={p.category} onChange={(e) => updatePayment(i, { category: e.target.value })}>
              {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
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
      <p className="muted">Planned categories total {formatCurrency(Object.values(planned).reduce((t, v) => t + (Number(v) || 0), 0))}.</p>
      <div className="form-actions">
        <button type="button" className="btn" onClick={() => setPeriod(null)}>Back</button>
        <button className="btn primary">Create my dashboard</button>
      </div>
    </form>
  );
}