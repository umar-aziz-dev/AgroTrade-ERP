import Link from 'next/link'

const REPORTS = [
  {
    category: 'Ledger & Balances',
    items: [
      { slug: 'party-ledger',  label: 'Party Ledger',       desc: 'Full transaction history for any party with running balance' },
      { slug: 'receivables',   label: 'Receivables Report',  desc: 'All customers with outstanding Dr balance + days outstanding' },
      { slug: 'payables',      label: 'Payables Report',     desc: 'All suppliers with outstanding Cr balance + days outstanding' },
    ],
  },
  {
    category: 'Transactions',
    items: [
      { slug: 'purchase-register', label: 'Purchase Register', desc: 'All purchases in a date range — voided excluded by default' },
      { slug: 'sales-register',    label: 'Sales Register',    desc: 'All sales in a date range — voided excluded by default' },
      { slug: 'return-register',   label: 'Return Register',   desc: 'Purchase and sale returns in a date range' },
      { slug: 'payment-history',   label: 'Payment History',   desc: 'All recorded party payments, filterable by method' },
    ],
  },
  {
    category: 'Inventory',
    items: [
      { slug: 'stock-report',  label: 'Stock Report',  desc: 'Current stock snapshot — quantity and value for all products' },
      { slug: 'product-wise',  label: 'Product-Wise',  desc: 'Sales performance per product for a date range' },
    ],
  },
  {
    category: 'Finance',
    items: [
      { slug: 'cash-flow',     label: 'Cash Flow Report',     desc: 'Daily cash in/out with running balance for a date range' },
      { slug: 'profit-loss',   label: 'Profit & Loss (Basic)', desc: 'Sales minus purchases for a period — simplified' },
      { slug: 'company-wise',  label: 'Company-Wise Report',   desc: 'Purchases and sales broken down by company' },
    ],
  },
]

export default function ReportsPage() {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold text-gray-900">Reports</h1>

      <div className="space-y-8">
        {REPORTS.map(({ category, items }) => (
          <div key={category}>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
              {category}
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map(({ slug, label, desc }) => (
                <Link
                  key={slug}
                  href={`/reports/${slug}`}
                  className="group flex flex-col rounded-lg border border-gray-200 bg-white px-5 py-4 hover:border-gray-300 hover:shadow-sm transition-all"
                >
                  <p className="font-medium text-gray-900 group-hover:text-gray-700">{label}</p>
                  <p className="mt-1 text-sm text-gray-500">{desc}</p>
                  <p className="mt-3 text-xs font-medium text-gray-400 group-hover:text-gray-600">
                    View report →
                  </p>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
