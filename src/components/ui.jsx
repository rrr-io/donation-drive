import React, { useEffect, useId, useState } from 'react'
import { loadAsset } from '../api/client.js'
import { prepareImage } from '../lib/image.js'

export function Field({ label, hint, error, children }) {
  const id = useId()
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      {React.cloneElement(children, { id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
    </div>
  )
}

export function Notice({ kind = 'info', children }) {
  return <div className={`notice notice-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</div>
}

export function Status({ value }) {
  return <span className={`status status-${value}`}>{{ pending: 'Pending', verified: 'Verified', rejected: 'Rejected' }[value]}</span>
}

export function Asset({ id, alt = '', ...props }) {
  const [src, setSrc] = useState('')
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    setSrc('')
    setFailed(false)
    if (id) loadAsset(id).then((s) => live && setSrc(s), () => live && setFailed(true))
    return () => { live = false }
  }, [id])
  if (failed) return alt ? <span className="hint">{alt} could not be loaded. Reload the page.</span> : null
  return src ? <img src={src} alt={alt} {...props} /> : null
}

// Picks an image, shrinks it and hands back a data URL.
export function ImageInput({ value, onChange, onError, label = 'Choose image', maxSide, keepSharp, id, ...aria }) {
  const [busy, setBusy] = useState(false)
  const pick = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    onError?.('')
    try {
      await onChange(await prepareImage(file, { maxSide, keepSharp }))
    } catch (err) {
      onError?.(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="image-input">
      {value && <img src={value} alt="Selected image" />}
      <label className="button button-quiet">
        {busy ? 'Preparing image' : value ? 'Choose another' : label}
        <input id={id} type="file" accept="image/*" onChange={pick} disabled={busy} {...aria} />
      </label>
    </div>
  )
}

export function CopyButton({ text, children }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setDone(true)
      setTimeout(() => setDone(false), 2000)
    } catch { /* the text stays selectable on the page */ }
  }
  return <button type="button" className="button button-quiet" onClick={copy}>{done ? 'Copied' : children}</button>
}
