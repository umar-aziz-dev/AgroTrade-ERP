'use client'

import { useRouter, usePathname } from 'next/navigation'
import ReportShell from '@/components/ReportShell'
import type { LedgerRow } from '@/lib/types'
import type { Party } from '@/lib/types'

type Props = {
  parties: Pick<Party, 'id' | 'name' | 'type'>[]
  selectedPartyId: string
  party: Pick<Party, 'id' | 'name' | 'type'> | null
  rows: LedgerRow[]
  from: string
  to: string
}

const fmt = (n: number) => (n === 0 ? '' : `Rs. ${Math.abs(n).toLocaleString()}`)

function balLabel(n: number) {
  if (n > 0) return `Rs. ${n.toLocaleString()} Dr`
  if (n < 0) return `Rs. ${Math.abs(n).toLocaleString()} Cr`
  return 'Rs. 0'
}

export default function PartyLedgerReportClient({
  parties, selectedPartyId, party, rows, from, to,
}: Props) {
  const router  = useRouter()
  const pathname = usePathname()

  function navigate(partyId: string) {
    const p = new URLSearchParams()
    if (partyId) p.set('party_id', partyId)
    if (from) p.set('from', from)
    if (to)   p.set('to', to)
    router.push(`${pathname}?${p.toString()}`)
  }

  function setDate(key: 'from' | 'to', val: string) {
    const p = new URLSearchParams()
    if (selectedPartyId) p.set('party_id', selectedPartyId)
    if (key === 'from') { p.set('from', val); if (to) p.set('to', to) }
    else { if (from) p.set('from', from); p.set('to', val) }
    router.push(`${pathname}?${p.toString()}`)
  }

  const visibleRows = rows.filter((r) => {
    if (r.row_type === 'opening') return true
    if (from && r.entry_date < from) return false
    if (to   && r.entry_date > to)   return false
    return true
  })

  const closing = visibleRows.length > 0 ? visibleRows[visibleRows.length - 1].running_balance : 0

  const columns = [
    { header: 'Date',            dataKey: 'entry_date' },
    { header: 'Description',     dataKey: 'description' },
    { header: 'Debit (Dr)',      dataKey: 'debit',    type: 'number' as const },
    { header: 'Credit (Cr)',     dataKey: 'credit',   type: 'number' as const },
    { header: 'Running Balance', dataKey: 'balance_label' },
  ]

  const exportRows = visibleRows.map((r) => ({
    entry_date:   r.entry_date,
    description:  r.description,
    debit:        Number(r.debit),
    credit:       Number(r.credit),
    balance_label: balLabel(r.running_balance),
  }))

  return (
    <ReportShell
      title={party ? `Party Ledger — ${party.name}` : 'Party Ledger'}
      dateRange={from && to ? { from, to } : undefined}
      columns={columns}
      rows={exportRows}
      actions={
        <select
          value={selectedPartyId}
          onChange={(e) => navigate(e.target.value)}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
        >
          <option value="">— Select party —</option>
          {parties.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      }
    >
      {/* Date filter */}
      {selectedPartyId && (
        <div className="mb-4 flex items-center gap-3">
          <span className="text-sm text-gray-600">Filter:</span>
          <input type="date" value={from} onChange={(e) => setDate('from', e.target.value)}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900" />
          <span className="text-sm text-gray-400">to</span>
          <input type="date" value={to} onChange={(e) => setDate('to', e.target.value)}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900" />
        </div>
      )}

      {!selectedPartyId ? (
        <div className="rounded-lg border border-gray-200 bg-white px-6 py-12 text-center text-gray-400">
          Select a party above to view their ledger.
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Date</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Description</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600">Debit (Dr)</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600">Credit (Cr)</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visibleRows.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">No entries.</td></tr>
              )}
              {visibleRows.map((r, i) => {
                const isOpening = r.row_type === 'opening'
                const bal = r.running_balance
                return (
                  <tr key={i} className={isOpening ? 'bg-blue-50' : 'hover:bg-gray-50'}>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{r.entry_date}</td>
                    <td className="px-4 py-3 text-gray-900">{r.description}</td>
                    <td className="px-4 py-3 text-right text-gray-900">{fmt(Number(r.debit))}</td>
                    <td className="px-4 py-3 text-right text-gray-900">{fmt(Number(r.credit))}</td>
                    <td className={`px-4 py-3 text-right font-medium ${bal > 0 ? 'text-green-700' : bal < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                      {balLabel(bal)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
            {visibleRows.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-gray-300 bg-gray-50">
                  <td colSpan={4} className="px-4 py-3 text-right font-semibold text-gray-700">Closing Balance</td>
                  <td className={`px-4 py-3 text-right font-bold ${closing > 0 ? 'text-green-700' : closing < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                    {balLabel(closing)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </ReportShell>
  )
}
