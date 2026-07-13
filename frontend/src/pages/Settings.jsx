import { useApp } from '../context/AppContext'
import { useLocalStorage } from '../hooks/useLocalStorage'

export default function Settings() {
  const { state: { settings, theme }, dispatch, addToast } = useApp()
  const [savedSearches, setSavedSearches] = useLocalStorage('saved_searches', [])

  const update = (key, value) => {
    dispatch({ type: 'SET_SETTINGS', payload: { [key]: value } })
    addToast('Setting updated')
  }

  return (
    <div className="page" style={{ maxWidth: '700px' }}>
      <h1>Settings</h1>

      <div className="section">
        <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Appearance</h2>
        <div className="card">
          <div className="field">
            <label>Theme</label>
            <select value={theme} onChange={e => dispatch({ type: 'SET_THEME', payload: e.target.value })}>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>
        </div>
      </div>

      <div className="section">
        <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Display</h2>
        <div className="card">
          {[
            { key: 'compactMode', label: 'Compact Mode', desc: 'Reduce spacing and font sizes' },
            { key: 'confirmDelete', label: 'Confirm Deletions', desc: 'Show confirmation dialog before deleting' },
            { key: 'notifications', label: 'Notifications', desc: 'Show toast notifications for actions' },
          ].map(({ key, label, desc }) => (
            <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0', borderBottom: '1px solid var(--border)' }}>
              <div>
                <div style={{ fontWeight: 500 }}>{label}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{desc}</div>
              </div>
              <label className="toggle">
                <input type="checkbox" checked={!!settings[key]} onChange={() => update(key, !settings[key])} />
                <span className="toggle-slider"></span>
              </label>
            </div>
          ))}
        </div>
      </div>

      <div className="section">
        <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Pagination</h2>
        <div className="card">
          <div className="field">
            <label>Items Per Page</label>
            <select value={settings.itemsPerPage || 10} onChange={e => update('itemsPerPage', Number(e.target.value))}>
              <option value="5">5</option>
              <option value="10">10</option>
              <option value="25">25</option>
              <option value="50">50</option>
            </select>
          </div>
        </div>
      </div>

      <div className="section">
        <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Saved Searches</h2>
        <div className="card">
          {savedSearches.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No saved searches yet.</p>
          ) : (
            savedSearches.map((s, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border)' }}>
                <span>{s}</span>
                <button className="btn btn-sm btn-danger" onClick={() => setSavedSearches(prev => prev.filter((_, j) => j !== i))}>
                  Remove
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="section">
        <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Keyboard Shortcuts</h2>
        <div className="card">
          {[
            { key: 'Ctrl+N', action: 'New user' },
            { key: 'Escape', action: 'Cancel / Deselect / Close' },
            { key: 'Ctrl+S', action: 'Save (on forms)' },
          ].map(({ key, action }) => (
            <div key={key} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border)', fontSize: '0.9rem' }}>
              <span>{action}</span>
              <kbd style={{ background: 'var(--bg)', padding: '0.15rem 0.5rem', borderRadius: '4px', border: '1px solid var(--border)', fontSize: '0.8rem', fontFamily: 'monospace' }}>{key}</kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
