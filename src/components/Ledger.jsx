import React from 'react'
import { formatDate, formatMoney } from '../lib/format.js'

export default function Ledger({ rows, drives, currency }) {
  const names = Object.fromEntries(drives.map((d) => [d.id, d.name]))
  return (
    <table className="ledger">
      <thead><tr><th>Tracking number</th><th>Date</th><th>Drive</th><th className="num">Amount</th></tr></thead>
      <tbody>
        {rows.map((d) => (
          <tr key={d.tracking}>
            <td>{d.tracking}</td><td>{formatDate(d.date)}</td><td>{names[d.driveId] || 'Other'}</td><td className="num">{formatMoney(d.amount, currency)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
