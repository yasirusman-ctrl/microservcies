import { NavLink } from 'react-router-dom'

export default function Layout({ children, toggleDark, dark }) {
  return (
    <div className="layout">
      <nav className="navbar">
        <div className="nav-brand">
          <NavLink to="/">Microservices</NavLink>
        </div>
        <div className="nav-links">
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/users">Users</NavLink>
          <NavLink to="/users/new">+ New User</NavLink>
        </div>
        <button className="theme-btn" onClick={toggleDark} title="Toggle theme">
          {dark ? '☀️' : '🌙'}
        </button>
      </nav>
      <main className="main-content">{children}</main>
    </div>
  )
}
