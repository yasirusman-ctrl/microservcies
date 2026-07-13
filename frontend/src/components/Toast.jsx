import { useApp } from '../context/AppContext'

export default function Toast() {
  const { state: { toasts }, dispatch } = useApp()
  if (!toasts.length) return null
  return (
    <div className="toast-container">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.type}`} onClick={() => dispatch({ type: 'REMOVE_TOAST', payload: t.id })}>
          <span style={{ marginRight: '0.5rem', cursor: 'pointer' }}>
            {t.type === 'success' ? '✓' : t.type === 'error' ? '✗' : t.type === 'warning' ? '⚠' : 'ℹ'}
          </span>
          {t.message}
        </div>
      ))}
    </div>
  )
}
