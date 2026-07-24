'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import SlideOver from '@/components/SlideOver'
import ConfirmDialog from '@/components/ConfirmDialog'
import DeleteConfirmDialog from '@/components/DeleteConfirmDialog'
import {
  createParty,
  updateParty,
  deactivateParty,
  reactivateParty,
  deleteParty,
} from '@/app/actions/parties'
import type { Company, Party, PartyType } from '@/lib/types'

type PartyWithCompany = Party & { companies: { name: string } | null }

type Props = {
  parties: PartyWithCompany[]
  companies: Company[]
  balances: Record<string, number>
}

const TYPE_LABELS: Record<PartyType, string> = {
  supplier: 'Supplier',
  customer: 'Customer',
  both: 'Both',
}

function balanceLabel(balance: number) {
  if (balance > 0) return { text: `+${balance.toLocaleString()}`, sub: 'Dr (they owe you)', cls: 'text-green-700' }
  if (balance < 0) return { text: balance.toLocaleString(), sub: 'Cr (you owe them)', cls: 'text-red-600' }
  return { text: '0', sub: 'Settled', cls: 'text-gray-500' }
}

export default function PartiesClient({ parties, companies, balances }: Props) {
  const [panelOpen, setPanelOpen] = useState(false)
  const [editing, setEditing] = useState<PartyWithCompany | null>(null)
  const [partyType, setPartyType] = useState<PartyType>('supplier')
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deletePending, setDeletePending] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  // Search & filter state
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState<PartyType | 'all'>('all')
  const [filterStatus, setFilterStatus] = useState<'active' | 'inactive' | 'all'>('active')

  function openAdd() { setEditing(null); setPartyType('supplier'); setFormError(null); setPanelOpen(true) }
  function openEdit(p: PartyWithCompany) { setEditing(p); setPartyType(p.type); setFormError(null); setPanelOpen(true) }
  function closePanel() { setPanelOpen(false); setEditing(null); setFormError(null) }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)

    // Frontend validation
    const name = (fd.get('name') as string).trim()
    const type = fd.get('type') as string
    const balanceRaw = fd.get('opening_balance') as string
    const balanceDate = fd.get('opening_balance_date') as string

    if (!name) { setFormError('Name is required.'); return }
    if (!['supplier', 'customer', 'both'].includes(type)) { setFormError('Type is required.'); return }
    if (balanceRaw !== '' && isNaN(parseFloat(balanceRaw))) { setFormError('Opening balance must be a number.'); return }
    if (!balanceDate) { setFormError('Opening balance date is required.'); return }
    setFormError(null)

    startTransition(async () => {
      const action = editing ? updateParty : createParty
      const result = await action(undefined, fd)
      if (result?.error) setFormError(result.error)
      else closePanel()
    })
  }

  async function handleDeactivate(id: string) {
    const res = await deactivateParty(id)
    setConfirmId(null)
    if (res.error) setActionError(res.error)
  }

  async function handleReactivate(id: string) {
    const res = await reactivateParty(id)
    if (res.error) setActionError(res.error)
  }

  async function handleDelete(id: string) {
    setDeletePending(true)
    const res = await deleteParty(id)
    setDeletePending(false)
    setDeleteId(null)
    if (res.error) setActionError(res.error)
  }

  const confirmParty = parties.find((p) => p.id === confirmId)
  const partyToDelete = parties.find((p) => p.id === deleteId)

  const filtered = parties.filter((p) => {
    if (filterStatus === 'active'   && !p.is_active) return false
    if (filterStatus === 'inactive' &&  p.is_active) return false
    if (filterType !== 'all' && p.type !== filterType) return false
    if (search) {
      const q = search.toLowerCase()
      if (!p.name.toLowerCase().includes(q) && !(p.phone ?? '').toLowerCase().includes(q)) return false
    }
    return true
  })

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold text-gray-900">Parties</h1>
        <button onClick={openAdd} className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700">
          + Add Party
        </button>
      </div>

      {/* Search & filters */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          type="text"
          placeholder="Search name or phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900 w-56"
        />
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value as PartyType | 'all')}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
        >
          <option value="all">All types</option>
          <option value="supplier">Supplier</option>
          <option value="customer">Customer</option>
          <option value="both">Both</option>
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
        {(search || filterType !== 'all' || filterStatus !== 'active') && (
          <button
            onClick={() => { setSearch(''); setFilterType('all'); setFilterStatus('active') }}
            className="text-sm text-gray-400 hover:text-gray-700"
          >
            Clear
          </button>
        )}
        <span className="ml-auto text-sm text-gray-400">{filtered.length} of {parties.length}</span>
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
              <th className="px-4 py-3 text-left font-medium text-gray-600">Type</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Company</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Phone</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Current Balance</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                {parties.length === 0 ? 'No parties yet.' : 'No parties match your filters.'}
              </td></tr>
            )}
            {filtered.map((p) => {
              const bal = balanceLabel(balances[p.id] ?? Number(p.opening_balance))
              return (
                <tr key={p.id} className={p.is_active ? '' : 'bg-gray-50'}>
                  <td className="px-4 py-3 font-medium text-gray-900">{p.name}</td>
                  <td className="px-4 py-3 text-gray-600">{TYPE_LABELS[p.type]}</td>
                  <td className="px-4 py-3 text-gray-500 text-sm">
                    {(p.type === 'supplier' || p.type === 'both') ? (p.companies?.name ?? '—') : ''}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{p.phone ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`font-medium ${bal.cls}`}>{bal.text}</span>
                    <span className="ml-1 text-xs text-gray-400">{bal.sub}</span>
                  </td>
                  <td className="px-4 py-3">
                    {p.is_active
                      ? <span className="inline-block rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">Active</span>
                      : <span className="inline-block rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-500">Inactive</span>}
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <Link href={`/parties/${p.id}/ledger`} className="text-sm text-gray-600 hover:underline">Ledger</Link>
                    <button onClick={() => openEdit(p)} className="text-sm text-blue-600 hover:underline">Edit</button>
                    {p.is_active
                      ? <button onClick={() => setConfirmId(p.id)} className="text-sm text-red-500 hover:underline">Deactivate</button>
                      : <button onClick={() => handleReactivate(p.id)} className="text-sm text-gray-500 hover:underline">Reactivate</button>}
                    <button onClick={() => setDeleteId(p.id)} className="text-sm text-red-700 hover:underline">Delete</button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <SlideOver open={panelOpen} title={editing ? 'Edit Party' : 'Add Party'} onClose={closePanel}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {editing && <input type="hidden" name="id" value={editing.id} />}

          <Field label="Name *" name="name" defaultValue={editing?.name} />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
            <select
              name="type"
              value={partyType}
              onChange={(e) => setPartyType(e.target.value as PartyType)}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
            >
              <option value="supplier">Supplier</option>
              <option value="customer">Customer</option>
              <option value="both">Both</option>
            </select>
          </div>

          {(partyType === 'supplier' || partyType === 'both') && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Company (optional)</label>
              <select
                name="company_id"
                defaultValue={editing?.company_id ?? ''}
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
              >
                <option value="">— None —</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}

          <Field label="Phone" name="phone" defaultValue={editing?.phone ?? ''} />
          <Field label="Address" name="address" defaultValue={editing?.address ?? ''} />
          <Field label="NTN" name="ntn" defaultValue={editing?.ntn ?? ''} />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Opening Balance</label>
            <input
              type="number"
              step="0.01"
              name="opening_balance"
              defaultValue={editing?.opening_balance ?? 0}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
            <p className="mt-1 text-xs text-gray-500">Positive = they owe you (Dr) · Negative = you owe them (Cr)</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Opening Balance Date</label>
            <input
              type="date"
              name="opening_balance_date"
              defaultValue={editing?.opening_balance_date ?? new Date().toISOString().slice(0, 10)}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </div>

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
        title="Deactivate party?"
        message={`"${confirmParty?.name}" will be marked inactive. You can reactivate it later.`}
        confirmLabel="Deactivate"
        onConfirm={() => confirmId && handleDeactivate(confirmId)}
        onCancel={() => setConfirmId(null)}
      />

      <DeleteConfirmDialog
        open={!!deleteId}
        title="Delete party permanently?"
        message={`This permanently deletes "${partyToDelete?.name}" and every sale, purchase, return, payment, and ledger entry tied to them. Stock and bank balances are adjusted to remove their effect. This cannot be undone.`}
        confirmWord={partyToDelete?.name ?? ''}
        onConfirm={() => deleteId && handleDelete(deleteId)}
        onCancel={() => setDeleteId(null)}
        pending={deletePending}
      />
    </>
  )
}

function Field({ label, name, defaultValue = '' }: { label: string; name: string; defaultValue?: string }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input
        name={name}
        defaultValue={defaultValue}
        className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
      />
    </div>
  )
}
