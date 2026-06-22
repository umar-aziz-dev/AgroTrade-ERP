'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { Party, LedgerRow } from '@/lib/types'

type Props = {
  party: Party
  rows: LedgerRow[]
}

function balanceDisplay(amount: number) {
  if (amount > 0)
    return { text: `Rs. ${amount.toLocaleString()}`, label: 'Dr', cls: 'text-green-700' }
  if (amount < 0)
    return { text: `Rs. ${Math.abs(amount).toLocaleString()}`, label: 'Cr', cls: 'text-red-600' }
  return { text: 'Rs. 0', label: '—', cls: 'text-gray-500' }
}

function formatAmount(n: number) {
  if (n === 0) return ''
  return `Rs. ${n.toLocaleString()}`
}

function sourceLink(row: LedgerRow): string | null {
  if (!row.reference_id) return null
  if (row.reference_type === 'sale') return `/sales/${row.reference_id}`
  if (row.reference_type === 'purchase') return `/purchases/${row.reference_id}`
  return null
}

const TYPE_LABELS: Record<string, string> = {
  supplier: 'Supplier',
  customer: 'Customer',
  both: 'Both',
}

export default function LedgerClient({ party, rows }: Props) {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  // Opening row is always shown first; regular entries filtered by date range
  const visibleRows = rows.filter((r) => {
    if (r.row_type === 'opening') return true
    if (dateFrom && r.entry_date < dateFrom) return false
    if (dateTo && r.entry_date > dateTo) return false
    return true
  })

  const closingBalance = visibleRows.length > 0
    ? visibleRows[visibleRows.length - 1].running_balance
    : 0

  const closing = balanceDisplay(closingBalance)
  const headerBalance = balanceDisplay(
    rows.length > 0 ? rows[rows.length - 1].running_balance : 0
  )

  return (
    <div>
      {/* Back link */}
      <div className="mb-4 flex items-center justify-between">
        <Link href="/parties" className="text-sm text-gray-500 hover:text-gray-700">
          ← Parties
        </Link>
        <Link
          href={`/payments/new?party_id=${party.id}`}
          className="rounded bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-700"
        >
          Record Payment
        </Link>
      </div>

      {/* Header card */}
      <div className="mb-6 rounded-lg border border-gray-200 bg-white px-6 py-5 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{party.name}</h1>
          <p className="mt-0.5 text-sm text-gray-500">{TYPE_LABELS[party.type]} — Ledger</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-400 uppercase tracking-wide mb-0.5">Current Balance</p>
          <p className={`text-2xl font-bold ${headerBalance.cls}`}>
            {headerBalance.text}
          </p>
          <p className={`text-sm font-medium ${headerBalance.cls}`}>
            {headerBalance.label}
            {headerBalance.label === 'Dr' && ' — they owe you'}
            {headerBalance.label === 'Cr' && ' — you owe them'}
          </p>
        </div>
      </div>

      {/* Date filter */}
      <div className="mb-4 flex items-center gap-3">
        <span className="text-sm text-gray-600">Filter:</span>
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
        />
        <span className="text-sm text-gray-400">to</span>
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
        />
        {(dateFrom || dateTo) && (
          <button
            onClick={() => { setDateFrom(''); setDateTo('') }}
            className="text-sm text-gray-400 hover:text-gray-700"
          >
            Clear
          </button>
        )}
      </div>

      {/* Ledger table */}
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Date</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Description</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Debit (Dr)</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Credit (Cr)</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Running Balance</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {visibleRows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                  No entries found.
                </td>
              </tr>
            )}

            {visibleRows.map((row, i) => {
              const isOpening = row.row_type === 'opening'
              const bal = balanceDisplay(row.running_balance)
              const link = sourceLink(row)

              return (
                <tr
                  key={`${row.row_type}-${row.created_at}-${i}`}
                  className={isOpening ? 'bg-blue-50' : 'hover:bg-gray-50'}
                >
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                    {row.entry_date}
                  </td>
                  <td className="px-4 py-3 text-gray-900">
                    {link ? (
                      <Link href={link} className="text-blue-600 hover:underline">
                        {row.description}
                      </Link>
                    ) : (
                      <span className={isOpening ? 'font-medium' : ''}>
                        {row.description}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-900">
                    {formatAmount(Number(row.debit))}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-900">
                    {formatAmount(Number(row.credit))}
                  </td>
                  <td className={`px-4 py-3 text-right font-medium ${bal.cls}`}>
                    {bal.text} {bal.label}
                  </td>
                </tr>
              )
            })}
          </tbody>

          {/* Closing balance row */}
          {visibleRows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-300 bg-gray-50">
                <td colSpan={4} className="px-4 py-3 font-semibold text-gray-700 text-right">
                  Closing Balance
                </td>
                <td className={`px-4 py-3 text-right font-bold text-base ${closing.cls}`}>
                  {closing.text} {closing.label}
                  {closing.label === 'Dr' && <span className="ml-1 text-xs font-normal">(they owe you)</span>}
                  {closing.label === 'Cr' && <span className="ml-1 text-xs font-normal">(you owe them)</span>}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  )
}
