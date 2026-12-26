import React, { useMemo, useState } from 'react'
import { filterDonations, sum, totalsByDrive } from '../lib/ledger.js'
import { formatDate, formatDateTime, formatMoney } from '../lib/format.js'
import { driveColor } from '../lib/theme.js'
import { Link } from '../lib/router.jsx'

const NONE = { driveId: '', search: '', from: '', to: '' }
const PAGE = 25

export default function Home({ data, fresh }) {
  const { settings, drives, donations, updatedAt } = data
  const money = (n) => formatMoney(n, settings.currency)
  const totals = useMemo(() => totalsByDrive(drives, donations), [drives, donations])
  const total = useMemo(() => sum(donations), [donations])
  const [filters, setFilters] = useState(NONE)
  const [shown, setShown] = useState(PAGE)
  const set = (key) => (e) => { setFilters({ ...filters, [key]: e.target.value }); setShown(PAGE) }
  const rows = useMemo(() => filterDonations(donations, filters), [donations, filters])
  const filtered = Object.values(filters).some(Boolean)
  const nameOf = (id) => drives.find((d) => d.id === id)?.name || 'Other'

  return (
    <>
      <section className="hero">
        <div>
          <h1>{settings.headline}</h1>
          <p className="lead">{settings.intro}</p>
        </div>
        <p className="hero-total">
          <strong>{money(total)}</strong>
          <span>verified from {donations.length} {donations.length === 1 ? 'donation' : 'donations'}</span>
          <small>{fresh ? (updatedAt ? `Last updated ${formatDateTime(updatedAt)}` : '') : 'Checking for newer donations'}</small>
        </p>
      </section>

      <section aria-labelledby="funds">
        <h2 id="funds">Where it goes</h2>
        {total > 0 && (
          <div className="split" aria-hidden="true">
            {totals.map((d, i) => d.total > 0 && <span key={d.id} style={{ flexGrow: d.total, background: driveColor(i, totals.length) }} />)}
          </div>
        )}
        <ul className="funds">
          {totals.map((d, i) => (
            <li key={d.id}>
              <span className="swatch" style={{ background: driveColor(i, totals.length) }} />
              <div className="fund-name">
                <h3>{d.name}</h3>
                {d.description && <p>{d.description}</p>}
                {d.goal && (
                  <div className="goal">
                    <progress max={d.goal} value={Math.min(d.total, d.goal)} aria-label={`${d.name} goal`} />
                    <span>{Math.floor((d.total / d.goal) * 100)}% of {money(d.goal)}</span>
                  </div>
                )}
              </div>
              <p className="fund-total"><strong>{money(d.total)}</strong><span>{d.count} {d.count === 1 ? 'donation' : 'donations'}</span></p>
              {d.state === 'open' ? <Link className="button button-quiet" to={`/donate?drive=${d.id}`} aria-label={`Donate to ${d.name}`}>Donate</Link> : <span className="closed">Closed</span>}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="ledger">
        <h2 id="ledger">Verified donations</h2>
        <div className="filters">
          <label>Tracking number<input type="search" value={filters.search} onChange={set('search')} placeholder="EN-123456789" /></label>
          <label>Drive
            <select value={filters.driveId} onChange={set('driveId')}>
              <option value="">All drives</option>
              {drives.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
          <label>From<input type="date" value={filters.from} max={filters.to || undefined} onChange={set('from')} /></label>
          <label>To<input type="date" value={filters.to} min={filters.from || undefined} onChange={set('to')} /></label>
        </div>
        {filtered && (
          <p className="result" role="status">
            {rows.length} {rows.length === 1 ? 'donation' : 'donations'}, {money(sum(rows))} in total{' '}
            <button className="link" onClick={() => setFilters(NONE)}>Clear filters</button>
          </p>
        )}
        {rows.length ? (
          <table className="ledger">
            <thead><tr><th>Tracking number</th><th>Date</th><th>Drive</th><th className="num">Amount</th></tr></thead>
            <tbody>
              {rows.slice(0, shown).map((d) => (
                <tr key={d.tracking}><td>{d.tracking}</td><td>{formatDate(d.date)}</td><td>{nameOf(d.driveId)}</td><td className="num">{money(d.amount)}</td></tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="empty">{filtered ? <>Nothing matches these filters. A donation appears here once it is verified; you can <Link to="/track">check its status</Link>.</> : 'No verified donations yet. They appear here as soon as an admin confirms the payment.'}</p>
        )}
        {rows.length > shown && <button className="button button-quiet more" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, rows.length - shown)} more</button>}
      </section>
    </>
  )
}
