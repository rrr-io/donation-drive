import { localDay } from './format.js'

const cents = (n) => Math.round(Number(n) * 100)
export const sum = (donations) => donations.reduce((t, d) => t + cents(d.amount), 0) / 100

export function totalsByDrive(drives, donations) {
  return drives.map((drive) => {
    const own = donations.filter((d) => d.driveId === drive.id)
    return { ...drive, total: sum(own), count: own.length }
  })
}

export function filterDonations(donations, { driveId = '', from = '', to = '' }) {
  return donations.filter((d) => {
    const day = localDay(d.date)
    return (!driveId || d.driveId === driveId) && (!from || day >= from) && (!to || day <= to)
  })
}
