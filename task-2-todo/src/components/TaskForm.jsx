import { useState, useEffect } from 'react'
import { validateTask, TITLE_MAX } from '../utils/validation'
import { toISO, toHM } from '../utils/dates'
import { PROTECTED_LIST } from '../utils/lists'

const EMPTY_FORM = { title: '', category: PROTECTED_LIST, priority: 'Medium', dueDate: '', dueTime: '' }

export default function TaskForm({ onAdd, existingTitles = [], lists = [] }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Hide the confirmation after a short delay
  useEffect(() => {
    if (!success) return
    const id = setTimeout(() => setSuccess(''), 2500)
    return () => clearTimeout(id)
  }, [success])

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm(prev => {
      const next = { ...prev, [name]: value }
      // Clearing the date also clears the time
      if (name === 'dueDate' && !value) next.dueTime = ''
      return next
    })
    setError('')
    setSuccess('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const now = new Date()
    const validationError = validateTask({
      title: form.title,
      dueDate: form.dueDate,
      dueTime: form.dueTime,
      existingTitles,
      today: toISO(now),
      nowTime: toHM(now),
    })
    if (validationError) {
      setError(validationError)
      setSuccess('')
      return
    }

    onAdd({
      title: form.title.trim(),
      category: form.category,
      priority: form.priority,
      dueDate: form.dueDate,
      dueTime: form.dueTime,
    })
    setSuccess(form.dueTime ? 'Task set' : 'Task added')
    setForm(EMPTY_FORM)
    setError('')
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="form-row">
        <input
          id="new-task-title"
          name="title"
          placeholder="What needs to be done?"
          value={form.title}
          onChange={handleChange}
          maxLength={TITLE_MAX}
          aria-label="Task title"
          aria-invalid={!!error}
        />
        <button type="submit">Add Task</button>
      </div>

      <div className="form-row">
        <select id="new-task-category" name="category" value={form.category} onChange={handleChange}>
          {lists.map(list => (
            <option key={list} value={list}>{list}</option>
          ))}
        </select>
        <select id="new-task-priority" name="priority" value={form.priority} onChange={handleChange}>
          <option value="Low">Low priority</option>
          <option value="Medium">Medium priority</option>
          <option value="High">High priority</option>
        </select>
        <input
          type="date"
          name="dueDate"
          value={form.dueDate}
          onChange={handleChange}
          aria-label="Due date"
        />
        <input
          type="time"
          name="dueTime"
          value={form.dueTime}
          onChange={handleChange}
          disabled={!form.dueDate}
          aria-label="Due time"
        />
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {success && (
        <p
          className="success"
          role="status"
          style={{ color: '#2e7d32', margin: '8px 0 0', fontWeight: 600 }}
        >
          {success}
        </p>
      )}
    </form>
  )
}