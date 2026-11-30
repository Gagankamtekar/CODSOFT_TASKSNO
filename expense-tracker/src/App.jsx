import { useState } from 'react';
import useLocalStorage from './hooks/useLocalStorage';
import SummaryCards from './components/SummaryCards';
import TransactionForm from './components/TransactionForm';
import TransactionList from './components/TransactionList';
import './App.css';

export default function App() {
  const [transactions, setTransactions] = useLocalStorage('expense-tracker-data', []);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState('all');

  const handleSubmit = (data) => {
    if (editing) {
      setTransactions((prev) =>
        prev.map((t) => (t.id === editing.id ? { ...data, id: editing.id } : t))
      );
      setEditing(null);
    } else {
      setTransactions((prev) => [{ ...data, id: crypto.randomUUID() }, ...prev]);
    }
  };

  const handleDelete = (id) => {
    if (!window.confirm('Delete this transaction?')) return;
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    if (editing?.id === id) setEditing(null);
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Expense Tracker</h1>
      </header>

      <main>
        <SummaryCards transactions={transactions} />

        <div className="layout">
          <TransactionForm
            // The key forces a fresh form when switching between add and edit
            key={editing?.id ?? 'new'}
            editing={editing}
            onSubmit={handleSubmit}
            onCancel={() => setEditing(null)}
          />

          <TransactionList
            transactions={transactions}
            filter={filter}
            onFilterChange={setFilter}
            onEdit={setEditing}
            onDelete={handleDelete}
          />
        </div>
      </main>
    </div>
  );
}