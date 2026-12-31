import { beforeEach, describe, expect, it } from 'vitest'
import { randomUUID } from 'node:crypto'
import { composeMail, SAMPLE } from '../src/lib/emails.js'
import { DEFAULT_SETTINGS } from '../src/lib/defaults.js'
import { startScript } from './fakeGoogle.js'

const PNG = `data:image/png;base64,${Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, 1, 2, 3]).toString('base64')}`
let s, owner
const drive = (over = {}) => ({ id: 'comeback-funds', name: 'Comeback Funds', description: '', goal: '', state: 'open', payments: [{ method: 'GCash', details: '0917', qr: '' }], ...over })
const form = (over = {}) => ({ requestId: randomUUID(), donorName: 'Mina', email: 'mina@example.com', driveId: 'comeback-funds', amount: '5000', channel: 'GCash', reference: 'REF1', screenshot: PNG, website: '', ...over })
const review = (tracking, over = {}) => s.post('admin.review', { tracking, status: 'verified', verifiedAmount: '500', driveId: 'comeback-funds', adminNote: '', expectedReviewedAt: '', ...over }, owner)

beforeEach(() => {
  s = startScript()
  owner = s.signIn('owner@example.com')
  expect(s.post('admin.saveDrive', drive(), owner).ok).toBe(true)
})

describe('setup', () => {
  it('can run twice without duplicating anything', () => {
    const before = JSON.stringify(s.props.SPREADSHEET_ID)
    const tabs = [...s.books.values()][0].getSheets().map((x) => x.getName())
    s.context.setup()
    expect(JSON.stringify(s.props.SPREADSHEET_ID)).toBe(before)
    expect([...s.books.values()][0].getSheets().map((x) => x.getName())).toEqual(tabs)
    expect(tabs).not.toContain('Foglio1')
    expect(tabs).toContain('Drive: Comeback Funds')
  })
})

describe('donating', () => {
  it('counts only what an admin verified, never the declared amount', () => {
    const { data } = s.post('donate', form())
    expect(data.tracking).toMatch(/^EN-\d{9}$/)
    expect(s.get({ action: 'public' }).data.donations).toEqual([])
    expect(s.post('track', { tracking: data.tracking }).data).toMatchObject({ status: 'pending', amount: null })
    expect(review(data.tracking).ok).toBe(true)
    expect(s.get({ action: 'public' }).data.donations).toMatchObject([{ tracking: data.tracking, amount: 500, driveId: 'comeback-funds' }])
    expect(s.mails.map((m) => m.to)).toEqual(['mina@example.com', 'mina@example.com'])
  })
  it('never publishes private details', () => {
    const { data } = s.post('donate', form({ donorName: 'Private Person', reference: 'SECRETREF', channel: 'SECRETBANK' }))
    review(data.tracking, { adminNote: 'hidden note' })
    const out = JSON.stringify([s.get({ action: 'public' }), s.post('track', { tracking: data.tracking })])
    for (const secret of ['Private Person', 'mina@', 'SECRETREF', 'SECRETBANK', 'hidden note', 'owner@', 'image-', '5000']) expect(out).not.toContain(secret)
  })
  it('records a retried request once', () => {
    const f = form()
    expect(s.post('donate', f).data.tracking).toBe(s.post('donate', f).data.tracking)
    expect(s.mails).toHaveLength(1)
    expect(s.post('admin.load', {}, owner).data.donations).toHaveLength(1)
  })
  it('stores text that looks like a formula as text', () => {
    s.post('donate', form({ donorName: '=IMPORTXML("http://x")', reference: '+63 917' }))
    expect(s.post('admin.load', {}, owner).data.donations[0]).toMatchObject({ donorName: '=IMPORTXML("http://x")', reference: '+63 917' })
  })
  it.each([
    [{ screenshot: '' }], [{ screenshot: 'data:image/svg+xml;base64,AAAA' }], [{ screenshot: `data:image/png;base64,${Buffer.from('<html>').toString('base64')}` }],
    [{ amount: '0' }], [{ amount: 'abc' }], [{ reference: ' ' }], [{ donorName: '' }], [{ email: 'a@b.c,d@e.f' }], [{ email: '' }], [{ channel: ' ' }], [{ driveId: 'general-donations' }], [{ driveId: 'nope' }], [{ website: 'bot' }]
  ])('refuses %o', (over) => {
    expect(s.post('donate', form(over)).ok).toBe(false)
    expect(s.post('admin.load', {}, owner).data.donations).toHaveLength(0)
  })
  it('emails a confirmation of the entry, without text that carries a link', () => {
    const sent = s.post('donate', form({ donorName: 'Win at evil.example', channel: 'Bank transfer' })).data
    expect(sent.emailed).toBe(true)
    const { to, body } = s.mails[0]
    expect(to).toBe('mina@example.com')
    for (const part of [sent.tracking, 'Comeback Funds', '₱5000', 'Bank transfer', 'REF1', '/track?number=']) expect(body).toContain(part)
    expect(body).not.toContain('evil')
  })
  it('keeps the last emails of the day for confirmations, and accepts donations without any left', () => {
    s.clock.quota = 30
    const { tracking } = s.post('donate', form()).data
    review(tracking)
    expect(s.mails).toHaveLength(1)
    s.clock.quota = 0
    expect(s.post('donate', form()).data.emailed).toBe(false)
  })
  it('stops a flood of submissions', () => {
    s.context.LIMITS.submissionsPerHour = 2
    s.post('donate', form()); s.post('donate', form())
    expect(s.post('donate', form()).code).toBe('BUSY')
  })
})

