import { formatCurrency } from '../utils/format';

export default function SummaryCards({ transactions }) {
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const totalExpenses = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const balance = totalIncome - totalExpenses;

  const cards = [
    { label: 'Total Income', value: totalIncome, className: 'income' },
    { label: 'Total Expenses', value: totalExpenses, className: 'expense' },
    {
      label: 'Current Balance',
      value: balance,
      className: balance >= 0 ? 'balance-positive' : 'balance-negative',
    },
  ];

  return (
    <section className="summary-grid">
      {cards.map((card) => (
        <div key={card.label} className={`summary-card ${card.className}`}>
          <p className="summary-label">{card.label}</p>
          <h2 className="summary-value">{formatCurrency(card.value)}</h2>
        </div>
      ))}
    </section>
  );
}