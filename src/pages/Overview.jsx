import React, { useMemo } from 'react'
import Ledger from '../components/Ledger.jsx'
import { formatDateTime, formatMoney } from '../lib/format.js'
import { sum, totalsByDrive } from '../lib/ledger.js'
import { Link } from '../lib/router.jsx'

export default function Overview({ data, fresh }) {
  const { settings, drives, donations, updatedAt } = data
  const money = (n) => formatMoney(n, settings.currency)
  const totals = useMemo(() => totalsByDrive(drives, donations), [drives, donations])
  const total = useMemo(() => sum(donations), [donations])

  return (
    <>
      <section className="page-head">
        <h1>{settings.headline}</h1>
        <p className="lead">{settings.intro}</p>
      </section>

      <dl className="figures">
        <div><dt>Total verified</dt><dd>{money(total)}</dd></div>
        <div><dt>Verified donations</dt><dd>{donations.length.toLocaleString('en-US')}</dd></div>
        <div><dt>Last updated</dt><dd className="figure-date">{!fresh ? 'Checking' : updatedAt ? formatDateTime(updatedAt) : 'Not yet'}</dd></div>
      </dl>

      <section aria-labelledby="drives">
        <h2 id="drives">Drives</h2>
        <ul className="funds">
          {totals.map((d) => (
            <li key={d.id}>
              <div className="fund-name">
                <h3>{d.name}</h3>
                {d.description && <p>{d.description}</p>}
              </div>
              <div className="fund-total">
                <strong>{money(d.total)}</strong>
                {d.goal
                  ? <><progress max={d.goal} value={Math.min(d.total, d.goal)} aria-label={`${d.name} goal`} /><span>{Math.floor((d.total / d.goal) * 100)}% of {money(d.goal)}</span></>
                  : <span>{d.count} {d.count === 1 ? 'donation' : 'donations'}</span>}
              </div>
              <div className="fund-links">
                {d.state === 'open' ? <Link className="button button-quiet" to={`/donate?drive=${d.id}`} aria-label={`Donate to ${d.name}`}>Donate</Link> : <span className="closed">Closed</span>}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="latest">
        <div className="section-head">
          <h2 id="latest">Latest verified donations</h2>
          {donations.length > 0 && <Link to="/donations">See all donations</Link>}
        </div>
        {donations.length
          ? <Ledger rows={donations.slice(0, 5)} drives={drives} currency={settings.currency} />
          : <p className="empty">No verified donations yet. They appear here as soon as an admin confirms the payment.</p>}
      </section>

      <section aria-labelledby="how">
        <h2 id="how">How donations are verified</h2>
        <ol className="steps">
          <li><h3>You send the payment details</h3><p>The form asks for the amount, reference number and a screenshot, and gives you a tracking number.</p></li>
          <li><h3>An admin checks the payment</h3><p>They compare what you sent with the amount that actually arrived.</p></li>
          <li><h3>The verified amount is published</h3><p>It appears here under your tracking number. Your name and screenshot are never shown.</p></li>
        </ol>
        <p><Link to="/track">Check the status of a donation</Link></p>
      </section>
    </>
  )
}
