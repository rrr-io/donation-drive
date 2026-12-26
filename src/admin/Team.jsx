import React, { useEffect, useState } from 'react'
import { formatDateTime } from '../lib/format.js'
import { Field, Notice } from '../components/ui.jsx'

export default function Team({ admin, setAdmin, call, reload }) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('admin')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  // Reviews and edits made since sign-in are not in the list yet.
  useEffect(() => { reload() }, [reload])
  const owner = admin.me.role === 'owner'
  const run = async (action, payload) => {
    setBusy(true)
    setError('')
    try {
      const team = await call(action, payload)
      setAdmin((a) => ({ ...a, team }))
      setEmail('')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <h2>Team</h2>
      <p>Admins verify donations and edit drives and appearance. Owners can also change the team.</p>
      <ul className="drive-list">
        {admin.team.map((t) => (
          <li key={t.email}><div><h3>{t.email}</h3><p>{t.role === 'owner' ? 'Owner' : 'Admin'}</p></div>
            {owner && t.email !== admin.me.email && <button className="button button-quiet" disabled={busy} onClick={() => confirm(`Remove ${t.email} from the team?`) && run('admin.removeAdmin', { email: t.email })}>Remove</button>}
          </li>
        ))}
      </ul>
      {error && <Notice kind="error">{error}</Notice>}
      {owner && (
        <form className="filters" onSubmit={(e) => { e.preventDefault(); run('admin.addAdmin', { email, role }) }} noValidate>
          <label>Google account email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label>Role<select value={role} onChange={(e) => setRole(e.target.value)}><option value="admin">Admin</option><option value="owner">Owner</option></select></label>
          <div className="actions"><button className="button" disabled={busy || !email}>Add to team</button></div>
        </form>
      )}
      <h2>Recent activity</h2>
      {admin.log.length ? <ul className="log">{admin.log.map((l, i) => <li key={i}><time>{formatDateTime(l.at)}</time><span>{l.action} {l.target}</span><small>{l.by}{l.details && `, ${l.details}`}</small></li>)}</ul> : <p className="empty">Reviews and changes are listed here.</p>}
      <p className="hint">{admin.emailsLeft} emails left to send today.</p>
    </>
  )
}
