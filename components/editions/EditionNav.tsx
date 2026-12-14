import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Menu, X } from 'lucide-react'
import './edition-nav.css'

export default function EditionNav({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const toggle = useRef<HTMLButtonElement>(null)
  const links = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!open) return
    function dismiss(event: Event) {
      const target = event.target as Node
      if (!links.current?.contains(target) && !toggle.current?.contains(target)) setOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        toggle.current?.focus()
      }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  return (
    <>
      <button
        ref={toggle}
        className="edition-toggle"
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <nav id={id} ref={links} aria-label="Main" onClick={() => setOpen(false)}>
        {children}
      </nav>
    </>
  )
}
