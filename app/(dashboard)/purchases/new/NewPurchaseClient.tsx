'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createPurchase } from '@/app/actions/purchases'
import ProductSearchSelect from '@/components/ProductSearchSelect'
import type { BankAccount, Company, Party, Product } from '@/lib/types'

type Props = {
  suppliers: Party[]
  companies: Company[]
  products: Product[]
  bankAccounts: BankAccount[]
}

type LineItem = {
  key: string
  product_id: string
  ctn_qty: string
  loose_qty: string
  unit_price: string
}

function newLine(): LineItem {
  return { key: crypto.randomUUID(), product_id: '', ctn_qty: '0', loose_qty: '1', unit_price: '' }
}

const INPUT = 'w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900'

export default function NewPurchaseClient({ suppliers, companies, products, bankAccounts }: Props) {
  const router = useRouter()
  const [items, setItems] = useState<LineItem[]>([newLine()])
  const [paymentType, setPaymentType] = useState<'cash' | 'bank' | 'credit'>('credit')
  const [sourceType, setSourceType] = useState<'supplier' | 'company'>('supplier')
  const [formError, setFormError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  // ── Line item helpers ──────────────────────────────────────────────
  function updateItem(key: string, field: keyof Omit<LineItem, 'key'>, value: string) {
    setItems((prev) =>
      prev.map((item) => {
        if (item.key !== key) return item
        if (field === 'product_id') {
          const product = products.find((p) => p.id === value)
          return { ...item, product_id: value, unit_price: product ? String(product.default_purchase_price) : '' }
        }
        return { ...item, [field]: value }
      })
    )
  }

  function removeItem(key: string) {
    setItems((prev) => prev.filter((i) => i.key !== key))
  }

  function addItem() {
    setItems((prev) => [...prev, newLine()])
  }

  // ── Computed totals ────────────────────────────────────────────────
  function itemQuantity(item: LineItem) {
    const product = products.find((p) => p.id === item.product_id)
    const packsPerCtn = product ? Number(product.packs_per_ctn ?? 1) : 1
    const ctnQty = parseFloat(item.ctn_qty) || 0
    const looseQty = parseFloat(item.loose_qty) || 0
    return ctnQty * packsPerCtn + looseQty
  }

  function lineTotal(item: LineItem) {
    const q = itemQuantity(item)
    const p = parseFloat(item.unit_price) || 0
    return q * p
  }

  const grandTotal = items.reduce((sum, i) => sum + lineTotal(i), 0)

  // ── Submit ─────────────────────────────────────────────────────────
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)

    const purchase_date     = fd.get('purchase_date') as string
    const supplier_party_id = sourceType === 'supplier' ? (fd.get('supplier_party_id') as string) : null
    const company_id        = sourceType === 'company'  ? (fd.get('company_id') as string) : null
    const bill_reference    = (fd.get('bill_reference') as string).trim() || null
    const notes             = (fd.get('notes') as string).trim() || null
    const amount_paid_raw   = fd.get('amount_paid') as string
    const bank_account_id   = paymentType === 'bank' ? (fd.get('bank_account_id') as string) : null

    // Frontend validation
    if (!purchase_date) { setFormError('Purchase date is required.'); return }
    if (sourceType === 'supplier' && !supplier_party_id) { setFormError('Please select a supplier.'); return }
    if (sourceType === 'company'  && !company_id)        { setFormError('Please select a company.'); return }
    if (items.length === 0) { setFormError('Add at least one product line.'); return }

    for (const item of items) {
      if (!item.product_id)                                   { setFormError('Select a product for every line.'); return }
      const q = itemQuantity(item)
      const p = parseFloat(item.unit_price)
      if (isNaN(q) || q <= 0)                                 { setFormError('Total quantity must be greater than 0.'); return }
      if (isNaN(parseFloat(item.ctn_qty)) || parseFloat(item.ctn_qty) < 0) { setFormError('Carton quantity cannot be negative.'); return }
      if (isNaN(parseFloat(item.loose_qty)) || parseFloat(item.loose_qty) < 0) { setFormError('Loose quantity cannot be negative.'); return }
      if (item.unit_price === '' || isNaN(p) || p < 0)      { setFormError('Unit price must be 0 or greater.'); return }
    }

    const amount_paid = parseFloat(amount_paid_raw) || 0
    if (amount_paid < 0)           { setFormError('Amount paid cannot be negative.'); return }
    if (amount_paid > grandTotal)  { setFormError(`Amount paid (${amount_paid.toLocaleString()}) cannot exceed total (${grandTotal.toLocaleString()}).`); return }
    if (paymentType === 'bank' && !bank_account_id) { setFormError('Please select a bank account.'); return }

    setFormError(null)

    startTransition(async () => {
      const result = await createPurchase({
        purchase_date,
        supplier_party_id,
        company_id,
        bill_reference,
        notes,
        payment_type: paymentType,
        amount_paid,
        bank_account_id,
        items: items.map((i) => ({
          product_id: i.product_id,
          quantity:   itemQuantity(i),
          ctn_qty:    parseFloat(i.ctn_qty) || 0,
          loose_qty:  parseFloat(i.loose_qty) || 0,
          unit_price: parseFloat(i.unit_price),
        })),
      })

      if (result.error) setFormError(result.error)
      else router.push(`/purchases/${result.id}`)
    })
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">New Purchase</h1>
      </div>

      {/* ── Header ── */}
      <section className="rounded-lg border border-gray-200 bg-white p-5 space-y-4">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Purchase Details</h2>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Purchase Date *</label>
            <input
              type="date"
              name="purchase_date"
              defaultValue={new Date().toISOString().slice(0, 10)}
              className={INPUT}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bill / Reference No.</label>
            <input type="text" name="bill_reference" placeholder="Optional" className={INPUT} />
          </div>
        </div>

        {/* Source type toggle */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Purchase From *</label>
          <div className="flex rounded border border-gray-300 overflow-hidden text-sm font-medium">
            <button
              type="button"
              onClick={() => setSourceType('supplier')}
              className={`flex-1 py-2 transition-colors ${sourceType === 'supplier' ? 'bg-gray-900 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
            >
              Supplier (Party)
            </button>
            <button
              type="button"
              onClick={() => setSourceType('company')}
              className={`flex-1 py-2 border-l border-gray-300 transition-colors ${sourceType === 'company' ? 'bg-gray-900 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
            >
              Company
            </button>
          </div>
        </div>

        {sourceType === 'supplier' ? (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Supplier *</label>
            <select name="supplier_party_id" defaultValue="" className={INPUT}>
              <option value="" disabled>Select supplier…</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Company *</label>
            <select name="company_id" defaultValue="" className={INPUT}>
              <option value="" disabled>Select company…</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
          <textarea name="notes" rows={2} placeholder="Optional" className={INPUT} />
        </div>
      </section>

      {/* ── Line items ── */}
      <section className="rounded-lg border border-gray-200 bg-white p-5 space-y-3">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Products</h2>

        <div className="grid grid-cols-[1fr_90px_90px_90px_110px_32px] gap-2 text-xs font-medium text-gray-500 px-1">
          <span>Product</span>
          <span>CTN Qty</span>
          <span>Loose Qty</span>
          <span>Price</span>
          <span className="text-right">Line Total</span>
          <span />
        </div>

        {items.map((item) => (
          <div key={item.key} className="grid grid-cols-[1fr_90px_90px_90px_110px_32px] gap-2 items-center">
            <ProductSearchSelect
              products={products.filter((p) => p.is_active)}
              value={item.product_id}
              onChange={(id) => updateItem(item.key, 'product_id', id)}
            />

            <input
              type="number"
              min="0"
              step="0.01"
              value={item.ctn_qty}
              onChange={(e) => updateItem(item.key, 'ctn_qty', e.target.value)}
              className={INPUT}
              placeholder="CTN"
            />

            <input
              type="number"
              min="0"
              step="0.01"
              value={item.loose_qty}
              onChange={(e) => updateItem(item.key, 'loose_qty', e.target.value)}
              className={INPUT}
              placeholder="Loose"
            />

            <input
              type="number"
              min="0"
              step="0.01"
              value={item.unit_price}
              onChange={(e) => updateItem(item.key, 'unit_price', e.target.value)}
              className={INPUT}
              placeholder="Price"
            />

            <span className="text-right text-sm text-gray-700 tabular-nums pr-1">
              {lineTotal(item).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>

            <button
              type="button"
              onClick={() => removeItem(item.key)}
              disabled={items.length === 1}
              className="text-gray-400 hover:text-red-500 disabled:opacity-30 text-lg leading-none"
              title="Remove line"
            >
              ×
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={addItem}
          className="text-sm text-blue-600 hover:underline"
        >
          + Add line
        </button>

        {/* Grand total */}
        <div className="flex justify-end border-t border-gray-200 pt-3">
          <span className="text-sm font-medium text-gray-700 mr-4">Total</span>
          <span className="text-base font-semibold text-gray-900 tabular-nums">
            {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
      </section>

      {/* ── Payment ── */}
      <section className="rounded-lg border border-gray-200 bg-white p-5 space-y-4">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Payment</h2>

        {/* Payment type toggle */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Payment Type *</label>
          <div className="flex rounded border border-gray-300 overflow-hidden text-sm font-medium">
            {(['credit', 'cash', 'bank'] as const).map((type, i) => (
              <button
                key={type}
                type="button"
                onClick={() => setPaymentType(type)}
                className={`flex-1 py-2 capitalize transition-colors ${i > 0 ? 'border-l border-gray-300' : ''} ${paymentType === type ? 'bg-gray-900 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Bank account selector */}
        {paymentType === 'bank' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bank Account *</label>
            {bankAccounts.length === 0 ? (
              <p className="text-sm text-red-600">No bank accounts found. Add one via Supabase Studio first.</p>
            ) : (
              <select name="bank_account_id" defaultValue="" className={INPUT}>
                <option value="" disabled>Select account…</option>
                {bankAccounts.filter((b) => b.is_active).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bank_name} — {b.account_title}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {/* Amount paid */}
        {paymentType !== 'credit' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Amount Paid Now
              {grandTotal > 0 && (
                <span className="ml-2 text-xs text-gray-400 font-normal">max: {grandTotal.toLocaleString()}</span>
              )}
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              name="amount_paid"
              defaultValue="0"
              className={INPUT}
            />
          </div>
        )}

        {paymentType === 'credit' && (
          <input type="hidden" name="amount_paid" value="0" />
        )}
      </section>

      {formError && (
        <p className="rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{formError}</p>
      )}

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="rounded bg-gray-900 px-6 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50"
        >
          {isPending ? 'Saving…' : 'Save Purchase'}
        </button>
      </div>
    </form>
  )
}
