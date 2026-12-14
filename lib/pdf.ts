import PDFDocument from 'pdfkit'
import { mark } from './content'
import type { Document } from 'mongodb'
import { join } from 'node:path'
import { signatureField, signPdf } from './signature'

export async function issuePdf(b: Document) {
  const issued = new Date()
  const font = (weight: string) =>
    join(
      process.env.BITMASTERS_WORKER === '1' ? '/bundle' : process.cwd(),
      'node_modules/@fontsource/noto-sans/files/noto-sans-latin-' + weight + '-normal.woff',
    )
  const doc = new PDFDocument({ size: 'A4', margin: 0, font: font('400') })
  const chunks: Buffer[] = []
  const result = new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (v) => chunks.push(v))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)
  })
  doc.registerFont('regular', font('400')).registerFont('bold', font('700'))
  const ink = '#191a1b',
    gray = '#5c6065',
    accent = '#ff5b1a'
  function write(
    t: string,
    x: number,
    y: number,
    size = 10,
    bold = false,
    color = ink,
    width = 500,
    right = false,
    height = 36,
  ) {
    doc
      .font(bold ? 'bold' : 'regular')
      .fontSize(size)
      .fillColor(color)
      .text(t, x, y, { width, align: right ? 'right' : 'left', height, ellipsis: true })
  }
  function cash(value: number) {
    return 'INR ' + value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }
  doc.save().translate(42, 42).scale(0.76).path(mark).fill(accent).restore()
  write('BitMasters', 81, 41, 21, true)
  write(b.type, 320, 33, 26, true, ink, 232, true, 47)
  write(b.number, 320, 77, 11, false, gray, 232, true)
  doc.rect(42, 114, 510, 1).fill(ink)
  write('Prepared for', 42, 135, 10, false, gray)
  write(b.name, 42, 153, 15, true, ink, 300)
  write(b.client, 42, 180, 10, false, gray, 300)
  write('Issued   ' + b.created.slice(0, 10), 320, 135, 10, false, gray, 232, true)
  if (b.deadline)
    write(
      (b.type === 'Quotation' ? 'Valid until   ' : 'Due   ') + b.deadline,
      320,
      155,
      10,
      true,
      ink,
      232,
      true,
    )
  write(b.title, 42, 214, 17, true)
  doc.rect(42, 254, 510, 30).fill(ink)
  ;['Description', 'Qty', 'Unit price', 'Amount'].forEach((v, i) =>
    write(v, [51, 260, 306, 422][i], 262, 10, true, 'white', [190, 42, 110, 120][i], i > 0),
  )
  b.lines.forEach((l: { item: string; qty: number; rate: number }, i: number) => {
    const y = 292 + i * 32
    write(l.item, 51, y, 9, false, ink, 209, false, 27)
    write(String(l.qty), 260, y, 9, false, ink, 42, true)
    write(cash(l.rate), 306, y, 9, false, ink, 110, true)
    write(cash(l.rate * l.qty), 422, y, 9, true, ink, 120, true)
    doc.rect(42, y + 26, 510, 0.6).fill('#d7d9db')
  })
  write('Payment details', 42, 565, 10, true)
  write(b.details || '—', 42, 586, 9, false, gray, 225, false, 90)
  write('Notes', 42, 689, 10, true)
  write(b.body || '—', 42, 710, 9, false, gray, 225, false, 82)
  ;[
    ['Subtotal', b.subtotal],
    ['Discount', -b.discount],
    ['Tax', b.tax],
    ['Total', b.total],
    ['Received', b.paid],
    ['TDS recorded', b.tds],
    ['Balance', b.balance],
  ].forEach(([key, value], i) => {
    const y = 565 + 27 * i
    if (i === 6) doc.rect(294, y - 5, 258, 30).fill('#ffdfce')
    write(key, 304, y, 10, i === 6)
    write(cash(value), 376, y, 10, true, ink, 166, true)
  })
  doc.rect(42, 802, 510, 3).fill(accent)
  write(
    'Digitally signed by BitMasters   /   Check your copy in the client portal under Documents.',
    42,
    811,
    8,
    false,
    gray,
  )
  signatureField(doc, issued)
  doc.end()
  return signPdf(await result, issued)
}
