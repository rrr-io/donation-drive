import React, { useCallback, useEffect, useState } from 'react'
import { post } from '../api/client.js'
import { formatDate, formatMoney } from '../lib/format.js'
import { Field, Status } from '../components/ui.jsx'

const MEANING = {
  pending: 'We received your donation. An admin still has to check the payment.',
  verified: 'The payment was confirmed and counts toward the public totals.',
  rejected: 'We could not match this donation with a payment. Contact the admins with your tracking number.'
}

export default function Track({ settings, initial }) {
  const [number, setNumber] = useState(initial || '')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const lookUp = useCallback(async (value) => {
    setError('')
    setResult(null)
    if (value.replace(/\D/g, '').length !== 9) return setError('A tracking number has 9 digits, like EN-123456789.')
    setBusy(true)
    try {
      setResult(await post('track', { tracking: value }))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }, [])
  useEffect(() => { if (initial) { setNumber(initial); lookUp(initial) } }, [initial, lookUp])

  return (
    <section className="track">
      <div className="page-head">
        <h1>Track a donation</h1>
        <p className="lead">Enter the number you got when you sent your donation.</p>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); lookUp(number) }} noValidate>
        <Field label="Tracking number" error={error}>
          <input type="text" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="EN-123456789" autoComplete="off" />
        </Field>
        <button className="button" disabled={busy}>{busy ? 'Checking' : 'Check status'}</button>
      </form>
      <div aria-live="polite">
        {result && (
          <div className="receipt">
            <Status value={result.status} />
            <p className="receipt-number">{result.tracking}</p>
            <p>{MEANING[result.status]}</p>
            <dl>
              <div><dt>Drive</dt><dd>{result.drive}</dd></div>
              <div><dt>Sent on</dt><dd>{formatDate(result.date)}</dd></div>
              {result.amount !== null && <div><dt>Verified amount</dt><dd>{formatMoney(result.amount, settings.currency)}</dd></div>}
            </dl>
          </div>
        )}
      </div>
    </section>
  )
}
