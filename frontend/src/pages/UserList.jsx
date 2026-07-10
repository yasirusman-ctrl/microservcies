import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import Loading from '../components/Loading'
import Pagination from '../components/Pagination'
import ConfirmDialog from '../components/ConfirmDialog'

export default function UserList({ addToast }) {
  const [users, setUsers] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const pageSize = 10

  const load = useCallback(async (p, s) => {
    setLoading(true)
    setError('')
    try {
      const data = await api.listUsers(p, pageSize, s)
      setUsers(data.users)
      setTotal(data.total)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load(page, search) }, [page, search, load])

  const handleSearch = (e) => {
    e.preventDefault()
    setSearch(searchInput)
    setPage(1)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await api.deleteUser(deleteTarget.id)
      addToast(`User ${deleteTarget.name} deleted`)
      setDeleteTarget(null)
      load(page, search)
    } catch (e) {
      addToast(e.message, 'error')
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Users</h1>
        <Link to="/users/new" className="btn btn-primary">+ New User</Link>
      </div>

      <form className="search-bar" onSubmit={handleSearch}>
        <input
          type="text"
          placeholder="Search by name or email..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <button type="submit" className="btn">Search</button>
        {search && <button type="button" className="btn btn-secondary" onClick={() => { setSearch(''); setSearchInput(''); setPage(1) }}>Clear</button>}
      </form>

      {loading ? <Loading /> : error ? <div className="error-box">{error}</div> : users.length === 0 ? (
        <div className="empty-state">
          <p>{search ? 'No users match your search.' : 'No users yet.'}</p>
          {!search && <Link to="/users/new" className="btn btn-primary">Create First User</Link>}
        </div>
      ) : (
        <>
          <table className="table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Created</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td><Link to={`/users/${u.id}`} className="link">{u.name}</Link></td>
                  <td>{u.email}</td>
                  <td>{u.created_at ? new Date(u.created_at).toLocaleDateString() : '-'}</td>
                  <td className="actions">
                    <Link to={`/users/${u.id}`} className="btn btn-sm">View</Link>
                    <Link to={`/users/${u.id}/edit`} className="btn btn-sm btn-secondary">Edit</Link>
                    <button className="btn btn-sm btn-danger" onClick={() => setDeleteTarget(u)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination page={page} pageSize={pageSize} total={total} onPageChange={setPage} />
        </>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete User"
        message={`Are you sure you want to delete ${deleteTarget?.name}? This cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
