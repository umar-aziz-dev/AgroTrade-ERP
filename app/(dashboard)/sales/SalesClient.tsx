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
const PAGE_SIZE = 25

export default function SalesClient({ sales, from, to }: Props) {
  const router = useRouter()
  const [filterFrom, setFilterFrom] = useState(from ?? '')
  const [filterTo,   setFilterTo]   = useState(to   ?? '')

  // Client-side filters
  const [search,        setSearch]        = useState('')
  const [filterPayment, setFilterPayment] = useState<'all' | 'cash' | 'bank' | 'credit'>('all')
  const [filterStatus,  setFilterStatus]  = useState<'all' | 'active' | 'voided'>('active')
  const [page, setPage] = useState(1)

  function handleDateFilter(e: React.FormEvent) {
    e.preventDefault()
    const params = new URLSearchParams()
    if (filterFrom) params.set('from', filterFrom)
    if (filterTo)   params.set('to',   filterTo)
    router.push(`/sales?${params.toString()}`)
  }

  function handleClearDate() {
    setFilterFrom(''); setFilterTo('')
    router.push('/sales')
  }

  function resetPage() { setPage(1) }

  // Apply client-side filters
  const filtered = sales.filter((s) => {
    if (filterStatus === 'active' && s.is_voided)  return false
    if (filterStatus === 'voided' && !s.is_voided) return false
    if (filterPayment !== 'all' && s.payment_type !== filterPayment) return false
    if (search) {
      const q = search.toLowerCase()
      const customer = (s.parties as { name: string } | null)?.name ?? ''
      if (
        !s.invoice_number.toLowerCase().includes(q) &&
        !customer.toLowerCase().includes(q)
      ) return false
    }
    return true
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage   = Math.min(page, totalPages)
  const pageRows   = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const anyClientFilter = search || filterPayment !== 'all' || filterStatus !== 'active'

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold text-gray-900">Sales</h1>
        <div className="flex gap-3">
          <Link href="/sales/returns/new"
            className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 bg-white">
            + Sale Return
          </Link>
          <Link href="/sales/new"
            className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700">
            + New Sale
          </Link>
        </div>
      </div>

      {/* Date filter (server-side via URL) */}
      <form onSubmit={handleDateFilter} className="mb-3 flex flex-wrap items-end gap-2">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">From</label>
          <input type="date" value={filterFrom} onChange={(e) => setFilterFrom(e.target.value)}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">To</label>
          <input type="date" value={filterTo} onChange={(e) => setFilterTo(e.target.value)}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900" />
        </div>
        <button type="submit"
          className="rounded bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-700">
          Apply
        </button>
        {(from || to) && (
          <button type="button" onClick={handleClearDate}
            className="rounded border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-50">
            Clear dates
          </button>
        )}
      </form>

      {/* Client-side filters */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          type="text"
          placeholder="Search invoice # or customer…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); resetPage() }}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900 w-56"
        />
        <select value={filterPayment}
          onChange={(e) => { setFilterPayment(e.target.value as typeof filterPayment); resetPage() }}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900">
          <option value="all">All payment types</option>
          <option value="cash">Cash</option>
          <option value="bank">Bank</option>
          <option value="credit">Credit</option>
        </select>
        <select value={filterStatus}
          onChange={(e) => { setFilterStatus(e.target.value as typeof filterStatus); resetPage() }}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900">
          <option value="active">Active only</option>
          <option value="voided">Voided only</option>
          <option value="all">All statuses</option>
        </select>
        {anyClientFilter && (
          <button onClick={() => { setSearch(''); setFilterPayment('all'); setFilterStatus('active'); resetPage() }}
            className="text-sm text-gray-400 hover:text-gray-700">
            Clear
          </button>
        )}
        <span className="ml-auto text-sm text-gray-400">{filtered.length} record{filtered.length !== 1 ? 's' : ''}</span>
      </div>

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
            {pageRows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                  {sales.length === 0 ? 'No sales found.' : 'No sales match your filters.'}
                </td>
              </tr>
            )}
            {pageRows.map((s) => {
              const balance = Number(s.total_amount) - Number(s.amount_received)
              return (
                <tr key={s.id} onClick={() => router.push(`/sales/${s.id}`)}
                  className={`cursor-pointer hover:bg-gray-50 transition-colors ${s.is_voided ? 'opacity-50' : ''}`}>
                  <td className="px-4 py-3 font-mono text-sm font-medium text-gray-900">{s.invoice_number}</td>
                  <td className="px-4 py-3 text-gray-700">{s.sale_date}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{(s.parties as { name: string } | null)?.name ?? '—'}</td>
                  <td className="px-4 py-3 text-right text-gray-700">{Number(s.total_amount).toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-gray-700">{Number(s.amount_received).toLocaleString()}</td>
                  <td className={`px-4 py-3 text-right font-medium ${balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {balance.toLocaleString()}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{PAY_LABEL[s.payment_type]}</td>
                  <td className="px-4 py-3">
                    {s.is_voided
                      ? <span className="inline-block rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-600">Voided</span>
                      : <span className="inline-block rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">Active</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
          <span>
            Page {safePage} of {totalPages} &nbsp;·&nbsp; showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="rounded border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              ← Prev
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="rounded border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </>
  )
}
