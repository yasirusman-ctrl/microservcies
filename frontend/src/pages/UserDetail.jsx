import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { api } from '../api'
import { useApp } from '../context/AppContext'
import { formatDateTime, formatRelativeTime } from '../utils/formatters'
import Avatar from '../components/Avatar'
import Badge from '../components/Badge'
import Tabs from '../components/Tabs'
import ConfirmDialog from '../components/ConfirmDialog'
import { CardSkeleton } from '../components/Skeleton'

export default function UserDetail({ addToast }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addActivity, state: { activityLog } } = useApp()
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showDelete, setShowDelete] = useState(false)

  useEffect(() => {
    api.getUser(id)
      .then(setUser)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [id])

  const handleDelete = async () => {
    try {
      await api.deleteUser(id)
      addToast(`Deleted ${user.name}`)
      addActivity('delete', `Deleted user ${user.name}`, 'user', id)
      navigate('/users')
    } catch (e) {
      addToast(e.message, 'error')
    }
  }

  if (loading) return <div className="page"><CardSkeleton lines={6} /></div>
  if (error) return <div className="page"><div className="error-box">{error}</div></div>
  if (!user) return <div className="page"><div className="error-box">User not found</div></div>

  const userActivity = activityLog.filter(a => a.entityId === id)

  const tabs = [
    {
      label: 'Details', icon: 'ℹ️',
      content: (
        <div className="card">
          <div className="detail-row"><span>ID</span><span style={{ fontSize: '0.8rem', fontFamily: 'monospace' }}>{user.id}</span></div>
          <div className="detail-row"><span>Name</span><span style={{ fontWeight: 600 }}>{user.name}</span></div>
          <div className="detail-row"><span>Email</span><span>{user.email}</span></div>
          <div className="detail-row"><span>Created</span><span>{formatDateTime(user.created_at)} ({formatRelativeTime(user.created_at)})</span></div>
          <div className="detail-row"><span>Updated</span><span>{formatDateTime(user.updated_at)} ({formatRelativeTime(user.updated_at)})</span></div>
        </div>
      ),
    },
    {
      label: 'Activity', icon: '📋', count: userActivity.length,
      content: (
        <div className="card">
          {userActivity.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>No activity recorded for this user.</p>
          ) : (
            userActivity.map((a, i) => (
              <div key={a.id} style={{
                display: 'flex', gap: '0.75rem', padding: '0.6rem 0',
                borderBottom: i < userActivity.length - 1 ? '1px solid var(--border)' : 'none',
              }}>
                <Badge variant={a.action.includes('delete') ? 'danger' : a.action.includes('create') ? 'success' : 'info'}>
                  {a.action}
                </Badge>
                <div style={{ flex: 1, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  {a.detail}
                  <div style={{ fontSize: '0.75rem', marginTop: '0.15rem' }}>{formatRelativeTime(a.timestamp)}</div>
                </div>
              </div>
            ))
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="page">
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/users" style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>← Back to Users</Link>
      </div>

      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Avatar name={user.name} size={48} />
          <div>
            <h1 style={{ marginBottom: '0.15rem' }}>{user.name}</h1>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{user.email}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link to={`/users/${id}/edit`} className="btn btn-primary">Edit</Link>
          <button className="btn btn-danger" onClick={() => setShowDelete(true)}>Delete</button>
        </div>
      </div>

      <Tabs tabs={tabs} />

      <ConfirmDialog
        open={showDelete}
        title="Delete User"
        message={`Delete ${user.name}? This cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => setShowDelete(false)}
      />
    </div>
  )
}
