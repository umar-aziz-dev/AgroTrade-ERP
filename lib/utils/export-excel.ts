// Client-side only — call from a 'use client' component
import * as XLSX from 'xlsx'

export type ExportColumn = { header: string; dataKey: string; type?: 'number' | 'string' }
export type ExportRow    = Record<string, string | number | null>

export function exportToExcel(
  title: string,
  columns: ExportColumn[],
  rows: ExportRow[],
  dateRange?: { from: string; to: string },
) {
  const wb = XLSX.utils.book_new()

  // Build header row
  const headers = columns.map((c) => c.header)

  // Build data rows with correct cell types
  const data: (string | number | null)[][] = rows.map((row) =>
    columns.map((col) => {
      const val = row[col.dataKey]
      if (val === null || val === undefined) return ''
      if (col.type === 'number') return Number(val)
      return String(val)
    }),
  )

  const wsData = [headers, ...data]
  const ws = XLSX.utils.aoa_to_sheet(wsData)

  // Style header row bold (xlsx community supports basic cell metadata)
  const range = XLSX.utils.decode_range(ws['!ref'] ?? 'A1')
  for (let c = range.s.c; c <= range.e.c; c++) {
    const addr = XLSX.utils.encode_cell({ r: 0, c })
    if (!ws[addr]) continue
    ws[addr].s = { font: { bold: true } }
  }

  // Auto column widths
  ws['!cols'] = columns.map((col) => {
    const maxLen = Math.max(
      col.header.length,
      ...rows.map((r) => String(r[col.dataKey] ?? '').length),
    )
    return { wch: Math.min(maxLen + 2, 40) }
  })

  XLSX.utils.book_append_sheet(wb, ws, title.slice(0, 31))

  // Add metadata sheet
  const meta = [
    ['Report', title],
    ...(dateRange ? [['Period', `${dateRange.from} to ${dateRange.to}`]] : []),
    ['Generated', new Date().toLocaleString()],
  ]
  const metaWs = XLSX.utils.aoa_to_sheet(meta)
  XLSX.utils.book_append_sheet(wb, metaWs, 'Info')

  const safeTitle = title.replace(/[^a-z0-9]/gi, '_').toLowerCase()
  XLSX.writeFile(wb, `${safeTitle}.xlsx`)
}
