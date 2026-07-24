'use client'

import { useState, useTransition } from 'react'
import SlideOver from '@/components/SlideOver'
import ConfirmDialog from '@/components/ConfirmDialog'
import DeleteConfirmDialog from '@/components/DeleteConfirmDialog'
import {
  createBankAccount,
  updateBankAccount,
  deactivateBankAccount,
  reactivateBankAccount,
  deleteBankAccount,
} from '@/app/actions/bank-accounts'
import type { BankAccount } from '@/lib/types'

type Props = { accounts: BankAccount[] }

export default function BankAccountsClient({ accounts }: Props) {
  const [panelOpen, setPanelOpen]   = useState(false)
  const [editing, setEditing]       = useState<BankAccount | null>(null)
  const [confirmId, setConfirmId]   = useState<string | null>(null)
  const [deleteId, setDeleteId]     = useState<string | null>(null)
  const [deletePending, setDeletePending] = useState(false)
  const [formError, setFormError]   = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function openAdd()              { setEditing(null); setFormError(null); setPanelOpen(true) }
  function openEdit(a: BankAccount) { setEditing(a);   setFormError(null); setPanelOpen(true) }
  function closePanel()           { setPanelOpen(false); setEditing(null); setFormError(null) }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setFormError(null)
    startTransition(async () => {
      const action = editing ? updateBankAccount : createBankAccount
      const result = await action(undefined, fd)
      if (result?.error) setFormError(result.error)
      else closePanel()
    })
  }

  async function handleDeactivate(id: string) {
    const res = await deactivateBankAccount(id)
    setConfirmId(null)
    if (res.error) setActionError(res.error)
  }

  async function handleReactivate(id: string) {
    const res = await reactivateBankAccount(id)
    if (res.error) setActionError(res.error)
  }

  async function handleDelete(id: string) {
    setDeletePending(true)
    const res = await deleteBankAccount(id)
    setDeletePending(false)
    setDeleteId(null)
    if (res.error) setActionError(res.error)
  }

  const totalActive = accounts
    .filter((a) => a.is_active)
    .reduce((s, a) => s + Number(a.current_balance), 0)

  const confirmAccount = accounts.find((a) => a.id === confirmId)
  const accountToDelete = accounts.find((a) => a.id === deleteId)

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Bank Accounts</h1>
          {accounts.some((a) => a.is_active) && (
            <p className="text-sm text-gray-500 mt-0.5">
              Total balance: <span className="font-medium text-gray-900">Rs. {totalActive.toLocaleString()}</span>
            </p>
          )}
        </div>
        <button
          onClick={openAdd}
          className="rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
        >
          + Add Account
        </button>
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
              <th className="px-4 py-3 text-left font-medium text-gray-600">Bank</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Account Title</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Opening Balance</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Current Balance</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {accounts.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400">No bank accounts yet.</td>
              </tr>
            )}
            {accounts.map((a) => (
              <tr key={a.id} className={a.is_active ? 'hover:bg-gray-50' : 'bg-gray-50'}>
                <td className="px-4 py-3 font-medium text-gray-900">{a.bank_name}</td>
                <td className="px-4 py-3 text-gray-600">{a.account_title}</td>
                <td className="px-4 py-3 text-right text-gray-500">Rs. {Number(a.opening_balance).toLocaleString()}</td>
                <td className="px-4 py-3 text-right font-medium text-gray-900">Rs. {Number(a.current_balance).toLocaleString()}</td>
                <td className="px-4 py-3">
                  {a.is_active
                    ? <span className="inline-block rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">Active</span>
                    : <span className="inline-block rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-500">Inactive</span>}
                </td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button onClick={() => openEdit(a)} className="text-sm text-blue-600 hover:underline">Edit</button>
                  {a.is_active
                    ? <button onClick={() => setConfirmId(a.id)} className="text-sm text-red-500 hover:underline">Deactivate</button>
                    : <button onClick={() => handleReactivate(a.id)} className="text-sm text-gray-500 hover:underline">Reactivate</button>}
                  <button onClick={() => setDeleteId(a.id)} className="text-sm text-red-700 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <SlideOver open={panelOpen} title={editing ? 'Edit Bank Account' : 'Add Bank Account'} onClose={closePanel}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {editing && <input type="hidden" name="id" value={editing.id} />}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bank Name *</label>
            <input
              name="bank_name"
              defaultValue={editing?.bank_name}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Account Title *</label>
            <input
              name="account_title"
              defaultValue={editing?.account_title}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </div>

          {/* Opening balance: editable only on create */}
          {editing ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Opening Balance</label>
              <p className="w-full rounded border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-500">
                Rs. {Number(editing.opening_balance).toLocaleString()} — set at creation, not editable
              </p>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Opening Balance</label>
              <input
                type="number"
                step="0.01"
                name="opening_balance"
                defaultValue={0}
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
              <p className="mt-1 text-xs text-gray-500">Balance on hand at the time of adding this account. Cannot be changed later.</p>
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
        title="Deactivate bank account?"
        message={`"${confirmAccount?.bank_name} — ${confirmAccount?.account_title}" will be marked inactive.`}
        confirmLabel="Deactivate"
        onConfirm={() => confirmId && handleDeactivate(confirmId)}
        onCancel={() => setConfirmId(null)}
      />

      <DeleteConfirmDialog
        open={!!deleteId}
        title="Delete bank account permanently?"
        message={`This permanently deletes "${accountToDelete?.bank_name} — ${accountToDelete?.account_title}" and any standalone payments recorded against it. Sales/purchases that used it are kept, just without a bank reference. This cannot be undone.`}
        confirmWord={accountToDelete?.account_title ?? ''}
        onConfirm={() => deleteId && handleDelete(deleteId)}
        onCancel={() => setDeleteId(null)}
        pending={deletePending}
      />
    </>
  )
}
