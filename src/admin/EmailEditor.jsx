import React, { useState } from 'react'
import { Field } from '../components/ui.jsx'
import { DEFAULT_SETTINGS } from '../lib/defaults.js'
import { composeMail, PLACEHOLDERS, SAMPLE } from '../lib/emails.js'

const KINDS = {
  received: ['Donation received', 'Sent as soon as a donor submits the form. {amount} is the amount they declared.'],
  verified: ['Donation verified', 'Sent when an admin presses Verify. {amount} is the amount received.'],
  rejected: ['Donation rejected', 'Sent when an admin presses Reject. {amount} is the amount the donor declared.']
}

export default function EmailEditor({ settings, onChange, onSignature }) {
  const [kind, setKind] = useState('received')
  const mail = settings.emails[kind]
  const original = DEFAULT_SETTINGS.emails[kind]
  const set = (patch) => onChange({ ...settings.emails, [kind]: { ...mail, ...patch } })
  const preview = composeMail(kind, SAMPLE, settings, location.origin)
  return (
    <>
      <Field label="Signature" hint="Follows your message in every email and is shown as the sender’s name."><input type="text" maxLength="60" value={settings.emailSignature} onChange={(e) => onSignature(e.target.value)} /></Field>
      <Field label="Email" hint={KINDS[kind][1]}>
        <select value={kind} onChange={(e) => setKind(e.target.value)}>{Object.entries(KINDS).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}</select>
      </Field>
      <Field label="Subject"><input type="text" maxLength="150" value={mail.subject} onChange={(e) => set({ subject: e.target.value })} /></Field>
      <Field label="Message"><textarea rows="9" maxLength="2000" value={mail.body} onChange={(e) => set({ body: e.target.value })} /></Field>
      <p className="hint placeholders">These are filled in for each donor: {Object.entries(PLACEHOLDERS).map(([k, label]) => <span key={k}><code>{`{${k}}`}</code> {label}</span>)}</p>
      {(mail.subject !== original.subject || mail.body !== original.body) && <button type="button" className="link" onClick={() => set(original)}>Use original text</button>}
      <div className="mail-preview">
        <p className="hint">Preview with sample data. The details and the status link are always added.</p>
        <strong>{preview.subject}</strong>
        <p>{preview.body}</p>
      </div>
    </>
  )
}
