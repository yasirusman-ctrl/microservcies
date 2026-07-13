const VARIANTS = {
  success: { bg: '#d4edda', color: '#155724' },
  danger: { bg: '#f8d7da', color: '#721c24' },
  warning: { bg: '#fff3cd', color: '#856404' },
  info: { bg: '#d1ecf1', color: '#0c5460' },
  default: { bg: '#e2e3e5', color: '#383d41' },
}

export default function Badge({ children, variant = 'default', className = '' }) {
  const style = VARIANTS[variant] || VARIANTS.default
  return (
    <span
      className={`badge ${className}`}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
        padding: '0.2rem 0.6rem', borderRadius: '12px',
        fontSize: '0.75rem', fontWeight: 600, lineHeight: 1.4,
        background: style.bg, color: style.color,
      }}
    >
      {children}
    </span>
  )
}
