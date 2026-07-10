import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { api } from '../api'
import Loading from '../components/Loading'
import ConfirmDialog from '../components/ConfirmDialog'

export default function UserDetail({ addToast }) {
  const { id } = useParams()
  const navigate = useNavigate()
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
      addToast(`User ${user.name} deleted`)
      navigate('/users')
    } catch (e) {
      addToast(e.message, 'error')
    }
  }

  if (loading) return <Loading />
  if (error) return <div className="error-box">{error}</div>
  if (!user) return <div className="error-box">User not found</div>

  return (
    <div className="page">
      <div className="page-header">
        <h1>{user.name}</h1>
        <div className="page-actions">
          <Link to={`/users/${id}/edit`} className="btn btn-primary">Edit</Link>
          <button className="btn btn-danger" onClick={() => setShowDelete(true)}>Delete</button>
        </div>
      </div>

      <div className="card">
        <div className="detail-row"><span>ID</span><span>{user.id}</span></div>
        <div className="detail-row"><span>Name</span><span>{user.name}</span></div>
        <div className="detail-row"><span>Email</span><span>{user.email}</span></div>
        <div className="detail-row"><span>Created</span><span>{user.created_at ? new Date(user.created_at).toLocaleString() : '-'}</span></div>
        <div className="detail-row"><span>Updated</span><span>{user.updated_at ? new Date(user.updated_at).toLocaleString() : '-'}</span></div>
      </div>

      <Link to="/users" className="btn btn-link">&larr; Back to Users</Link>

      <ConfirmDialog
        open={showDelete}
        title="Delete User"
        message={`Are you sure you want to delete ${user.name}?`}
        onConfirm={handleDelete}
        onCancel={() => setShowDelete(false)}
      />
    </div>
  )
}
