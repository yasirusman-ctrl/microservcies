import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useApp } from '../context/AppContext'
import { useKeyboardShortcuts } from '../hooks/useKeyboard'
import { validateUserForm } from '../utils/validation'

export default function UserCreate({ addToast }) {
  const navigate = useNavigate()
  const { addActivity } = useApp()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useKeyboardShortcuts([
    { key: 'Escape', handler: () => navigate('/users') },
  ])

  const handleChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    const v = validateUserForm(form)
    setErrors(v)
    if (Object.keys(v).length) return
    setSubmitting(true)
    try {
      const user = await api.createUser(form)
      addToast(`Created ${user.name}`)
      addActivity('create', `Created user ${user.name}`, 'user', user.id)
      navigate(`/users/${user.id}`)
    } catch (err) {
      addToast(err.message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const fieldError = (name) => errors[name] ? <span className="field-error">{errors[name]}</span> : null

  return (
    <div className="page" style={{ maxWidth: '600px' }}>
      <div style={{ marginBottom: '1rem' }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          <Link to="/users" style={{ color: 'var(--text-muted)' }}>Users</Link> / Create
        </span>
      </div>
      <h1>Create User</h1>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
        Add a new user to the system. Press Esc to cancel.
      </p>
      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label>Name <span style={{ color: 'var(--danger)' }}>*</span></label>
          <input name="name" value={form.name} onChange={handleChange} className={errors.name ? 'invalid' : ''} placeholder="John Doe" autoFocus />
          {fieldError('name')}
        </div>
        <div className="field">
          <label>Email <span style={{ color: 'var(--danger)' }}>*</span></label>
          <input name="email" type="email" value={form.email} onChange={handleChange} className={errors.email ? 'invalid' : ''} placeholder="john@example.com" />
          {fieldError('email')}
        </div>
        <div className="field">
          <label>Password</label>
          <input name="password" type="password" value={form.password} onChange={handleChange} placeholder="Optional" />
          {fieldError('password')}
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create User'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/users')}>Cancel</button>
        </div>
      </form>
    </div>
  )
}
