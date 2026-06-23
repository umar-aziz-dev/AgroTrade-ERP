'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { BusinessSettings } from '@/lib/utils/export-invoice-pdf'

type ReturnItem = {
  id: string
  product_id: string
  quantity: number
  unit_price: number
  line_total: number
  products: { name: string; unit: string } | null
}

type PurchaseReturnDetail = {
  id: string
  return_date: string
  supplier_party_id: string | null
  company_id: string | null
  original_purchase_id: string | null
  reason: string
  total_amount: number
  created_at: string
  parties: { name: string; address: string | null; phone: string | null } | null
  companies: { name: string } | null
  original_purchase: { id: string; bill_reference: string | null; purchase_date: string } | null
  purchase_return_items: ReturnItem[]
}

type Props = {
  ret: PurchaseReturnDetail
  business: BusinessSettings
}

export default function PurchaseReturnDetailClient({ ret, business }: Props) {
  const router = useRouter()
  const [pdfLoading, setPdfLoading] = useState(false)

  const sourceName = ret.parties?.name ?? ret.companies?.name ?? '—'
  const refNumber  = `CR-${ret.id.slice(0, 8).toUpperCase()}`

  async function handleDownloadCreditNote() {
    setPdfLoading(true)
    try {
      const { exportDocumentPDF } = await import('@/lib/utils/export-invoice-pdf')
      await exportDocumentPDF(
        'credit-note',
        {
          number:       refNumber,
          date:         ret.return_date,
          total_amount: Number(ret.total_amount),
          notes:        ret.reason,
        },
        ret.purchase_return_items.map((item) => ({
          name:       item.products?.name  ?? '—',
          unit:       item.products?.unit  ?? '—',
          quantity:   Number(item.quantity),
          unit_price: Number(item.unit_price),
          line_total: Number(item.line_total),
        })),
        {
          name:    sourceName,
          address: ret.parties?.address ?? null,
          phone:   ret.parties?.phone   ?? null,
        },
        business,
      )
    } finally {
      setPdfLoading(false)
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <button
            onClick={() => router.push('/purchases')}
            className="text-sm text-gray-500 hover:text-gray-900 mb-1 flex items-center gap-1"
          >
            ← Purchases
          </button>
          <h1 className="text-2xl font-semibold text-gray-900">
            Purchase Return <span className="font-mono text-gray-500 text-lg ml-1">{refNumber}</span>
          </h1>
        </div>
        <button
          onClick={handleDownloadCreditNote}
          disabled={pdfLoading}
          className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 bg-white disabled:opacity-50"
        >
          {pdfLoading ? 'Generating…' : 'Download Credit Note'}
        </button>
      </div>

      {/* Linked purchase notice */}
      {ret.original_purchase && (
        <div className="rounded border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          Linked to Purchase{' '}
          <button
            className="font-medium underline underline-offset-2 hover:text-blue-900"
            onClick={() => router.push(`/purchases/${ret.original_purchase!.id}`)}
          >
            {ret.original_purchase.bill_reference
              ? `#${ret.original_purchase.bill_reference}`
              : `(${ret.original_purchase.id.slice(0, 8)})`}
          </button>{' '}
          from {ret.original_purchase.purchase_date}
        </div>
      )}

      {/* Details */}
      <section className="rounded-lg border border-gray-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Return Details</h2>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <Row label="Return Date" value={ret.return_date} />
          <Row label="Returned To" value={sourceName} />
          <Row label="Reason" value={ret.reason} full />
        </dl>
      </section>

      {/* Items */}
      <section className="rounded-lg border border-gray-200 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Returned Products</h2>
        </div>
        <table className="min-w-full divide-y divide-gray-100 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Product</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Unit</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Qty</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Unit Price</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Line Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {ret.purchase_return_items.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3 font-medium text-gray-900">{item.products?.name ?? '—'}</td>
                <td className="px-4 py-3 text-gray-500">{item.products?.unit ?? '—'}</td>
                <td className="px-4 py-3 text-right text-gray-700 tabular-nums">{Number(item.quantity).toLocaleString()}</td>
                <td className="px-4 py-3 text-right text-gray-700 tabular-nums">{Number(item.unit_price).toLocaleString()}</td>
                <td className="px-4 py-3 text-right font-medium text-gray-900 tabular-nums">{Number(item.line_total).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-gray-50 border-t border-gray-200">
            <tr>
              <td colSpan={4} className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Total Return</td>
              <td className="px-4 py-3 text-right text-base font-bold text-gray-900 tabular-nums">
                {Number(ret.total_amount).toLocaleString()}
              </td>
            </tr>
          </tfoot>
        </table>
      </section>
    </div>
  )
}

function Row({ label, value, full }: { label: string; value: string; full?: boolean }) {
  return (
    <>
      <div className={full ? 'col-span-2' : ''}>
        <dt className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</dt>
        <dd className="mt-0.5 text-gray-900">{value}</dd>
      </div>
      {!full && <div />}
    </>
  )
}
