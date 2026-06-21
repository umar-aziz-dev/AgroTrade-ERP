'use client'

import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useState } from 'react'
import type { PurchaseWithRelations } from '@/lib/types'

type Props = {
  purchases: PurchaseWithRelations[]
  from?: string
  to?: string
}

const PAY_LABEL: Record<string, string> = { cash: 'Cash', bank: 'Bank', credit: 'Credit' }

export default function PurchasesClient({ purchases, from, to }: Props) {
  const router = useRouter()
  const [filterFrom, setFilterFrom] = useState(from ?? '')
  const [filterTo, setFilterTo] = useState(to ?? '')

  function handleFilter(e: React.FormEvent) {
    e.preventDefault()
    const params = new URLSearchParams()
    if (filterFrom) params.set('from', filterFrom)
    if (filterTo) params.set('to', filterTo)
    router.push(`/purchases?${params.toString()}`)
  }

  function handleClear() {
    setFilterFrom('')
    setFilterTo('')
    router.push('/purchases')
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Purchases</h1>
        <div className="flex gap-3">
          <Link
            href="/purchases/returns/new"
            className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 bg-white"
          >
            + Purchase Return
          </Link>
          <Link
            href="/purchases/new"
            className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
          >
            + New Purchase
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
              <th className="px-4 py-3 text-left font-medium text-gray-600">Date</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Source</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Bill Ref</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Total</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Paid</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Balance</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Payment</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {purchases.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                  No purchases found.
                </td>
              </tr>
            )}
            {purchases.map((p) => {
              const balance = Number(p.total_amount) - Number(p.amount_paid)
              return (
                <tr
                  key={p.id}
                  onClick={() => router.push(`/purchases/${p.id}`)}
                  className={`cursor-pointer hover:bg-gray-50 transition-colors ${p.is_voided ? 'opacity-50' : ''}`}
                >
                  <td className="px-4 py-3 text-gray-700">{p.purchase_date}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{p.parties?.name ?? p.companies?.name ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-500">{p.bill_reference ?? '—'}</td>
                  <td className="px-4 py-3 text-right text-gray-700">{Number(p.total_amount).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-gray-700">{Number(p.amount_paid).toLocaleString()}</td>
                  <td className={`px-4 py-3 text-right font-medium ${balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {balance.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{PAY_LABEL[p.payment_type]}</td>
                  <td className="px-4 py-3">
                    {p.is_voided ? (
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
