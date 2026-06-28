'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { voidPurchase } from '@/app/actions/purchases'
import { payPurchase } from '@/app/actions/payments'
import type { BankAccount, PurchaseDetail } from '@/lib/types'

type Props = { purchase: PurchaseDetail; bankAccounts: BankAccount[] }

const PAY_LABEL: Record<string, string> = { cash: 'Cash', bank: 'Bank', credit: 'Credit' }

export default function PurchaseDetailClient({ purchase: p, bankAccounts }: Props) {
  const router = useRouter()
  const [voidOpen,    setVoidOpen]    = useState(false)
  const [payOpen,     setPayOpen]     = useState(false)
  const [reason,      setReason]      = useState('')
  const [voidError,   setVoidError]   = useState<string | null>(null)
  const [payError,    setPayError]    = useState<string | null>(null)
  const [isPending,   startTransition] = useTransition()

  // Pay Now form state
  const balance = Number(p.total_amount) - Number(p.amount_paid)
  const [payAmount, setPayAmount]   = useState(String(balance))
  const [payDate,   setPayDate]     = useState(new Date().toISOString().slice(0, 10))
  const [payMethod, setPayMethod]   = useState<'cash' | 'bank'>('cash')
  const [payBank,   setPayBank]     = useState('')
  const [payNotes,  setPayNotes]    = useState('')

  function handleVoid(e: React.FormEvent) {
    e.preventDefault()
    if (!reason.trim()) { setVoidError('Reason is required.'); return }
    setVoidError(null)
    startTransition(async () => {
      const res = await voidPurchase(p.id, reason.trim())
      if (res.error) setVoidError(res.error)
      else router.push('/purchases')
    })
  }

  function handlePay(e: React.FormEvent) {
    e.preventDefault()
    setPayError(null)
    const amt = parseFloat(payAmount)
    if (!amt || amt <= 0)     { setPayError('Enter a positive amount.'); return }
    if (amt > balance)        { setPayError(`Cannot exceed balance of Rs. ${balance.toLocaleString()}.`); return }
    if (payMethod === 'bank' && !payBank) { setPayError('Select a bank account.'); return }
    startTransition(async () => {
      const res = await payPurchase({
        purchase_id:     p.id,
        amount:          amt,
        payment_date:    payDate,
        method:          payMethod,
        bank_account_id: payMethod === 'bank' ? payBank : null,
        notes:           payNotes.trim() || null,
      })
      if (res.error) { setPayError(res.error); return }
      setPayOpen(false)
      router.refresh()
    })
  }

  const INPUT = 'w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900'

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header bar */}
      <div className="flex items-center justify-between">
        <div>
          <button onClick={() => router.push('/purchases')} className="text-sm text-gray-500 hover:text-gray-900 mb-1 flex items-center gap-1">
            ← Purchases
          </button>
          <h1 className="text-2xl font-semibold text-gray-900">
            Purchase {p.bill_reference ? `#${p.bill_reference}` : `(${p.id.slice(0, 8)})`}
          </h1>
        </div>
        {!p.is_voided && (
          <div className="flex gap-3">
            {balance > 0 && (
              <button
                onClick={() => { setPayAmount(String(balance)); setPayOpen(true) }}
                className="rounded border border-green-600 px-4 py-2 text-sm font-medium text-green-700 hover:bg-green-50 bg-white"
              >
                Pay Now
              </button>
            )}
            <button
              onClick={() => router.push(`/purchases/returns/new?purchase_id=${p.id}`)}
              className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 bg-white"
            >
              Create Return
            </button>
            <button
              onClick={() => setVoidOpen(true)}
              className="rounded border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              Void Purchase
            </button>
          </div>
        )}
        {p.is_voided && (
          <span className="rounded-full bg-red-100 px-3 py-1 text-sm font-medium text-red-600">VOIDED</span>
        )}
      </div>

      {p.is_voided && p.void_reason && (
        <div className="rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span className="font-medium">Void reason:</span> {p.void_reason}
        </div>
      )}

      {/* Purchase info */}
      <section className="rounded-lg border border-gray-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Purchase Details</h2>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
          <Row label="Date"     value={p.purchase_date} />
          <Row label={p.supplier_party_id ? 'Supplier' : 'Company'} value={p.parties?.name ?? p.companies?.name ?? '—'} />
          <Row label="Bill Ref" value={p.bill_reference ?? '—'} />
          <Row label="Payment"  value={PAY_LABEL[p.payment_type]} />
          {p.bank_accounts && (
            <Row label="Bank Account" value={`${p.bank_accounts.bank_name} — ${p.bank_accounts.account_title}`} />
          )}
          {p.notes && <Row label="Notes" value={p.notes} full />}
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
              <th className="px-4 py-3 text-right font-medium text-gray-600">CTN Qty</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Loose Qty</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Unit Price</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Line Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {p.purchase_items.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3 font-medium text-gray-900">{item.products?.name ?? '—'}</td>
                <td className="px-4 py-3 text-gray-500">{item.products?.unit ?? '—'}</td>
                <td className="px-4 py-3 text-right text-gray-700 tabular-nums">{Number(item.quantity).toLocaleString()}</td>
                <td className="px-4 py-3 text-right text-gray-700 tabular-nums">{Number(item.ctn_qty).toLocaleString()}</td>
                <td className="px-4 py-3 text-right text-gray-700 tabular-nums">{Number(item.loose_qty).toLocaleString()}</td>
                <td className="px-4 py-3 text-right text-gray-700 tabular-nums">{Number(item.unit_price).toLocaleString()}</td>
                <td className="px-4 py-3 text-right font-medium text-gray-900 tabular-nums">{Number(item.line_total).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-gray-50 border-t border-gray-200">
            <tr>
              <td colSpan={6} className="px-4 py-3 text-right text-sm font-semibold text-gray-700">Total</td>
              <td className="px-4 py-3 text-right text-base font-bold text-gray-900 tabular-nums">{Number(p.total_amount).toLocaleString()}</td>
            </tr>
            <tr>
              <td colSpan={6} className="px-4 py-2 text-right text-sm text-gray-500">Amount Paid</td>
              <td className="px-4 py-2 text-right text-sm text-green-700 tabular-nums">{Number(p.amount_paid).toLocaleString()}</td>
            </tr>
            <tr>
              <td colSpan={6} className="px-4 py-2 text-right text-sm font-medium text-gray-700">Balance Due</td>
              <td className={`px-4 py-2 text-right text-sm font-semibold tabular-nums ${balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {balance.toLocaleString()}
              </td>
            </tr>
          </tfoot>
        </table>
      </section>

      {/* ── Pay Now modal ── */}
      {payOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/30" onClick={() => setPayOpen(false)} aria-hidden />
          <div className="relative z-50 w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold text-gray-900 mb-1">Pay Now</h3>
            <p className="text-sm text-gray-500 mb-4">
              Outstanding balance: <span className="font-medium text-red-600">Rs. {balance.toLocaleString()}</span>
            </p>
            <form onSubmit={handlePay} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount *</label>
                  <input type="number" step="0.01" min="0.01" max={balance}
                    value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className={INPUT} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date *</label>
                  <input type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} className={INPUT} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Method *</label>
                <div className="flex gap-2">
                  {(['cash', 'bank'] as const).map((m) => (
                    <button key={m} type="button"
                      onClick={() => { setPayMethod(m); if (m === 'cash') setPayBank('') }}
                      className={`flex-1 rounded border py-2 text-sm font-medium transition-colors ${
                        payMethod === m ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {m === 'cash' ? 'Cash' : 'Bank'}
                    </button>
                  ))}
                </div>
              </div>
              {payMethod === 'bank' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Bank Account *</label>
                  {bankAccounts.length === 0
                    ? <p className="text-sm text-red-600">No active bank accounts.</p>
                    : <select value={payBank} onChange={(e) => setPayBank(e.target.value)} className={INPUT}>
                        <option value="">— Select account —</option>
                        {bankAccounts.map((b) => (
                          <option key={b.id} value={b.id}>{b.bank_name} — {b.account_title} (Rs. {Number(b.current_balance).toLocaleString()})</option>
                        ))}
                      </select>
                  }
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
                <input type="text" value={payNotes} onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="e.g. Cheque no. 1234" className={INPUT} />
              </div>
              {payError && <p className="text-sm text-red-600">{payError}</p>}
              <div className="flex justify-end gap-3 pt-1">
                <button type="button" onClick={() => { setPayOpen(false); setPayError(null) }}
                  className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                  Cancel
                </button>
                <button type="submit" disabled={isPending}
                  className="rounded bg-green-700 px-5 py-2 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-50">
                  {isPending ? 'Saving…' : 'Record Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Void dialog ── */}
      {voidOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/30" onClick={() => setVoidOpen(false)} aria-hidden />
          <div className="relative z-50 w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold text-gray-900 mb-1">Void this purchase?</h3>
            <p className="text-sm text-gray-500 mb-4">
              This will reverse all stock, ledger, and payment entries.
            </p>
            <form onSubmit={handleVoid} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
                <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3}
                  placeholder="Enter void reason…"
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900" />
              </div>
              {voidError && <p className="text-sm text-red-600">{voidError}</p>}
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => { setVoidOpen(false); setVoidError(null) }}
                  className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                  Cancel
                </button>
                <button type="submit" disabled={isPending}
                  className="rounded bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50">
                  {isPending ? 'Voiding…' : 'Void Purchase'}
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
