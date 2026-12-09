import { useState } from 'react';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PERIODS, getReminders, summarize, todayISO } from '../lib/finance';
import { formatCurrency, formatDate } from '../utils/format';

const blankTxn = (type = 'expense') => ({
  type,
  amount: '',
  date: todayISO(),
  category: (type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES)[0],
  description: '',
});

export default function Dashboard({ user, data, onUpdate, onNewPeriod, onLogout, onProfile }) {
  const { plan, transactions } = data;
  const [txn, setTxn] = useState(blankTxn());
  const [error, setError] = useState('');
  const s = summarize(plan, transactions);
  const reminders = getReminders(plan, s);
  const ended = todayISO() > plan.end;
  const categories = txn.type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  const addTransaction = (e) => {
    e.preventDefault();
    const amount = Number(txn.amount);
    if (!(amount > 0)) return setError('Enter an amount greater than 0.');
    if (txn.date < plan.start || txn.date > plan.end) {
      return setError(`Date must be between ${formatDate(plan.start)} and ${formatDate(plan.end)}.`);
    }
    onUpdate({ ...data, transactions: [{ ...txn, amount, id: crypto.randomUUID() }, ...transactions] });
    setTxn({ ...blankTxn(txn.type), category: txn.category, date: txn.date });
    setError('');
  };

  const deleteTxn = (id) => {
    if (window.confirm('Delete this transaction?')) {
      onUpdate({ ...data, transactions: transactions.filter((t) => t.id !== id) });
    }
  };

  const markPaid = (p) =>
    onUpdate({
      ...data,
      plan: { ...plan, payments: plan.payments.map((x) => (x.id === p.id ? { ...x, paid: true } : x)) },
      transactions: [
        { id: crypto.randomUUID(), type: 'expense', amount: p.amount, category: p.category, description: `Payment: ${p.name}`, date: todayISO() },
        ...transactions,
      ],
    });

  const stats = [
    { label: 'Total Income', value: formatCurrency(s.income) },
    { label: 'Total Expenses', value: formatCurrency(s.expenses) },
    { label: 'Remaining Balance', value: formatCurrency(s.balance), tone: s.balance < 0 ? 'danger' : '' },
    { label: 'Savings', value: formatCurrency(s.saved), sub: plan.savingsGoal ? `Goal ${formatCurrency(plan.savingsGoal)}` : 'No goal set' },
    { label: 'Budget Used', value: `${Math.round(s.budgetUsed * 100)}%`, sub: `of ${formatCurrency(plan.budget)}` },
  ];

  const sortedTxns = [...s.inPeriod].sort((a, b) => b.date.localeCompare(a.date));
  const sortedPayments = [...plan.payments].sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  return (
    <div className="stack">
      <div className="topbar">
        <div>
          <h2>Hi {user.name.split(' ')[0]}, your {PERIODS[plan.period].toLowerCase()} plan</h2>
          <p className="muted">{formatDate(plan.start)} – {formatDate(plan.end)}</p>
        </div>
        <div className="form-actions">
            <button className="btn small" onClick={onProfile}>My profile</button>
          <button className="btn small" onClick={onNewPeriod}>Change period</button>
          <button className="btn small" onClick={onLogout}>Log out</button>        </div>
      </div>

      {ended && (
        <section className="card stack">
          <h2>Period summary</h2>
          <p className="muted">This {PERIODS[plan.period].toLowerCase()} period has ended.</p>
          <table className="report">
            <thead><tr><th>Category</th><th>Planned</th><th>Actual</th><th>Difference</th></tr></thead>
            <tbody>
              {EXPENSE_CATEGORIES.map((c) => {
                const planned = plan.categories[c] || 0;
                const actual = s.byCategory[c];
                return (
                  <tr key={c}>
                    <td>{c}</td>
                    <td>{formatCurrency(planned)}</td>
                    <td>{formatCurrency(actual)}</td>
                    <td className={planned - actual < 0 ? 'danger' : ''}>{formatCurrency(planned - actual)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <ul className="plain">
            <li>Total income: {formatCurrency(s.income)}</li>
            <li>Total expenses: {formatCurrency(s.expenses)}</li>
            <li>Total savings: {formatCurrency(s.saved)}</li>
            <li>Remaining balance: {formatCurrency(s.balance)}</li>
            <li>Pending payments: {s.pendingPayments.length ? s.pendingPayments.map((p) => p.name).join(', ') : 'none'}</li>
            <li>Savings goal: {plan.savingsGoal ? (s.goalProgress >= 1 ? 'achieved' : `${Math.round(s.goalProgress * 100)}% reached`) : 'not set'}</li>
          </ul>
          <button className="btn primary" onClick={onNewPeriod}>Start a new period</button>
        </section>
      )}

      <section className="stats">
        {stats.map((st) => (
          <div key={st.label} className={`card stat ${st.tone || ''}`}>
            <span className="muted">{st.label}</span>
            <strong>{st.value}</strong>
            {st.sub && <small className="muted">{st.sub}</small>}
          </div>
        ))}
      </section>

      {reminders.length > 0 && (
        <section className="card">
          <h3>Reminders</h3>
          <ul className="plain">
            {reminders.map((r, i) => <li key={i} className={`reminder ${r.tone}`}>{r.text}</li>)}
          </ul>
        </section>
      )}

      <div className="two-col">
        <form className="card stack" onSubmit={addTransaction}>
          <h3>Add transaction</h3>
          {ended ? <p className="muted">This period has ended. Start a new period to keep tracking.</p> : (
            <>
              <div className="grid-2">
                <label>Type
                  <select value={txn.type} onChange={(e) => setTxn({ ...txn, type: e.target.value, category: (e.target.value === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES)[0] })}>
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                </label>
                <label>Amount<input type="number" min="0" step="0.01" value={txn.amount} onChange={(e) => setTxn({ ...txn, amount: e.target.value })} /></label>
                <label>Category
                  <select value={txn.category} onChange={(e) => setTxn({ ...txn, category: e.target.value })}>
                    {categories.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
                <label>Date<input type="date" min={plan.start} max={plan.end} value={txn.date} onChange={(e) => setTxn({ ...txn, date: e.target.value })} /></label>
              </div>
              <label>Description<input value={txn.description} placeholder="e.g. Grocery run" onChange={(e) => setTxn({ ...txn, description: e.target.value })} /></label>
              {error && <p className="error">{error}</p>}
              <button className="btn primary">Add transaction</button>
            </>
          )}
        </form>

        <section className="card stack">
          <h3>Spending by category</h3>
          {EXPENSE_CATEGORIES.map((c) => {
            const planned = plan.categories[c] || 0;
            const actual = s.byCategory[c];
            const width = planned ? Math.min(actual / planned, 1) : actual ? 1 : 0;
            return (
              <div key={c} className="bar-row">
                <div className="bar-label"><span>{c}</span><span className="muted">{formatCurrency(actual)}{planned ? ` / ${formatCurrency(planned)}` : ''}</span></div>
                <div className="bar"><div className={`bar-fill ${actual > planned && planned ? 'over' : ''}`} style={{ width: `${width * 100}%` }} /></div>
              </div>
            );
          })}
        </section>
      </div>

      <section className="card">
        <h3>Planned payments</h3>
        {sortedPayments.length === 0 ? <p className="muted">No planned payments.</p> : (
          <ul className="plain">
            {sortedPayments.map((p) => (
              <li key={p.id} className="row">
                <span><strong>{p.name}</strong> · {p.category} · due {formatDate(p.dueDate)}</span>
                <span>
                  {formatCurrency(p.amount)}{' '}
                  {p.paid ? <span className="badge good">Paid</span> : (
                    <button className="btn small" disabled={ended} onClick={() => markPaid(p)}>Mark paid</button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h3>Transactions this period</h3>
        {sortedTxns.length === 0 ? <p className="muted">No transactions yet.</p> : (
          <ul className="plain">
            {sortedTxns.map((t) => (
              <li key={t.id} className="row">
                <span><strong>{t.description || t.category}</strong> <span className="muted">· {t.category} · {formatDate(t.date)}</span></span>
                <span className={t.type === 'income' ? 'good' : 'danger'}>
                  {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}{' '}
                  {!ended && <button className="btn small danger" onClick={() => deleteTxn(t.id)}>Delete</button>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}