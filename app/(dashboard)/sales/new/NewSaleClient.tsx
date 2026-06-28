'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createSale } from '@/app/actions/sales'
import ProductSearchSelect from '@/components/ProductSearchSelect'
import type { BankAccount, Party, Product } from '@/lib/types'

type Props = {
  customers: Party[]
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

export default function NewSaleClient({ customers, products, bankAccounts }: Props) {
  const router = useRouter()
  const [items, setItems] = useState<LineItem[]>([newLine()])
  const [paymentType, setPaymentType] = useState<'cash' | 'bank' | 'credit'>('credit')
  const [formError, setFormError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  // Stock warning modal state
  const [overStockLines, setOverStockLines] = useState<{ name: string; stock: number; selling: number }[]>([])
  const [pendingSubmit, setPendingSubmit] = useState<(() => void) | null>(null)

  // ── Line item helpers ──────────────────────────────────────────────
  function updateItem(key: string, field: keyof Omit<LineItem, 'key'>, value: string) {
    setItems((prev) =>
      prev.map((item) => {
        if (item.key !== key) return item
        if (field === 'product_id') {
          const product = products.find((p) => p.id === value)
          return {
            ...item,
            product_id: value,
            unit_price: product ? String(product.default_sale_price) : '',
          }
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

  // ── Product lookup ─────────────────────────────────────────────────
  function productFor(id: string) {
    return products.find((p) => p.id === id) ?? null
  }

  // ── Computed totals ────────────────────────────────────────────────
  function itemQuantity(item: LineItem) {
    const product = productFor(item.product_id)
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

  // ── Submit logic ───────────────────────────────────────────────────
  function buildAndSubmit(fd: FormData, skipStockCheck = false) {
    const sale_date         = fd.get('sale_date') as string
    const customer_party_id = fd.get('customer_party_id') as string
    const notes             = (fd.get('notes') as string).trim()
    const amount_received_raw = fd.get('amount_received') as string
    const bank_account_id   = paymentType === 'bank' ? (fd.get('bank_account_id') as string) : null

    // Frontend validation
    if (!sale_date)         { setFormError('Sale date is required.'); return false }
    if (!customer_party_id) { setFormError('Please select a customer.'); return false }
    if (items.length === 0) { setFormError('Add at least one product line.'); return false }

    for (const item of items) {
      if (!item.product_id)                               { setFormError('Select a product for every line.'); return false }
      const q = itemQuantity(item)
      const p = parseFloat(item.unit_price)
      if (isNaN(q) || q <= 0)                             { setFormError('Total quantity must be greater than 0.'); return false }
      if (isNaN(parseFloat(item.ctn_qty)) || parseFloat(item.ctn_qty) < 0) { setFormError('Carton quantity cannot be negative.'); return false }
      if (isNaN(parseFloat(item.loose_qty)) || parseFloat(item.loose_qty) < 0) { setFormError('Loose quantity cannot be negative.'); return false }
      if (item.unit_price === '' || isNaN(p) || p < 0)    { setFormError('Unit price must be 0 or greater.'); return false }
    }

    const amount_received = parseFloat(amount_received_raw) || 0
    if (amount_received < 0)           { setFormError('Amount received cannot be negative.'); return false }
    if (amount_received > grandTotal)  {
      setFormError(`Amount received (${amount_received.toLocaleString()}) cannot exceed total (${grandTotal.toLocaleString()}).`)
      return false
    }
    if (paymentType === 'bank' && !bank_account_id) { setFormError('Please select a bank account.'); return false }

    // Stock check
    if (!skipStockCheck) {
      const overStock = items
        .map((item) => {
          const prod = productFor(item.product_id)
          const qty  = itemQuantity(item)
          if (!prod || qty <= Number(prod.current_stock)) return null
          return { name: prod.name, stock: Number(prod.current_stock), selling: qty }
        })
        .filter(Boolean) as { name: string; stock: number; selling: number }[]

      if (overStock.length > 0) {
        setOverStockLines(overStock)
        // Capture the submit action to replay after confirmation
        setPendingSubmit(() => () => buildAndSubmit(fd, true))
        return false
      }
    }

    setFormError(null)

    startTransition(async () => {
      const result = await createSale({
        sale_date,
        customer_party_id,
        notes,
        payment_type: paymentType,
        amount_received,
        bank_account_id,
        items: items.map((i) => ({
          product_id: i.product_id,
          quantity:   itemQuantity(i),
          ctn_qty:    parseFloat(i.ctn_qty) || 0,
          loose_qty:  parseFloat(i.loose_qty) || 0,
          unit_price: parseFloat(i.unit_price),
          company_id: null,
        })),
      })

      if (result.error) setFormError(result.error)
      else router.push(`/sales/${result.id}`)
    })
    return true
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    buildAndSubmit(fd)
  }

  function handleConfirmOverStock() {
    if (pendingSubmit) {
      setOverStockLines([])
      pendingSubmit()
      setPendingSubmit(null)
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="w-full max-w-none space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-gray-900">New Sale</h1>
        </div>

        {/* ── Header ── */}
        <section className="rounded-lg border border-gray-200 bg-white p-5 space-y-4 w-full">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Sale Details</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sale Date *</label>
              <input
                type="date"
                name="sale_date"
                defaultValue={new Date().toISOString().slice(0, 10)}
                className={INPUT}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Customer *</label>
              <select name="customer_party_id" defaultValue="" className={INPUT}>
                <option value="" disabled>Select customer…</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}{c.type === 'supplier' ? ' [Supplier]' : c.type === 'both' ? ' [Sup+Cust]' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea name="notes" rows={2} placeholder="Optional" className={INPUT} />
          </div>

          <p className="text-xs text-gray-400">Invoice number is generated automatically after saving.</p>
        </section>

        {/* ── Line items ── */}
        <section className="rounded-lg border border-gray-200 bg-white p-5 space-y-3 w-full">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Products</h2>

          <div className="grid grid-cols-[minmax(240px,1.8fr)_90px_90px_90px_110px_100px_32px] gap-2 text-xs font-medium text-gray-500 px-1">
            <span>Product</span>
            <span>CTN Qty</span>
            <span>Loose Qty</span>
            <span>Price</span>
            <span className="text-gray-400">In Stock</span>
            <span className="text-right">Line Total</span>
            <span />
          </div>

          {items.map((item) => {
            const prod      = productFor(item.product_id)
            const qty       = itemQuantity(item)
            const stock     = prod ? Number(prod.current_stock) : null
            const overStock = stock !== null && qty > stock

            return (
              <div key={item.key} className="space-y-1">
                <div className="grid grid-cols-[minmax(240px,1.8fr)_90px_90px_90px_110px_100px_32px] gap-2 items-center">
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
                    className={`${INPUT} ${overStock ? 'border-amber-400 bg-amber-50' : ''}`}
                    placeholder="CTN"
                  />

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.loose_qty}
                    onChange={(e) => updateItem(item.key, 'loose_qty', e.target.value)}
                    className={`${INPUT} ${overStock ? 'border-amber-400 bg-amber-50' : ''}`}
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

                  <span className={`text-sm px-1 ${overStock ? 'text-amber-600 font-medium' : 'text-gray-400'}`}>
                    {stock !== null ? stock.toLocaleString() : '—'}
                  </span>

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

                {overStock && (
                  <p className="text-xs text-amber-600 pl-1">
                    Only {stock!.toLocaleString()} in stock — selling {qty.toLocaleString()}
                  </p>
                )}
              </div>
            )
          })}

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
        <section className="rounded-lg border border-gray-200 bg-white p-5 space-y-4 w-full">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Payment</h2>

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

          {paymentType === 'bank' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bank Account *</label>
              {bankAccounts.length === 0 ? (
                <p className="text-sm text-red-600">No bank accounts found. Add one via Supabase Studio first.</p>
              ) : (
                <select name="bank_account_id" defaultValue="" className={INPUT}>
                  <option value="" disabled>Select account…</option>
                  {bankAccounts.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bank_name} — {b.account_title}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {paymentType !== 'credit' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Amount Received Now
                {grandTotal > 0 && (
                  <span className="ml-2 text-xs text-gray-400 font-normal">max: {grandTotal.toLocaleString()}</span>
                )}
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                name="amount_received"
                defaultValue="0"
                className={INPUT}
              />
            </div>
          )}

          {paymentType === 'credit' && (
            <input type="hidden" name="amount_received" value="0" />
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
            {isPending ? 'Saving…' : 'Save Sale & Generate Invoice'}
          </button>
        </div>
      </form>

      {/* ── Stock warning modal ── */}
      {overStockLines.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/30" aria-hidden />
          <div className="relative z-50 w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h3 className="text-base font-semibold text-gray-900 mb-1">Selling more than available stock?</h3>
            <p className="text-sm text-gray-500 mb-4">
              The following lines exceed current stock. Proceed anyway?
            </p>
            <ul className="mb-5 space-y-2">
              {overStockLines.map((line, i) => (
                <li key={i} className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm">
                  <span className="font-medium text-gray-900">{line.name}</span>
                  {' '}— only{' '}
                  <span className="font-medium text-amber-700">{line.stock.toLocaleString()}</span>
                  {' '}in stock, selling{' '}
                  <span className="font-medium text-gray-900">{line.selling.toLocaleString()}</span>
                </li>
              ))}
            </ul>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => { setOverStockLines([]); setPendingSubmit(null) }}
                className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Go Back
              </button>
              <button
                type="button"
                onClick={handleConfirmOverStock}
                disabled={isPending}
                className="rounded bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
              >
                {isPending ? 'Saving…' : 'Yes, Sell Anyway'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
