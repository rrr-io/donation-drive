import React, { useEffect, useRef, useState } from 'react'
import { post } from '../api/client.js'
import { Link } from '../lib/router.jsx'
import { formatDate, formatMoney } from '../lib/format.js'
import { Asset, CopyButton, Field, ImageInput, Notice } from '../components/ui.jsx'

const EMPTY = { donorName: '', email: '', amount: '', reference: '', screenshot: '', website: '' }

function check(form, driveId) {
  const errors = {}
  if (!driveId) errors.driveId = 'Choose what you are donating to.'
  if (!(Number(form.amount) > 0)) errors.amount = 'Enter the amount you sent.'
  if (!form.reference.trim()) errors.reference = 'Enter the reference number from your payment.'
  if (!form.screenshot) errors.screenshot = 'Add a screenshot of your payment.'
  if (!form.donorName.trim()) errors.donorName = 'Enter your name.'
  if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = 'Check your email address.'
  return errors
}

export default function Donate({ data, fresh, preselected }) {
  const { settings } = data
  const open = data.drives.filter((d) => d.state === 'open')
  const [driveId, setDriveId] = useState(preselected || '')
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [problem, setProblem] = useState('')
  const [sending, setSending] = useState(false)
  const [receipt, setReceipt] = useState(null)
  // Stays the same across retries, so a donation sent twice is recorded once.
  const requestId = useRef(crypto.randomUUID())
  const formRef = useRef(null)
  const drive = open.find((d) => d.id === driveId)

  useEffect(() => { if (preselected) setDriveId(preselected) }, [preselected])

  const update = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => ({ ...e, [key]: '' }))
  }
  const input = (key) => ({ value: form[key], onChange: (e) => update(key, e.target.value) })

  const submit = async (e) => {
    e.preventDefault()
    const found = check(form, drive?.id)
    setErrors(found)
    setProblem('')
    if (Object.keys(found).length) {
      requestAnimationFrame(() => formRef.current?.querySelector('[aria-invalid=true]')?.focus())
      return
    }
    setSending(true)
    try {
      const { tracking } = await post('donate', { ...form, driveId: drive.id, requestId: requestId.current })
      setReceipt({ tracking, drive: drive.name, amount: form.amount, email: form.email, date: new Date().toISOString() })
      scrollTo(0, 0)
    } catch (err) {
      setProblem(err.message)
    } finally {
      setSending(false)
    }
  }

  const again = () => {
    requestId.current = crypto.randomUUID()
    setForm(EMPTY)
    setReceipt(null)
  }

  if (receipt) {
    return (
      <section className="receipt-page">
        <h1>Donation sent</h1>
        <p className="lead">{settings.thankYou}</p>
        <div className="receipt">
          <p>Your tracking number</p>
          <p className="receipt-number">{receipt.tracking}</p>
          <dl>
            <div><dt>Drive</dt><dd>{receipt.drive}</dd></div>
            <div><dt>Amount declared</dt><dd>{formatMoney(receipt.amount, settings.currency)}</dd></div>
            <div><dt>Date</dt><dd>{formatDate(receipt.date)}</dd></div>
          </dl>
        </div>
        <p>Save this number: you need it to check your donation.</p>
        <div className="actions">
          <CopyButton text={receipt.tracking}>Copy number</CopyButton>
          <Link className="button button-quiet" to={`/track?number=${receipt.tracking}`}>Check status</Link>
          <button className="button button-quiet" onClick={again}>Send another</button>
        </div>
      </section>
    )
  }

  if (!open.length) {
    return <section className="page-head"><h1>Donate</h1><p className="lead">{fresh ? 'No drives are open right now. Check back soon.' : 'Checking which drives are open'}</p></section>
  }

  return (
    <form className="donate" onSubmit={submit} noValidate ref={formRef}>
      <div className="page-head">
        <h1>Donate</h1>
        <p className="lead">Pay first, then send us the details so an admin can verify them.</p>
      </div>

      <fieldset>
        <legend>1. Choose a drive and pay</legend>
        <Field label="Drive" error={errors.driveId}>
          <select value={drive ? driveId : ''} onChange={(e) => { setDriveId(e.target.value); setErrors({ ...errors, driveId: '' }) }}>
            <option value="" disabled>Choose a drive</option>
            {open.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </Field>
        {drive && (
          <div className="payment">
            {drive.description && <p>{drive.description}</p>}
            {drive.payments.map((p, i) => (
              <div key={i} className="method">
                <div>
                  <h3>{p.method}</h3>
                  {p.details && <><p className="details">{p.details}</p><CopyButton text={p.details}>Copy details</CopyButton></>}
                </div>
                {p.qr && <Asset id={p.qr} alt={`QR code for ${p.method}`} />}
              </div>
            ))}
          </div>
        )}
      </fieldset>

      <fieldset>
        <legend>2. Tell us about the payment</legend>
        <Field label={`Amount sent (${settings.currency})`} error={errors.amount}>
          <input type="number" inputMode="decimal" min="0" step="0.01" {...input('amount')} />
        </Field>
        <Field label="Payment reference number" hint="You can find it on your payment confirmation." error={errors.reference}>
          <input type="text" maxLength="80" autoComplete="off" {...input('reference')} />
        </Field>
        <Field label="Payment screenshot" hint="The amount and reference number must be readable." error={errors.screenshot}>
          <ImageInput label="Choose screenshot" value={form.screenshot} onChange={(v) => update('screenshot', v)} onError={(m) => setErrors((e) => ({ ...e, screenshot: m }))} />
        </Field>
      </fieldset>

      <fieldset>
        <legend>3. Your details</legend>
        <Field label="Name" error={errors.donorName}><input type="text" maxLength="100" autoComplete="name" {...input('donorName')} /></Field>
        <Field label="Email (optional)" hint="We send your tracking number and the result of the check here." error={errors.email}>
          <input type="email" maxLength="200" autoComplete="email" {...input('email')} />
        </Field>
        <input className="trap" tabIndex="-1" autoComplete="off" aria-hidden="true" name="website" {...input('website')} />
        <p className="hint">{settings.privacyNote}</p>
      </fieldset>

      {problem && <Notice kind="error">{problem}</Notice>}
      <button className="button button-large" disabled={sending}>{sending ? 'Sending, this can take a few seconds' : 'Send donation'}</button>
    </form>
  )
}
