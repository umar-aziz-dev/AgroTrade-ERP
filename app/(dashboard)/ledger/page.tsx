import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

type PartyRow = {
  id: string
  name: string
  type: 'supplier' | 'customer' | 'both'
  is_active: boolean
  current_balance: number
}

type CompanyRow = {
  id: string
  name: string
  is_active: boolean
  current_balance: number
}

function balanceCell(balance: number) {
  if (balance > 0)
    return (
      <span className="font-medium text-green-700">
        Rs. {balance.toLocaleString()} <span className="text-xs">Dr</span>
      </span>
    )
  if (balance < 0)
    return (
      <span className="font-medium text-red-600">
        Rs. {Math.abs(balance).toLocaleString()} <span className="text-xs">Cr</span>
      </span>
    )
  return <span className="text-gray-400">Settled</span>
}

const TYPE_LABELS: Record<string, string> = {
  supplier: 'Supplier',
  customer: 'Customer',
  both: 'Both',
}

export default async function LedgerOverviewPage() {
  const supabase = await createClient()

  const [partiesRes, partBalRes, companiesRes, compBalRes] = await Promise.all([
    supabase.from('parties').select('id, name, type, is_active').order('name'),
    supabase.from('party_current_balances').select('party_id, current_balance'),
    supabase.from('companies').select('id, name, is_active').order('name'),
    supabase.from('company_current_balances').select('company_id, current_balance'),
  ])

  if (partiesRes.error)   throw partiesRes.error
  if (partBalRes.error)   throw partBalRes.error
  if (companiesRes.error) throw companiesRes.error
  if (compBalRes.error)   throw compBalRes.error

  const partyBalMap: Record<string, number> = {}
  for (const b of partBalRes.data ?? []) partyBalMap[b.party_id] = Number(b.current_balance)

  const compBalMap: Record<string, number> = {}
  for (const b of compBalRes.data ?? []) compBalMap[b.company_id] = Number(b.current_balance)

  const parties: PartyRow[] = (partiesRes.data ?? []).map((p) => ({
    ...p,
    current_balance: partyBalMap[p.id] ?? 0,
  }))

  const companies: CompanyRow[] = (companiesRes.data ?? []).map((c) => ({
    ...c,
    current_balance: compBalMap[c.id] ?? 0,
  }))

  // Summary figures (parties + companies combined)
  const allBalances = [
    ...parties.map((p) => p.current_balance),
    ...companies.map((c) => c.current_balance),
  ]
  const totalReceivable = allBalances.filter((b) => b > 0).reduce((s, b) => s + b, 0)
  const totalPayable    = allBalances.filter((b) => b < 0).reduce((s, b) => s + Math.abs(b), 0)
  const netPosition     = totalReceivable - totalPayable

  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-900 mb-6">Ledger Overview</h1>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="rounded-lg border border-gray-200 bg-white px-5 py-4">
          <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Total Receivable</p>
          <p className="text-xl font-bold text-green-700">Rs. {totalReceivable.toLocaleString()}</p>
          <p className="text-xs text-gray-400 mt-0.5">Dr — others owe you</p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white px-5 py-4">
          <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Total Payable</p>
          <p className="text-xl font-bold text-red-600">Rs. {totalPayable.toLocaleString()}</p>
          <p className="text-xs text-gray-400 mt-0.5">Cr — you owe others</p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white px-5 py-4">
          <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Net Position</p>
          <p className={`text-xl font-bold ${netPosition >= 0 ? 'text-green-700' : 'text-red-600'}`}>
            Rs. {Math.abs(netPosition).toLocaleString()}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">
            {netPosition > 0 ? 'Net receivable' : netPosition < 0 ? 'Net payable' : 'Balanced'}
          </p>
        </div>
      </div>

      {/* Parties ledger table */}
      <h2 className="text-lg font-semibold text-gray-800 mb-3">Parties</h2>
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white mb-8">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Name</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Type</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Current Balance</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {parties.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">No parties yet.</td>
              </tr>
            )}
            {parties.map((p) => (
              <tr key={p.id} className={p.is_active ? 'hover:bg-gray-50' : 'bg-gray-50'}>
                <td className="px-4 py-3 font-medium text-gray-900">{p.name}</td>
                <td className="px-4 py-3 text-gray-500">{TYPE_LABELS[p.type]}</td>
                <td className="px-4 py-3">
                  {p.is_active
                    ? <span className="inline-block rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">Active</span>
                    : <span className="inline-block rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-500">Inactive</span>}
                </td>
                <td className="px-4 py-3 text-right">{balanceCell(p.current_balance)}</td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/parties/${p.id}/ledger`} className="text-sm text-blue-600 hover:underline">
                    View Ledger
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Companies ledger table */}
      <h2 className="text-lg font-semibold text-gray-800 mb-3">Companies</h2>
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Name</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Current Balance</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {companies.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-gray-400">No companies yet.</td>
              </tr>
            )}
            {companies.map((c) => (
              <tr key={c.id} className={c.is_active ? 'hover:bg-gray-50' : 'bg-gray-50'}>
                <td className="px-4 py-3 font-medium text-gray-900">{c.name}</td>
                <td className="px-4 py-3">
                  {c.is_active
                    ? <span className="inline-block rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">Active</span>
                    : <span className="inline-block rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-500">Inactive</span>}
                </td>
                <td className="px-4 py-3 text-right">{balanceCell(c.current_balance)}</td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/companies/${c.id}/ledger`} className="text-sm text-blue-600 hover:underline">
                    View Ledger
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
