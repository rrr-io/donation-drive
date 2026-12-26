import React, { useState } from 'react'
import { Asset, CopyButton, Field, ImageInput, Notice } from '../components/ui.jsx'

const NEW = { id: '', name: '', description: '', goal: '', state: 'closed', payments: [{ method: '', details: '', qr: '' }] }

function Editor({ drive, call, onSaved, onCancel }) {
  const [d, setD] = useState({ ...drive, goal: drive.goal ?? '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (key) => (e) => setD({ ...d, [key]: e.target.value })
  const setPayment = (i, patch) => setD((x) => ({ ...x, payments: x.payments.map((p, j) => (j === i ? { ...p, ...patch } : p)) }))
  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try { await call('admin.saveDrive', d); onSaved(d.name) } catch (err) { setError(err.message); setBusy(false) }
  }
  return (
    <form className="panel" onSubmit={save} noValidate>
      <h2>{drive.id ? `Edit ${drive.name}` : 'New drive'}</h2>
      <Field label="Name"><input type="text" maxLength="60" value={d.name} onChange={set('name')} /></Field>
      <Field label="Description"><textarea rows="2" maxLength="500" value={d.description} onChange={set('description')} /></Field>
      <Field label="Goal (optional)"><input type="number" min="0" value={d.goal} onChange={set('goal')} /></Field>
      <Field label="Status" hint="Donors can only choose open drives. Closed drives stay in the public totals.">
        <select value={d.state} onChange={set('state')}><option value="open">Open</option><option value="closed">Closed</option></select>
      </Field>
      <h3>Payment methods</h3>
      {d.payments.map((p, i) => (
        <div className="payment-edit" key={i}>
          <Field label="Method"><input type="text" maxLength="60" placeholder="GCash" value={p.method} onChange={(e) => setPayment(i, { method: e.target.value })} /></Field>
          <Field label="Account details"><textarea rows="2" maxLength="300" value={p.details} onChange={(e) => setPayment(i, { details: e.target.value })} /></Field>
          <Field label="QR code (optional)">
            <ImageInput label="Upload QR code" keepSharp maxSide={900} onError={setError} onChange={async (image) => setPayment(i, { qr: (await call('admin.uploadAsset', { image })).id })} />
          </Field>
          {p.qr && <div className="qr"><Asset id={p.qr} alt="QR code" /><button type="button" className="link" onClick={() => setPayment(i, { qr: '' })}>Remove QR code</button></div>}
          <button type="button" className="link" onClick={() => setD({ ...d, payments: d.payments.filter((_, j) => j !== i) })}>Remove this method</button>
        </div>
      ))}
      {d.payments.length < 6 && <button type="button" className="button button-quiet" onClick={() => setD({ ...d, payments: [...d.payments, { method: '', details: '', qr: '' }] })}>Add payment method</button>}
      {error && <Notice kind="error">{error}</Notice>}
      <div className="actions">
        <button className="button" disabled={busy}>{busy ? 'Saving' : 'Save drive'}</button>
        <button type="button" className="button button-quiet" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

export default function Drives({ data, call, refresh }) {
  const [editing, setEditing] = useState(null)
  const [done, setDone] = useState('')
  if (editing) return <Editor drive={editing} call={call} onCancel={() => setEditing(null)} onSaved={async (name) => { await refresh(); setEditing(null); setDone(`${name} is saved.`) }} />
  return (
    <>
      {done && <Notice kind="success">{done}</Notice>}
      <ul className="drive-list">
        {data.drives.map((d) => (
          <li key={d.id}>
            <div><h3>{d.name}</h3><p>{d.state === 'open' ? 'Open' : 'Closed'}, {d.payments.length} {d.payments.length === 1 ? 'payment method' : 'payment methods'}</p></div>
            <div className="actions">
              {d.state === 'open' && <CopyButton text={`${location.origin}/donate?drive=${d.id}`}>Copy donation link</CopyButton>}
              <button className="button button-quiet" onClick={() => { setDone(''); setEditing(d) }}>Edit</button>
            </div>
          </li>
        ))}
      </ul>
      <button className="button" onClick={() => { setDone(''); setEditing(NEW) }}>New drive</button>
    </>
  )
}
