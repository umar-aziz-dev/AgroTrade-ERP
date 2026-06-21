'use client'

import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useState } from 'react'
import type { SaleWithRelations } from '@/lib/types'

type Props = {
  sales: SaleWithRelations[]
  from?: string
  to?: string
}

const PAY_LABEL: Record<string, string> = { cash: 'Cash', bank: 'Bank', credit: 'Credit' }

export default function SalesClient({ sales, from, to }: Props) {
  const router = useRouter()
  const [filterFrom, setFilterFrom] = useState(from ?? '')
  const [filterTo, setFilterTo] = useState(to ?? '')

  function handleFilter(e: React.FormEvent) {
    e.preventDefault()
    const params = new URLSearchParams()
    if (filterFrom) params.set('from', filterFrom)
    if (filterTo) params.set('to', filterTo)
    router.push(`/sales?${params.toString()}`)
  }

  function handleClear() {
    setFilterFrom('')
    setFilterTo('')
    router.push('/sales')
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Sales</h1>
        <div className="flex gap-3">
          <Link
            href="/sales/returns/new"
            className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 bg-white"
          >
            + Sale Return
          </Link>
          <Link
            href="/sales/new"
            className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
          >
            + New Sale
          </Link>
        </div>
      </div>

      {/* Date filter */}
      <form onSubmit={handleFilter} className="mb-4 flex items-end gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">From</label>
          <input
            type="date"
            value={filterFrom}
            onChange={(e) => setFilterFrom(e.target.value)}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">To</label>
          <input
            type="date"
            value={filterTo}
            onChange={(e) => setFilterTo(e.target.value)}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
          />
        </div>
        <button
          type="submit"
          className="rounded bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-700"
        >
          Filter
        </button>
        {(from || to) && (
          <button
            type="button"
            onClick={handleClear}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
          >
            Clear
          </button>
        )}
      </form>

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Invoice</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Date</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Customer</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Total</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Received</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Balance</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Payment</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {sales.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                  No sales found.
                </td>
              </tr>
            )}
            {sales.map((s) => {
              const balance = Number(s.total_amount) - Number(s.amount_received)
              return (
                <tr
                  key={s.id}
                  onClick={() => router.push(`/sales/${s.id}`)}
                  className={`cursor-pointer hover:bg-gray-50 transition-colors ${s.is_voided ? 'opacity-50' : ''}`}
                >
                  <td className="px-4 py-3 font-mono text-sm font-medium text-gray-900">{s.invoice_number}</td>
                  <td className="px-4 py-3 text-gray-700">{s.sale_date}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{s.parties?.name ?? '—'}</td>
                  <td className="px-4 py-3 text-right text-gray-700">{Number(s.total_amount).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-gray-700">{Number(s.amount_received).toLocaleString()}</td>
                  <td className={`px-4 py-3 text-right font-medium ${balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {balance.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{PAY_LABEL[s.payment_type]}</td>
                  <td className="px-4 py-3">
                    {s.is_voided ? (
                      <span className="inline-block rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-600">Voided</span>
                    ) : (
                      <span className="inline-block rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">Active</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}
