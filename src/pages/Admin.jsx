import React, { useCallback, useEffect, useRef, useState } from 'react'
import { isDemo, post } from '../api/client.js'
import { Notice } from '../components/ui.jsx'
import Donations from '../admin/Donations.jsx'
import Drives from '../admin/Drives.jsx'
import Appearance from '../admin/Appearance.jsx'
import Team from '../admin/Team.jsx'

const TOKEN = 'admin-token'
const readToken = () => { try { return sessionStorage.getItem(TOKEN) || '' } catch { return '' } }
const writeToken = (t) => { try { t ? sessionStorage.setItem(TOKEN, t) : sessionStorage.removeItem(TOKEN) } catch { /* optional */ } }

let google
const loadGoogle = () => (google ||= new Promise((resolve, reject) => {
  const s = document.createElement('script')
  s.src = 'https://accounts.google.com/gsi/client'
  s.onload = () => resolve(window.google)
  s.onerror = () => { google = null; reject(new Error('Google sign-in could not be loaded. Check your connection or ad blocker, then reload.')) }
  document.head.append(s)
}))

function SignIn({ clientId, fresh, onToken, message }) {
  const box = useRef(null)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!clientId) return
    let live = true
    loadGoogle().then((g) => {
      if (!live) return
      g.accounts.id.initialize({ client_id: clientId, callback: (r) => onToken(r.credential) })
      g.accounts.id.renderButton(box.current, { theme: 'outline', size: 'large', text: 'signin_with' })
    }, (err) => live && setError(err.message))
    return () => { live = false }
  }, [clientId, onToken])
  return (
    <section className="page-head">
      <h1>Admin</h1>
      <p className="lead">Sign in with the Google account that is on the admin list.</p>
      {(message || error) && <Notice kind="error">{message || error}</Notice>}
      {isDemo ? <button className="button" onClick={() => onToken('demo')}>Open the demo admin</button>
        : clientId ? <div ref={box} />
          : fresh && <Notice>Admin sign-in is not set up yet. Add GOOGLE_CLIENT_ID to the script properties.</Notice>}
    </section>
  )
}

const TABS = { donations: ['Donations', Donations], drives: ['Drives', Drives], appearance: ['Appearance', Appearance], team: ['Team', Team] }

export default function Admin({ data, fresh, refresh }) {
  const [token, setToken] = useState(readToken)
  const [admin, setAdmin] = useState(null)
  const [message, setMessage] = useState('')
  const [tab, setTab] = useState('donations')

  const signOut = useCallback((why = '') => { writeToken(''); setToken(''); setAdmin(null); setMessage(why) }, [])
  const call = useCallback(async (action, payload = {}) => {
    try {
      return await post(action, payload, token)
    } catch (err) {
      if (err.code === 'SIGN_IN' || (err.code === 'FORBIDDEN' && action === 'admin.load')) signOut(err.message)
      throw err
    }
  }, [token, signOut])
  const load = useCallback(async () => {
    setMessage('')
    try { setAdmin(await call('admin.load')) } catch (err) { setMessage(err.message) }
  }, [call])
  useEffect(() => { if (token) load() }, [token, load])

  const onToken = useCallback((t) => { writeToken(t); setMessage(''); setToken(t) }, [])
  if (!token) return <SignIn clientId={data.googleClientId} fresh={fresh} onToken={onToken} message={message} />
  if (!admin) return <section className="page-head"><h1>Admin</h1>{message ? <Notice kind="error">{message} <button className="link" onClick={load}>Try again</button></Notice> : <p role="status">Loading donations</p>}</section>

  const Panel = TABS[tab][1]
  const waiting = admin.donations.filter((d) => d.status === 'pending').length
  return (
    <section className="admin">
      <div className="admin-head">
        <h1>Admin</h1>
        <p>{admin.me.email} <button className="link" onClick={() => signOut()}>Sign out</button></p>
      </div>
      {message && <Notice kind="error">{message}</Notice>}
      <div className="tabs">
        {Object.entries(TABS).map(([key, [label]]) => (
          <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}{key === 'donations' && waiting > 0 && <span className="count">{waiting}</span>}</button>
        ))}
      </div>
      <Panel data={data} fresh={fresh} admin={admin} setAdmin={setAdmin} call={call} reload={load} refresh={refresh} />
    </section>
  )
}
