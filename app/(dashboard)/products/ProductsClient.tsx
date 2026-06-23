'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import SlideOver from '@/components/SlideOver'
import ConfirmDialog from '@/components/ConfirmDialog'
import {
  createProduct,
  updateProduct,
  deactivateProduct,
  reactivateProduct,
} from '@/app/actions/products'
import type { Company, Party, Product, SourceType } from '@/lib/types'

type Props = {
  products: (Product & { company_name: string | null; dealer_name: string | null })[]
  companies: Company[]
  dealers: Party[]
}

const UNITS = ['Bag', 'Litre', 'Kg', 'Bottle', 'Drum', 'Piece', 'Box']

export default function ProductsClient({ products, companies, dealers }: Props) {
  const [panelOpen, setPanelOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [sourceType, setSourceType] = useState<SourceType>('company')
  const [customUnit, setCustomUnit] = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  // Search & filter
  const [search, setSearch] = useState('')
  const [filterSource, setFilterSource] = useState<SourceType | 'all'>('all')
  const [filterStatus, setFilterStatus] = useState<'active' | 'inactive' | 'all'>('active')

  function openAdd() {
    setEditing(null); setSourceType('company'); setCustomUnit(false)
    setFormError(null); setPanelOpen(true)
  }

  function openEdit(p: Product) {
    setEditing(p); setSourceType(p.source_type)
    setCustomUnit(!UNITS.includes(p.unit))
    setFormError(null); setPanelOpen(true)
  }

  function closePanel() { setPanelOpen(false); setEditing(null); setFormError(null) }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)

    // Frontend validation
    const name = (fd.get('name') as string).trim()
    const unit = (fd.get('unit') as string).trim()
    const purchasePrice = fd.get('default_purchase_price') as string
    const salePrice = fd.get('default_sale_price') as string
    const company_id = fd.get('company_id') as string
    const dealer_party_id = fd.get('dealer_party_id') as string

    if (!name) { setFormError('Product name is required.'); return }
    if (!unit) { setFormError('Unit is required.'); return }
    if (purchasePrice === '' || isNaN(Number(purchasePrice)) || Number(purchasePrice) < 0) {
      setFormError('Purchase price must be 0 or greater.'); return
    }
    if (salePrice === '' || isNaN(Number(salePrice)) || Number(salePrice) < 0) {
      setFormError('Sale price must be 0 or greater.'); return
    }
    if (sourceType === 'company' && !company_id) { setFormError('Please select a company.'); return }
    if (sourceType === 'dealer' && !dealer_party_id) { setFormError('Please select a supplier.'); return }

    if (!editing) {
      const openingStock = fd.get('opening_stock') as string
      if (openingStock === '' || isNaN(Number(openingStock)) || Number(openingStock) < 0) {
        setFormError('Opening stock must be 0 or greater.'); return
      }
    }

    setFormError(null)

    startTransition(async () => {
      const action = editing ? updateProduct : createProduct
      const result = await action(undefined, fd)
      if (result?.error) setFormError(result.error)
      else closePanel()
    })
  }

  async function handleDeactivate(id: string) {
    const res = await deactivateProduct(id)
    setConfirmId(null)
    if (res.error) setActionError(res.error)
  }

  async function handleReactivate(id: string) {
    const res = await reactivateProduct(id)
    if (res.error) setActionError(res.error)
  }

  const confirmProduct = products.find((p) => p.id === confirmId)

  const filtered = products.filter((p) => {
    if (filterStatus === 'active'   && !p.is_active) return false
    if (filterStatus === 'inactive' &&  p.is_active) return false
    if (filterSource !== 'all' && p.source_type !== filterSource) return false
    if (search) {
      const q = search.toLowerCase()
      const srcName = (p.source_type === 'company' ? p.company_name : p.dealer_name) ?? ''
      if (!p.name.toLowerCase().includes(q) && !srcName.toLowerCase().includes(q)) return false
    }
    return true
  })

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold text-gray-900">Products</h1>
        <button onClick={openAdd} className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700">
          + Add Product
        </button>
      </div>

      {/* Search & filters */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          type="text"
          placeholder="Search name or source…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900 w-56"
        />
        <select
          value={filterSource}
          onChange={(e) => setFilterSource(e.target.value as SourceType | 'all')}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
        >
          <option value="all">All sources</option>
          <option value="company">Company</option>
          <option value="dealer">Dealer</option>
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as 'active' | 'inactive' | 'all')}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="all">All statuses</option>
        </select>
        {(search || filterSource !== 'all' || filterStatus !== 'active') && (
          <button
            onClick={() => { setSearch(''); setFilterSource('all'); setFilterStatus('active') }}
            className="text-sm text-gray-400 hover:text-gray-700"
          >
            Clear
          </button>
        )}
        <span className="ml-auto text-sm text-gray-400">{filtered.length} of {products.length}</span>
      </div>

      {actionError && (
        <div className="mb-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 flex items-start justify-between gap-4">
          <span>{actionError}</span>
          <button onClick={() => setActionError(null)} className="text-red-400 hover:text-red-600 shrink-0">×</button>
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Name</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Source</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Unit</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Purchase Price</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Sale Price</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Stock</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                {products.length === 0 ? 'No products yet.' : 'No products match your filters.'}
              </td></tr>
            )}
            {filtered.map((p) => (
              <tr key={p.id} className={p.is_active ? '' : 'bg-gray-50'}>
                <td className="px-4 py-3 font-medium text-gray-900">{p.name}</td>
                <td className="px-4 py-3 text-gray-600">
                  <span className="text-xs text-gray-400 mr-1">{p.source_type === 'company' ? 'Co.' : 'Sup.'}</span>
                  {p.source_type === 'company' ? p.company_name : p.dealer_name}
                </td>
                <td className="px-4 py-3 text-gray-600">{p.unit}</td>
                <td className="px-4 py-3 text-gray-700">{Number(p.default_purchase_price).toLocaleString()}</td>
                <td className="px-4 py-3 text-gray-700">{Number(p.default_sale_price).toLocaleString()}</td>
                <td className="px-4 py-3 text-gray-700">{Number(p.current_stock).toLocaleString()}</td>
                <td className="px-4 py-3">
                  {p.is_active
                    ? <span className="inline-block rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">Active</span>
                    : <span className="inline-block rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-500">Inactive</span>}
                </td>
                <td className="px-4 py-3 text-right space-x-3">
                  {p.is_active && (
                    <Link
                      href={`/products/${p.id}/adjust`}
                      className="text-sm text-amber-600 hover:underline"
                    >
                      Adjust Stock
                    </Link>
                  )}
                  <button onClick={() => openEdit(p)} className="text-sm text-blue-600 hover:underline">Edit</button>
                  {p.is_active
                    ? <button onClick={() => setConfirmId(p.id)} className="text-sm text-red-500 hover:underline">Deactivate</button>
                    : <button onClick={() => handleReactivate(p.id)} className="text-sm text-gray-500 hover:underline">Reactivate</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <SlideOver open={panelOpen} title={editing ? 'Edit Product' : 'Add Product'} onClose={closePanel}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {editing && <input type="hidden" name="id" value={editing.id} />}
          <input type="hidden" name="source_type" value={sourceType} />

          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Product Name *</label>
            <input
              name="name"
              defaultValue={editing?.name}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </div>

          {/* Source type toggle */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Source *</label>
            <div className="flex rounded border border-gray-300 overflow-hidden text-sm font-medium">
              <button
                type="button"
                onClick={() => setSourceType('company')}
                className={`flex-1 py-2 transition-colors ${sourceType === 'company' ? 'bg-gray-900 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
              >
                From a Company
              </button>
              <button
                type="button"
                onClick={() => setSourceType('dealer')}
                className={`flex-1 py-2 border-l border-gray-300 transition-colors ${sourceType === 'dealer' ? 'bg-gray-900 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
              >
                From a Supplier
              </button>
            </div>
          </div>

          {/* Conditional source dropdown */}
          {sourceType === 'company' ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Company *</label>
              <select
                name="company_id"
                defaultValue={editing?.company_id ?? ''}
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
              >
                <option value="">Select a company…</option>
                {companies.filter((c) => c.is_active).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Supplier *</label>
              <select
                name="dealer_party_id"
                defaultValue={editing?.dealer_party_id ?? ''}
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
              >
                <option value="">Select a supplier…</option>
                {dealers.filter((d) => d.is_active).map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Unit */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Unit *</label>
            {customUnit ? (
              <div className="flex gap-2">
                <input
                  name="unit"
                  defaultValue={editing?.unit ?? ''}
                  placeholder="Enter unit…"
                  className="flex-1 rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
                />
                <button type="button" onClick={() => setCustomUnit(false)} className="text-sm text-gray-500 hover:text-gray-700">← Pick</button>
              </div>
            ) : (
              <div className="flex gap-2">
                <select
                  name="unit"
                  defaultValue={editing && UNITS.includes(editing.unit) ? editing.unit : ''}
                  className="flex-1 rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
                >
                  <option value="">Select…</option>
                  {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
                <button type="button" onClick={() => setCustomUnit(true)} className="text-sm text-gray-500 hover:text-gray-700 whitespace-nowrap">Custom</button>
              </div>
            )}
          </div>

          {/* Prices */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Purchase Price *</label>
              <input
                type="number" step="0.01" min="0"
                name="default_purchase_price"
                defaultValue={editing?.default_purchase_price ?? ''}
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sale Price *</label>
              <input
                type="number" step="0.01" min="0"
                name="default_sale_price"
                defaultValue={editing?.default_sale_price ?? ''}
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
            </div>
          </div>

          {/* Opening stock (create) / read-only stock (edit) */}
          {editing ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Current Stock</label>
              <input
                type="text"
                value={Number(editing.current_stock).toLocaleString()}
                readOnly
                className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500 cursor-not-allowed"
              />
              <p className="mt-1 text-xs text-gray-400">Updated through purchases, sales, and adjustments only.</p>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Opening Stock *</label>
              <input
                type="number" step="0.01" min="0"
                name="opening_stock"
                defaultValue="0"
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
            </div>
          )}

          {formError && <p className="text-sm text-red-600">{formError}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={closePanel} className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={isPending} className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50">
              {isPending ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </SlideOver>

      <ConfirmDialog
        open={!!confirmId}
        title="Deactivate product?"
        message={`"${confirmProduct?.name}" will be marked inactive. You can reactivate it later.`}
        confirmLabel="Deactivate"
        onConfirm={() => confirmId && handleDeactivate(confirmId)}
        onCancel={() => setConfirmId(null)}
      />
    </>
  )
}
