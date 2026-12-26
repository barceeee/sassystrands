import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import './Toast.css'

const ToastContext = createContext(null)

let globalPush = null
export function pushToast(message, kind = 'success') {
  if (message) globalPush?.(String(message), kind)
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const seq = useRef(0)

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id))
  }, [])

  const show = useCallback((message, kind = 'success', ms = 4200) => {
    if (!message) return
    const id = ++seq.current
    setToasts((list) => {
      // Avoid duplicate stacked bubbles with identical message & kind.
      const next = list.filter((t) => !(t.message === message && t.kind === kind))
      return [...next.slice(-3), { id, message, kind }]
    })
    if (ms > 0) setTimeout(() => dismiss(id), ms)
  }, [dismiss])

  globalPush = show

  const value = useMemo(() => ({ show, dismiss }), [show, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div className="toast-stack" role="region" aria-live="polite" aria-label="Notifications">
          {toasts.map((t) => (
            <div key={t.id} className={`toast toast-${t.kind}`} role={t.kind === 'error' ? 'alert' : 'status'}>
              <span className="toast-dot" aria-hidden="true" />
              <span className="toast-msg">{t.message}</span>
              <button type="button" className="toast-close" onClick={() => dismiss(t.id)} aria-label="Dismiss">×</button>
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