describe('images', () => {
  it('serves artwork publicly but never a screenshot', () => {
    s.post('donate', form())
    const shot = s.post('admin.load', {}, owner).data.donations[0].screenshotId
    expect(s.get({ action: 'asset', id: shot }).code).toBe('NOT_FOUND')
    expect(s.get({ action: 'asset', id: s.props.SPREADSHEET_ID }).code).toBe('NOT_FOUND')
    const { id } = s.post('admin.uploadAsset', { image: PNG }, owner).data
    expect(s.get({ action: 'asset', id }).data.image).toBe(PNG)
  })
  it('shows a screenshot to an admin', () => {
    const { tracking } = s.post('donate', form()).data
    expect(s.post('admin.screenshot', { tracking }).code).toBe('SIGN_IN')
    expect(s.post('admin.screenshot', { tracking }, owner).data.image).toBe(PNG)
  })
})

describe('admin access', () => {
  it('refuses every admin action without a valid sign-in', () => {
    const bad = [undefined, 'made-up', s.signIn('owner@example.com', { aud: 'other-site' }), s.signIn('owner@example.com', { exp: '1' }), s.signIn('owner@example.com', { email_verified: 'false' }), s.signIn('owner@example.com', { iss: 'evil' })]
    for (const a of ['load', 'screenshot', 'review', 'saveDrive', 'saveSettings', 'uploadAsset', 'addAdmin', 'removeAdmin']) {
      for (const t of bad) expect(s.post(`admin.${a}`, {}, t).code).toBe('SIGN_IN')
      expect(s.post(`admin.${a}`, {}, s.signIn('stranger@example.com')).code).toBe('FORBIDDEN')
    }
  })
  it('lets only owners change the team, and access ends at once', () => {
    s.post('admin.addAdmin', { email: 'Helper@Example.com', role: 'admin' }, owner)
    const helper = s.signIn('helper@example.com')
    expect(s.post('admin.load', {}, helper).ok).toBe(true)
    expect(s.post('admin.addAdmin', { email: 'x@example.com' }, helper).code).toBe('FORBIDDEN')
    s.post('admin.removeAdmin', { email: 'helper@example.com' }, owner)
    expect(s.post('admin.load', {}, helper).code).toBe('FORBIDDEN')
    expect(s.post('admin.removeAdmin', { email: 'owner@example.com' }, owner).ok).toBe(false)
  })
})

describe('reviewing', () => {
  it('needs the received amount and stops two admins overwriting each other', () => {
    const { tracking } = s.post('donate', form()).data
    expect(review(tracking, { verifiedAmount: '' }).ok).toBe(false)
    expect(review(tracking).ok).toBe(true)
    expect(review(tracking, { status: 'rejected' }).code).toBe('CONFLICT')
  })
  it('takes a donation out of the totals when it is rejected later, and can move it to another drive', () => {
    const { tracking } = s.post('donate', form()).data
    const first = review(tracking, { driveId: 'general-donations' }).data
    expect(s.get({ action: 'public' }).data.donations[0].driveId).toBe('general-donations')
    review(tracking, { status: 'rejected', expectedReviewedAt: first.reviewedAt })
    expect(s.get({ action: 'public' }).data.donations).toEqual([])
  })
})

