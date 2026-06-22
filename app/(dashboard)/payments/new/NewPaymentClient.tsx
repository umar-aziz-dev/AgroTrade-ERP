'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createPayment } from '@/app/actions/payments'
import type { Party, BankAccount, PaymentDirection, PaymentMethod } from '@/lib/types'

type Props = {
  parties: Pick<Party, 'id' | 'name' | 'type'>[]
  bankAccounts: BankAccount[]
  defaultPartyId: string | null
}

const TYPE_LABELS: Record<string, string> = {
  supplier: 'Supplier',
  customer: 'Customer',
  both: 'Both',
}

export default function NewPaymentClient({ parties, bankAccounts, defaultPartyId }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const [partyId, setPartyId]       = useState(defaultPartyId ?? '')
  const [date, setDate]             = useState(new Date().toISOString().slice(0, 10))
  const [direction, setDirection]   = useState<PaymentDirection>('in')
  const [amount, setAmount]         = useState('')
  const [method, setMethod]         = useState<PaymentMethod>('cash')
  const [bankId, setBankId]         = useState('')
  const [notes, setNotes]           = useState('')
  const [error, setError]           = useState<string | null>(null)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!partyId)         return setError('Please select a party.')
    if (!date)            return setError('Date is required.')
    const amt = parseFloat(amount)
    if (!amt || amt <= 0) return setError('Amount must be a positive number.')
    if (method === 'bank' && !bankId) return setError('Please select a bank account.')

    startTransition(async () => {
      const res = await createPayment({
        party_id:        partyId,
        payment_date:    date,
        direction,
        amount:          amt,
        method,
        bank_account_id: method === 'bank' ? bankId : null,
        notes:           notes.trim() || null,
      })
      if (res.error) { setError(res.error); return }
      // Go back to the party's ledger so the user can verify the entry
      router.push(`/parties/${partyId}/ledger`)
    })
  }

  const selectedParty = parties.find((p) => p.id === partyId)

  return (
    <div className="max-w-lg">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Record Payment</h1>
        <p className="text-sm text-gray-500 mt-1">
          Standalone payment not tied to a specific purchase or sale.
        </p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Party */}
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

          {/* Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Payment Date *</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </div>

          {/* Direction */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Direction *</label>
            <div className="flex gap-3">
              {(['in', 'out'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDirection(d)}
                  className={`flex-1 rounded border px-4 py-2.5 text-sm font-medium transition-colors ${
                    direction === d
                      ? d === 'in'
                        ? 'border-green-600 bg-green-50 text-green-700'
                        : 'border-red-500 bg-red-50 text-red-700'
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
            {selectedParty && (
              <p className="mt-2 text-xs text-gray-500">
                {direction === 'in'
                  ? `${selectedParty.name} is paying you — reduces their outstanding balance.`
                  : `You are paying ${selectedParty.name} — reduces what you owe them.`}
              </p>
            )}
          </div>

          {/* Amount */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Amount *</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </div>

          {/* Method */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method *</label>
            <div className="flex gap-3">
              {(['cash', 'bank'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => { setMethod(m); if (m === 'cash') setBankId('') }}
                  className={`flex-1 rounded border px-4 py-2 text-sm font-medium transition-colors ${
                    method === m
                      ? 'border-gray-900 bg-gray-900 text-white'
                      : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {m === 'cash' ? 'Cash' : 'Bank Transfer'}
                </button>
              ))}
            </div>
          </div>

          {/* Bank account selector */}
          {method === 'bank' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bank Account *</label>
              {bankAccounts.length === 0 ? (
                <p className="text-sm text-red-600">No active bank accounts. Add one in Bank Accounts first.</p>
              ) : (
                <select
                  value={bankId}
                  onChange={(e) => setBankId(e.target.value)}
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
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Against old balance, cheque no. 12345"
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={() => router.back()}
              className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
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
