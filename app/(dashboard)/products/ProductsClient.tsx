'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import SlideOver from '@/components/SlideOver'
import ConfirmDialog from '@/components/ConfirmDialog'
import { exportToExcel } from '@/lib/utils/export-excel'
import {
  createProduct,
  updateProduct,
  deactivateProduct,
  reactivateProduct,
} from '@/app/actions/products'
import type { Company, Party, Product, ProductCategory, ProductPhase, SourceType } from '@/lib/types'

type Props = {
  products: (Product & { category_name: string | null; phase_name: string | null; company_name: string | null; dealer_name: string | null })[]
  companies: Company[]
  dealers: Party[]
  categories: ProductCategory[]
  phases: ProductPhase[]
}

const UNITS = ['Bag', 'Litre', 'Kg', 'Bottle', 'Drum', 'Piece', 'Box']

export default function ProductsClient({ products, companies, dealers, categories, phases }: Props) {
  const [panelOpen, setPanelOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [sourceType, setSourceType] = useState<SourceType>('company')
  const [customUnit, setCustomUnit] = useState(false)
  const [isCottonBased, setIsCottonBased] = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  // Search & filter
  const [search, setSearch] = useState('')
  const [filterSource, setFilterSource] = useState<SourceType | 'all'>('all')
  const [filterCategory, setFilterCategory] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<'active' | 'inactive' | 'all'>('active')

  function openAdd() {
    setEditing(null); setSourceType('company'); setCustomUnit(false); setIsCottonBased(false)
    setFormError(null); setPanelOpen(true)
  }

  function openEdit(p: Product) {
    setEditing(p); setSourceType(p.source_type)
    setCustomUnit(!UNITS.includes(p.unit))
    setIsCottonBased(Boolean(p.is_cotton_based))
    setFormError(null); setPanelOpen(true)
  }

  function closePanel() { setPanelOpen(false); setEditing(null); setIsCottonBased(false); setFormError(null) }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)

    // Frontend validation
    const name = (fd.get('name') as string).trim()
    const categoryId = fd.get('category_id') as string
    const newCategory = ((fd.get('new_category') as string | null) ?? '').trim()
    const packsPerCtn = fd.get('packs_per_ctn') as string
    const unit = (fd.get('unit') as string).trim()
    const purchasePrice = fd.get('default_purchase_price') as string
    const salePrice = fd.get('default_sale_price') as string
    const company_id = fd.get('company_id') as string
    const dealer_party_id = fd.get('dealer_party_id') as string
    const isCottonBasedValue = fd.get('is_cotton_based') === 'true'

    if (!name) { setFormError('Product name is required.'); return }
    if (!categoryId && !newCategory) { setFormError('Select a category or add a new one.'); return }
    if (packsPerCtn === '' || isNaN(Number(packsPerCtn)) || Number(packsPerCtn) <= 0) {
      setFormError('Packs per CTN must be greater than 0.'); return
    }
    if (isCottonBasedValue && Number(packsPerCtn) <= 1) {
      setFormError('Cotton-based products must use more than one pack per carton.'); return
    }
    if (!isCottonBasedValue && Number(packsPerCtn) !== 1) {
      setFormError('Simple quantity products should use one pack per carton.'); return
    }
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
      const openingCtn = (fd.get('opening_ctn_qty') as string) || '0'
      const openingLoose = (fd.get('opening_loose_qty') as string) || '0'
      if (isNaN(Number(openingCtn)) || Number(openingCtn) < 0 || isNaN(Number(openingLoose)) || Number(openingLoose) < 0) {
        setFormError('Opening stock cannot be negative.'); return
      }
      if (!isCottonBasedValue && Number(openingCtn) > 0) {
        setFormError('Simple quantity products should use loose opening packs only.'); return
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
    if (filterCategory !== 'all' && p.category_id !== filterCategory) return false
    if (search) {
      const q = search.toLowerCase()
      const srcName = (p.source_type === 'company' ? p.company_name : p.dealer_name) ?? ''
      const haystack = [
        p.name,
        p.category_name,
        p.brand_name,
        p.generic_name,
        p.batch_number,
        p.pack_size,
        srcName,
      ].filter(Boolean).join(' ').toLowerCase()
      if (!haystack.includes(q)) return false
    }
    return true
  })

  function handleExportProducts() {
    const rows = [...products]
      .sort((a, b) =>
        `${a.category_name ?? 'Uncategorized'} ${a.name}`.localeCompare(`${b.category_name ?? 'Uncategorized'} ${b.name}`)
      )
      .map((p) => ({
        category: p.category_name ?? 'Uncategorized',
        batch_number: p.batch_number ?? '',
        brand_name: p.brand_name ?? '',
        generic_name: p.generic_name ?? '',
        name: p.name,
        pack_size: p.pack_size ?? '',
        pack_unit: p.pack_unit ?? '',
        packs_per_ctn: Number(p.packs_per_ctn ?? 1),
        unit: p.unit,
        rate: Number(p.default_sale_price),
        purchase_price: Number(p.default_purchase_price),
        current_stock: Number(p.current_stock),
        source: p.source_type === 'company' ? (p.company_name ?? '') : (p.dealer_name ?? ''),
        status: p.is_active ? 'Active' : 'Inactive',
      }))

    exportToExcel(
      'Products by Category',
      [
        { header: 'Category', dataKey: 'category' },
        { header: 'Batch Number', dataKey: 'batch_number' },
        { header: 'Brand Name', dataKey: 'brand_name' },
        { header: 'Generic Name', dataKey: 'generic_name' },
        { header: 'Product Name', dataKey: 'name' },
        { header: 'Pack Size', dataKey: 'pack_size' },
        { header: 'Pack Unit', dataKey: 'pack_unit' },
        { header: 'Packs / CTN', dataKey: 'packs_per_ctn', type: 'number' },
        { header: 'Unit', dataKey: 'unit' },
        { header: 'Price / Rate', dataKey: 'rate', type: 'number' },
        { header: 'Purchase Price', dataKey: 'purchase_price', type: 'number' },
        { header: 'Current Stock', dataKey: 'current_stock', type: 'number' },
        { header: 'Source', dataKey: 'source' },
        { header: 'Status', dataKey: 'status' },
      ],
      rows,
    )
  }

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold text-gray-900">Products</h1>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportProducts}
            className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Export Excel
          </button>
          <button onClick={openAdd} className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700">
            + Add Product
          </button>
        </div>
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
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
        >
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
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
        {(search || filterCategory !== 'all' || filterSource !== 'all' || filterStatus !== 'active') && (
          <button
            onClick={() => { setSearch(''); setFilterCategory('all'); setFilterSource('all'); setFilterStatus('active') }}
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
              <th className="px-4 py-3 text-left font-medium text-gray-600">Category</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Brand / Generic</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Batch</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Pack</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Source</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Rate</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Stock</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 && (
              <tr><td colSpan={10} className="px-4 py-8 text-center text-gray-400">
                {products.length === 0 ? 'No products yet.' : 'No products match your filters.'}
              </td></tr>
            )}
            {filtered.map((p) => (
              <tr key={p.id} className={p.is_active ? '' : 'bg-gray-50'}>
                <td className="px-4 py-3 font-medium text-gray-900">{p.name}</td>
                <td className="px-4 py-3 text-gray-600">{p.category_name ?? '—'}</td>
                <td className="px-4 py-3 text-gray-600">
                  <div>{p.brand_name ?? '—'}</div>
                  {p.generic_name && <div className="text-xs text-gray-400">{p.generic_name}</div>}
                </td>
                <td className="px-4 py-3 text-gray-600">{p.batch_number ?? '—'}</td>
                <td className="px-4 py-3 text-gray-600">
                  <div>{p.pack_size ? `${p.pack_size} ${p.pack_unit ?? ''}` : '—'}</div>
                  <div className="text-xs text-gray-400">
                    {Number(p.packs_per_ctn ?? 1) > 1 ? `CTN ${Number(p.packs_per_ctn).toLocaleString()}` : 'Single pack'}
                  </div>
                  <div className="text-xs text-gray-500">
                    {p.is_cotton_based ? 'Cotton-based' : 'Simple'}
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-600">
                  <span className="text-xs text-gray-400 mr-1">{p.source_type === 'company' ? 'Co.' : 'Sup.'}</span>
                  {p.source_type === 'company' ? p.company_name : p.dealer_name}
                </td>
                <td className="px-4 py-3 text-gray-700">{Number(p.default_sale_price).toLocaleString()}</td>
                <td className="px-4 py-3 text-gray-700">
                  {Number(p.current_stock).toLocaleString()} <span className="text-xs text-gray-400">{p.unit}</span>
                </td>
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
              <select
                name="category_id"
                defaultValue={editing?.category_id ?? ''}
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
              >
                <option value="">Select category…</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Or New Category</label>
              <input
                name="new_category"
                placeholder="e.g. Herbicide"
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Brand Name</label>
              <input
                name="brand_name"
                defaultValue={editing?.brand_name ?? ''}
                placeholder="Brand"
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Generic Name</label>
              <input
                name="generic_name"
                defaultValue={editing?.generic_name ?? ''}
                placeholder="Generic / formula"
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phase</label>
              <select
                name="phase_id"
                defaultValue={editing?.phase_id ?? ''}
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
              >
                <option value="">Select phase…</option>
                {phases.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Or New Phase</label>
              <input
                name="new_phase"
                placeholder="e.g. Vegetative"
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Batch Number</label>
              <input
                name="batch_number"
                defaultValue={editing?.batch_number ?? ''}
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Pack Size</label>
              <input
                name="pack_size"
                defaultValue={editing?.pack_size ?? ''}
                placeholder="e.g. 500 ml"
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Pack Unit</label>
              <input
                name="pack_unit"
                defaultValue={editing?.pack_unit ?? ''}
                placeholder="e.g. bottle, packet"
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Packs per CTN *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                name="packs_per_ctn"
                defaultValue={editing?.packs_per_ctn ?? 1}
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Product Type *</label>
            <div className="flex rounded border border-gray-300 overflow-hidden text-sm font-medium">
              <button
                type="button"
                onClick={() => setIsCottonBased(false)}
                className={`flex-1 py-2 transition-colors ${!isCottonBased ? 'bg-gray-900 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
              >
                Simple quantity
              </button>
              <button
                type="button"
                onClick={() => setIsCottonBased(true)}
                className={`flex-1 py-2 border-l border-gray-300 transition-colors ${isCottonBased ? 'bg-gray-900 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
              >
                Cotton / CTN based
              </button>
            </div>
            <input type="hidden" name="is_cotton_based" value={isCottonBased ? 'true' : 'false'} />
            <p className="mt-1 text-xs text-gray-400">
              {isCottonBased
                ? 'Cotton-based products use carton and loose packs in purchases and sales.'
                : 'Simple products use one pack per carton and no carton logic.'}
            </p>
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
              <label className="block text-sm font-medium text-gray-700 mb-1">Price / Rate *</label>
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
            <div className="grid gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Opening Cartons</label>
                <input
                  type="number" step="0.01" min="0"
                  name="opening_ctn_qty"
                  defaultValue="0"
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
                />
                <p className="mt-1 text-xs text-gray-400">Leave blank or zero for single-pack products.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Opening Loose Packs</label>
                <input
                  type="number" step="0.01" min="0"
                  name="opening_loose_qty"
                  defaultValue="0"
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
                />
              </div>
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
