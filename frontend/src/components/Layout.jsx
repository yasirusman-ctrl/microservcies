import { NavLink, Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import Avatar from './Avatar'
import Badge from './Badge'
import { useState } from 'react'

export default function Layout() {
  const { state: { theme, activityLog, sidebarOpen }, dispatch } = useApp()
  const { user, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)

  const toggleTheme = () => {
    dispatch({ type: 'SET_THEME', payload: theme === 'dark' ? 'light' : 'dark' })
  }

  return (
    <>
      <nav className="navbar">
        <div className="nav-brand">
          <Link to="/">
            <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>μServices</span>
          </Link>
        </div>

        <div className={`nav-links ${mobileOpen ? 'open' : ''}`}>
          <NavLink to="/" end onClick={() => setMobileOpen(false)}>Dashboard</NavLink>
          <NavLink to="/users" onClick={() => setMobileOpen(false)}>
            Users
            {activityLog.length > 0 && (
              <Badge variant="info" style={{ marginLeft: '0.3rem', fontSize: '0.65rem' }}>
                {activityLog.length}
              </Badge>
            )}
          </NavLink>
          <NavLink to="/users/new" onClick={() => setMobileOpen(false)}>+ New</NavLink>
          <NavLink to="/bulk" onClick={() => setMobileOpen(false)}>Import/Export</NavLink>
          <NavLink to="/activity" onClick={() => setMobileOpen(false)}>Activity</NavLink>
          <NavLink to="/settings" onClick={() => setMobileOpen(false)}>Settings</NavLink>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginLeft: 'auto' }}>
          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Avatar name={user.name} size={30} />
              <span style={{ fontSize: '0.82rem', display: 'none' }} className="user-name-desktop">{user.name}</span>
            </div>
          ) : (
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Demo</span>
          )}
          <button className="theme-btn" onClick={toggleTheme} title="Toggle theme" style={{ fontSize: '0.9rem' }}>
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <button className="hamburger theme-btn" onClick={() => setMobileOpen(!mobileOpen)}>
            ☰
          </button>
        </div>
      </nav>
      {mobileOpen && <div className="mobile-overlay" onClick={() => setMobileOpen(false)} />}
    </>
  )
}
