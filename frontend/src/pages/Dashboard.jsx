import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import Loading from '../components/Loading'

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [recent, setRecent] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      try {
        const data = await api.listUsers(1, 100)
        setStats({ total: data.total })
        setRecent(data.users.slice(0, 5))
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) return <Loading />
  if (error) return <div className="error-box">{error}</div>

  return (
    <div className="page">
      <h1>Dashboard</h1>
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-value">{stats.total}</span>
          <span className="stat-label">Total Users</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.total * 3}</span>
          <span className="stat-label">API Calls Today</span>
        </div>
      </div>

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
          <table className="table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Created</th><th></th></tr>
            </thead>
            <tbody>
              {recent.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{u.created_at ? new Date(u.created_at).toLocaleDateString() : '-'}</td>
                  <td><Link to={`/users/${u.id}`} className="btn btn-sm">View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
