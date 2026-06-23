'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { voidSale } from '@/app/actions/sales'
import type { SaleDetail } from '@/lib/types'
import type { BusinessSettings } from '@/lib/utils/export-invoice-pdf'

type Props = {
  sale: SaleDetail
  business: BusinessSettings
}

const PAY_LABEL: Record<string, string> = { cash: 'Cash', bank: 'Bank', credit: 'Credit' }

export default function SaleDetailClient({ sale: s, business }: Props) {
  const router = useRouter()
  const [voidOpen,  setVoidOpen]  = useState(false)
  const [reason,    setReason]    = useState('')
  const [voidError, setVoidError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const [pdfLoading, setPdfLoading] = useState(false)

  const balance = Number(s.total_amount) - Number(s.amount_received)

  function handleVoid(e: React.FormEvent) {
    e.preventDefault()
    if (!reason.trim()) { setVoidError('Reason is required.'); return }
    setVoidError(null)

    startTransition(async () => {
      const res = await voidSale(s.id, reason.trim())
      if (res.error) setVoidError(res.error)
      else router.push('/sales')
    })
  }

  async function handleDownloadInvoice() {
    setPdfLoading(true)
    try {
      const { exportDocumentPDF } = await import('@/lib/utils/export-invoice-pdf')
      await exportDocumentPDF(
        'invoice',
        {
          number:          s.invoice_number,
          date:            s.sale_date,
          payment_type:    s.payment_type,
          total_amount:    Number(s.total_amount),
          amount_received: Number(s.amount_received),
          notes:           s.notes,
        },
        (s.sale_items ?? []).map((item) => ({
          name:       item.products?.name  ?? '—',
          unit:       item.products?.unit  ?? '—',
          quantity:   Number(item.quantity),
          unit_price: Number(item.unit_price),
          line_total: Number(item.line_total),
        })),
        {
          name:    s.parties?.name    ?? '—',
          address: s.parties?.address ?? null,
          phone:   s.parties?.phone   ?? null,
        },
        business,
      )
    } finally {
      setPdfLoading(false)
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header bar */}
      <div className="flex items-center justify-between">
        <div>
          <button
            onClick={() => router.push('/sales')}
            className="text-sm text-gray-500 hover:text-gray-900 mb-1 flex items-center gap-1"
          >
            ← Sales
          </button>
          <h1 className="text-2xl font-semibold text-gray-900 font-mono">{s.invoice_number}</h1>
        </div>
        <div className="flex gap-3 items-center">
          {/* Download Invoice */}
          {s.is_voided ? (
            <span title="Cannot download invoice for a voided sale"
              className="rounded border border-gray-200 px-4 py-2 text-sm font-medium text-gray-300 bg-gray-50 cursor-not-allowed select-none">
              Download Invoice
            </span>
          ) : (
            <button
              onClick={handleDownloadInvoice}
              disabled={pdfLoading}
              className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 bg-white disabled:opacity-50"
            >
              {pdfLoading ? 'Generating…' : 'Download Invoice'}
            </button>
          )}

          {!s.is_voided && (
            <>
              <button
                onClick={() => router.push(`/sales/returns/new?sale_id=${s.id}`)}
                className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 bg-white"
              >
                Create Return
              </button>
              <button
                onClick={() => setVoidOpen(true)}
                className="rounded border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                Void Sale
              </button>
            </>
          )}
          {s.is_voided && (
            <span className="rounded-full bg-red-100 px-3 py-1 text-sm font-medium text-red-600">VOIDED</span>
          )}
        </div>
      </div>

      {/* Void reason banner */}
      {s.is_voided && s.void_reason && (
        <div className="rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span className="font-medium">Void reason:</span> {s.void_reason}
        </div>
      )}

      {/* Sale info */}
      <section className="rounded-lg border border-gray-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Sale Details</h2>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <Row label="Date"     value={s.sale_date} />
          <Row label="Customer" value={s.parties?.name ?? '—'} />
          <Row label="Payment"  value={PAY_LABEL[s.payment_type]} />
          {s.bank_accounts && (
            <Row label="Bank Account" value={`${s.bank_accounts.bank_name} — ${s.bank_accounts.account_title}`} />
          )}
          {s.notes && <Row label="Notes" value={s.notes} full />}
        </dl>
      </section>

      {/* Line items */}
      <section className="rounded-lg border border-gray-200 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Products</h2>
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
            {s.sale_items.map((item) => (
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
              <td colSpan={4} className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Total</td>
              <td className="px-4 py-3 text-right text-base font-bold text-gray-900 tabular-nums">
                {Number(s.total_amount).toLocaleString()}
              </td>
            </tr>
            <tr>
              <td colSpan={4} className="px-4 py-2 text-right text-sm text-gray-500">Amount Received</td>
              <td className="px-4 py-2 text-right text-sm text-green-700 tabular-nums">
                {Number(s.amount_received).toLocaleString()}
              </td>
            </tr>
            <tr>
              <td colSpan={4} className="px-4 py-2 text-right text-sm font-medium text-gray-700">Balance Due</td>
              <td className={`px-4 py-2 text-right text-sm font-semibold tabular-nums ${balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {balance.toLocaleString()}
              </td>
            </tr>
          </tfoot>
        </table>
      </section>

      {/* Void dialog */}
      {voidOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/30" onClick={() => setVoidOpen(false)} aria-hidden />
          <div className="relative z-50 w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold text-gray-900 mb-1">Void this sale?</h3>
            <p className="text-sm text-gray-500 mb-4">
              This will reverse all stock, ledger, and payment entries. The record will remain visible but marked as voided.
            </p>
            <form onSubmit={handleVoid} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                  placeholder="Enter void reason…"
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
                />
              </div>
              {voidError && <p className="text-sm text-red-600">{voidError}</p>}
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => { setVoidOpen(false); setVoidError(null) }}
                  className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {isPending ? 'Voiding…' : 'Void Sale'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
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
