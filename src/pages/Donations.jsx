import React, { useEffect, useMemo, useState } from 'react'
import Ledger from '../components/Ledger.jsx'
import { formatMoney } from '../lib/format.js'
import { filterDonations, sum } from '../lib/ledger.js'
import { Link } from '../lib/router.jsx'

const NONE = { driveId: '', from: '', to: '' }
const PAGE = 25

export default function Donations({ data, initialDrive }) {
  const { settings, drives, donations } = data
  const [filters, setFilters] = useState({ ...NONE, driveId: initialDrive || '' })
  const [shown, setShown] = useState(PAGE)
  useEffect(() => { setFilters({ ...NONE, driveId: initialDrive || '' }) }, [initialDrive])
  const set = (key) => (e) => { setFilters({ ...filters, [key]: e.target.value }); setShown(PAGE) }
  const rows = useMemo(() => filterDonations(donations, filters), [donations, filters])
  const filtered = Object.values(filters).some(Boolean)

  return (
    <>
      <section className="page-head">
        <h1>All verified donations</h1>
        <p className="lead">The full public list behind the totals, so anyone can check them. Looking for your own? <Link to="/track">Track it by number</Link>.</p>
      </section>
      <details className="filter-box" open={!!initialDrive}>
        <summary>Filter by drive or date</summary>
        <div className="filters">
          <label>Drive
            <select value={filters.driveId} onChange={set('driveId')}>
              <option value="">All drives</option>
              {drives.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
          <label>From<input type="date" data-empty={!filters.from} value={filters.from} max={filters.to || undefined} onChange={set('from')} /></label>
          <label>To<input type="date" data-empty={!filters.to} value={filters.to} min={filters.from || undefined} onChange={set('to')} /></label>
        </div>
      </details>
      <p className="result" role="status">
        <strong>{rows.length} {rows.length === 1 ? 'donation' : 'donations'}, {formatMoney(sum(rows), settings.currency)}</strong>
        {filtered && <button className="link" onClick={() => setFilters(NONE)}>Clear filters</button>}
      </p>
      {rows.length
        ? <Ledger rows={rows.slice(0, shown)} drives={drives} currency={settings.currency} />
        : <p className="empty">{filtered ? 'No verified donation matches these filters.' : 'No verified donations yet. They appear here as soon as an admin confirms the payment.'}</p>}
      {rows.length > shown && <button className="button button-quiet more" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, rows.length - shown)} more</button>}
    </>
  )
}
