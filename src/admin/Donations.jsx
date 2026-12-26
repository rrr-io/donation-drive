import React, { useEffect, useMemo, useState } from 'react'
import { download, toCsv } from '../lib/csv.js'
import { formatDate, formatDateTime, formatMoney } from '../lib/format.js'
import { Field, Notice, Status } from '../components/ui.jsx'

const VIEWS = { pending: 'Pending', verified: 'Verified', rejected: 'Rejected', all: 'All' }
const EXPORT = ['tracking', 'submittedAt', 'donorName', 'email', 'driveName', 'declaredAmount', 'channel', 'reference', 'status', 'verifiedAmount', 'adminNote', 'reviewedBy', 'reviewedAt']

function Review({ donation: d, all, drives, currency, call, onSaved }) {
  const [image, setImage] = useState(null)
  const [amount, setAmount] = useState(d.verifiedAmount === '' ? '' : String(d.verifiedAmount))
  const [driveId, setDriveId] = useState(d.driveId)
  const [note, setNote] = useState(d.adminNote)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const same = all.filter((x) => x.tracking !== d.tracking && x.reference.toLowerCase() === d.reference.toLowerCase())

  const loadImage = () => {
    setImage(null)
    call('admin.screenshot', { tracking: d.tracking }).then((r) => setImage(r.image || 'none'), () => setImage('failed'))
  }
  useEffect(loadImage, [d.tracking]) // eslint-disable-line

  const save = async (status) => {
    if (status === 'verified' && !(Number(amount) > 0)) return setError('Enter the amount you received.')
    setBusy(status)
    setError('')
    try {
      onSaved(await call('admin.review', { tracking: d.tracking, status, verifiedAmount: amount, driveId, adminNote: note, expectedReviewedAt: d.reviewedAt }))
    } catch (err) {
      setError(err.message)
      setBusy('')
    }
  }

  return (
    <div className="review">
      <div className="review-shot">
        {image === null && <p role="status">Loading screenshot</p>}
        {image === 'none' && <p>Sample donation without a screenshot.</p>}
        {image === 'failed' && <p>The screenshot could not be loaded. <button className="link" onClick={loadImage}>Try again</button></p>}
        {image?.startsWith('data:') && <img src={image} alt={`Payment screenshot for ${d.tracking}`} />}
      </div>
      <div className="review-form">
        <dl>
          <div><dt>Declared</dt><dd>{formatMoney(d.declaredAmount, currency)}</dd></div>
          <div><dt>Channel</dt><dd>{d.channel}</dd></div>
          <div><dt>Reference</dt><dd>{d.reference}</dd></div>
          <div><dt>Donor</dt><dd>{d.donorName}</dd></div>
          <div><dt>Email</dt><dd>{d.email}</dd></div>
          <div><dt>Sent</dt><dd>{formatDateTime(d.submittedAt)}</dd></div>
          {d.reviewedBy && <div><dt>Reviewed</dt><dd>{d.reviewedBy}, {formatDateTime(d.reviewedAt)}</dd></div>}
        </dl>
        {same.length > 0 && <Notice kind="warning">Same reference number as {same.map((x) => `${x.tracking} (${x.status})`).join(', ')}.</Notice>}
        <Field label={`Amount received (${currency})`} hint="Enter what arrived in the account, not what the donor declared.">
          <input type="number" inputMode="decimal" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="Drive"><select value={driveId} onChange={(e) => setDriveId(e.target.value)}>{drives.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        <Field label="Private note"><textarea rows="2" maxLength="500" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        {error && <Notice kind="error">{error}</Notice>}
        <div className="actions">
          <button className="button" disabled={!!busy} onClick={() => save('verified')}>{busy === 'verified' ? 'Saving' : d.status === 'verified' ? 'Save changes' : 'Verify'}</button>
          {d.status !== 'rejected' && <button className="button button-danger" disabled={!!busy} onClick={() => save('rejected')}>{busy === 'rejected' ? 'Saving' : 'Reject'}</button>}
          {d.status !== 'pending' && <button className="button button-quiet" disabled={!!busy} onClick={() => save('pending')}>{busy === 'pending' ? 'Saving' : 'Back to pending'}</button>}
        </div>
      </div>
    </div>
  )
}

export default function Donations({ data, admin, setAdmin, call, reload, refresh }) {
  const { drives, settings } = data
  const [view, setView] = useState('pending')
  const [driveId, setDriveId] = useState('')
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState('')
  const [shown, setShown] = useState(50)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState('')

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return admin.donations.filter((d) => (view === 'all' || d.status === view) && (!driveId || d.driveId === driveId) &&
      (!q || [d.tracking, d.donorName, d.reference, d.email].some((v) => v.toLowerCase().includes(q))))
  }, [admin.donations, view, driveId, search])

  const saved = (row) => {
    setAdmin((a) => ({ ...a, donations: a.donations.map((d) => (d.tracking === row.tracking ? row : d)) }))
    setOpen('')
    setDone(`${row.tracking} is now ${row.status}.`)
    refresh()
  }
  const update = async () => { setLoading(true); await reload(); setLoading(false) }

  return (
    <>
      <div className="segments" role="group" aria-label="Status">
        {Object.entries(VIEWS).map(([k, label]) => (
          <button key={k} aria-pressed={view === k} onClick={() => { setView(k); setOpen(''); setDone('') }}>{label} <span>{k === 'all' ? admin.donations.length : admin.donations.filter((d) => d.status === k).length}</span></button>
        ))}
      </div>
      <div className="filters">
        <label>Drive<select value={driveId} onChange={(e) => setDriveId(e.target.value)}><option value="">All drives</option>{drives.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
        <label>Search<input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Number, name or reference" /></label>
        <div className="actions">
          <button className="button button-quiet" onClick={update} disabled={loading}>{loading ? 'Refreshing' : 'Refresh'}</button>
          <button className="button button-quiet" disabled={!rows.length} onClick={() => download(`donations-${view}.csv`, toCsv(EXPORT, rows))}>Export CSV</button>
        </div>
      </div>
      <div role="status">{done && <Notice kind="success">{done}</Notice>}</div>
      {!rows.length && <p className="empty">{view === 'pending' && !search && !driveId ? 'Nothing to review. New donations show up here.' : 'No donations match.'}</p>}
      <ul className="queue">
        {rows.slice(0, shown).map((d) => (
          <li key={d.tracking}>
            <button className="queue-row" aria-expanded={open === d.tracking} onClick={() => { setOpen(open === d.tracking ? '' : d.tracking); setDone('') }}>
              <span>{d.tracking}</span><span>{d.donorName}</span><span>{d.driveName}</span><span>{formatDate(d.submittedAt)}</span>
              <span className="num">{formatMoney(d.status === 'verified' ? d.verifiedAmount : d.declaredAmount, settings.currency)}</span><Status value={d.status} />
            </button>
            {open === d.tracking && <Review key={d.reviewedAt} donation={d} all={admin.donations} drives={drives} currency={settings.currency} call={call} onSaved={saved} />}
          </li>
        ))}
      </ul>
      {rows.length > shown && <button className="button button-quiet more" onClick={() => setShown(shown + 50)}>Show more</button>}
    </>
  )
}
