import { initials } from '../utils/formatters'

const COLORS = [
  '#4361ee', '#e63946', '#2ec4b6', '#ff9f1c', '#9c89b8',
  '#f4845f', '#70a288', '#d5896f', '#7b2cbf', '#ff6b6b',
]

function colorFromName(name) {
  if (!name) return COLORS[0]
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash)
  return COLORS[Math.abs(hash) % COLORS.length]
}

export default function Avatar({ name, src, size = 36, className = '' }) {
  if (src) {
    return <img src={src} alt={name} className={className} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover' }} />
  }
  return (
    <div
      className={className}
      style={{
        width: size, height: size, borderRadius: '50%',
        background: colorFromName(name), color: '#fff',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontWeight: 700, fontSize: size * 0.38, lineHeight: 1,
        flexShrink: 0, userSelect: 'none',
      }}
      title={name}
    >
      {initials(name)}
    </div>
  )
}
