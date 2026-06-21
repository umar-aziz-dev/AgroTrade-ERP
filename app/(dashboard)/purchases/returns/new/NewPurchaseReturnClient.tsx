'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createPurchaseReturn } from '@/app/actions/returns'
import type { Company, Party, Product } from '@/lib/types'

type Props = {
  suppliers: Party[]
  companies: Company[]
  products: Product[]
  originalPurchase: any
}

type LineItem = {
  key: string
  product_id: string
  quantity: string
  unit_price: string
  original_qty?: number
}

function newLine(): LineItem {
  return { key: crypto.randomUUID(), product_id: '', quantity: '1', unit_price: '' }
}

const INPUT = 'w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900'

export default function NewPurchaseReturnClient({ suppliers, companies, products, originalPurchase }: Props) {
  const router = useRouter()
  const [items, setItems] = useState<LineItem[]>(() => {
    if (originalPurchase) {
      return originalPurchase.purchase_items.map((item: any) => ({
        key: crypto.randomUUID(),
        product_id: item.product_id,
        quantity: String(item.quantity),
        unit_price: String(item.unit_price),
        original_qty: Number(item.quantity)
      }))
    }
    return [newLine()]
  })
  
  const [sourceType, setSourceType] = useState<'supplier' | 'company'>(() => {
    if (originalPurchase) {
      return originalPurchase.company_id ? 'company' : 'supplier'
    }
    return 'supplier'
  })
  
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
  function lineTotal(item: LineItem) {
    const q = parseFloat(item.quantity) || 0
    const p = parseFloat(item.unit_price) || 0
    return q * p
  }

  const grandTotal = items.reduce((sum, i) => sum + lineTotal(i), 0)

  // ── Submit ─────────────────────────────────────────────────────────
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)

    const return_date = fd.get('return_date') as string
    const supplier_party_id = originalPurchase
      ? originalPurchase.supplier_party_id
      : (sourceType === 'supplier' ? (fd.get('supplier_party_id') as string) : null)
    const company_id = originalPurchase
      ? originalPurchase.company_id
      : (sourceType === 'company' ? (fd.get('company_id') as string) : null)
    const reason = (fd.get('reason') as string).trim()

    // Frontend validation
    if (!return_date) { setFormError('Return date is required.'); return }
    if (sourceType === 'supplier' && !supplier_party_id) { setFormError('Please select a supplier.'); return }
    if (sourceType === 'company' && !company_id) { setFormError('Please select a company.'); return }
    if (!reason) { setFormError('Reason is required for all returns.'); return }
    if (items.length === 0) { setFormError('Add at least one product line.'); return }

    for (const item of items) {
      if (!item.product_id) { setFormError('Select a product for every line.'); return }
      const q = parseFloat(item.quantity)
      const p = parseFloat(item.unit_price)
      if (isNaN(q) || q <= 0) { setFormError('Quantity must be greater than 0.'); return }
      if (item.unit_price === '' || isNaN(p) || p < 0) { setFormError('Unit price must be 0 or greater.'); return }
    }

    setFormError(null)

    startTransition(async () => {
      const result = await createPurchaseReturn({
        return_date,
        supplier_party_id,
        company_id,
        original_purchase_id: originalPurchase ? originalPurchase.id : null,
        reason,
        items: items.map((i) => ({
          product_id: i.product_id,
          quantity: parseFloat(i.quantity),
          unit_price: parseFloat(i.unit_price),
        })),
      })

      if (result.error) {
        setFormError(result.error)
      } else {
        router.push(originalPurchase ? `/purchases/${originalPurchase.id}` : '/purchases')
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <button
            type="button"
            onClick={() => router.back()}
            className="text-sm text-gray-500 hover:text-gray-950 mb-1 flex items-center gap-1"
          >
            ← Back
          </button>
          <h1 className="text-2xl font-semibold text-gray-900">
            {originalPurchase ? 'New Purchase Return' : 'New Standalone Purchase Return'}
          </h1>
        </div>
      </div>

      {originalPurchase && (
        <div className="rounded border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          Linked to Purchase <strong>{originalPurchase.bill_reference ? `#${originalPurchase.bill_reference}` : `(${originalPurchase.id.slice(0, 8)})`}</strong> from {originalPurchase.purchase_date}
        </div>
      )}

      {/* ── Header ── */}
      <section className="rounded-lg border border-gray-200 bg-white p-5 space-y-4">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Return Details</h2>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Return Date *</label>
            <input
              type="date"
              name="return_date"
              defaultValue={new Date().toISOString().slice(0, 10)}
              className={INPUT}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
            <input
              type="text"
              name="reason"
              placeholder="e.g. Defective stock / Expired goods"
              className={INPUT}
            />
          </div>
        </div>

        {/* Source type toggle (only if NOT linked to a purchase) */}
        {!originalPurchase ? (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Return To *</label>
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
          </>
        ) : (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Return Destination</label>
            <input
              type="text"
              readOnly
              value={originalPurchase.parties?.name ?? originalPurchase.companies?.name ?? ''}
              className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500 cursor-not-allowed"
            />
          </div>
        )}
      </section>

      {/* ── Line items ── */}
      <section className="rounded-lg border border-gray-200 bg-white p-5 space-y-3">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Products to Return</h2>

        <div className="grid grid-cols-[1fr_90px_110px_100px_32px] gap-2 text-xs font-medium text-gray-500 px-1">
          <span>Product</span>
          <span>Qty</span>
          <span>Unit Price</span>
          <span className="text-right">Line Total</span>
          <span />
        </div>

        {items.map((item) => (
          <div key={item.key} className="space-y-1">
            <div className="grid grid-cols-[1fr_90px_110px_100px_32px] gap-2 items-center">
              <select
                value={item.product_id}
                onChange={(e) => updateItem(item.key, 'product_id', e.target.value)}
                className={INPUT}
                disabled={!!originalPurchase}
              >
                <option value="" disabled>Select product…</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.unit})</option>
                ))}
              </select>

              <input
                type="number"
                min="0.01"
                step="0.01"
                value={item.quantity}
                onChange={(e) => updateItem(item.key, 'quantity', e.target.value)}
                className={INPUT}
                placeholder="Qty"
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
            {item.original_qty !== undefined && (
              <div className="text-xs text-gray-500 pl-1">
                Originally purchased quantity: {item.original_qty}
              </div>
            )}
          </div>
        ))}

        {!originalPurchase && (
          <button
            type="button"
            onClick={addItem}
            className="text-sm text-blue-600 hover:underline"
          >
            + Add line
          </button>
        )}

        {/* Grand total */}
        <div className="flex justify-end border-t border-gray-200 pt-3">
          <span className="text-sm font-medium text-gray-700 mr-4">Total Return Amount</span>
          <span className="text-base font-semibold text-gray-900 tabular-nums">
            {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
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
          {isPending ? 'Saving…' : 'Save Return'}
        </button>
      </div>
    </form>
  )
}
