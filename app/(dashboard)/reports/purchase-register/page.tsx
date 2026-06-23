import { createClient } from '@/lib/supabase/server'
import { Suspense } from 'react'
import DateRangeFilter from '@/components/DateRangeFilter'
import PurchaseRegisterClient from './PurchaseRegisterClient'

function firstOfMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}
function todayStr() { return new Date().toISOString().slice(0, 10) }

export default async function PurchaseRegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const params     = await searchParams
  const from       = params.from          ?? firstOfMonth()
  const to         = params.to            ?? todayStr()
  const inclVoided = params.voided === '1'

  const supabase = await createClient()
  let query = supabase
    .from('purchases')
    .select(`
      id, purchase_date, bill_reference, total_amount, payment_type,
      amount_paid, is_voided, void_reason,
      parties!supplier_party_id(name),
      companies(name)
    `)
    .gte('purchase_date', from)
    .lte('purchase_date', to)
    .order('purchase_date')

  if (!inclVoided) query = query.eq('is_voided', false)

  const { data, error } = await query
  if (error) throw error

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-4 justify-between">
        <div>
          <a href="/reports" className="text-sm text-gray-500 hover:text-gray-700">← Reports</a>
          <h1 className="mt-1 text-2xl font-semibold text-gray-900">Purchase Register</h1>
        </div>
      </div>
      <div className="mb-4">
        <Suspense><DateRangeFilter from={from} to={to} /></Suspense>
      </div>
      <PurchaseRegisterClient
        rows={(data ?? []) as unknown as Parameters<typeof PurchaseRegisterClient>[0]['rows']}
        from={from}
        to={to}
        inclVoided={inclVoided}
      />
    </div>
  )
}