describe('drives and appearance', () => {
  it('will not open a drive without a way to pay', () => {
    expect(s.post('admin.saveDrive', drive({ payments: [] }), owner).ok).toBe(false)
  })
  it('gives every new drive its own filtered tab', () => {
    s.post('admin.saveDrive', drive({ id: '', name: 'Birthday: ads' }), owner)
    const tab = [...s.books.values()][0].getSheetByName('Drive: Birthday  ads')
    expect(tab.formulas[0]).toBe('=IFERROR(FILTER(Donations!A2:P,Donations!E2:E="birthday-ads"),"")')
  })
  it('refuses unsafe settings', () => {
    const save = (settings) => s.post('admin.saveSettings', { settings }, owner)
    expect(save({ colorPrimary: 'red;}' }).ok).toBe(false)
    expect(save({ contactEmail: 'nope' }).ok).toBe(false)
    expect(save({ contactEmail: 'help@example.com' }).data.contactEmail).toBe('help@example.com')
    expect(save({ fontBody: '");x' }).ok).toBe(false)
    expect(save({ links: [{ label: 'x', url: 'javascript:alert(1)' }] }).data.links).toEqual([])
    expect(save({ headline: 'Hello', colorPrimary: '#112233' }).data).toMatchObject({ headline: 'Hello', colorPrimary: '#112233' })
    expect(s.get({ action: 'public' }).data.settings.headline).toBe('Hello')
  })
  it('splits large public data across cache entries and reads it back', () => {
    const data = { rows: Array.from({ length: 6000 }, (_, i) => ({ tracking: `EN-${i}`, amount: i })) }
    s.context.writePublicCache(data)
    expect(JSON.stringify(s.context.readPublicCache())).toBe(JSON.stringify(data))
  })
})

describe('email texts', () => {
  const save = (emails, more = {}) => s.post('admin.saveSettings', { settings: { emails, ...more } }, owner)
  const custom = (over) => ({ ...DEFAULT_SETTINGS.emails, ...over })

  it('sends the edited text and always adds the details and the link', () => {
    expect(save(custom({ received: { subject: 'Salamat, {name}!', body: 'Got {amount} for {drive}.' } }), { contactEmail: 'help@example.com' }).ok).toBe(true)
    const { tracking } = s.post('donate', form({ donorName: 'Mina {amount}' })).data
    expect(s.mails[0].body).toContain('Comeback Funds.\n\nENCODE GLOBAL\n\nTracking number:')
    expect(s.mails[0].body.endsWith(tracking)).toBe(true)
    expect(s.mails[0]).toMatchObject({ name: 'ENCODE GLOBAL', subject: 'Salamat, Mina {amount}!', replyTo: 'help@example.com' })
    for (const part of ['Got ₱5000 for Comeback Funds.', `Tracking number: ${tracking}`, 'Payment channel: GCash', `https://donations.example/track?number=${tracking}`]) expect(s.mails[0].body).toContain(part)
  })
  it('refuses a misspelled placeholder and restores empty texts', () => {
    expect(save(custom({ verified: { subject: 'Hi', body: 'Dear {nmae}' } })).message).toContain('{nmae}')
    expect(save(custom({ verified: { subject: '', body: ' ' } })).data.emails).toEqual(DEFAULT_SETTINGS.emails)
  })
  it('still greets a donor whose name is left out', () => {
    s.post('donate', form({ donorName: 'evil.example' }))
    expect(s.mails[0].body.startsWith('Hi,\n')).toBe(true)
  })
  it.each(['received', 'verified', 'rejected'])('previews the %s email exactly as it is sent', (kind) => {
    expect(composeMail(kind, SAMPLE, DEFAULT_SETTINGS, 'https://x.example')).toEqual({ ...s.context.composeMail(kind, SAMPLE, DEFAULT_SETTINGS, 'https://x.example') })
  })
})
