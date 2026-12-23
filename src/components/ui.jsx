import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { Moon } from './Moon'

const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)
export function ToastProvider({ children }) {
  const [t, setT] = useState(null)
  const show = useCallback((message, bad = false) => setT({ message, bad, id: Date.now() }), [])
  useEffect(() => {
    if (!t) return
    const h = setTimeout(() => setT(null), t.bad ? 6000 : 3000)
    return () => clearTimeout(h)
  }, [t])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {t && <div className={'toast' + (t.bad ? ' bad' : '')} role="status">{t.message}</div>}
    </ToastCtx.Provider>
  )
}

/** Loads data and gives a reload() function. */
export function useLoad(fn, deps) {
  const [state, setState] = useState({ data: null, error: null, key: '' })
  const [n, setN] = useState(0)
  const key = JSON.stringify(deps)
  useEffect(() => {
    let live = true
    fn().then((data) => live && setState({ data, error: null, key }))
      .catch((e) => live && setState({ data: null, error: e.message, key }))
    return () => { live = false }
  }, [key, n])
  const stale = state.key !== key
  return { data: stale ? null : state.data, error: stale ? null : state.error, reload: () => setN((x) => x + 1) }
}

export const Loading = ({ error }) => error
  ? <p className="notice bad">Could not load: {error}</p>
  : <p className="muted">Loading…</p>

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && onClose()
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [onClose])
  return createPortal(
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'modal' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title}>
        <header><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button></header>
        {children}
      </div>
    </div>, document.body)
}

export const Field = ({ label, children, span }) => (
  <label className={'field' + (span ? ' span' : '')}><span>{label}</span>{children}</label>
)
export const Badge = ({ status, label }) => <span className={'badge ' + status.replace(' ', '-')}>{label || status}</span>
export const Empty = ({ children }) => <div className="empty">{children}</div>
export const Stat = ({ label, value, hint, moon }) => (
  <div className="stat">
    {moon != null && <Moon value={moon} size={40} />}
    <div><b>{value}</b><span>{label}</span>{hint && <small>{hint}</small>}</div>
  </div>
)

/** Runs a save action once, shows the result as a toast. */
export function useAction() {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const run = async (fn, done) => {
    setBusy(true)
    try { await fn(); if (done) toast(done); return true }
    catch (e) { toast(e.message, true); return false }
    finally { setBusy(false) }
  }
  return [busy, run]
}
