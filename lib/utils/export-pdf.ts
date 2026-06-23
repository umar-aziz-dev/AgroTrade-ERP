// Client-side only — call from a 'use client' component
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

export type ExportColumn = { header: string; dataKey: string }
export type ExportRow    = Record<string, string | number | null>

export function exportToPDF(
  title: string,
  columns: ExportColumn[],
  rows: ExportRow[],
  dateRange?: { from: string; to: string },
) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })

  // Title
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text(title, 14, 16)

  // Sub-line: date range + generated timestamp
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(100)
  const sub = [
    dateRange ? `Period: ${dateRange.from} to ${dateRange.to}` : null,
    `Generated: ${new Date().toLocaleString()}`,
  ]
    .filter(Boolean)
    .join('    |    ')
  doc.text(sub, 14, 23)
  doc.setTextColor(0)

  autoTable(doc, {
    startY: 28,
    columns,
    body: rows,
    styles:      { fontSize: 8, cellPadding: 2 },
    headStyles:  { fillColor: [30, 30, 30], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 248, 248] },
    margin: { left: 14, right: 14 },
  })

  const safeTitle = title.replace(/[^a-z0-9]/gi, '_').toLowerCase()
  doc.save(`${safeTitle}.pdf`)
}
