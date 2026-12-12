import { useState } from 'react';
import { DEFAULT_CATEGORIES, SUGGESTED_CATEGORIES, periodRange } from '../lib/finance';
import { formatCurrency } from '../utils/format';

const STEPS = ['period', 'income', 'budget', 'savingsGoal', 'categories', 'payments', 'review'];
const NOUN = { daily: 'today', monthly: 'this month', yearly: 'this year' };
const QUESTIONS = {
  income: (n) => `How much income do you expect ${n}?`,
  budget: (n) => `How much do you plan to spend ${n}?`,
  savingsGoal: (n) => `How much do you want to save ${n}?`,
};
const PERIOD_OPTIONS = [
  { key: 'daily', title: 'Daily', hint: "Track today's expenses", icon: 'clock' },
  { key: 'monthly', title: 'Monthly', hint: 'Track this calendar month', icon: 'clock' },
  { key: 'yearly', title: 'Yearly', hint: 'Track this calendar year', icon: 'chart' },
];

const defaultsFor = (key) =>
  Object.fromEntries(Object.entries(DEFAULT_CATEGORIES[key]).map(([c, v]) => [c, v ? String(v) : '']));
const blankPayment = () => ({ name: '', category: '', amount: '', dueDate: '' });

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

export default function PeriodSetup({ onSave }) {
  const [step, setStep] = useState(0);
  const [period, setPeriod] = useState('daily');
  const [form, setForm] = useState({ income: '', budget: '', savingsGoal: '', reminderDays: '3' });
  const [planned, setPlanned] = useState(() => defaultsFor('daily'));
  const [payments, setPayments] = useState([]);
  const [custom, setCustom] = useState('');
  const [error, setError] = useState('');

  const current = STEPS[step];
  const noun = NOUN[period];
  const categoryNames = Object.keys(planned);
  const income = Number(form.income) || 0;
  const budget = Number(form.budget) || 0;
  const savingsGoal = Number(form.savingsGoal) || 0;
  const plannedTotal = Object.values(planned).reduce((t, v) => t + (Number(v) || 0), 0);
  const overPlanned = budget + savingsGoal > income && income > 0;

  const choosePeriod = (key) => {
    setPeriod(key);
    setPlanned(defaultsFor(key));
  };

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

  const validate = () => {
    if (current === 'budget' && !(budget > 0)) return 'Enter a budget greater than 0.';
    if (['income', 'savingsGoal'].includes(current) && Number(form[current]) < 0) return 'Enter 0 or more.';
    if (current === 'categories' && categoryNames.length === 0) return 'Add at least one category.';
    if (current === 'payments' && payments.some((p) => !p.name || !(Number(p.amount) > 0) || !p.dueDate)) {
      return 'Each payment needs a name, amount and due date.';
    }
    return '';
  };

  const next = () => {
    const msg = validate();
    if (msg) return setError(msg);
    setError('');
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };
  const back = () => {
    setError('');
    setStep((s) => Math.max(s - 1, 0));
  };

  const create = () => {
    if (!(budget > 0)) return setError('Enter a budget greater than 0.');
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

  const progress = () => (
    <div className="wizard-progress">
      <div className="progress"><span style={{ width: `${(step / (STEPS.length - 1)) * 100}%` }} /></div>
      <small className="muted">Step {step + 1} of {STEPS.length}</small>
    </div>
  );

  const nav = (label = 'Next') => (
    <div className="wizard-nav">
      {step > 0 ? <button type="button" className="btn" onClick={back}>Back</button> : <span />}
      <button type="button" className="btn primary" onClick={next}>{label}</button>
    </div>
  );

  const errorLine = error && <p className="error">{error}</p>;

  if (current === 'period') {
    return (
      <section className="card stack wizard">
        {progress()}
        <h2>How do you want to <span className="accent">track expenses?</span></h2>
        <p className="muted">Your dashboard is built around the period you choose.</p>
        <div className="period-cards">
          {PERIOD_OPTIONS.map((o) => {
            const on = o.key === period;
            return (
              <button type="button" key={o.key} className={`period-card ${on ? 'active' : ''}`} onClick={() => choosePeriod(o.key)}>
                <PeriodIcon icon={o.icon} />
                <strong>{o.title}</strong>
                <span className="muted">{o.hint}</span>
                <span className={`pick-pill ${on ? 'on' : ''}`}>{on ? '✓ Selected' : 'Choose Period'}</span>
              </button>
            );
          })}
        </div>
        {nav()}
      </section>
    );
  }

  if (['income', 'budget', 'savingsGoal'].includes(current)) {
    return (
      <section className="card stack wizard">
        {progress()}
        <h2>{QUESTIONS[current](noun)}</h2>
        <div className="rupee big">
          <span>₹</span>
          <input
            type="number"
            min="0"
            autoFocus
            value={form[current]}
            onChange={(e) => setForm({ ...form, [current]: e.target.value })}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); next(); } }}
          />
        </div>
        {errorLine}
        {nav()}
      </section>
    );
  }

  if (current === 'categories') {
    return (
      <section className="card stack wizard">
        {progress()}
        <h2>Your {noun} expenses</h2>
        <p className="muted">Common {period} expenses are filled in. Change amounts, remove any you don't need, or add your own.</p>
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
                  <button type="button" className="x" aria-label={`Remove ${c}`} onClick={() => removeCategory(c)}>✕</button>
                </span>
                <span className="rupee"><span>₹</span><input type="number" min="0" value={planned[c]} onChange={(e) => setAmount(c, e.target.value)} /></span>
              </div>
            ))}
          </div>
        )}
        <div className="custom-row">
          <input
            placeholder="Custom category name"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCategory(custom); setCustom(''); } }}
          />
          <button type="button" className="btn small" onClick={() => { addCategory(custom); setCustom(''); }}>+ Add custom category</button>
        </div>
        {errorLine}
        {nav()}
      </section>
    );
  }

  if (current === 'payments') {
    return (
      <section className="card stack wizard">
        {progress()}
        <h2>Any payments due {noun}?</h2>
        <p className="muted">Rent, EMI, bills or insurance. Skip this step if you have none.</p>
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
        {errorLine}
        {nav()}
      </section>
    );
  }

  return (
    <section className="card stack wizard">
      {progress()}
      <h2>Review your {noun} plan</h2>
      <div className="two-point">
        <div className="point">
          <span className="muted">Expenses</span>
          <strong>{formatCurrency(plannedTotal)}</strong>
          <small className="muted">{categoryNames.length} categories · {payments.length} payments</small>
        </div>
        <div className="point">
          <span className="muted">Income & savings</span>
          <strong>{formatCurrency(income)}</strong>
          <small className="muted">Savings goal {formatCurrency(savingsGoal)} · Budget {formatCurrency(budget)}</small>
        </div>
      </div>
      {overPlanned && <p className="warn">Budget plus savings goal is more than your income.</p>}
      {errorLine}
      <div className="wizard-nav">
        <button type="button" className="btn" onClick={back}>Back</button>
        <button type="button" className="btn primary" onClick={create}>Create my dashboard</button>
      </div>
    </section>
  );
}