'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createPayment, createCompanyPayment } from '@/app/actions/payments'
import type { Company, Party, BankAccount, PaymentDirection, PaymentMethod } from '@/lib/types'

type Props = {
  parties: Pick<Party, 'id' | 'name' | 'type'>[]
  bankAccounts: BankAccount[]
  companies: Pick<Company, 'id' | 'name'>[]
  defaultPartyId: string | null
  defaultCompanyId: string | null
}

const TYPE_LABELS: Record<string, string> = {
  supplier: 'Supplier',
  customer: 'Customer',
  both: 'Both',
}

export default function NewPaymentClient({
  parties, bankAccounts, companies, defaultPartyId, defaultCompanyId,
}: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  // Whether we're paying a party or a company
  const [recipientType, setRecipientType] = useState<'party' | 'company'>(
    defaultCompanyId ? 'company' : 'party'
  )

  const [partyId,    setPartyId]    = useState(defaultPartyId ?? '')
  const [companyId,  setCompanyId]  = useState(defaultCompanyId ?? '')
  const [date,       setDate]       = useState(new Date().toISOString().slice(0, 10))
  const [direction,  setDirection]  = useState<PaymentDirection>('in')
  const [amount,     setAmount]     = useState('')
  const [method,     setMethod]     = useState<PaymentMethod>('cash')
  const [bankId,     setBankId]     = useState('')
  const [notes,      setNotes]      = useState('')
  const [error,      setError]      = useState<string | null>(null)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const amt = parseFloat(amount)
    if (!date)            return setError('Date is required.')
    if (!amt || amt <= 0) return setError('Amount must be a positive number.')
    if (method === 'bank' && !bankId) return setError('Please select a bank account.')

    if (recipientType === 'party') {
      if (!partyId) return setError('Please select a party.')
      startTransition(async () => {
        const res = await createPayment({
          party_id: partyId, payment_date: date, direction,
          amount: amt, method, bank_account_id: method === 'bank' ? bankId : null,
          notes: notes.trim() || null,
        })
        if (res.error) { setError(res.error); return }
        router.push(`/parties/${partyId}/ledger`)
      })
    } else {
      if (!companyId) return setError('Please select a company.')
      startTransition(async () => {
        const res = await createCompanyPayment({
          company_id: companyId, payment_date: date, direction,
          amount: amt, method, bank_account_id: method === 'bank' ? bankId : null,
          notes: notes.trim() || null,
        })
        if (res.error) { setError(res.error); return }
        router.push(`/companies/${companyId}/ledger`)
      })
    }
  }

  const selectedParty   = parties.find((p) => p.id === partyId)
  const selectedCompany = companies.find((c) => c.id === companyId)
  const selectedName    = recipientType === 'party' ? selectedParty?.name : selectedCompany?.name

  return (
    <div className="max-w-lg">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Record Payment</h1>
        <p className="text-sm text-gray-500 mt-1">Record a payment to or from any party or company.</p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Recipient type toggle */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Recipient Type *</label>
            <div className="flex rounded border border-gray-300 overflow-hidden text-sm font-medium">
              {(['party', 'company'] as const).map((t, i) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => { setRecipientType(t); setPartyId(''); setCompanyId('') }}
                  className={`flex-1 py-2 capitalize transition-colors
                    ${i > 0 ? 'border-l border-gray-300' : ''}
                    ${recipientType === t ? 'bg-gray-900 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
                >
                  {t === 'party' ? 'Party (Supplier / Customer)' : 'Company'}
                </button>
              ))}
            </div>
          </div>

          {/* Party selector */}
          {recipientType === 'party' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Party *</label>
              <select
                value={partyId}
                onChange={(e) => setPartyId(e.target.value)}
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
              >
                <option value="">— Select party —</option>
                {parties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({TYPE_LABELS[p.type]})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Company selector */}
          {recipientType === 'company' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Company *</label>
              <select
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
              >
                <option value="">— Select company —</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Payment Date *</label>
            <input
              type="date" value={date} onChange={(e) => setDate(e.target.value)}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </div>

          {/* Direction */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Direction *</label>
            <div className="flex gap-3">
              {(['in', 'out'] as const).map((d) => (
                <button
                  key={d} type="button" onClick={() => setDirection(d)}
                  className={`flex-1 rounded border px-4 py-2.5 text-sm font-medium transition-colors ${
                    direction === d
                      ? d === 'in' ? 'border-green-600 bg-green-50 text-green-700' : 'border-red-500 bg-red-50 text-red-700'
                      : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {d === 'in' ? '↓ Payment In' : '↑ Payment Out'}
                  <span className="block text-xs font-normal mt-0.5 opacity-70">
                    {d === 'in' ? 'We received money' : 'We paid money'}
                  </span>
                </button>
              ))}
            </div>
            {selectedName && (
              <p className="mt-2 text-xs text-gray-500">
                {direction === 'in'
                  ? `${selectedName} is paying you — reduces their outstanding balance.`
                  : `You are paying ${selectedName} — reduces what you owe them.`}
              </p>
            )}
          </div>

          {/* Amount */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Amount *</label>
            <input
              type="number" step="0.01" min="0.01" value={amount}
              onChange={(e) => setAmount(e.target.value)} placeholder="0.00"
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </div>

          {/* Method */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method *</label>
            <div className="flex gap-3">
              {(['cash', 'bank'] as const).map((m) => (
                <button
                  key={m} type="button"
                  onClick={() => { setMethod(m); if (m === 'cash') setBankId('') }}
                  className={`flex-1 rounded border px-4 py-2 text-sm font-medium transition-colors ${
                    method === m ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {m === 'cash' ? 'Cash' : 'Bank Transfer'}
                </button>
              ))}
            </div>
          </div>

          {method === 'bank' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bank Account *</label>
              {bankAccounts.length === 0 ? (
                <p className="text-sm text-red-600">No active bank accounts found.</p>
              ) : (
                <select
                  value={bankId} onChange={(e) => setBankId(e.target.value)}
                  className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
                >
                  <option value="">— Select account —</option>
                  {bankAccounts.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.bank_name} — {b.account_title} (Rs. {Number(b.current_balance).toLocaleString()})
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
            <input
              type="text" value={notes} onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Against invoice #123, cheque no. 456"
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-3 pt-1">
            <button
              type="button" onClick={() => router.back()}
              className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit" disabled={isPending}
              className="flex-1 rounded bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50"
            >
              {isPending ? 'Saving…' : 'Record Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
