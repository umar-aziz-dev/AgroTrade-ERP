'use client'

import { useState, useRef, useEffect, useId } from 'react'
import type { Product } from '@/lib/types'

type Props = {
  products: Product[]
  value: string               // currently selected product_id
  onChange: (id: string) => void
  className?: string
  placeholder?: string
}

export default function ProductSearchSelect({
  products,
  value,
  onChange,
  className = '',
  placeholder = 'Search product…',
}: Props) {
  const inputId   = useId()
  const containerRef = useRef<HTMLDivElement>(null)

  const selected  = products.find((p) => p.id === value) ?? null

  function packLabel(p: Product) {
    return [p.pack_size, p.pack_unit].filter(Boolean).join(' ')
  }
  const [query,   setQuery]  = useState('')
  const [open,    setOpen]   = useState(false)
  const [focused, setFocused] = useState(-1)

  const filtered = query.trim()
    ? products.filter((p) =>
        [
          p.name,
          p.brand_name,
          p.generic_name,
          p.batch_number,
          p.pack_size,
          p.pack_unit,
        ].filter(Boolean).join(' ').toLowerCase().includes(query.toLowerCase())
      )
    : products

  // Close on outside click
  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
        setQuery('')
        setFocused(-1)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [])

  function pick(id: string) {
    onChange(id)
    setOpen(false)
    setQuery('')
    setFocused(-1)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open) { setOpen(true); return }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setFocused((f) => Math.min(f + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setFocused((f) => Math.max(f - 1, 0))
    } else if (e.key === 'Enter' && focused >= 0 && filtered[focused]) {
      e.preventDefault()
      pick(filtered[focused].id)
    } else if (e.key === 'Escape') {
      setOpen(false)
      setQuery('')
      setFocused(-1)
    }
  }

  const displayValue = open ? query : (selected ? `${selected.name}${packLabel(selected) ? ` · ${packLabel(selected)}` : ''}` : '')

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <input
        id={inputId}
        type="text"
        autoComplete="off"
        placeholder={selected ? `${selected.name}${packLabel(selected) ? ` · ${packLabel(selected)}` : ''}` : placeholder}
        value={displayValue}
        onFocus={() => { setOpen(true); setQuery('') }}
        onChange={(e) => { setQuery(e.target.value); setFocused(-1) }}
        onKeyDown={handleKeyDown}
        className="w-full min-w-0 rounded border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
      />

      {open && (
        <ul
          role="listbox"
          className="absolute z-50 mt-1 max-h-56 w-full overflow-y-auto rounded border border-gray-200 bg-white shadow-lg text-sm"
        >
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-gray-400">No products found</li>
          ) : (
            filtered.map((p, i) => (
              <li
                key={p.id}
                role="option"
                aria-selected={p.id === value}
                onPointerDown={(e) => { e.preventDefault(); pick(p.id) }}
                className={`cursor-pointer px-3 py-2 flex items-center justify-between gap-2
                  ${p.id === value   ? 'bg-gray-100 font-medium text-gray-900' : 'text-gray-700'}
                  ${i === focused    ? 'bg-gray-50' : ''}
                  hover:bg-gray-50`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate">
                    {p.name}
                    {packLabel(p) && <span className="text-gray-500"> · {packLabel(p)}</span>}
                  </span>
                  {(p.brand_name || p.generic_name || p.batch_number) && (
                    <span className="block truncate text-xs text-gray-400">
                      {[p.brand_name, p.generic_name, p.batch_number ? `Batch ${p.batch_number}` : null].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </span>
                <span className="text-xs text-gray-400 shrink-0">
                  CTN {Number(p.packs_per_ctn ?? 1).toLocaleString()} · stock {Number(p.current_stock).toLocaleString()}
                </span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}
