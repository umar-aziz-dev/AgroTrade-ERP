'use client'

import Link from 'next/link'
import { exportToPDF, type ExportColumn, type ExportRow } from '@/lib/utils/export-pdf'
import { exportToExcel } from '@/lib/utils/export-excel'

type Props = {
  title: string
  dateRange?: { from: string; to: string }
  columns: ExportColumn[]
  rows: ExportRow[]
  children: React.ReactNode
  actions?: React.ReactNode
}

export default function ReportShell({ title, dateRange, columns, rows, children, actions }: Props) {
  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <Link href="/reports" className="text-sm text-gray-500 hover:text-gray-700">
            ← Reports
          </Link>
          <h1 className="mt-1 text-2xl font-semibold text-gray-900">{title}</h1>
          {dateRange && (
            <p className="mt-0.5 text-sm text-gray-500">
              {dateRange.from} — {dateRange.to}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {actions}
          <button
            onClick={() => exportToExcel(title, columns, rows, dateRange)}
            className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Export Excel
          </button>
          <button
            onClick={() => exportToPDF(title, columns, rows, dateRange)}
            className="rounded bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-700 transition-colors"
          >
            Export PDF
          </button>
        </div>
      </div>

      {children}
    </div>
  )
}
