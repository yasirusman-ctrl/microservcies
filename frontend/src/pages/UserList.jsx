import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useApp } from '../context/AppContext'
import { useKeyboardShortcuts } from '../hooks/useKeyboard'
import { useDebounce } from '../hooks/useDebounce'
import { formatDate, toCsv, toJson, downloadBlob } from '../utils/formatters'
import Badge from '../components/Badge'
import Avatar from '../components/Avatar'
import DataTable from '../components/DataTable'
import Pagination from '../components/Pagination'
import ConfirmDialog from '../components/ConfirmDialog'
import Modal from '../components/Modal'
import EmptyState from '../components/EmptyState'
import { TableSkeleton } from '../components/Skeleton'

const COLUMNS = [
  { key: 'name', label: 'Name', sortable: true, render: (val, row) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <Avatar name={val} size={28} />
      <Link to={`/users/${row.id}`} className="link" onClick={e => e.stopPropagation()}>{val}</Link>
    </div>
  )},
  { key: 'email', label: 'Email', sortable: true },
  { key: 'created_at', label: 'Created', sortable: true, render: (val) => formatDate(val) },
]

export default function UserList({ addToast }) {
  const navigate = useNavigate()
  const { addActivity, state: { settings } } = useApp()
  const [users, setUsers] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [selected, setSelected] = useState([])
  const [showExport, setShowExport] = useState(false)
  const [exportFormat, setExportFormat] = useState('csv')
  const pageSize = settings.itemsPerPage || 10

  const debouncedSearch = useDebounce(searchInput, 400)

  useKeyboardShortcuts([
    { key: 'n', ctrl: true, handler: () => navigate('/users/new') },
    { key: 'Escape', handler: () => { setSelected([]); setDeleteTarget(null) } },
  ])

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
  }, [pageSize])

  useEffect(() => {
    setSearch(debouncedSearch)
    setPage(1)
  }, [debouncedSearch])

  useEffect(() => { load(page, search) }, [page, search, load])

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await api.deleteUser(deleteTarget.id)
      addToast(`Deleted ${deleteTarget.name}`)
      addActivity('delete', `Deleted user ${deleteTarget.name}`, 'user', deleteTarget.id)
      setDeleteTarget(null)
      setSelected(prev => prev.filter(id => id !== deleteTarget.id))
      load(page, search)
    } catch (e) {
      addToast(e.message, 'error')
    }
  }

  const handleBulkDelete = async () => {
    if (!selected.length) return
    const count = selected.length
    for (const id of selected) {
      try { await api.deleteUser(id) } catch {}
    }
    addToast(`Deleted ${count} users`)
    addActivity('bulk_delete', `Deleted ${count} users`)
    setSelected([])
    load(page, search)
  }

  const handleExport = () => {
    const data = exportFormat === 'csv' ? toCsv(users) : toJson(users)
    const ext = exportFormat === 'csv' ? 'csv' : 'json'
    downloadBlob(data, `users_export.${ext}`, exportFormat === 'csv' ? 'text/csv' : 'application/json')
    addToast(`Exported ${users.length} users as ${exportFormat.toUpperCase()}`)
    setShowExport(false)
  }

  const toggleSelect = (id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  const toggleSelectAll = (checked) => {
    setSelected(checked ? users.map(u => u.id) : [])
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Users <span style={{ fontSize: '0.9rem', fontWeight: 400, color: 'var(--text-muted)' }}>({total})</span></h1>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button className="btn" onClick={() => setShowExport(true)} disabled={!users.length}>Export</button>
          {selected.length > 0 && (
            <button className="btn btn-danger" onClick={handleBulkDelete}>
              Delete ({selected.length})
            </button>
          )}
          <Link to="/users/new" className="btn btn-primary">+ New User</Link>
        </div>
      </div>

      <div className="search-bar">
        <input
          type="text"
          placeholder="Search by name or email... (Ctrl+N for new)"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          aria-label="Search users"
        />
        {search && (
          <button className="btn btn-secondary" onClick={() => { setSearchInput(''); setSearch(''); setPage(1) }}>
            Clear
          </button>
        )}
      </div>

      {loading ? <TableSkeleton rows={pageSize} cols={4} /> : error ? (
        <div className="error-box">{error}</div>
      ) : users.length === 0 ? (
        <EmptyState
          title={search ? 'No results' : 'No users'}
          message={search ? `No users matching "${search}"` : 'Get started by creating the first user.'}
          icon={search ? '🔍' : '👤'}
          action={!search && <Link to="/users/new" className="btn btn-primary">Create First User</Link>}
        />
      ) : (
        <>
          <DataTable
            columns={COLUMNS}
            data={users}
            selectable
            selected={selected}
            onSelect={toggleSelect}
            onSelectAll={toggleSelectAll}
            onRowClick={(row) => navigate(`/users/${row.id}`)}
            actions={(row) => (
              <div style={{ display: 'flex', gap: '0.25rem' }} onClick={e => e.stopPropagation()}>
                <Link to={`/users/${row.id}/edit`} className="btn btn-sm btn-secondary">Edit</Link>
                <button className="btn btn-sm btn-danger" onClick={() => setDeleteTarget(row)}>Delete</button>
              </div>
            )}
          />
          <Pagination page={page} pageSize={pageSize} total={total} onPageChange={setPage} />
          <div style={{ marginTop: '0.5rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            {selected.length > 0 && `${selected.length} selected · `}
            Press Esc to deselect · Ctrl+N for new user
          </div>
        </>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete User"
        message={`Delete ${deleteTarget?.name}? This cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <Modal open={showExport} onClose={() => setShowExport(false)} title="Export Users" width="400px"
        footer={<>
          <button className="btn btn-secondary" onClick={() => setShowExport(false)}>Cancel</button>
          <button className="btn btn-primary" onClick={handleExport}>Export</button>
        </>}
      >
        <div className="field">
          <label>Format</label>
          <select value={exportFormat} onChange={e => setExportFormat(e.target.value)}>
            <option value="csv">CSV</option>
            <option value="json">JSON</option>
          </select>
        </div>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
          Exporting {users.length} user{users.length !== 1 ? 's' : ''} from the current page.
        </p>
      </Modal>
    </div>
  )
}
