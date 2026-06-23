'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'

type Preset = { label: string; from: string; to: string }

function today() {
  return new Date().toISOString().slice(0, 10)
}

function daysAgo(n: number) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString().slice(0, 10)
}

function firstOfMonth(offset = 0) {
  const d = new Date()
  d.setMonth(d.getMonth() + offset, 1)
  return d.toISOString().slice(0, 10)
}

function lastOfMonth(offset = 0) {
  const d = new Date()
  d.setMonth(d.getMonth() + offset + 1, 0)
  return d.toISOString().slice(0, 10)
}

function firstOfYear() {
  return `${new Date().getFullYear()}-01-01`
}

function getPresets(): Preset[] {
  return [
    { label: 'Today',       from: today(),          to: today() },
    { label: 'Yesterday',   from: daysAgo(1),       to: daysAgo(1) },
    { label: 'This Week',   from: daysAgo(6),       to: today() },
    { label: 'This Month',  from: firstOfMonth(),   to: today() },
    { label: 'Last Month',  from: firstOfMonth(-1), to: lastOfMonth(-1) },
    { label: 'This Year',   from: firstOfYear(),    to: today() },
  ]
}

type Props = {
  from: string
  to: string
}

export default function DateRangeFilter({ from, to }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const navigate = useCallback(
    (newFrom: string, newTo: string) => {
      const params = new URLSearchParams(searchParams.toString())
      params.set('from', newFrom)
      params.set('to', newTo)
      router.push(`${pathname}?${params.toString()}`)
    },
    [router, pathname, searchParams],
  )

  const presets = getPresets()
  const activePreset = presets.find((p) => p.from === from && p.to === to)

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Quick presets */}
      {presets.map((p) => (
        <button
          key={p.label}
          onClick={() => navigate(p.from, p.to)}
          className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
            activePreset?.label === p.label
              ? 'bg-gray-900 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          {p.label}
        </button>
      ))}

      {/* Custom range */}
      <span className="ml-2 text-sm text-gray-400">Custom:</span>
      <input
        type="date"
        value={from}
        onChange={(e) => navigate(e.target.value, to)}
        className="rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
      />
      <span className="text-sm text-gray-400">–</span>
      <input
        type="date"
        value={to}
        onChange={(e) => navigate(from, e.target.value)}
        className="rounded border border-gray-300 px-2 py-1.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
      />
    </div>
  )
}
