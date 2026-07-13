import { useState } from 'react'

export default function Tabs({ tabs, defaultTab = 0, onChange }) {
  const [active, setActive] = useState(defaultTab)

  const handleClick = (i) => {
    setActive(i)
    onChange?.(i, tabs[i])
  }

  return (
    <div className="tabs-wrapper">
      <div className="tabs-header" style={{ display: 'flex', gap: 0, borderBottom: '2px solid var(--border)', marginBottom: '1rem' }}>
        {tabs.map((tab, i) => (
          <button
            key={i}
            onClick={() => handleClick(i)}
            style={{
              padding: '0.6rem 1.2rem', border: 'none', background: 'none',
              cursor: 'pointer', fontWeight: i === active ? 600 : 400,
              color: i === active ? 'var(--primary)' : 'var(--text-muted)',
              borderBottom: i === active ? '2px solid var(--primary)' : '2px solid transparent',
              marginBottom: '-2px', transition: '.2s', fontSize: '0.9rem',
            }}
          >
            {tab.icon && <span style={{ marginRight: '0.4rem' }}>{tab.icon}</span>}
            {tab.label}
            {tab.count !== undefined && (
              <span className="badge" style={{ marginLeft: '0.4rem', fontSize: '0.7rem' }}>{tab.count}</span>
            )}
          </button>
        ))}
      </div>
      <div className="tabs-content">
        {tabs[active]?.content || tabs[active]?.children}
      </div>
    </div>
  )
}
