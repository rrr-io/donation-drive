import React, { useEffect, useState } from 'react'
import { DEFAULT_LOOK, DEFAULT_SETTINGS } from '../lib/defaults.js'
import { contrastProblems, FONTS, loadFonts, themeVars } from '../lib/theme.js'
import EmailEditor from './EmailEditor.jsx'
import { Asset, Field, ImageInput, Notice } from '../components/ui.jsx'

const COLORS = { colorPrimary: 'Main color', colorAccent: 'Highlight', colorBackground: 'Background', colorSurface: 'Panels', colorText: 'Text' }
const HEX = /^#[0-9a-f]{6}$/i

function ColorField({ label, value, onChange }) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  const type = (e) => { setDraft(e.target.value); if (HEX.test(e.target.value)) onChange(e.target.value) }
  return (
    <div className="color">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${label} picker`} />
      <Field label={label}><input type="text" value={draft} maxLength="7" onChange={type} onBlur={() => setDraft(value)} /></Field>
    </div>
  )
}

function Preview({ s }) {
  return (
    <div className="preview" style={themeVars(s)} inert="">
      {s.announcement && <p className="announcement">{s.announcement}</p>}
      <div className={`header header-${s.headerAlign}`}>
        {s.headerImage && <Asset id={s.headerImage} className="header-image" />}
        <div className="header-bar"><span className="brand">{s.logo && <Asset id={s.logo} />}<span>{s.siteName}</span></span><nav><span className="button">Donate</span></nav></div>
      </div>
      <div className="preview-body">
        <h2>{s.headline}</h2>
        <p>{s.intro}</p>
        <div className="receipt"><p className="receipt-number">EN-123456789</p><dl><div><dt>Verified amount</dt><dd>{s.currency}500</dd></div></dl></div>
      </div>
    </div>
  )
}

// Edits start from the current settings, never from the copy this browser remembers from the last visit.
export default function Appearance(props) {
  if (!props.fresh) return <p role="status">Loading the current settings</p>
  return <Editor {...props} />
}

function Editor({ data, call, refresh }) {
  const [saved, setSaved] = useState({ ...DEFAULT_SETTINGS, ...data.settings })
  const [s, setS] = useState(saved)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const set = (key, value) => { setS((x) => ({ ...x, [key]: value })); setMessage(null) }
  const bind = (key) => ({ value: s[key], onChange: (e) => set(key, e.target.value) })
  const fail = (m) => setMessage(m ? { kind: 'error', text: m } : null)
  const dirty = JSON.stringify(s) !== JSON.stringify(saved)
  useEffect(() => loadFonts(s.fontHeading, s.fontBody), [s.fontHeading, s.fontBody])

  const save = async (e) => {
    e.preventDefault()
    const broken = s.links.find((l) => !l.label.trim() || !/^https:\/\/\S+$/.test(l.url.trim()))
    if (broken) return fail('Every link needs a name and an address that starts with https://')
    setBusy(true)
    try {
      const next = await call('admin.saveSettings', { settings: s })
      setS(next)
      setSaved(next)
      setMessage({ kind: 'success', text: 'Appearance saved. Visitors see it within a couple of minutes.' })
      await refresh()
    } catch (err) {
      fail(err.message)
    } finally {
      setBusy(false)
    }
  }

  const picture = (key, label, options) => (
    <div>
      <Field label={label}><ImageInput label="Upload image" onError={fail} {...options} onChange={async (image) => set(key, (await call('admin.uploadAsset', { image })).id)} /></Field>
      {s[key] && <div className="qr"><Asset id={s[key]} alt={label} /><button type="button" className="link" onClick={() => set(key, '')}>Remove</button></div>}
    </div>
  )
  const setLink = (i, patch) => set('links', s.links.map((l, j) => (j === i ? { ...l, ...patch } : l)))
  const problems = contrastProblems(s)

  return (
    <form className="appearance" onSubmit={save} noValidate>
      <div className="appearance-fields">
        <details name="appearance" open><summary>Identity</summary>
          <Field label="Site name"><input type="text" maxLength="60" {...bind('siteName')} /></Field>
          {picture('logo', 'Logo', { keepSharp: true, maxSide: 512 })}
          {picture('headerImage', 'Header image', { maxSide: 1800 })}
          <Field label="Header layout"><select {...bind('headerAlign')}><option value="left">Name on the left</option><option value="center">Centered</option></select></Field>
        </details>
        <details name="appearance"><summary>Colors</summary>
          <div className="colors">{Object.entries(COLORS).map(([k, label]) => <ColorField key={k} label={label} value={s[k]} onChange={(v) => set(k, v)} />)}</div>
          {problems.map((p) => <Notice key={p} kind="warning">{p}</Notice>)}
        </details>
        <details name="appearance"><summary>Type and shape</summary>
          <Field label="Heading font"><select {...bind('fontHeading')}>{FONTS.map((f) => <option key={f}>{f}</option>)}</select></Field>
          <Field label="Text font"><select {...bind('fontBody')}>{FONTS.map((f) => <option key={f}>{f}</option>)}</select></Field>
          <Field label="Corners"><select {...bind('corners')}><option value="square">Square</option><option value="soft">Soft</option><option value="round">Round</option></select></Field>
        </details>
        <details name="appearance"><summary>Words</summary>
          <Field label="Headline"><input type="text" maxLength="120" {...bind('headline')} /></Field>
          <Field label="Introduction"><textarea rows="3" maxLength="400" {...bind('intro')} /></Field>
          <Field label="Announcement" hint="A strip at the top of every page. Leave empty to hide it."><input type="text" maxLength="200" {...bind('announcement')} /></Field>
          <Field label="Message after donating"><textarea rows="3" maxLength="400" {...bind('thankYou')} /></Field>
          <Field label="Privacy note on the form"><textarea rows="3" maxLength="400" {...bind('privacyNote')} /></Field>
          <Field label="Contact email" hint="Shown on the Privacy page. Replies to the emails from the site go here too."><input type="email" maxLength="200" value={s.contactEmail || ''} onChange={(e) => set('contactEmail', e.target.value)} /></Field>
          <Field label="Footer"><textarea rows="2" maxLength="300" {...bind('footer')} /></Field>
          <Field label="Currency symbol"><input type="text" maxLength="5" {...bind('currency')} /></Field>
        </details>
        <details name="appearance"><summary>Emails</summary>
          <EmailEditor settings={s} onChange={(emails) => set('emails', emails)} onSignature={(v) => set('emailSignature', v)} />
        </details>
        <details name="appearance"><summary>Footer links</summary>
          {s.links.map((l, i) => (
            <div className="link-edit" key={i}>
              <Field label="Name"><input type="text" maxLength="40" value={l.label} onChange={(e) => setLink(i, { label: e.target.value })} /></Field>
              <Field label="Address"><input type="url" maxLength="300" placeholder="https://" value={l.url} onChange={(e) => setLink(i, { url: e.target.value })} /></Field>
              <button type="button" className="link" onClick={() => set('links', s.links.filter((_, j) => j !== i))}>Remove</button>
            </div>
          ))}
          {s.links.length < 8 && <button type="button" className="button button-quiet" onClick={() => set('links', [...s.links, { label: '', url: '' }])}>Add link</button>}
        </details>
      </div>
      <aside>
        <Preview s={s} />
        {message && <Notice kind={message.kind}>{message.text}</Notice>}
        <div className="actions">
          <button className="button" disabled={busy || !dirty}>{busy ? 'Saving' : 'Save appearance'}</button>
          {dirty && <button type="button" className="button button-quiet" onClick={() => setS(saved)}>Undo changes</button>}
          <button type="button" className="button button-quiet" onClick={() => setS({ ...s, ...DEFAULT_LOOK })}>Use default look</button>
        </div>
      </aside>
    </form>
  )
}
