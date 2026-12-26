import { createDemo } from './demo.js'

const URL_ = import.meta.env.VITE_API_URL
export const isDemo = !URL_
const demo = isDemo ? createDemo() : null

export class ApiError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}

async function request(url, options) {
  let res
  try {
    res = await fetch(url, { ...options, signal: AbortSignal.timeout(90000) })
  } catch (err) {
    throw new ApiError('OFFLINE', 'The site could not be reached. Check your connection and try again.')
  }
  let body
  try {
    body = await res.json()
  } catch {
    throw new ApiError('SERVER', 'The site sent an unexpected answer. Try again in a minute.')
  }
  if (!body.ok) throw new ApiError(body.code, body.message)
  return body.data
}

async function get(params) {
  if (demo) return demo(params.action, params)
  return request(`${URL_}?${new URLSearchParams(params)}`)
}

// text/plain keeps this a "simple" request: Apps Script cannot answer a CORS preflight.
export async function post(action, data, token) {
  if (demo) return demo(action, data)
  return request(URL_, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, data, token })
  })
}

export const loadPublic = () => get({ action: 'public' })

// An image id never changes content, so each one is fetched once per browser.
const pending = new Map()
export function loadAsset(id) {
  if (!pending.has(id)) {
    const key = `asset:${id}`
    let saved = null
    try { saved = localStorage.getItem(key) } catch { /* storage is optional */ }
    const job = saved ? Promise.resolve(saved) : get({ action: 'asset', id }).then(({ image }) => {
      try { if (!isDemo) localStorage.setItem(key, image) } catch { /* full or blocked */ }
      return image
    })
    pending.set(id, job)
    job.catch(() => pending.delete(id))
  }
  return pending.get(id)
}
