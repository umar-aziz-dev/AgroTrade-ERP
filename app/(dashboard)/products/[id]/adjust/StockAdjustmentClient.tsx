'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createStockAdjustment } from '@/app/actions/products'
import type { Product } from '@/lib/types'

type Props = {
  product: Product
}

const INPUT = 'w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900'

export default function StockAdjustmentClient({ product }: Props) {
  const router = useRouter()
  const [adjType, setAdjType] = useState<'increase' | 'decrease'>('increase')
  const [formError, setFormError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)

    const adjustment_date = fd.get('adjustment_date') as string
    const qtyInput = fd.get('quantity') as string
    const reason = (fd.get('reason') as string).trim()

    if (!adjustment_date) { setFormError('Adjustment date is required.'); return }
    if (!qtyInput) { setFormError('Quantity is required.'); return }
    const qty = parseFloat(qtyInput)
    if (isNaN(qty) || qty <= 0) { setFormError('Quantity must be greater than 0.'); return }
    if (!reason) { setFormError('Reason is required.'); return }

    const quantity_change = adjType === 'increase' ? qty : -qty

    setFormError(null)

    startTransition(async () => {
      const result = await createStockAdjustment({
        adjustment_date,
        product_id: product.id,
        quantity_change,
        reason,
      })

      if (result.error) {
        setFormError(result.error)
      } else {
        router.push('/products')
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-md space-y-6">
      <div>
        <button
          type="button"
          onClick={() => router.back()}
          className="text-sm text-gray-500 hover:text-gray-950 mb-1 flex items-center gap-1"
        >
          ← Back to Products
        </button>
        <h1 className="text-2xl font-semibold text-gray-900">Adjust Stock</h1>
        <p className="text-sm text-gray-500 mt-1">
          Adjusting inventory for <span className="font-semibold text-gray-800">{product.name}</span> ({product.unit})
        </p>
      </div>

      <section className="rounded-lg border border-gray-200 bg-white p-5 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Current Stock Level</label>
          <div className="text-lg font-bold text-gray-900 tabular-nums">
            {Number(product.current_stock).toLocaleString()} {product.unit}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Adjustment Date *</label>
          <input
            type="date"
            name="adjustment_date"
            defaultValue={new Date().toISOString().slice(0, 10)}
            className={INPUT}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Adjustment Action *</label>
          <div className="flex rounded border border-gray-300 overflow-hidden text-sm font-medium">
            <button
              type="button"
              onClick={() => setAdjType('increase')}
              className={`flex-1 py-2 transition-colors ${adjType === 'increase' ? 'bg-gray-900 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
            >
              Increase (+)
            </button>
            <button
              type="button"
              onClick={() => setAdjType('decrease')}
              className={`flex-1 py-2 border-l border-gray-300 transition-colors ${adjType === 'decrease' ? 'bg-gray-900 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
            >
              Decrease (-)
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Quantity *</label>
          <input
            type="number"
            name="quantity"
            min="0.01"
            step="0.01"
            required
            className={INPUT}
            placeholder={`Enter quantity in ${product.unit}`}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
          <input
            type="text"
            name="reason"
            required
            className={INPUT}
            placeholder="e.g. Annual physical count difference / Damaged stock"
          />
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
          {isPending ? 'Saving…' : 'Save Adjustment'}
        </button>
      </div>
    </form>
  )
}
