import { useEffect, useRef, useState } from 'react'

// Dropdown anchored to a header button.
// Closes on outside click or Escape.
// panelClassName lets a specific menu (like Account) get its own styling.
export default function HeaderMenu({ label, trigger, panelClassName = '', children }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)

  useEffect(() => {
    if (!open) return

    const onPointer = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const close = () => setOpen(false)

  return (
    <div className="header-menu" ref={rootRef}>
      <button
        type="button"
        className={`icon-btn header-menu-trigger ${open ? 'open' : ''}`}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        {trigger}
      </button>

      {open && (
        <div
          className={`header-menu-panel ${panelClassName}`}
          role="menu"
          aria-label={label}
        >
          {typeof children === 'function' ? children({ close }) : children}
        </div>
      )}
    </div>
  )
}