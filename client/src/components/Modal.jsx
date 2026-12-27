import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
export function Modal({ open, title, onClose, children, footer }) {
  const dialogRef = useRef(null)
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose }, [onClose])
  useEffect(() => {
    if (!open) return undefined
    const previous = document.activeElement
    const focusable = () => [...(dialogRef.current?.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])') || [])]
    requestAnimationFrame(() => focusable()[0]?.focus())
    const onKeyDown = (event) => {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current?.(); return }
      if (event.key === 'Tab') {
        const items = focusable()
        if (!items.length) return
        const first = items[0], last = items[items.length - 1]
        if (!dialogRef.current?.contains(document.activeElement)) { event.preventDefault(); (event.shiftKey ? last : first).focus() }
        else if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('keydown', onKeyDown); previous?.focus?.() }
  }, [open])
  if (!open) return null
  return <div className="overlay modal-overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose?.()}><section ref={dialogRef} className="modal" role="dialog" aria-modal="true" aria-label={title} tabIndex="-1"><header className="drawer-header"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button></header><div className="modal-body">{children}</div>{footer && <footer className="drawer-footer">{footer}</footer>}</section></div>
}
