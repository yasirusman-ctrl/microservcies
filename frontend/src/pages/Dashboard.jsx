import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useKeyboardShortcuts } from '../hooks/useKeyboard'
import { formatRelativeTime } from '../utils/formatters'
import Badge from '../components/Badge'
import Avatar from '../components/Avatar'
import { CardSkeleton } from '../components/Skeleton'

function SimpleBar({ data, color = 'var(--primary)', height = 120 }) {
  if (!data.length) return null
  const max = Math.max(...data.map(d => d.value), 1)
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.4rem', height, padding: '0.5rem 0' }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem' }}>
          <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{d.value}</span>
          <div
            title={`${d.label}: ${d.value}`}
            style={{
              width: '100%', background: color, borderRadius: '4px 4px 0 0',
              height: `${(d.value / max) * (height - 20)}px`,
              opacity: 0.8, transition: '.3s', minHeight: '4px',
            }}
            onMouseEnter={e => e.target.style.opacity = '1'}
            onMouseLeave={e => e.target.style.opacity = '0.8'}
          />
          <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)', maxWidth: '40px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {d.label}
          </span>
        </div>
      ))}
    </div>
  )
}

export default function Dashboard({ addToast }) {
  const { state: { activityLog }, addActivity } = useApp()
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useKeyboardShortcuts([
    { key: 'n', ctrl: true, handler: () => window.location.href = '/users/new' },
  ])

  useEffect(() => {
    async function load() {
      try {
        const result = await api.listUsers(1, 100)
        setData(result)
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const chartData = useMemo(() => {
    if (!data?.users) return []
    const counts = {}
    data.users.forEach(u => {
      if (u.created_at) {
        const d = new Date(u.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        counts[d] = (counts[d] || 0) + 1
      }
    })
    return Object.entries(counts).slice(-14).map(([label, value]) => ({ label, value }))
  }, [data])

  if (loading) return (
    <div className="page">
      <h1>Dashboard</h1>
      <div className="stats-grid">
        {[1,2,3].map(i => <CardSkeleton key={i} lines={2} />)}
      </div>
    </div>
  )

  if (error) return <div className="page"><div className="error-box">{error}</div></div>

  const total = data?.total || 0
  const recent = data?.users?.slice(0, 5) || []

  return (
    <div className="page">
      <div className="page-header">
        <h1>Dashboard</h1>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          {user && <Avatar name={user.name} size={32} />}
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{user?.name}</span>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-value">{total}</span>
          <span className="stat-label">Total Users</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{recent.length}</span>
          <span className="stat-label">Recent Signups</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{activityLog.length}</span>
          <span className="stat-label">Activities Today</span>
        </div>
      </div>

      {chartData.length > 1 && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ marginBottom: '0.5rem', fontSize: '0.95rem' }}>User Signups (recent)</h3>
          <SimpleBar data={chartData} />
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="section">
          <div className="section-header">
            <h2>Recent Users</h2>
            <Link to="/users" className="btn btn-link">View All</Link>
          </div>
          {recent.length === 0 ? (
            <div className="empty-state">
              <p>No users yet.</p>
              <Link to="/users/new" className="btn btn-primary">Create First User</Link>
            </div>
          ) : (
            <div style={{ background: 'var(--surface)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
              {recent.map((u, i) => (
                <Link key={u.id} to={`/users/${u.id}`} style={{
                  display: 'flex', alignItems: 'center', gap: '0.75rem',
                  padding: '0.75rem 1rem', borderBottom: i < recent.length - 1 ? '1px solid var(--border)' : 'none',
                  color: 'var(--text)', textDecoration: 'none', transition: '.15s',
                }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <Avatar name={u.name} size={34} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{u.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{u.email}</div>
                  </div>
                  <Badge variant="info">New</Badge>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="section">
          <div className="section-header">
            <h2>Recent Activity</h2>
            <Link to="/activity" className="btn btn-link">View All</Link>
          </div>
          {activityLog.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', background: 'var(--surface)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
              <p style={{ fontSize: '0.9rem' }}>No activity yet. Perform some actions to see them here.</p>
            </div>
          ) : (
            <div style={{ background: 'var(--surface)', borderRadius: 'var(--radius)', border: '1px solid var(--border)', maxHeight: '280px', overflowY: 'auto' }}>
              {activityLog.slice(0, 8).map((a, i) => (
                <div key={a.id} style={{
                  padding: '0.6rem 1rem', fontSize: '0.82rem',
                  borderBottom: i < Math.min(activityLog.length, 8) - 1 ? '1px solid var(--border)' : 'none',
                  display: 'flex', gap: '0.5rem', alignItems: 'flex-start',
                }}>
                  <Badge variant={a.action.includes('delete') ? 'danger' : a.action.includes('create') ? 'success' : 'info'} style={{ flexShrink: 0, marginTop: '0.1rem' }}>
                    {a.action}
                  </Badge>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ color: 'var(--text-muted)' }}>{a.detail}</span>
                  </div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem', flexShrink: 0 }}>
                    {formatRelativeTime(a.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <Link to="/users/new" className="btn btn-primary">+ New User</Link>
        <Link to="/bulk" className="btn">Import / Export</Link>
        <Link to="/settings" className="btn">Settings</Link>
      </div>
    </div>
  )
}
