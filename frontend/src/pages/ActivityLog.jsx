import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { formatRelativeTime, formatDateTime } from '../utils/formatters'
import Badge from '../components/Badge'
import EmptyState from '../components/EmptyState'

const ACTIONS = ['all', 'create', 'update', 'delete', 'bulk_delete', 'import', 'export']

export default function ActivityLog() {
  const { state: { activityLog }, dispatch } = useApp()
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    let items = activityLog
    if (filter !== 'all') items = items.filter(a => a.action === filter)
    if (search.trim()) {
      const q = search.toLowerCase()
      items = items.filter(a => a.detail.toLowerCase().includes(q) || a.action.toLowerCase().includes(q))
    }
    return items
  }, [activityLog, filter, search])

  const stats = useMemo(() => {
    const counts = {}
    activityLog.forEach(a => { counts[a.action] = (counts[a.action] || 0) + 1 })
    return counts
  }, [activityLog])

  return (
    <div className="page">
      <div className="page-header">
        <h1>Activity Log</h1>
        <button className="btn btn-danger" onClick={() => dispatch({ type: 'CLEAR_ACTIVITY' })} disabled={!activityLog.length}>
          Clear All
        </button>
      </div>

      {activityLog.length > 0 && (
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
          {ACTIONS.map(action => (
            <button
              key={action}
              className={`btn btn-sm ${filter === action ? 'btn-primary' : ''}`}
              onClick={() => setFilter(action)}
            >
              {action.replace('_', ' ')} {stats[action] !== undefined && `(${stats[action]})`}
            </button>
          ))}
        </div>
      )}

      <div className="search-bar" style={{ marginBottom: '1rem' }}>
        <input
          type="text"
          placeholder="Filter activities..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No Activity"
          message={activityLog.length === 0 ? 'Activity will appear here as you use the app.' : 'No activities match your filters.'}
          icon="📭"
        />
      ) : (
        <div style={{ background: 'var(--surface)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
          <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border)', fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
            <span>{filtered.length} of {activityLog.length} events</span>
            <span>Newest first</span>
          </div>
          {filtered.map((a, i) => (
            <div key={a.id} style={{
              display: 'flex', gap: '0.75rem', alignItems: 'flex-start',
              padding: '0.75rem 1rem',
              borderBottom: i < filtered.length - 1 ? '1px solid var(--border)' : 'none',
            }}>
              <Badge variant={
                a.action.includes('delete') ? 'danger' :
                a.action.includes('create') ? 'success' :
                a.action.includes('update') ? 'info' : 'warning'
              }>
                {a.action.replace('_', ' ')}
              </Badge>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '0.9rem' }}>
                  {a.detail}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                  by {a.user} · {formatDateTime(a.timestamp)} ({formatRelativeTime(a.timestamp)})
                </div>
              </div>
              {a.entityId && (
                <Link to={`/users/${a.entityId}`} className="btn btn-sm" style={{ flexShrink: 0 }}>
                  View
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
