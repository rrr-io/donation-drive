// Preview of the emails that apps-script/Mail.js sends. A test checks that both give the same text.
export const PLACEHOLDERS = {
  name: 'donor’s name',
  tracking: 'tracking number',
  amount: 'amount',
  drive: 'drive',
  site: 'site name'
}

const fill = (template, values) =>
  template.replace(/( ?)\{(\w+)\}/g, (all, space, key) => (!Object.hasOwn(values, key) ? all : values[key] === '' ? '' : space + values[key]))

export const SAMPLE = {
  tracking: 'EN-123456789', donorName: 'Mina', driveName: 'General Donations', declaredAmount: 500, verifiedAmount: 500,
  channel: 'GCash', reference: '90210 4471', submittedAt: '2026-12-30T09:20:00.000Z'
}

export function composeMail(kind, row, settings, site) {
  const values = {
    name: row.donorName,
    tracking: row.tracking,
    amount: settings.currency + (kind === 'verified' ? row.verifiedAmount : row.declaredAmount),
    drive: row.driveName,
    site: settings.siteName
  }
  const details = [['Tracking number', row.tracking]]
  if (kind === 'received') {
    details.push(['Drive', row.driveName], ['Amount declared', values.amount], ['Payment channel', row.channel], ['Reference number', row.reference],
      ['Sent on', `${row.submittedAt.slice(0, 16).replace('T', ' ')} UTC`])
  }
  return {
    subject: fill(settings.emails[kind].subject, values),
    body: [
      fill(settings.emails[kind].body, values),
      settings.emailSignature,
      details.map((d) => d.join(': ')).join('\n'),
      `Check its status: ${site}/track?number=${row.tracking}`
    ].join('\n\n')
  }
}
