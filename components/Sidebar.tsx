'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { logout } from '@/app/actions/auth'

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/purchases', label: 'Purchases' },
  { href: '/sales', label: 'Sales' },
  { href: '/parties', label: 'Parties' },
  { href: '/products', label: 'Products' },
  { href: '/companies', label: 'Companies' },
  { href: '/ledger', label: 'Ledger' },
  { href: '/payments/new', label: 'Record Payment' },
  { href: '/cash-bank', label: 'Cash & Bank' },
  { href: '/bank-accounts', label: 'Bank Accounts' },
  { href: '/analytics/companies', label: 'Analytics: Companies' },
  { href: '/analytics/suppliers', label: 'Analytics: Suppliers' },
  { href: '/analytics/customers', label: 'Analytics: Customers' },
  { href: '/analytics/products', label: 'Analytics: Products' },
  { href: '/analytics/payments', label: 'Analytics: Payments' },
  { href: '/reports', label: 'Reports' },
  { href: '/settings/business', label: 'Settings' },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="flex h-full w-56 flex-col border-r border-gray-200 bg-white">
      <div className="px-6 py-5 border-b border-gray-200">
        <span className="text-sm font-semibold text-gray-900 tracking-wide uppercase">ERP</span>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map(({ href, label }) => {
          const active = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center rounded px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? 'bg-gray-100 text-gray-900'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              {label}
            </Link>
          )
        })}
      </nav>

      <div className="px-3 py-4 border-t border-gray-200">
        <form action={logout}>
          <button
            type="submit"
            className="w-full rounded px-3 py-2 text-left text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors"
          >
            Sign out
          </button>
        </form>
      </div>
    </aside>
  )
}
