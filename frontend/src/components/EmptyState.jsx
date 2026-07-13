export default function EmptyState({ title = 'No data', message = '', action, icon = '📭' }) {
  return (
    <div style={{
      textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)',
      background: 'var(--surface)', borderRadius: 'var(--radius)',
      border: '1px solid var(--border)',
    }}>
      <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>{icon}</div>
      <h3 style={{ marginBottom: '0.5rem', color: 'var(--text)' }}>{title}</h3>
      {message && <p style={{ marginBottom: '1.5rem', fontSize: '0.9rem' }}>{message}</p>}
      {action && action}
    </div>
  )
}
