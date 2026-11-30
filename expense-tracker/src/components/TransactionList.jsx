import { CATEGORIES } from '../utils/constants';
import { formatCurrency, formatDate } from '../utils/format';

export default function TransactionList({
  transactions,
  filter,
  onFilterChange,
  onEdit,
  onDelete,
}) {
  const filtered = transactions
    .filter((t) => {
      if (filter === 'all') return true;
      if (filter === 'income') return t.type === 'income';
      return t.category === filter; // expense category filter
    })
    .sort((a, b) => b.date.localeCompare(a.date)); // newest first

  return (
    <section className="transaction-list">
      <div className="list-header">
        <h2>Transaction History</h2>
        <select value={filter} onChange={(e) => onFilterChange(e.target.value)}>
          <option value="all">All transactions</option>
          <option value="income">Income only</option>
          <optgroup label="Expense categories">
            {CATEGORIES.expense.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      {filtered.length === 0 ? (
        <p className="empty">No transactions yet.</p>
      ) : (
        <ul>
          {filtered.map((t) => (
            <li key={t.id} className={`transaction-item ${t.type}`}>
              <div className="transaction-info">
                <strong>{t.description || t.category}</strong>
                <span className="meta">
                  {formatDate(t.date)} · <span className="badge">{t.category}</span>
                </span>
              </div>

              <div className="transaction-right">
                <span className={`amount ${t.type}`}>
                  {t.type === 'income' ? '+' : '-'}
                  {formatCurrency(t.amount)}
                </span>
                <div className="item-actions">
                  <button className="btn small" onClick={() => onEdit(t)}>
                    Edit
                  </button>
                  <button className="btn small danger" onClick={() => onDelete(t.id)}>
                    Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}