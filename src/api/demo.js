// Stand-in for the Apps Script while VITE_API_URL is empty. Everything lives in memory.

const settings = {
  siteName: 'ENCODE',
  headline: 'Every verified donation, in the open',
  intro: 'Each amount below was checked by an admin against the payment we received.',
  thankYou: 'Thank you for your donation. An admin will check the payment before it is added to the totals.',
  footer: '',
  privacyNote: 'Your name, email and screenshot are only visible to the admins who verify donations.',
  announcement: '',
  currency: '₱', logo: '', headerImage: '', headerAlign: 'left',
  colorPrimary: '#0E4B5A', colorAccent: '#5CC9BE', colorBackground: '#EFF7F6', colorSurface: '#FFFFFF', colorText: '#12282D',
  fontHeading: 'Gabarito', fontBody: 'Figtree', corners: 'soft', links: []
}

export function createDemo() {
  const placeholder = [{ method: 'Example wallet', details: 'Demo only. Your payment details go here.', qr: '' }]
  const state = {
    settings: { ...settings },
    drives: [
      { id: 'comeback', name: 'Comeback Funds', description: 'Streaming, albums and voting for the next comeback.', goal: 20000, state: 'open', payments: placeholder },
      { id: 'general', name: 'General Donations', description: 'Used wherever it is needed most.', goal: null, state: 'open', payments: placeholder },
      { id: 'voting', name: 'Other Voting Projects', description: 'Award shows and music show voting.', goal: 8000, state: 'open', payments: placeholder }
    ],
    donations: [],
    images: {},
    team: [{ email: 'owner@example.com', role: 'owner' }, { email: 'admin@example.com', role: 'admin' }],
    log: []
  }
  const names = { comeback: 'Comeback Funds', general: 'General Donations', voting: 'Other Voting Projects' }
  const amounts = [500, 1000, 250, 300, 1500, 200, 750, 500, 100, 2000, 350, 500, 1200, 400, 600, 150, 800, 500, 250, 1000, 300, 450, 500, 700, 250, 900, 500, 200, 5000, 400, 350]
  const ids = ['comeback', 'general', 'comeback', 'voting', 'comeback']
  amounts.forEach((amount, i) => {
    const status = i === 28 || i > 29 ? 'pending' : i === 7 ? 'rejected' : 'verified'
    const date = new Date(Date.now() - (amounts.length - i) * 17 * 3600000).toISOString()
    state.donations.unshift({
      tracking: `EN-${100200300 + i * 7919 * 13}`, submittedAt: date, donorName: `Sample donor ${i + 1}`, email: '',
      driveId: ids[i % 5], driveName: names[ids[i % 5]], declaredAmount: amount, reference: `REF${4410 + i * 37}`,
      screenshotId: '', status, verifiedAmount: status === 'verified' ? amount : '', adminNote: '',
      reviewedBy: status === 'pending' ? '' : 'admin@example.com', reviewedAt: status === 'pending' ? '' : date
    })
  })
  let updatedAt = new Date().toISOString()
  const fail = (code, message) => { throw Object.assign(new Error(message), { code }) }
  const note = (action, target, details = '') => state.log.unshift({ at: new Date().toISOString(), by: 'owner@example.com', action, target, details })
  const find = (tracking) => state.donations.find((d) => d.tracking === tracking)

  const actions = {
    public: () => ({
      settings: state.settings, drives: state.drives, updatedAt, googleClientId: '',
      donations: state.donations.filter((d) => d.status === 'verified')
        .map((d) => ({ tracking: d.tracking, date: d.submittedAt, driveId: d.driveId, amount: d.verifiedAmount }))
    }),
    asset: ({ id }) => ({ image: state.images[id] }),
    donate: (d) => {
      const drive = state.drives.find((x) => x.id === d.driveId)
      const tracking = `EN-${Math.floor(100000000 + Math.random() * 900000000)}`
      state.images[tracking] = d.screenshot
      state.donations.unshift({
        tracking, submittedAt: new Date().toISOString(), donorName: d.donorName, email: d.email, driveId: drive.id, driveName: drive.name,
        declaredAmount: Number(d.amount), reference: d.reference, screenshotId: tracking, status: 'pending', verifiedAmount: '', adminNote: '', reviewedBy: '', reviewedAt: ''
      })
      return { tracking }
    },
    track: ({ tracking }) => {
      const d = find(`EN-${tracking.replace(/\D/g, '')}`)
      if (!d) fail('NOT_FOUND', 'No donation has that tracking number. Check the digits and try again.')
      return { tracking: d.tracking, date: d.submittedAt, drive: d.driveName, status: d.status, amount: d.status === 'verified' ? d.verifiedAmount : null }
    },
    'admin.load': () => ({ me: { email: 'owner@example.com', role: 'owner' }, donations: state.donations, team: state.team, log: state.log, emailsLeft: 100 }),
    'admin.screenshot': ({ tracking }) => ({ image: state.images[tracking] || '' }),
    'admin.review': (r) => {
      const d = find(r.tracking)
      if (r.status === 'verified' && !(Number(r.verifiedAmount) > 0)) fail('INVALID', 'Enter the amount you received.')
      Object.assign(d, {
        status: r.status, verifiedAmount: r.status === 'verified' ? Number(r.verifiedAmount) : '', driveId: r.driveId,
        driveName: state.drives.find((x) => x.id === r.driveId).name, adminNote: r.adminNote, reviewedBy: 'owner@example.com', reviewedAt: new Date().toISOString()
      })
      updatedAt = d.reviewedAt
      note('Reviewed donation', d.tracking, `${d.status} ${d.verifiedAmount} ${d.driveName}`)
      return { ...d }
    },
    'admin.saveDrive': (d) => {
      if (!d.name.trim()) fail('INVALID', 'Give the drive a name.')
      const payments = d.payments.filter((p) => p.method && (p.details || p.qr))
      if (d.state === 'open' && !payments.length) fail('INVALID', 'Add at least one payment method before opening the drive.')
      const clean = { ...d, goal: d.goal ? Number(d.goal) : null, payments, id: d.id || `drive-${Date.now()}` }
      state.drives = d.id ? state.drives.map((x) => (x.id === d.id ? clean : x)) : [...state.drives, clean]
      note(d.id ? 'Changed drive' : 'Created drive', d.name, d.state)
      return state.drives
    },
    'admin.saveSettings': ({ settings: s }) => { state.settings = { ...s }; note('Changed appearance', ''); return state.settings },
    'admin.uploadAsset': ({ image }) => { const id = `demo-image-${Date.now()}`; state.images[id] = image; return { id } },
    'admin.addAdmin': ({ email, role }) => { state.team = [...state.team, { email, role }]; note('Added to team', email, role); return state.team },
    'admin.removeAdmin': ({ email }) => {
      if (email === 'owner@example.com') fail('INVALID', 'Add another owner before removing the last one.')
      state.team = state.team.filter((t) => t.email !== email); note('Removed from team', email); return state.team
    }
  }
  return async (action, data = {}) => {
    await new Promise((r) => setTimeout(r, 250))
    return structuredClone(actions[action](data))
  }
}
