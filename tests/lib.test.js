import { describe, expect, it } from 'vitest'
import { filterDonations, sum, totalsByDrive } from '../src/lib/ledger.js'
import { toCsv } from '../src/lib/csv.js'
import { DEFAULT_SETTINGS } from '../src/lib/defaults.js'
import { startScript } from './fakeGoogle.js'
import { contrast, contrastProblems, readableOn } from '../src/lib/theme.js'

const rows = [
  { tracking: 'EN-123456789', date: '2026-12-10T12:00:00Z', driveId: 'a', amount: 0.1 },
  { tracking: 'EN-987654321', date: '2026-12-20T12:00:00Z', driveId: 'b', amount: 0.2 }
]

describe('ledger', () => {
  it('adds money without rounding drift', () => expect(sum(rows)).toBe(0.3))
  it('filters by drive, number and date range', () => {
    const ids = (f) => filterDonations(rows, f).map((r) => r.driveId).join('')
    expect(ids({})).toBe('ab')
    expect(ids({ driveId: 'b' })).toBe('b')
    expect(ids({ search: 'en-1234' })).toBe('a')
    expect(ids({ search: 'hello' })).toBe('')
    expect(ids({ from: '2026-12-10', to: '2026-12-10' })).toBe('a')
    expect(ids({ from: '2026-12-11' })).toBe('b')
  })
  it('keeps drives without donations', () => expect(totalsByDrive([{ id: 'c' }], rows)[0]).toMatchObject({ total: 0, count: 0 }))
})

it('CSV quotes text and disarms formulas', () => {
  expect(toCsv(['a', 'b'], [{ a: '=1+1', b: 'x, "y"' }, { a: -5, b: null }])).toBe('a,b\r\n\'=1+1,"x, ""y"""\r\n-5,')
})

it('picks readable text and reports weak contrast', () => {
  expect(contrast('#000000', '#ffffff')).toBeCloseTo(21)
  expect(readableOn('#0E4B5A')).toBe('#FFFFFF')
  expect(readableOn('#5CC9BE')).toBe('#000000')
  expect(contrastProblems({ colorText: '#cccccc', colorBackground: '#ffffff', colorSurface: '#ffffff', colorPrimary: '#000000' })).toHaveLength(2)
})

it('the site and the script start from the same readable defaults', () => {
  expect(startScript().get({ action: 'public' }).data.settings).toEqual(DEFAULT_SETTINGS)
  expect(contrastProblems(DEFAULT_SETTINGS)).toEqual([])
})
