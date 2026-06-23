import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import DashboardClient from './DashboardClient'

function firstOfMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}
function todayStr() {
  return new Date().toISOString().slice(0, 10)
}

export type MonthlyPoint = { month_label: string; total_sales: number; total_purchases: number }
export type TopProduct   = { product_id: string; product_name: string; total_qty: number; total_revenue: number }
export type PartyBalance = { id: string; name: string; balance: number }
export type DailyCash    = { entry_date: string; cash_in: number; cash_out: number; running: number }

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>
}) {
  const params = await searchParams
  const from = params.from ?? firstOfMonth()
  const to   = params.to   ?? todayStr()

  const supabase = await createClient()

  const [
    settingsRes,
    cashRes,
    bankRes,
    partyBalRes,
    salesPeriodRes,
    purchasesPeriodRes,
    topProductsRes,
    monthlyRes,
    partiesRes,
    lowStockRes,
  ] = await Promise.all([
    supabase.from('settings').select('key, value'),
    supabase.from('cash_register').select('entry_date, cash_in, cash_out').order('entry_date'),
    supabase.from('bank_accounts').select('current_balance').eq('is_active', true),
    supabase.from('party_current_balances').select('party_id, party_name, current_balance'),
    // Period sales total
    supabase
      .from('sales')
      .select('total_amount')
      .eq('is_voided', false)
      .gte('sale_date', from)
      .lte('sale_date', to),
    // Period purchases total
    supabase
      .from('purchases')
      .select('total_amount')
      .eq('is_voided', false)
      .gte('purchase_date', from)
      .lte('purchase_date', to),
    // Top 5 products in period
    supabase.rpc('get_top_products_by_sales', { from_date: from, to_date: to, limit_n: 5 }),
    // Monthly chart data (12 months)
    supabase.rpc('get_monthly_totals', { months_back: 12 }),
    // All active parties for receivable/payable table
    supabase.from('party_current_balances').select('party_id, party_name, current_balance').order('party_name'),
    // Low stock products
    supabase
      .from('products')
      .select('id, name, unit, current_stock, minimum_stock_level')
      .eq('is_active', true)
      .not('minimum_stock_level', 'is', null),
  ])

  // Cash balance
  const cashOpeningBalance = Number(
    settingsRes.data?.find((s) => s.key === 'cash_opening_balance')?.value ?? 0
  )
  const cashRows = cashRes.data ?? []
  const totalCashIn  = cashRows.reduce((s, r) => s + Number(r.cash_in),  0)
  const totalCashOut = cashRows.reduce((s, r) => s + Number(r.cash_out), 0)
  const cashBalance  = cashOpeningBalance + totalCashIn - totalCashOut

  // Bank balance
  const bankBalance = (bankRes.data ?? []).reduce((s, r) => s + Number(r.current_balance), 0)

  // Receivable / Payable
  const allBalances = (partyBalRes.data ?? []).map((r) => Number(r.current_balance))
  const totalReceivable = allBalances.filter((b) => b > 0).reduce((s, b) => s + b, 0)
  const totalPayable    = allBalances.filter((b) => b < 0).reduce((s, b) => s + Math.abs(b), 0)

  // Period KPIs
  const periodSales     = (salesPeriodRes.data     ?? []).reduce((s, r) => s + Number(r.total_amount), 0)
  const periodPurchases = (purchasesPeriodRes.data ?? []).reduce((s, r) => s + Number(r.total_amount), 0)
  const grossProfit     = periodSales - periodPurchases

  // Monthly chart
  const monthlyTotals: MonthlyPoint[] = (monthlyRes.data ?? []).map((r: MonthlyPoint) => ({
    month_label:     r.month_label,
    total_sales:     Number(r.total_sales),
    total_purchases: Number(r.total_purchases),
  }))

  // Top products
  const topProducts: TopProduct[] = (topProductsRes.data ?? []).map((r: TopProduct) => ({
    product_id:   r.product_id,
    product_name: r.product_name,
    total_qty:    Number(r.total_qty),
    total_revenue: Number(r.total_revenue),
  }))

  // Daily cash flow (for chart)
  const flowMap: Record<string, { cash_in: number; cash_out: number }> = {}
  for (const row of cashRows) {
    if (!flowMap[row.entry_date]) flowMap[row.entry_date] = { cash_in: 0, cash_out: 0 }
    flowMap[row.entry_date].cash_in  += Number(row.cash_in)
    flowMap[row.entry_date].cash_out += Number(row.cash_out)
  }
  let running = cashOpeningBalance
  const dailyCash: DailyCash[] = Object.entries(flowMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([entry_date, { cash_in, cash_out }]) => {
      running += cash_in - cash_out
      return { entry_date, cash_in, cash_out, running }
    })

  // Top receivable (Dr) parties
  const partyRows = partiesRes.data ?? []
  const topReceivable: PartyBalance[] = partyRows
    .filter((r) => Number(r.current_balance) > 0)
    .sort((a, b) => Number(b.current_balance) - Number(a.current_balance))
    .slice(0, 5)
    .map((r) => ({ id: r.party_id, name: r.party_name, balance: Number(r.current_balance) }))

  const topPayable: PartyBalance[] = partyRows
    .filter((r) => Number(r.current_balance) < 0)
    .sort((a, b) => Number(a.current_balance) - Number(b.current_balance))
    .slice(0, 5)
    .map((r) => ({ id: r.party_id, name: r.party_name, balance: Math.abs(Number(r.current_balance)) }))

  // Low stock alerts
  const lowStockProducts = (lowStockRes.data ?? []).filter(
    (p) => p.minimum_stock_level !== null && Number(p.current_stock) <= Number(p.minimum_stock_level)
  )

  return (
    <DashboardClient
      from={from}
      to={to}
      // Current-state KPIs
      cashBalance={cashBalance}
      bankBalance={bankBalance}
      totalReceivable={totalReceivable}
      totalPayable={totalPayable}
      // Period KPIs
      periodSales={periodSales}
      periodPurchases={periodPurchases}
      grossProfit={grossProfit}
      // Charts
      monthlyTotals={monthlyTotals}
      topProducts={topProducts}
      dailyCash={dailyCash}
      topReceivable={topReceivable}
      topPayable={topPayable}
      // Alerts
      lowStockProducts={lowStockProducts}
    />
  )
}
