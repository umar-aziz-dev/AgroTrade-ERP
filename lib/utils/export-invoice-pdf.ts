// Client-side only — call from a 'use client' component
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

export type BusinessSettings = {
  business_name: string
  business_address: string
  business_phone: string
  business_logo_url: string
}

export type DocItem = {
  name: string
  unit: string
  pack_size?: string | null
  pack_unit?: string | null
  packs_per_ctn?: number | null
  ctn_qty?: number | null
  loose_qty?: number | null
  batch_number?: string | null
  quantity: number
  unit_price: number
  line_total: number
}

export type DocumentParty = {
  name: string
  address?: string | null
  phone?: string | null
}

type DocMeta = {
  number: string          // invoice number or CR-/DR- prefix + id
  date: string
  payment_type?: string
  total_amount: number
  amount_received?: number  // invoice only
  notes?: string | null
}

async function loadImageAsDataUrl(url: string): Promise<string | null> {
  try {
    const resp = await fetch(url)
    const blob = await resp.blob()
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload  = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

const PAY_LABEL: Record<string, string> = { cash: 'Cash', bank: 'Bank', credit: 'Credit' }

export async function exportDocumentPDF(
  type: 'invoice' | 'credit-note' | 'debit-note',
  meta: DocMeta,
  items: DocItem[],
  party: DocumentParty,
  business: BusinessSettings,
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  const marginL = 16
  const marginR = 16
  const pageW   = 210
  const contentW = pageW - marginL - marginR

  // ── Logo + Business info ──────────────────────────────────────────
  let headerBottomY = 20

  // Load logo async
  if (business.business_logo_url) {
    const dataUrl = await loadImageAsDataUrl(business.business_logo_url)
    if (dataUrl) {
      // Fit logo in 40w × 22h box
      doc.addImage(dataUrl, 'JPEG', marginL, 14, 40, 22)
    }
  }

  // Business info (right-aligned)
  const rightX = pageW - marginR
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.setTextColor(30, 30, 30)
  doc.text(business.business_name || 'My Business', rightX, 18, { align: 'right' })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(80)
  let infoY = 23
  if (business.business_address) {
    const lines = doc.splitTextToSize(business.business_address, 80) as string[]
    doc.text(lines, rightX, infoY, { align: 'right' })
    infoY += lines.length * 4.5
  }
  if (business.business_phone) {
    doc.text(`Tel: ${business.business_phone}`, rightX, infoY, { align: 'right' })
    infoY += 4.5
  }

  headerBottomY = Math.max(headerBottomY, infoY, 38)

  // ── Divider ───────────────────────────────────────────────────────
  doc.setDrawColor(200)
  doc.line(marginL, headerBottomY, pageW - marginR, headerBottomY)

  // ── Document type heading ─────────────────────────────────────────
  const docLabel = type === 'invoice'
    ? 'INVOICE'
    : type === 'credit-note'
    ? 'CREDIT NOTE'
    : 'DEBIT NOTE'

  const docColor: [number, number, number] =
    type === 'invoice'     ? [22, 163, 74]   // green-600
    : type === 'credit-note' ? [220, 38, 38]  // red-600
    : [37, 99, 235]                           // blue-600

  const titleY = headerBottomY + 9
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.setTextColor(...docColor)
  doc.text(docLabel, marginL, titleY)

  // Number + date (right side)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(50)
  doc.text(`${type === 'invoice' ? 'Invoice' : 'Ref'} #:`, rightX - 40, titleY - 3)
  doc.setFont('helvetica', 'bold')
  doc.text(meta.number, rightX, titleY - 3, { align: 'right' })
  doc.setFont('helvetica', 'normal')
  doc.text('Date:', rightX - 40, titleY + 2.5)
  doc.text(meta.date, rightX, titleY + 2.5, { align: 'right' })

  // ── Bill To block ─────────────────────────────────────────────────
  const billY = titleY + 11
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(120)
  doc.text(type === 'credit-note' ? 'RETURN TO' : 'BILL TO', marginL, billY)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(30)
  doc.text(party.name, marginL, billY + 5.5)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(70)
  let partyY = billY + 10.5
  if (party.address) {
    const lines = doc.splitTextToSize(party.address, 90) as string[]
    doc.text(lines, marginL, partyY)
    partyY += lines.length * 4.5
  }
  if (party.phone) {
    doc.text(`Tel: ${party.phone}`, marginL, partyY)
    partyY += 4.5
  }

  const tableStartY = Math.max(partyY, billY + 18) + 5

  // ── Items table ───────────────────────────────────────────────────
  doc.setTextColor(0)
  autoTable(doc, {
    startY: tableStartY,
    head: [['S.No', 'Name of Goods', 'Pack Size', 'CTN Pack', 'Batch No', 'QTY', 'CTN QTY', 'Loose QTY', 'Rate', 'Total']],
    body: items.map((item, i) => {
      const ctnPack = Number(item.packs_per_ctn ?? 0)
      const ctnQty = Number(item.ctn_qty ?? 0)
      const looseQty = Number(item.loose_qty ?? 0)

      return [
        String(i + 1),
        item.name,
        item.pack_size ? `${item.pack_size} ${item.pack_unit ?? ''}` : item.unit,
        ctnPack > 0 ? ctnPack.toLocaleString() : '',
        item.batch_number ?? '',
        Number(item.quantity).toLocaleString(),
        ctnQty > 0 ? ctnQty.toLocaleString(undefined, { maximumFractionDigits: 2 }) : '',
        looseQty > 0 ? looseQty.toLocaleString(undefined, { maximumFractionDigits: 2 }) : '',
        Number(item.unit_price).toLocaleString(),
        Number(item.line_total).toLocaleString(),
      ]
    }),
    styles:      { fontSize: 8, cellPadding: 2.2 },
    headStyles:  { fillColor: [30, 30, 30], textColor: 255, fontStyle: 'bold', fontSize: 8 },
    columnStyles: {
      0: { cellWidth: 11, halign: 'center' },
      1: { cellWidth: 36 },
      2: { cellWidth: 18 },
      3: { cellWidth: 16, halign: 'right' },
      4: { cellWidth: 20 },
      5: { cellWidth: 14, halign: 'right' },
      6: { cellWidth: 16, halign: 'right' },
      7: { cellWidth: 18, halign: 'right' },
      8: { cellWidth: 22, halign: 'right' },
    },
    alternateRowStyles: { fillColor: [248, 249, 250] },
    margin: { left: marginL, right: marginR },
  })

  // ── Totals block ──────────────────────────────────────────────────
  const finalY = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6

  const balance = meta.total_amount - (meta.amount_received ?? 0)

  const totalsX  = pageW - marginR - 75
  const valX     = pageW - marginR

  function totalRow(label: string, value: number, bold = false, color?: [number, number, number]) {
    // intentionally accumulates y via closure
    return { label, value, bold, color }
  }

  const rows = [
    totalRow('Total Amount', meta.total_amount),
    ...(meta.amount_received !== undefined
      ? [totalRow('Amount Received', meta.amount_received)]
      : []),
    ...(meta.amount_received !== undefined
      ? [totalRow('Balance Due', balance, true, balance > 0 ? [220, 38, 38] : [22, 163, 74])]
      : []),
  ]

  let tY = finalY
  for (const row of rows) {
    doc.setFont('helvetica', row.bold ? 'bold' : 'normal')
    doc.setFontSize(row.bold ? 11 : 9)
    doc.setTextColor(...(row.color ?? [50, 50, 50] as [number,number,number]))
    doc.text(row.label + ':', totalsX, tY, { align: 'left' })
    doc.text(Number(row.value).toLocaleString(), valX, tY, { align: 'right' })
    tY += row.bold ? 6 : 5
  }

  // Payment method
  if (meta.payment_type) {
    tY += 1
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(100)
    doc.text(`Payment Method: ${PAY_LABEL[meta.payment_type] ?? meta.payment_type}`, totalsX, tY, { align: 'left' })
    tY += 5
  }

  // ── Notes ─────────────────────────────────────────────────────────
  if (meta.notes) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    doc.setTextColor(100)
    doc.text('Notes:', marginL, finalY)
    doc.setFont('helvetica', 'normal')
    const noteLines = doc.splitTextToSize(meta.notes, contentW - 80) as string[]
    doc.text(noteLines, marginL, finalY + 4.5)
  }

  // ── Signature space ───────────────────────────────────────────────
  const sigY = Math.max(tY, finalY + 10) + 14
  if (sigY < 270) {
    doc.setDrawColor(180)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(130)

    // Left: for stamp
    doc.line(marginL, sigY, marginL + 55, sigY)
    doc.text('Authorized Stamp', marginL, sigY + 4)

    // Right: signature
    doc.line(rightX - 55, sigY, rightX, sigY)
    doc.text('Authorized Signature', rightX - 55, sigY + 4)
  }

  // ── Footer ────────────────────────────────────────────────────────
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7)
  doc.setTextColor(160)
  doc.text(
    `Generated: ${new Date().toLocaleString()}`,
    pageW / 2,
    290,
    { align: 'center' },
  )

  const safeNumber = meta.number.replace(/[^a-z0-9]/gi, '-').toLowerCase()
  doc.save(`${type}-${safeNumber}.pdf`)
}
