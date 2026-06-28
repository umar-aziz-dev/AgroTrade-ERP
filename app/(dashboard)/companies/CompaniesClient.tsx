'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import SlideOver from '@/components/SlideOver'
import ConfirmDialog from '@/components/ConfirmDialog'
import {
  createCompany,
  updateCompany,
  deactivateCompany,
  reactivateCompany,
} from '@/app/actions/companies'
import type { Company } from '@/lib/types'

type Props = { companies: Company[]; balances: Record<string, number> }

function balanceLabel(balance: number) {
  if (balance > 0) return { text: `Rs. ${balance.toLocaleString()}`, sub: 'Dr', cls: 'text-green-700' }
  if (balance < 0) return { text: `Rs. ${Math.abs(balance).toLocaleString()}`, sub: 'Cr', cls: 'text-red-600' }
  return { text: '—', sub: '', cls: 'text-gray-400' }
}

export default function CompaniesClient({ companies, balances }: Props) {
  const [panelOpen, setPanelOpen] = useState(false)
  const [editing, setEditing] = useState<Company | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  // Search & filter
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState<'active' | 'inactive' | 'all'>('active')

  function openAdd() { setEditing(null); setFormError(null); setPanelOpen(true) }
  function openEdit(c: Company) { setEditing(c); setFormError(null); setPanelOpen(true) }
  function closePanel() { setPanelOpen(false); setEditing(null); setFormError(null) }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)

    // Frontend validation
    const name = (fd.get('name') as string).trim()
    if (!name) { setFormError('Company name is required.'); return }
    setFormError(null)

    startTransition(async () => {
      const action = editing ? updateCompany : createCompany
      const result = await action(undefined, fd)
      if (result?.error) setFormError(result.error)
      else closePanel()
    })
  }

  async function handleDeactivate(id: string) {
    const res = await deactivateCompany(id)
    setConfirmId(null)
    if (res.error) setActionError(res.error)
  }

  async function handleReactivate(id: string) {
    const res = await reactivateCompany(id)
    if (res.error) setActionError(res.error)
  }

  const confirmCompany = companies.find((c) => c.id === confirmId)

  const filtered = companies.filter((c) => {
    if (filterStatus === 'active'   && !c.is_active) return false
    if (filterStatus === 'inactive' &&  c.is_active) return false
    if (search) {
      const q = search.toLowerCase()
      if (
        !c.name.toLowerCase().includes(q) &&
        !(c.contact_person ?? '').toLowerCase().includes(q) &&
        !(c.phone ?? '').toLowerCase().includes(q)
      ) return false
    }
    return true
  })

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold text-gray-900">Companies</h1>
        <button
          onClick={openAdd}
          className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
        >
          + Add Company
        </button>
      </div>

      {/* Search & filters */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          type="text"
          placeholder="Search name, contact or phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900 w-64"
        />
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as 'active' | 'inactive' | 'all')}
          className="rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="all">All statuses</option>
        </select>
        {(search || filterStatus !== 'active') && (
          <button
            onClick={() => { setSearch(''); setFilterStatus('active') }}
            className="text-sm text-gray-400 hover:text-gray-700"
          >
            Clear
          </button>
        )}
        <span className="ml-auto text-sm text-gray-400">{filtered.length} of {companies.length}</span>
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
              <th className="px-4 py-3 text-left font-medium text-gray-600">Contact</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Phone</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Balance</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                  {companies.length === 0 ? 'No companies yet.' : 'No companies match your filters.'}
                </td>
              </tr>
            )}
            {filtered.map((c) => {
              const bal = balanceLabel(balances[c.id] ?? 0)
              return (
                <tr key={c.id} className={c.is_active ? '' : 'bg-gray-50'}>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    <Link href={`/companies/${c.id}/ledger`} className="hover:underline text-gray-900">
                      {c.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{c.contact_person ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{c.phone ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`font-medium ${bal.cls}`}>{bal.text}</span>
                    {bal.sub && <span className="ml-1 text-xs text-gray-400">{bal.sub}</span>}
                  </td>
                  <td className="px-4 py-3">
                    {c.is_active
                      ? <span className="inline-block rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">Active</span>
                      : <span className="inline-block rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-500">Inactive</span>}
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <Link href={`/companies/${c.id}/ledger`} className="text-sm text-gray-600 hover:underline">Ledger</Link>
                    <button onClick={() => openEdit(c)} className="text-sm text-blue-600 hover:underline">Edit</button>
                    {c.is_active
                      ? <button onClick={() => setConfirmId(c.id)} className="text-sm text-red-500 hover:underline">Deactivate</button>
                      : <button onClick={() => handleReactivate(c.id)} className="text-sm text-gray-500 hover:underline">Reactivate</button>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <SlideOver open={panelOpen} title={editing ? 'Edit Company' : 'Add Company'} onClose={closePanel}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {editing && <input type="hidden" name="id" value={editing.id} />}

          <Field label="Company Name *" name="name" defaultValue={editing?.name} />
          <Field label="Contact Person" name="contact_person" defaultValue={editing?.contact_person ?? ''} />
          <Field label="Phone" name="phone" defaultValue={editing?.phone ?? ''} />
          <Field label="Address" name="address" defaultValue={editing?.address ?? ''} />
          <Field label="Notes" name="notes" defaultValue={editing?.notes ?? ''} textarea />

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
        title="Deactivate company?"
        message={`"${confirmCompany?.name}" will be marked inactive. You can reactivate it later.`}
        confirmLabel="Deactivate"
        onConfirm={() => confirmId && handleDeactivate(confirmId)}
        onCancel={() => setConfirmId(null)}
      />
    </>
  )
}

function Field({ label, name, defaultValue = '', textarea = false }: {
  label: string; name: string; defaultValue?: string; textarea?: boolean
}) {
  const cls = 'w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900'
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      {textarea
        ? <textarea name={name} defaultValue={defaultValue} rows={3} className={cls} />
        : <input name={name} defaultValue={defaultValue} className={cls} />}
    </div>
  )
}
