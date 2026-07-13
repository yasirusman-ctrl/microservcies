export function Skeleton({ width = '100%', height = 16, style = {} }) {
  return (
    <div
      className="skeleton"
      style={{
        width, height, borderRadius: '6px',
        background: 'var(--border)', opacity: 0.5,
        animation: 'shimmer 1.5s ease-in-out infinite',
        ...style,
      }}
    />
  )
}

export function TableSkeleton({ rows = 5, cols = 4 }) {
  return (
    <div style={{ background: 'var(--surface)', borderRadius: 'var(--radius)', overflow: 'hidden', border: '1px solid var(--border)' }}>
      <div style={{ display: 'flex', gap: '1rem', padding: '0.75rem 1rem', background: 'var(--bg)' }}>
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} height={14} style={{ flex: i === 0 ? 2 : 1 }} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} style={{ display: 'flex', gap: '1rem', padding: '0.75rem 1rem', borderTop: '1px solid var(--border)' }}>
          {Array.from({ length: cols }).map((_, c) => (
            <Skeleton key={c} height={14} style={{ flex: c === 0 ? 2 : 1 }} />
          ))}
        </div>
      ))}
    </div>
  )
}

export function CardSkeleton({ lines = 4 }) {
  return (
    <div className="card" style={{ padding: '1.5rem' }}>
      <Skeleton height={22} style={{ marginBottom: '1rem', width: '60%' }} />
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} height={14} style={{ marginBottom: '0.6rem' }} />
      ))}
    </div>
  )
}
