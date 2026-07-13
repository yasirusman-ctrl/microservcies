import { useState, useEffect } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { api } from '../api'
import { useApp } from '../context/AppContext'
import { validateName, validateEmail } from '../utils/validation'
import { CardSkeleton } from '../components/Skeleton'

export default function UserEdit({ addToast }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addActivity } = useApp()
  const [form, setForm] = useState({ name: '', email: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [original, setOriginal] = useState(null)

  useEffect(() => {
    api.getUser(id)
      .then((u) => { setForm({ name: u.name, email: u.email }); setOriginal(u) })
      .catch((e) => addToast(e.message, 'error'))
      .finally(() => setLoading(false))
  }, [id, addToast])

  const validate = () => {
    const e = {}
    const nameErr = validateName(form.name)
    if (nameErr) e.name = nameErr
    const emailErr = validateEmail(form.email)
    if (emailErr) e.email = emailErr
    return e
  }

  const handleChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    const v = validate()
    setErrors(v)
    if (Object.keys(v).length) return
    setSubmitting(true)
    try {
      const user = await api.updateUser(id, form)
      addToast(`Updated ${user.name}`)
      addActivity('update', `Updated user ${user.name}`, 'user', id)
      navigate(`/users/${id}`)
    } catch (err) {
      addToast(err.message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="page"><CardSkeleton lines={4} /></div>

  const hasChanges = original && (form.name !== original.name || form.email !== original.email)
  const fieldError = (name) => errors[name] ? <span className="field-error">{errors[name]}</span> : null

  return (
    <div className="page" style={{ maxWidth: '600px' }}>
      <div style={{ marginBottom: '1rem' }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          <Link to="/users" style={{ color: 'var(--text-muted)' }}>Users</Link> /
          <Link to={`/users/${id}`} style={{ color: 'var(--text-muted)' }}> {original?.name}</Link> / Edit
        </span>
      </div>
      <h1>Edit User</h1>
      <form className="form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label>Name <span style={{ color: 'var(--danger)' }}>*</span></label>
          <input name="name" value={form.name} onChange={handleChange} className={errors.name ? 'invalid' : ''} autoFocus />
          {fieldError('name')}
        </div>
        <div className="field">
          <label>Email <span style={{ color: 'var(--danger)' }}>*</span></label>
          <input name="email" type="email" value={form.email} onChange={handleChange} className={errors.email ? 'invalid' : ''} />
          {fieldError('email')}
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting || !hasChanges}>
            {submitting ? 'Saving...' : 'Save Changes'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate(`/users/${id}`)}>Cancel</button>
        </div>
        {!hasChanges && !submitting && (
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
            No changes yet.
          </p>
        )}
      </form>
    </div>
  )
}
