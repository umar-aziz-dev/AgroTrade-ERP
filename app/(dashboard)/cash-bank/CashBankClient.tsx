'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import SlideOver from '@/components/SlideOver'
import { createCashAdjustment, updateCashOpeningBalance } from '@/app/actions/cash-adjustments'
import type { BankAccount } from '@/lib/types'
import type { CashFlowDay } from './page'

type Props = {
  cashOpeningBalance: number
  cashBalance: number
  bankAccounts: BankAccount[]
  cashFlowDays: CashFlowDay[]
  totalReceivable: number
  totalPayable: number
}

function rs(n: number) { return `Rs. ${Math.abs(n).toLocaleString()}` }

function runningBalance(days: CashFlowDay[], opening: number, upToIndex: number) {
  let bal = opening
  for (let i = 0; i <= upToIndex; i++) {
    bal += days[i].cash_in - days[i].cash_out
  }
  return bal
}

export default function CashBankClient({
  cashOpeningBalance,
  cashBalance,
  bankAccounts,
  cashFlowDays,
  totalReceivable,
  totalPayable,
}: Props) {
  const [isPending, startTransition] = useTransition()

  // Manual adjustment slide-over
  const [adjOpen, setAdjOpen]       = useState(false)
  const [adjDate, setAdjDate]       = useState(new Date().toISOString().slice(0, 10))
  const [adjDir, setAdjDir]         = useState<'in' | 'out'>('in')
  const [adjAmount, setAdjAmount]   = useState('')
  const [adjNotes, setAdjNotes]     = useState('')
  const [adjError, setAdjError]     = useState<string | null>(null)

  // Opening balance edit
  const [editingOpening, setEditingOpening] = useState(false)
  const [openingVal, setOpeningVal]         = useState(cashOpeningBalance.toString())
  const [openingError, setOpeningError]     = useState<string | null>(null)

  // Cash flow date filter
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo]     = useState('')

  function handleAdjustment(e: React.FormEvent) {
    e.preventDefault()
    setAdjError(null)
    const amt = parseFloat(adjAmount)
    if (!amt || amt <= 0) { setAdjError('Amount must be positive.'); return }
    if (!adjNotes.trim()) { setAdjError('Reason is required.'); return }
    startTransition(async () => {
      const res = await createCashAdjustment({ date: adjDate, direction: adjDir, amount: amt, notes: adjNotes })
      if (res.error) { setAdjError(res.error); return }
      setAdjOpen(false); setAdjAmount(''); setAdjNotes(''); setAdjError(null)
    })
  }

  function handleOpeningSave() {
    const val = parseFloat(openingVal)
    if (isNaN(val)) { setOpeningError('Enter a valid number.'); return }
    startTransition(async () => {
      const res = await updateCashOpeningBalance(val)
      if (res.error) { setOpeningError(res.error); return }
      setEditingOpening(false); setOpeningError(null)
    })
  }

  const bankTotal = bankAccounts.filter((b) => b.is_active).reduce((s, b) => s + Number(b.current_balance), 0)
  const netPosition = totalReceivable - totalPayable

  const filteredDays = cashFlowDays.filter((d) => {
    if (dateFrom && d.entry_date < dateFrom) return false
    if (dateTo   && d.entry_date > dateTo)   return false
    return true
  })

  // Opening balance for the filtered range = running balance just before dateFrom
  const filteredOpeningIndex = dateFrom
    ? cashFlowDays.findIndex((d) => d.entry_date >= dateFrom) - 1
    : -1
  const filteredOpening = filteredOpeningIndex >= 0
    ? runningBalance(cashFlowDays, cashOpeningBalance, filteredOpeningIndex)
    : cashOpeningBalance

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Cash & Bank</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setAdjOpen(true)}
            className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Manual Cash Adjustment
          </button>
          <Link
            href="/payments/new"
            className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
          >
            Record Payment
          </Link>
        </div>
      </div>

      {/* Top summary row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Cash in Hand */}
        <div className="rounded-lg border border-gray-200 bg-white px-5 py-4">
          <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Cash in Hand</p>
          <p className="text-xl font-bold text-gray-900">{rs(cashBalance)}</p>
          {editingOpening ? (
            <div className="mt-2 flex items-center gap-1">
              <input
                type="number"
                step="0.01"
                value={openingVal}
                onChange={(e) => setOpeningVal(e.target.value)}
                className="w-24 rounded border border-gray-300 px-2 py-1 text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
              />
              <button onClick={handleOpeningSave} disabled={isPending} className="text-xs text-green-700 hover:underline">Save</button>
              <button onClick={() => { setEditingOpening(false); setOpeningVal(cashOpeningBalance.toString()); setOpeningError(null) }} className="text-xs text-gray-400 hover:underline">Cancel</button>
              {openingError && <span className="text-xs text-red-600">{openingError}</span>}
            </div>
          ) : (
            <p className="text-xs text-gray-400 mt-1">
              Opening: Rs. {cashOpeningBalance.toLocaleString()}{' '}
              <button onClick={() => setEditingOpening(true)} className="text-blue-500 hover:underline">edit</button>
            </p>
          )}
        </div>

        {/* Bank Total */}
        <div className="rounded-lg border border-gray-200 bg-white px-5 py-4">
          <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Bank (Total)</p>
          <p className="text-xl font-bold text-gray-900">{rs(bankTotal)}</p>
          <p className="text-xs text-gray-400 mt-1">{bankAccounts.filter((b) => b.is_active).length} active account(s)</p>
        </div>

        {/* Receivable */}
        <div className="rounded-lg border border-gray-200 bg-white px-5 py-4">
          <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Receivable</p>
          <p className="text-xl font-bold text-green-700">{rs(totalReceivable)}</p>
          <p className="text-xs text-gray-400 mt-1">Dr — others owe you</p>
        </div>

        {/* Payable */}
        <div className="rounded-lg border border-gray-200 bg-white px-5 py-4">
          <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Payable</p>
          <p className="text-xl font-bold text-red-600">{rs(totalPayable)}</p>
          <p className="text-xs text-gray-400 mt-1">Cr — you owe others</p>
        </div>
      </div>

      {/* Net position + Bank accounts breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
        {/* Net position */}
        <div className="rounded-lg border border-gray-200 bg-white px-5 py-4">
          <p className="text-sm font-medium text-gray-700 mb-3">Net Financial Position</p>
          <div className="flex justify-between items-center">
            <span className="text-sm text-gray-500">Receivable</span>
            <span className="font-medium text-green-700">{rs(totalReceivable)}</span>
          </div>
          <div className="flex justify-between items-center mt-1">
            <span className="text-sm text-gray-500">Payable</span>
            <span className="font-medium text-red-600">({rs(totalPayable)})</span>
          </div>
          <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-100">
            <span className="text-sm font-semibold text-gray-700">Net</span>
            <span className={`font-bold ${netPosition >= 0 ? 'text-green-700' : 'text-red-600'}`}>
              {netPosition >= 0 ? '' : '-'}{rs(netPosition)}{' '}
              <span className="text-xs font-normal">{netPosition >= 0 ? '(net receivable)' : '(net payable)'}</span>
            </span>
          </div>
          <p className="text-xs text-gray-400 mt-3">
            <Link href="/ledger" className="hover:underline">View full ledger →</Link>
          </p>
        </div>

        {/* Bank accounts */}
        <div className="rounded-lg border border-gray-200 bg-white px-5 py-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium text-gray-700">Bank Accounts</p>
            <Link href="/bank-accounts" className="text-xs text-blue-600 hover:underline">Manage →</Link>
          </div>
          {bankAccounts.filter((b) => b.is_active).length === 0 ? (
            <p className="text-sm text-gray-400">No bank accounts. <Link href="/bank-accounts" className="text-blue-600 hover:underline">Add one →</Link></p>
          ) : (
            <div className="space-y-2">
              {bankAccounts.filter((b) => b.is_active).map((b) => (
                <div key={b.id} className="flex justify-between items-center text-sm">
                  <span className="text-gray-600">{b.bank_name} — {b.account_title}</span>
                  <span className="font-medium text-gray-900">Rs. {Number(b.current_balance).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Daily Cash Flow */}
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">Daily Cash Flow</h2>
        <div className="flex items-center gap-2">
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900" />
          <span className="text-sm text-gray-400">to</span>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900" />
          {(dateFrom || dateTo) && (
            <button onClick={() => { setDateFrom(''); setDateTo('') }} className="text-sm text-gray-400 hover:text-gray-700">Clear</button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Date</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Cash In</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Cash Out</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Net</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {/* Opening balance row for the filtered range */}
            {(dateFrom || cashFlowDays.length > 0) && (
              <tr className="bg-blue-50">
                <td className="px-4 py-2 text-gray-600">{dateFrom || cashFlowDays[0]?.entry_date}</td>
                <td colSpan={3} className="px-4 py-2 text-gray-500 text-right">Opening Balance</td>
                <td className="px-4 py-2 text-right font-medium text-gray-700">Rs. {filteredOpening.toLocaleString()}</td>
              </tr>
            )}
            {filteredDays.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                  {cashFlowDays.length === 0 ? 'No cash transactions yet.' : 'No transactions in this date range.'}
                </td>
              </tr>
            )}
            {filteredDays.map((day, i) => {
              // Find original index in cashFlowDays for running balance
              const origIndex = cashFlowDays.findIndex((d) => d.entry_date === day.entry_date)
              const bal = runningBalance(cashFlowDays, cashOpeningBalance, origIndex)
              return (
                <tr key={day.entry_date} className="hover:bg-gray-50">
                  <td className="px-4 py-2 text-gray-600">{day.entry_date}</td>
                  <td className="px-4 py-2 text-right text-green-700">
                    {day.cash_in > 0 ? `Rs. ${day.cash_in.toLocaleString()}` : ''}
                  </td>
                  <td className="px-4 py-2 text-right text-red-600">
                    {day.cash_out > 0 ? `Rs. ${day.cash_out.toLocaleString()}` : ''}
                  </td>
                  <td className={`px-4 py-2 text-right font-medium ${day.net >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                    {day.net >= 0 ? '+' : ''}{day.net.toLocaleString()}
                  </td>
                  <td className="px-4 py-2 text-right font-medium text-gray-900">Rs. {bal.toLocaleString()}</td>
                </tr>
              )
            })}
          </tbody>
          {filteredDays.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-300 bg-gray-50">
                <td className="px-4 py-3 font-semibold text-gray-700">Closing Balance</td>
                <td className="px-4 py-3 text-right font-medium text-green-700">
                  Rs. {filteredDays.reduce((s, d) => s + d.cash_in, 0).toLocaleString()}
                </td>
                <td className="px-4 py-3 text-right font-medium text-red-600">
                  Rs. {filteredDays.reduce((s, d) => s + d.cash_out, 0).toLocaleString()}
                </td>
                <td className="px-4 py-3 text-right" />
                <td className="px-4 py-3 text-right font-bold text-gray-900">
                  {(() => {
                    const lastOrig = cashFlowDays.findIndex((d) => d.entry_date === filteredDays[filteredDays.length - 1].entry_date)
                    return `Rs. ${runningBalance(cashFlowDays, cashOpeningBalance, lastOrig).toLocaleString()}`
                  })()}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Manual Cash Adjustment slide-over */}
      <SlideOver open={adjOpen} title="Manual Cash Adjustment" onClose={() => { setAdjOpen(false); setAdjError(null) }}>
        <form onSubmit={handleAdjustment} className="space-y-4">
          <p className="text-sm text-gray-500">
            For deposits, withdrawals, or corrections not tied to any transaction. A reason is required.
          </p>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
            <input type="date" value={adjDate} onChange={(e) => setAdjDate(e.target.value)}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Direction *</label>
            <div className="flex gap-3">
              {(['in', 'out'] as const).map((d) => (
                <button key={d} type="button" onClick={() => setAdjDir(d)}
                  className={`flex-1 rounded border px-4 py-2 text-sm font-medium transition-colors ${
                    adjDir === d ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                  }`}>
                  {d === 'in' ? '↓ Cash In' : '↑ Cash Out'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Amount *</label>
            <input type="number" step="0.01" min="0.01" value={adjAmount} onChange={(e) => setAdjAmount(e.target.value)}
              placeholder="0.00"
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900" />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
            <input type="text" value={adjNotes} onChange={(e) => setAdjNotes(e.target.value)}
              placeholder="e.g. Owner withdrew cash, Bank deposit"
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900" />
          </div>

          {adjError && <p className="text-sm text-red-600">{adjError}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => { setAdjOpen(false); setAdjError(null) }}
              className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={isPending}
              className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50">
              {isPending ? 'Saving…' : 'Save Adjustment'}
            </button>
          </div>
        </form>
      </SlideOver>
    </div>
  )
}
