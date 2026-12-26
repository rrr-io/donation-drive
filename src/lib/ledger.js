import { localDay } from './format.js'

const cents = (n) => Math.round(Number(n) * 100)
export const sum = (donations) => donations.reduce((t, d) => t + cents(d.amount), 0) / 100

export function totalsByDrive(drives, donations) {
  return drives.map((drive) => {
    const own = donations.filter((d) => d.driveId === drive.id)
    return { ...drive, total: sum(own), count: own.length }
  })
}

export function filterDonations(donations, { driveId = '', search = '', from = '', to = '' }) {
  const digits = search.replace(/\D/g, '')
  // Text without a single digit cannot match a tracking number, unless it is just "EN-".
  if (search.trim() && !digits && !/^en-?$/i.test(search.trim())) return []
  return donations.filter((d) => {
    const day = localDay(d.date)
    return (!driveId || d.driveId === driveId) && (!digits || d.tracking.includes(digits)) && (!from || day >= from) && (!to || day <= to)
  })
}
