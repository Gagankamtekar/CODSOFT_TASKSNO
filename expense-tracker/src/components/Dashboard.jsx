import { useState } from 'react';
import { INCOME_CATEGORIES, PERIODS, getReminders, summarize, todayISO } from '../lib/finance';
import { formatCurrency, formatDate } from '../utils/format';
import TransactionForm from './TransactionForm';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'paid', label: 'Paid' },
  { key: 'unpaid', label: 'Unpaid' },
];

const sumOf = (list) => list.reduce((t, p) => t + Number(p.amount), 0);

export default function Dashboard({ user, data, onUpdate, onNewPeriod, onLogout, onProfile }) {
  const { plan, transactions } = data;
  const [editingTxn, setEditingTxn] = useState(null);
  const [txnFilter, setTxnFilter] = useState('all');
  const [catFilters, setCatFilters] = useState({}); // { [categoryName]: 'all' | 'paid' | 'unpaid' }

  const s = summarize(plan, transactions);
  const reminders = getReminders(plan, s);
  const ended = todayISO() > plan.end;
  const expenseCats = Object.keys(plan.categories);
  const today = todayISO();

  // Group unpaid bills by category
  const unpaidByCat = Object.fromEntries(expenseCats.map((c) => [c, []]));
  s.pendingPayments.forEach((p) => {
    const key = unpaidByCat[p.category] ? p.category : expenseCats[0];
    if (key) unpaidByCat[key].push(p);
  });

  const totalPaid = s.expenses;
  const totalUnpaid = sumOf(s.pendingPayments);
  const leftAfterBills = plan.budget - totalPaid - totalUnpaid;

  const setCategoryFilter = (cat, mode) => {
    setCatFilters((prev) => ({ ...prev, [cat]: mode }));
  };

  const saveTransaction = (form) => {
    if (form.date < plan.start || form.date > plan.end) {
      return window.alert(`Date must be between ${formatDate(plan.start)} and ${formatDate(plan.end)}.`);
    }
    if (editingTxn) {
      onUpdate({
        ...data,
        transactions: transactions.map((t) => (t.id === editingTxn.id ? { ...t, ...form } : t)),
      });
      setEditingTxn(null);
    } else {
      onUpdate({ ...data, transactions: [{ ...form, id: crypto.randomUUID() }, ...transactions] });
    }
  };

  const startEdit = (t) => {
    setEditingTxn(t);
    document.getElementById('txn-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const deleteTxn = (id) => {
    if (window.confirm('Delete this transaction?')) {
      onUpdate({ ...data, transactions: transactions.filter((t) => t.id !== id) });
    }
  };

  // Marking a bill paid records it as an expense so category totals update automatically
  const markPaid = (p) =>
    onUpdate({
      ...data,
      plan: {
        ...plan,
        payments: plan.payments.map((x) => (x.id === p.id ? { ...x, paid: true } : x)),
      },
      transactions: [
        {
          id: crypto.randomUUID(),
          type: 'expense',
          amount: p.amount,
          category: p.category,
          description: `Payment: ${p.name}`,
          date: today,
        },
        ...transactions,
      ],
    });

  const stats = [
    { label: 'Total Income', value: formatCurrency(s.income) },
    { label: 'Total Expenses', value: formatCurrency(s.expenses) },
    { label: 'Remaining Balance', value: formatCurrency(s.balance), tone: s.balance < 0 ? 'danger' : '' },
    {
      label: 'Savings',
      value: formatCurrency(s.saved),
      sub: plan.savingsGoal ? `Goal ${formatCurrency(plan.savingsGoal)}` : 'No goal set',
    },
    {
      label: 'Budget Used',
      value: `${Math.round(s.budgetUsed * 100)}%`,
      sub: `of ${formatCurrency(plan.budget)}`,
    },
  ];

  const sortedTxns = [...s.inPeriod].sort((a, b) => b.date.localeCompare(a.date));

  const visibleTxns = sortedTxns.filter((t) => {
    if (txnFilter === 'all') return true;
    if (txnFilter === 'income') return t.type === 'income';
    return t.type === 'expense' && t.category === txnFilter;
  });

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
          <button className="btn small" onClick={onLogout}>Log out</button>
        </div>
      </div>

      {ended && (
        <section className="card stack">
          <h2>Period summary</h2>
          <p className="muted">This {PERIODS[plan.period].toLowerCase()} period has ended.</p>

          <div className="table-scroll">
            <table className="report">
              <thead>
                <tr><th>Category</th><th>Planned</th><th>Actual</th><th>Difference</th></tr>
              </thead>
              <tbody>
                {expenseCats.map((c) => {
                  const planned = plan.categories[c] || 0;
                  const actual = s.byCategory[c] || 0;
                  return (
                    <tr key={c}>
                      <td>{c}</td>
                      <td>{formatCurrency(planned)}</td>
                      <td>{formatCurrency(actual)}</td>
                      <td className={planned - actual < 0 ? 'danger' : ''}>
                        {formatCurrency(planned - actual)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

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

      <section className="card stack">
        <h3>Spending by category</h3>

        <div className="split">
          <div className="split-box paid">
            <span className="muted">Paid</span>
            <strong>{formatCurrency(totalPaid)}</strong>
          </div>
          <div className="split-box unpaid">
            <span className="muted">Unpaid bills</span>
            <strong>{formatCurrency(totalUnpaid)}</strong>
          </div>
          <div className="split-box">
            <span className="muted">Left after bills</span>
            <strong className={leftAfterBills < 0 ? 'danger' : ''}>{formatCurrency(leftAfterBills)}</strong>
          </div>
        </div>

        {expenseCats.length === 0 && <p className="muted">No categories in this plan.</p>}

        {expenseCats.map((c) => {
          const activeFilter = catFilters[c] || 'all';
          const planned = plan.categories[c] || 0;
          const paid = s.byCategory[c] || 0;
          const unpaidList = unpaidByCat[c];
          const unpaid = sumOf(unpaidList);
          const width = planned ? Math.min(paid / planned, 1) : paid ? 1 : 0;

          return (
            <div key={c} className="cat-block">
              <div className="cat-head-row">
                <div>
                  <strong>{c}</strong>{' '}
                  <span className="muted">
                    ({formatCurrency(paid)}{planned ? ` / ${formatCurrency(planned)}` : ''})
                  </span>
                </div>

                {/* Per-category All / Paid / Unpaid toggle */}
                <div className="seg seg-small">
                  {FILTERS.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      className={activeFilter === f.key ? 'on' : ''}
                      onClick={() => setCategoryFilter(c, f.key)}
                    >
                      {f.label}
                      {f.key === 'unpaid' && unpaidList.length > 0 ? ` (${unpaidList.length})` : ''}
                    </button>
                  ))}
                </div>
              </div>

              {/* Paid view (shown in 'all' and 'paid') */}
              {activeFilter !== 'unpaid' && (
                <>
                  <div className="bar">
                    <div
                      className={`bar-fill ${planned && paid > planned ? 'over' : ''}`}
                      style={{ width: `${width * 100}%` }}
                    />
                  </div>
                  <div className="bar-label">
                    <small className="good">Paid: {formatCurrency(paid)}</small>
                    {unpaid > 0 && <small className="warn">Unpaid: {formatCurrency(unpaid)}</small>}
                  </div>
                </>
              )}

              {/* Unpaid view (shown in 'all' and 'unpaid') */}
              {activeFilter !== 'paid' && (
                unpaidList.length > 0 ? (
                  <ul className="plain unpaid-list">
                    {unpaidList.map((p) => {
                      const overdue = p.dueDate < today;
                      return (
                        <li key={p.id} className="row">
                          <span>
                            {p.name} · due {formatDate(p.dueDate)}
                            {overdue && <span className="danger"> · overdue</span>}
                          </span>
                          <span>
                            {formatCurrency(p.amount)}{' '}
                            <button className="btn small" disabled={ended} onClick={() => markPaid(p)}>
                              Mark paid
                            </button>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  activeFilter === 'unpaid' && (
                    <small className="muted">No unpaid bills in {c}.</small>
                  )
                )
              )}
            </div>
          );
        })}
      </section>

      <div className="two-col">
        {ended ? (
          <section className="card stack">
            <h3>Add transaction</h3>
            <p className="muted">This period has ended. Start a new period to keep tracking.</p>
          </section>
        ) : (
          <div id="txn-form" className="card">
            <TransactionForm
              key={editingTxn?.id ?? 'new'}
              editing={editingTxn}
              categories={{ expense: expenseCats, income: INCOME_CATEGORIES }}
              onSubmit={saveTransaction}
              onCancel={() => setEditingTxn(null)}
            />
          </div>
        )}

        <section className="card stack">
          <div className="cat-head-row">
            <h3>Transactions this period</h3>
            <select value={txnFilter} onChange={(e) => setTxnFilter(e.target.value)}>
              <option value="all">All transactions</option>
              <option value="income">Income only</option>
              {expenseCats.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          {sortedTxns.length === 0 ? (
            <p className="muted">No transactions yet.</p>
          ) : visibleTxns.length === 0 ? (
            <p className="muted">No transactions match this filter.</p>
          ) : (
            <ul className="plain">
              {visibleTxns.map((t) => (
                <li key={t.id} className="row">
                  <span>
                    <strong>{t.description || t.category}</strong>{' '}
                    <span className="muted">· {t.category} · {formatDate(t.date)}</span>
                  </span>
                  <span className={t.type === 'income' ? 'good' : 'danger'}>
                    {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}{' '}
                    {!ended && (
                      <>
                        <button className="btn small" onClick={() => startEdit(t)}>Edit</button>{' '}
                        <button className="btn small danger" onClick={() => deleteTxn(t.id)}>Delete</button>
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}