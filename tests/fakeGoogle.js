// Runs the real files of apps-script/ against small in-memory versions of the Google services they use.
import { createHash, randomUUID } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import vm from 'node:vm'

const dir = new URL('../apps-script/', import.meta.url)

export function startScript() {
  let nextId = 1
  const newId = (kind) => `${kind}-000000000${nextId++}`
  const files = new Map()
  const books = new Map()
  const props = {}
  const cache = new Map()
  const mails = []
  const tokens = {}
  const clock = { reads: 0, quota: 100 }

  class Sheet {
    constructor(name) { this.name = name; this.cells = []; this.id = nextId++; this.formulas = [] }
    getName() { return this.name }
    setName(n) { this.name = n }
    getSheetId() { return this.id }
    getMaxRows() { return 1000 }
    setFrozenRows() {}
    getLastRow() { return this.cells.length }
    deleteRow(n) { this.cells.splice(n - 1, 1) }
    getRange(row, col, rows = 1, cols = 1) {
      const range = {
        getValues: () => { clock.reads++; return Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => this.cells[row - 1 + i]?.[col - 1 + j] ?? '')) },
        setValues: (v) => {
          v.forEach((line, i) => line.forEach((x, j) => {
            if (typeof x === 'string' && x.startsWith('=')) throw new Error(`formula reached a cell: ${x}`)
            ;(this.cells[row - 1 + i] ||= [])[col - 1 + j] = x
          }))
          return range
        },
        setNumberFormats: () => range,
        setFontWeight: () => range,
        setFormula: (f) => { this.formulas.push(f); return range }
      }
      return range
    }
  }
  const newBook = () => {
    const id = newId('book')
    const sheets = [new Sheet('Foglio1')]
    const b = {
      getId: () => id, getUrl: () => `https://sheet/${id}`, getSheets: () => [...sheets],
      getSheetByName: (n) => sheets.find((s) => s.name === n) || null,
      insertSheet: (n) => { const s = new Sheet(n); sheets.push(s); return s },
      deleteSheet: (s) => sheets.splice(sheets.indexOf(s), 1)
    }
    books.set(id, b)
    files.set(id, fileOf(id, null, null))
    return b
  }
  const list = (items) => ({ hasNext: () => items.length > 0, next: () => items.shift() })
  const fileOf = (id, blob, parent) => {
    const f = { id, blob, parent, trashed: false, getId: () => id, getBlob: () => blob, getParents: () => list(f.parent ? [f.parent] : []), moveTo: (p) => { f.parent = p }, setTrashed: (t) => { f.trashed = t } }
    return f
  }
  const folders = new Map()
  const newFolder = () => {
    const id = newId('folder')
    const f = { getId: () => id, createFolder: newFolder, createFile: (blob) => { const x = fileOf(newId('image'), blob, f); files.set(x.id, x); return x } }
    folders.set(id, f)
    return f
  }

  const context = vm.createContext({
    console: { log() {}, warn() {}, error: (e) => { context.lastError = e } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = v } }) },
    CacheService: { getScriptCache: () => ({
      get: (k) => cache.get(k) ?? null, put: (k, v) => { if (v.length > 100000) throw new Error('too large'); cache.set(k, v) }, remove: (k) => cache.delete(k),
      putAll: (o) => Object.entries(o).forEach(([k, v]) => cache.set(k, v)), getAll: (ks) => Object.fromEntries(ks.filter((k) => cache.has(k)).map((k) => [k, cache.get(k)]))
    }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    SpreadsheetApp: { create: newBook, openById: (id) => books.get(id), flush() {} },
    DriveApp: { createFolder: newFolder, getFolderById: (id) => folders.get(id), getFileById: (id) => { if (!files.has(id)) throw new Error('no file'); return files.get(id) } },
    MailApp: { getRemainingDailyQuota: () => clock.quota, sendEmail: (m) => mails.push(m) },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'Owner@Example.com' }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' }, getUuid: randomUUID,
      computeDigest: (_, s) => [...createHash('sha256').update(s).digest()],
      base64Encode: (b) => Buffer.from(b.map((x) => x & 0xff)).toString('base64'),
      base64Decode: (s) => [...Buffer.from(s, 'base64')].map((x) => (x > 127 ? x - 256 : x)),
      newBlob: (bytes, type, name) => ({ getBytes: () => bytes, getContentType: () => type, name })
    },
    UrlFetchApp: { fetch: (url) => {
      const claims = tokens[decodeURIComponent(url.split('id_token=')[1])]
      return { getResponseCode: () => (claims ? 200 : 400), getContentText: () => JSON.stringify(claims) }
    } },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (s) => ({ body: s, setMimeType() { return this } }) }
  })
  for (const name of readdirSync(dir).filter((f) => f.endsWith('.js'))) vm.runInContext(readFileSync(new URL(name, dir), 'utf8'), context, { filename: name })

  const signIn = (email, extra = {}) => {
    const token = `token-${email}-${nextId++}`
    tokens[token] = { iss: 'https://accounts.google.com', aud: 'client-id', exp: String(Math.floor(Date.now() / 1000) + 3600), email, email_verified: 'true', ...extra }
    return token
  }
  context.setup()
  props.GOOGLE_CLIENT_ID = 'client-id'
  props.SITE_URL = 'https://donations.example/'
  return {
    context, props, files, books, mails, cache, clock, signIn,
    post: (action, data, token) => JSON.parse(context.doPost({ postData: { contents: JSON.stringify({ action, data, token }) } }).body),
    get: (parameter) => JSON.parse(context.doGet({ parameter }).body)
  }
}
