import { useState, useMemo } from 'react'
import Tooltip from './Tooltip'

export default function DataTable({
  columns,
  data,
  keyField = 'id',
  selectable = false,
  selected = [],
  onSelect,
  onSelectAll,
  sortable = true,
  emptyMessage = 'No data',
  actions,
  onRowClick,
}) {
  const [sortCol, setSortCol] = useState(null)
  const [sortDir, setSortDir] = useState('asc')

  const handleSort = (col) => {
    if (!sortable || !col.sortable !== false) return
    if (sortCol === col.key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortCol(col.key)
      setSortDir('asc')
    }
  }

  const sorted = useMemo(() => {
    if (!sortCol) return data
    return [...data].sort((a, b) => {
      const aVal = a[sortCol] ?? '', bVal = b[sortCol] ?? ''
      const cmp = String(aVal).localeCompare(String(bVal), undefined, { numeric: true })
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [data, sortCol, sortDir])

  const allSelected = data.length > 0 && selected.length === data.length
  const someSelected = selected.length > 0 && selected.length < data.length

  return (
    <div className="table-wrapper" style={{ overflowX: 'auto', background: 'var(--surface)', borderRadius: 'var(--radius)', border: '1px solid var(--border)', boxShadow: 'var(--shadow)' }}>
      <table className="table" style={{ marginBottom: 0, border: 'none', boxShadow: 'none' }}>
        <thead>
          <tr>
            {selectable && (
              <th style={{ width: 40 }}>
                <input type="checkbox" checked={allSelected} ref={el => { if (el) el.indeterminate = someSelected }} onChange={() => onSelectAll?.(!allSelected)} />
              </th>
            )}
            {columns.map(col => (
              <th
                key={col.key}
                onClick={() => handleSort(col)}
                style={{
                  cursor: sortable && col.sortable !== false ? 'pointer' : 'default',
                  userSelect: 'none', whiteSpace: 'nowrap',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                  {col.label}
                  {sortable && col.sortable !== false && sortCol === col.key && (
                    <span>{sortDir === 'asc' ? '▲' : '▼'}</span>
                  )}
                </span>
              </th>
            ))}
            {actions && <th style={{ width: 1 }}>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 ? (
            <tr>
              <td colSpan={columns.length + (selectable ? 1 : 0) + (actions ? 1 : 0)} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                {emptyMessage}
              </td>
            </tr>
          ) : (
            sorted.map(row => (
              <tr
                key={row[keyField]}
                onClick={() => onRowClick?.(row)}
                style={{
                  cursor: onRowClick ? 'pointer' : 'default',
                  background: selected.includes(row[keyField]) ? 'var(--bg)' : undefined,
                }}
              >
                {selectable && (
                  <td onClick={e => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selected.includes(row[keyField])}
                      onChange={() => onSelect?.(row[keyField])}
                    />
                  </td>
                )}
                {columns.map(col => (
                  <td key={col.key}>
                    {col.render ? col.render(row[col.key], row) : (
                      <Tooltip text={row[col.key]}>{row[col.key] ?? '-'}</Tooltip>
                    )}
                  </td>
                ))}
                {actions && <td onClick={e => e.stopPropagation()}>{actions(row)}</td>}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
