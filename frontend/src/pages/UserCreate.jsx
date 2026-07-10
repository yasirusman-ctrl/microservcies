import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'

export default function UserCreate({ addToast }) {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Name is required'
    if (!form.email.trim()) e.email = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Invalid email'
    return e
  }

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    const v = validate()
    setErrors(v)
    if (Object.keys(v).length) return
    setSubmitting(true)
    try {
      const user = await api.createUser(form)
      addToast(`User ${user.name} created`)
      navigate(`/users/${user.id}`)
    } catch (err) {
      addToast(err.message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="page">
      <h1>Create User</h1>
      <form className="form" onSubmit={handleSubmit}>
        <div className="field">
          <label>Name</label>
          <input name="name" value={form.name} onChange={handleChange} className={errors.name ? 'invalid' : ''} />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </div>
        <div className="field">
          <label>Email</label>
          <input name="email" type="email" value={form.email} onChange={handleChange} className={errors.email ? 'invalid' : ''} />
          {errors.email && <span className="field-error">{errors.email}</span>}
        </div>
        <div className="field">
          <label>Password</label>
          <input name="password" type="password" value={form.password} onChange={handleChange} />
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/users')}>Cancel</button>
        </div>
      </form>
    </div>
  )
}
