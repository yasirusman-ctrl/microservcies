import { useState, useRef } from 'react'

export default function Tooltip({ text, children, position = 'top' }) {
  const [show, setShow] = useState(false)
  const ref = useRef(null)

  const positions = {
    top: { bottom: '100%', left: '50%', transform: 'translateX(-50%)', marginBottom: '6px' },
    bottom: { top: '100%', left: '50%', transform: 'translateX(-50%)', marginTop: '6px' },
    left: { right: '100%', top: '50%', transform: 'translateY(-50%)', marginRight: '6px' },
    right: { left: '100%', top: '50%', transform: 'translateY(-50%)', marginLeft: '6px' },
  }

  return (
    <span ref={ref} style={{ position: 'relative', display: 'inline-flex' }}
      onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}
      onFocus={() => setShow(true)} onBlur={() => setShow(false)}
    >
      {children}
      {show && (
        <span
          role="tooltip"
          style={{
            position: 'absolute', zIndex: 1000,
            padding: '0.3rem 0.7rem', borderRadius: '6px',
            background: 'var(--text)', color: 'var(--bg)',
            fontSize: '0.78rem', whiteSpace: 'nowrap',
            pointerEvents: 'none', ...positions[position],
          }}
        >
          {text}
        </span>
      )}
    </span>
  )
}
