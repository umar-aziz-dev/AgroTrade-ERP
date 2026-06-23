'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import ReportShell from '@/components/ReportShell'

type Row = {
  id: string
  sale_date: string
  invoice_number: string
  total_amount: number
  payment_type: string
  amount_received: number
  is_voided: boolean
  void_reason: string | null
  parties: { name: string } | null
}

type Props = { rows: Row[]; from: string; to: string; inclVoided: boolean }

const fmt = (n: number) => `Rs. ${Number(n).toLocaleString()}`

const columns = [
  { header: 'Date',           dataKey: 'sale_date' },
  { header: 'Invoice #',      dataKey: 'invoice_number' },
  { header: 'Customer',       dataKey: 'customer' },
  { header: 'Payment',        dataKey: 'payment_type' },
  { header: 'Total',          dataKey: 'total_amount',    type: 'number' as const },
  { header: 'Received',       dataKey: 'amount_received', type: 'number' as const },
  { header: 'Balance Due',    dataKey: 'balance_due',     type: 'number' as const },
  { header: 'Voided',         dataKey: 'voided' },
]

export default function SalesRegisterClient({ rows, from, to, inclVoided }: Props) {
  const router       = useRouter()
  const pathname     = usePathname()
  const searchParams = useSearchParams()

  function toggleVoided() {
    const p = new URLSearchParams(searchParams.toString())
    if (inclVoided) p.delete('voided')
    else p.set('voided', '1')
    router.push(`${pathname}?${p.toString()}`)
  }

  const exportRows = rows.map((r) => ({
    sale_date:       r.sale_date,
    invoice_number:  r.invoice_number,
    customer:        (r.parties as unknown as { name: string } | null)?.name ?? '—',
    payment_type:    r.payment_type,
    total_amount:    Number(r.total_amount),
    amount_received: Number(r.amount_received),
    balance_due:     Number(r.total_amount) - Number(r.amount_received),
    voided:          r.is_voided ? 'Yes' : 'No',
  }))

  const grandTotal    = exportRows.reduce((s, r) => s + r.total_amount,    0)
  const grandReceived = exportRows.reduce((s, r) => s + r.amount_received, 0)
  const grandBalance  = grandTotal - grandReceived

  return (
    <ReportShell
      title="Sales Register"
      dateRange={{ from, to }}
      columns={columns}
      rows={exportRows}
      actions={
        <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600">
          <input type="checkbox" checked={inclVoided} onChange={toggleVoided}
            className="h-4 w-4 rounded border-gray-300" />
          Include voided
        </label>
      }
    >
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              {columns.map((c) => (
                <th key={c.dataKey}
                  className={`px-4 py-3 font-medium text-gray-600 ${c.type === 'number' ? 'text-right' : 'text-left'}`}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {exportRows.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">No sales in this period.</td></tr>
            )}
            {exportRows.map((r, i) => (
              <tr key={i} className={r.voided === 'Yes' ? 'opacity-50 line-through' : 'hover:bg-gray-50'}>
                <td className="px-4 py-3 whitespace-nowrap text-gray-600">{r.sale_date}</td>
                <td className="px-4 py-3 text-gray-500">{r.invoice_number}</td>
                <td className="px-4 py-3 text-gray-900">{r.customer}</td>
                <td className="px-4 py-3 capitalize text-gray-600">{r.payment_type}</td>
                <td className="px-4 py-3 text-right text-gray-900">{fmt(r.total_amount)}</td>
                <td className="px-4 py-3 text-right text-green-700">{fmt(r.amount_received)}</td>
                <td className={`px-4 py-3 text-right font-medium ${r.balance_due > 0 ? 'text-red-600' : 'text-gray-500'}`}>
                  {r.balance_due > 0 ? fmt(r.balance_due) : '—'}
                </td>
                <td className="px-4 py-3 text-gray-500">{r.voided}</td>
              </tr>
            ))}
          </tbody>
          {exportRows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-gray-300 bg-gray-50 font-semibold">
                <td colSpan={4} className="px-4 py-3 text-right text-gray-700">Total ({exportRows.length} records)</td>
                <td className="px-4 py-3 text-right text-gray-900">{fmt(grandTotal)}</td>
                <td className="px-4 py-3 text-right text-green-700">{fmt(grandReceived)}</td>
                <td className="px-4 py-3 text-right text-red-600">{grandBalance > 0 ? fmt(grandBalance) : '—'}</td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </ReportShell>
  )
}
