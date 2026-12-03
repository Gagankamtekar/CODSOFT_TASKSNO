import { useEffect } from 'react'

const SECTIONS = [
  {
    title: 'Add a task',
    text: 'Type a title in the "What needs to be done?" box. Click the box to show category, priority, date and time options, then press Add Task.',
  },
  {
    title: 'Reminders',
    text: 'A task with a due time appears in Reminders when that time arrives. Use Snooze to delay it, or Done to complete it.',
  },
  {
    title: 'Edit or delete',
    text: 'Click Edit to change a task, or Delete to remove it. While editing, press Enter to save and Escape to cancel.',
  },
  {
    title: 'Complete a task',
    text: 'Click the circle beside a task to mark it done. Completed tasks move into the Completed section.',
  },
  {
    title: 'Calendar',
    text: 'Open Calendar in the sidebar to see tasks by day. Click a day to open it, and click a task chip to mark it done.',
  },
  {
    title: 'Notifications and sound',
    text: 'Turn on browser notifications under Settings to get reminders even when this tab is closed. You can turn reminder sound on or off there too.',
  },
  {
    title: 'Search and filter',
    text: 'Use the search bar at the top, and pick a category in the sidebar to narrow the list.',
  },
]

export default function HelpModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h2 id="help-title">How to use My To-Do List</h2>
          <button type="button" className="icon-btn" aria-label="Close help" onClick={onClose}>
            ✕
          </button>
        </div>

        <dl className="help-list">
          {SECTIONS.map(section => (
            <div key={section.title} className="help-item">
              <dt>{section.title}</dt>
              <dd>{section.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}