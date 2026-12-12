import { useState } from 'react';
import { todayISO } from '../lib/finance';

export default function TransactionForm({ categories, onSubmit, editing, onCancel }) {
  const [form, setForm] = useState(
    editing ?? {
      type: 'expense',
      amount: '',
      category: categories.expense[0] ?? '',
      description: '',
      date: todayISO(),
    }
  );
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'type') {
      // Reset the category to the first valid one for the new type
      setForm((f) => ({ ...f, type: value, category: categories[value][0] ?? '' }));
    } else {
      setForm((f) => ({ ...f, [name]: value }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.amount || Number(form.amount) <= 0) {
      return setError('Please enter an amount greater than 0.');
    }
    if (!form.category) {
      return setError('Please choose a category.');
    }
    if (!form.date) {
      return setError('Please choose a date.');
    }
    setError('');
    onSubmit({ ...form, amount: Number(form.amount) });
    if (!editing) {
      setForm((f) => ({ ...f, amount: '', description: '' }));
    }
  };

  return (
    <form className="transaction-form" onSubmit={handleSubmit}>
      <h2>{editing ? 'Edit Transaction' : 'Add Transaction'}</h2>

      <div className="form-grid">
        <label>
          Type
          <select name="type" value={form.type} onChange={handleChange}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </label>

        <label>
          Amount
          <input
            type="number"
            name="amount"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={form.amount}
            onChange={handleChange}
          />
        </label>

        <label>
          Category
          <select name="category" value={form.category} onChange={handleChange}>
            {categories[form.type].map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </label>

        <label>
          Date
          <input type="date" name="date" value={form.date} onChange={handleChange} />
        </label>

        <label className="span-2">
          Description
          <input
            type="text"
            name="description"
            placeholder="e.g. Grocery run"
            value={form.description}
            onChange={handleChange}
          />
        </label>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="form-actions">
        <button type="submit" className="btn primary">
          {editing ? 'Save Changes' : 'Add Transaction'}
        </button>
        {editing && (
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}