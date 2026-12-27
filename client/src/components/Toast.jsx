import { useEffect } from 'react'
export function Toast({ message, onClose }) {
  useEffect(() => { if (!message || !onClose) return undefined; const timer = setTimeout(onClose, 3000); return () => clearTimeout(timer) }, [message, onClose])
  return message ? <div className="toast" role="status">{message}</div> : null
}
