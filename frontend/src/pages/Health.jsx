import { useState, useEffect } from 'react'
import { api } from '../api'

export default function Health() {
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function check() {
      try {
        const data = await api.health()
        setStatus(data)
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    }
    check()
  }, [])

  if (loading) return <div className="loading"><div className="loading-spinner" /><br />Checking services...</div>
  if (error) return <div className="error-box">{error}</div>

  return (
    <div className="page-layout">
      <div className="page-container">
        <h1>System Health</h1>
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-value" style={{ color: status?.status === 'ok' ? 'var(--success)' : 'var(--danger)' }}>
              {status?.status || 'unknown'}
            </span>
            <span className="stat-label">Gateway Status</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{status?.services || 'N/A'}</span>
            <span className="stat-label">Active Services</span>
          </div>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Service Details</h3>
          <div className="detail-row"><span>Status</span><span>{status?.status || 'unknown'}</span></div>
          <div className="detail-row"><span>Timestamp</span><span>{status?.timestamp || new Date().toISOString()}</span></div>
        </div>
      </div>
    </div>
  )
}
