'use client'

import { Suspense } from 'react'
import Link from 'next/link'
import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import DateRangeFilter from '@/components/DateRangeFilter'
import type { MonthlyPoint, TopProduct, PartyBalance, DailyCash } from './page'

type LowStockProduct = {
  id: string
  name: string
  unit: string
  current_stock: number
  minimum_stock_level: number
}

type Props = {
  from: string
  to: string
  cashBalance: number
  bankBalance: number
  totalReceivable: number
  totalPayable: number
  periodSales: number
  periodPurchases: number
  grossProfit: number
  monthlyTotals: MonthlyPoint[]
  topProducts: TopProduct[]
  dailyCash: DailyCash[]
  topReceivable: PartyBalance[]
  topPayable: PartyBalance[]
  lowStockProducts: LowStockProduct[]
}

const fmt = (n: number | unknown) =>
  `Rs. ${Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
const fmtShort = (n: number) =>
  n >= 1_000_000 ? `Rs. ${(n / 1_000_000).toFixed(1)}M`
  : n >= 1_000   ? `Rs. ${(n / 1_000).toFixed(0)}K`
  : `Rs. ${n}`

type KPICardProps = { label: string; value: string; sub?: string; color?: string; href?: string }
function KPICard({ label, value, sub, color = 'text-gray-900', href }: KPICardProps) {
  const inner = (
    <div className="rounded-lg border border-gray-200 bg-white px-5 py-4 flex flex-col gap-1">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">{label}</p>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      {sub && <p className="text-xs text-gray-500">{sub}</p>}
    </div>
  )
  if (href) return <Link href={href} className="hover:shadow-sm transition-shadow">{inner}</Link>
  return inner
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500 mb-3">{children}</h2>
}

export default function DashboardClient({
  from, to,
  cashBalance, bankBalance, totalReceivable, totalPayable,
  periodSales, periodPurchases, grossProfit,
  monthlyTotals, topProducts, dailyCash, topReceivable, topPayable,
  lowStockProducts,
}: Props) {
  const netPosition = totalReceivable - totalPayable
  const profitColor = grossProfit >= 0 ? 'text-green-600' : 'text-red-500'

  return (
    <div className="space-y-8">
      {/* Header + Date filter */}
      <div>
        <h1 className="text-2xl font-semibold text-gray-900 mb-4">Dashboard</h1>
        <Suspense>
          <DateRangeFilter from={from} to={to} />
        </Suspense>
      </div>

      {/* Row 1: Current-state KPIs (never date-filtered) */}
      <div>
        <SectionTitle>Current Position</SectionTitle>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <KPICard label="Cash in Hand"       value={fmt(cashBalance)}       color="text-gray-900"  href="/cash-bank" />
          <KPICard label="Bank Balance"        value={fmt(bankBalance)}       color="text-gray-900"  href="/bank-accounts" />
          <KPICard label="Total Receivable"    value={fmt(totalReceivable)}   color="text-green-600" href="/ledger" />
          <KPICard label="Total Payable"       value={fmt(totalPayable)}      color="text-red-500"   href="/ledger" />
        </div>
      </div>

      {/* Row 2: Period KPIs (date-filtered) */}
      <div>
        <SectionTitle>Period Summary ({from} → {to})</SectionTitle>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <KPICard label="Sales"          value={fmt(periodSales)}     color="text-green-600" href="/sales" />
          <KPICard label="Purchases"      value={fmt(periodPurchases)} color="text-red-500"   href="/purchases" />
          <KPICard
            label="Gross Profit"
            value={fmt(Math.abs(grossProfit))}
            color={profitColor}
            sub={grossProfit < 0 ? 'Loss' : 'Profit'}
          />
          <KPICard
            label="Net Position"
            value={fmt(Math.abs(netPosition))}
            color={netPosition >= 0 ? 'text-green-600' : 'text-red-500'}
            sub={netPosition >= 0 ? 'Net Receivable' : 'Net Payable'}
            href="/ledger"
          />
        </div>
      </div>

      {/* Charts row 1: Monthly Sales vs Purchases + Daily Cash Flow */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-gray-200 bg-white p-5">
          <SectionTitle>Monthly Sales vs Purchases (12 months)</SectionTitle>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={monthlyTotals} margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month_label" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => fmtShort(v)} tick={{ fontSize: 11 }} width={60} />
              <Tooltip formatter={(v) => fmt(v)} />
              <Legend />
              <Bar dataKey="total_sales"     name="Sales"     fill="#16a34a" radius={[3,3,0,0]} />
              <Bar dataKey="total_purchases" name="Purchases" fill="#ef4444" radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-5">
          <SectionTitle>Daily Cash Balance</SectionTitle>
          {dailyCash.length === 0 ? (
            <p className="text-sm text-gray-400 mt-6">No cash transactions yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={dailyCash.slice(-30)} margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="entry_date" tick={{ fontSize: 10 }} />
                <YAxis tickFormatter={(v) => fmtShort(v)} tick={{ fontSize: 11 }} width={60} />
                <Tooltip formatter={(v) => fmt(v)} />
                <Line type="monotone" dataKey="running" name="Balance" stroke="#111827" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Charts row 2: Top Products + Receivables */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-gray-200 bg-white p-5">
          <SectionTitle>Top 5 Products by Revenue (period)</SectionTitle>
          {topProducts.length === 0 ? (
            <p className="text-sm text-gray-400 mt-4">No sales in this period.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={topProducts} layout="vertical" margin={{ top: 4, right: 24, bottom: 4, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tickFormatter={(v) => fmtShort(v)} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="product_name" tick={{ fontSize: 11 }} width={100} />
                <Tooltip formatter={(v) => fmt(v)} />
                <Bar dataKey="total_revenue" name="Revenue" fill="#16a34a" radius={[0,3,3,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-5">
          <SectionTitle>Top Outstanding Receivables</SectionTitle>
          {topReceivable.length === 0 ? (
            <p className="text-sm text-gray-400 mt-4">No receivables.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={topReceivable} layout="vertical" margin={{ top: 4, right: 24, bottom: 4, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tickFormatter={(v) => fmtShort(v)} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={100} />
                <Tooltip formatter={(v) => fmt(v)} />
                <Bar dataKey="balance" name="Receivable" fill="#16a34a" radius={[0,3,3,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Row 3: Top Payables + Low Stock Alerts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-gray-200 bg-white p-5">
          <SectionTitle>Top Outstanding Payables</SectionTitle>
          {topPayable.length === 0 ? (
            <p className="text-sm text-gray-400 mt-4">No payables.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={topPayable} layout="vertical" margin={{ top: 4, right: 24, bottom: 4, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tickFormatter={(v) => fmtShort(v)} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={100} />
                <Tooltip formatter={(v) => fmt(v)} />
                <Bar dataKey="balance" name="Payable" fill="#ef4444" radius={[0,3,3,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between mb-3">
            <SectionTitle>Low Stock Alerts</SectionTitle>
            <Link href="/products" className="text-xs text-blue-600 hover:underline">All products →</Link>
          </div>
          {lowStockProducts.length === 0 ? (
            <p className="text-sm text-gray-400 mt-2">No products below minimum stock level.</p>
          ) : (
            <div className="space-y-2">
              {lowStockProducts.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded bg-red-50 px-3 py-2">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{p.name}</p>
                    <p className="text-xs text-gray-500">Min: {p.minimum_stock_level} {p.unit}</p>
                  </div>
                  <p className="text-sm font-bold text-red-600">
                    {Number(p.current_stock).toLocaleString()} {p.unit}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div>
        <SectionTitle>Quick Actions</SectionTitle>
        <div className="flex flex-wrap gap-3">
          {[
            { label: 'New Sale',     href: '/sales/new' },
            { label: 'New Purchase', href: '/purchases/new' },
            { label: 'Record Payment', href: '/payments/new' },
            { label: 'View Ledger',  href: '/ledger' },
            { label: 'Cash & Bank',  href: '/cash-bank' },
          ].map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-900 hover:bg-gray-50 transition-colors"
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
