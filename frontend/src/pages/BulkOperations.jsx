import { useState, useRef } from 'react'
import { api } from '../api'
import { useApp } from '../context/AppContext'
import { toCsv, toJson, downloadBlob, parseCsv } from '../utils/formatters'
import Tabs from '../components/Tabs'
import Badge from '../components/Badge'
import Modal from '../components/Modal'

export default function BulkOperations({ addToast }) {
  const { addActivity } = useApp()
  const [importText, setImportText] = useState('')
  const [importPreview, setImportPreview] = useState(null)
  const [importing, setImporting] = useState(false)
  const [importResults, setImportResults] = useState(null)
  const fileRef = useRef(null)

  const [exportPage, setExportPage] = useState(1)
  const [exportFormat, setExportFormat] = useState('csv')
  const [exportAll, setExportAll] = useState(true)
  const [exporting, setExporting] = useState(false)

  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const text = ev.target.result
      setImportText(text)
      try {
        const parsed = parseCsv(text)
        if (parsed.length > 50) {
          setImportPreview({ total: parsed.length, sample: parsed.slice(0, 5) })
        } else {
          setImportPreview({ total: parsed.length, sample: parsed })
        }
      } catch {
        setImportPreview(null)
      }
    }
    reader.readAsText(file)
  }

  const handleImport = async () => {
    if (!importText.trim()) return
    setImporting(true)
    const lines = parseCsv(importText)
    let success = 0, failed = 0, errors = []

    for (const row of lines) {
      if (!row.name || !row.email) {
        failed++
        errors.push({ name: row.name || '(no name)', error: 'Missing required fields' })
        continue
      }
      try {
        await api.createUser({ name: row.name, email: row.email, password: row.password || '' })
        success++
      } catch (e) {
        failed++
        errors.push({ name: row.name, error: e.message })
      }
    }

    setImportResults({ success, failed, errors: errors.slice(0, 10) })
    addActivity('import', `Imported ${success} users (${failed} failed)`)
    addToast(`Imported ${success} users`)
    setImporting(false)
  }

  const handleExport = async () => {
    setExporting(true)
    try {
      const totalPages = exportAll ? 10 : 1
      let allUsers = []
      for (let p = 1; p <= totalPages; p++) {
        const data = await api.listUsers(p, 100)
        allUsers = [...allUsers, ...data.users]
        if (data.users.length < 100) break
      }
      const content = exportFormat === 'csv' ? toCsv(allUsers) : toJson(allUsers)
      downloadBlob(content, `users_export.${exportFormat}`, exportFormat === 'csv' ? 'text/csv' : 'application/json')
      addToast(`Exported ${allUsers.length} users`)
      addActivity('export', `Exported ${allUsers.length} users as ${exportFormat.toUpperCase()}`)
    } catch (e) {
      addToast(e.message, 'error')
    } finally {
      setExporting(false)
    }
  }

  const tabs = [
    {
      label: 'Import CSV', icon: '📥',
      content: (
        <div>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1rem', fontSize: '0.9rem' }}>
            Upload a CSV file with columns: <code>name, email, password</code> (password optional).
          </p>

          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
            <button className="btn" onClick={() => fileRef.current?.click()}>Choose File</button>
            <input ref={fileRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={handleFileUpload} />
          </div>

          <div className="field">
            <label>Or paste CSV data</label>
            <textarea
              rows={6}
              value={importText}
              onChange={e => setImportText(e.target.value)}
              placeholder="name,email,password&#10;John,john@example.com,pass123&#10;Jane,jane@example.com,pass456"
              style={{ width: '100%', padding: '0.5rem', border: '1px solid var(--border)', borderRadius: 'var(--radius)', background: 'var(--bg)', color: 'var(--text)', fontFamily: 'monospace', fontSize: '0.85rem' }}
            />
          </div>

          {importPreview && (
            <div style={{ marginBottom: '1rem' }}>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                Preview: {importPreview.total} rows
              </p>
              <div style={{ overflowX: 'auto' }}>
                <table className="table" style={{ fontSize: '0.85rem' }}>
                  <thead>
                    <tr><th>Name</th><th>Email</th></tr>
                  </thead>
                  <tbody>
                    {importPreview.sample.map((row, i) => (
                      <tr key={i}><td>{row.name}</td><td>{row.email}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <button className="btn btn-primary" onClick={handleImport} disabled={!importText.trim() || importing}>
            {importing ? 'Importing...' : `Import Users${importPreview ? ` (${importPreview.total})` : ''}`}
          </button>

          {importResults && (
            <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--bg)', borderRadius: 'var(--radius)' }}>
              <p><Badge variant="success">{importResults.success} imported</Badge>
                {importResults.failed > 0 && <Badge variant="danger" style={{ marginLeft: '0.5rem' }}>{importResults.failed} failed</Badge>}</p>
              {importResults.errors.length > 0 && (
                <div style={{ marginTop: '0.5rem', fontSize: '0.85rem' }}>
                  {importResults.errors.map((e, i) => (
                    <div key={i} style={{ color: 'var(--danger)', marginBottom: '0.2rem' }}>✗ {e.name}: {e.error}</div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ),
    },
    {
      label: 'Export Data', icon: '📤',
      content: (
        <div>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1rem', fontSize: '0.9rem' }}>
            Export user data as CSV or JSON.
          </p>

          <div className="field">
            <label>Format</label>
            <select value={exportFormat} onChange={e => setExportFormat(e.target.value)}>
              <option value="csv">CSV</option>
              <option value="json">JSON</option>
            </select>
          </div>

          <div className="field">
            <label>Scope</label>
            <select value={exportAll ? 'all' : 'first'} onChange={e => setExportAll(e.target.value === 'all')}>
              <option value="all">All users (paginated)</option>
              <option value="first">First page only</option>
            </select>
          </div>

          <button className="btn btn-primary" onClick={handleExport} disabled={exporting}>
            {exporting ? 'Exporting...' : `Export as ${exportFormat.toUpperCase()}`}
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="page">
      <h1>Bulk Operations</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
        Import users from CSV or export existing user data.
      </p>
      <div className="card" style={{ padding: 0 }}>
        <div style={{ padding: '1.5rem' }}>
          <Tabs tabs={tabs} />
        </div>
      </div>
    </div>
  )
}
