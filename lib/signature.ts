import {
  Certificate,
  ContentInfo,
  EncapsulatedContentInfo,
  IssuerAndSerialNumber,
  SignedData,
  SignerInfo,
} from 'pkijs'
import { createHash } from 'node:crypto'
import type { Document } from 'mongodb'

const capacity = 8192
const slots = [0, 999999999, 999999999, 999999999]
const digest = (data: Uint8Array) => createHash('sha256').update(data).digest('hex')

export class SigningUnavailable extends Error {}

// The widget has no visible appearance. PDFKit serializes byte arrays as hex strings.
export function signatureField(doc: PDFKit.PDFDocument, date: Date) {
  const signature = doc.ref({
    Type: 'Sig',
    Filter: 'Adobe.PPKLite',
    SubFilter: 'adbe.pkcs7.detached',
    ByteRange: slots,
    Contents: new Uint8Array(capacity),
    M: date,
    Name: new String('BitMasters'),
    Reason: new String('Issued by BitMasters'),
  })
  signature.end(undefined)
  const widget = doc.ref({
    Type: 'Annot',
    Subtype: 'Widget',
    FT: 'Sig',
    F: 132,
    Rect: [0, 0, 0, 0],
    T: new String('BitMasters'),
    V: signature,
    P: doc.page.dictionary,
  })
  widget.end(undefined)
  doc.page.annotations.push(widget)
  doc.initForm()
  // PDFKit does not expose signature fields or SigFlags on the public form API.
  const { _root } = doc as unknown as { _root: { data: { AcroForm: PDFKit.PDFKitReference } } }
  Object.assign(_root.data.AcroForm.data, { Fields: [widget], SigFlags: 3, NeedAppearances: false })
}

export async function signPdf(bytes: Buffer, now: Date) {
  const marker = '/ByteRange [' + slots.join(' ') + ']'
  const at = bytes.indexOf(marker)
  const start = at + marker.length + '\n/Contents '.length
  const end = start + 2 * capacity + 2
  if (
    at < 0 ||
    bytes.lastIndexOf(marker) !== at ||
    bytes.toString('latin1', start, end) !== '<' + '0'.repeat(capacity * 2) + '>'
  )
    throw Error('PDF signature placeholder missing')
  // The two byte ranges cover the complete file apart from the signature itself.
  // Patching in place keeps every xref offset intact.
  const range = `/ByteRange [0 ${start} ${end} ${bytes.length - end}]`
  if (range.length > marker.length) throw Error('Unexpected PDF length')
  bytes.write(range.padEnd(marker.length), at, 'ascii')
  const data = new Uint8Array(Buffer.concat([bytes.subarray(0, start), bytes.subarray(end)])).buffer
  const [secret, der] = (process.env.PDF_SIGNING_IDENTITY || '').trim().split('.')
  if (!secret || !der) throw new SigningUnavailable()
  const certBytes = Buffer.from(der, 'base64')
  const cert = Certificate.fromBER(new Uint8Array(certBytes).buffer)
  if (now < cert.notBefore.value || now > cert.notAfter.value) throw new SigningUnavailable()
  const key = await crypto.subtle.importKey(
    'pkcs8',
    new Uint8Array(Buffer.from(secret, 'base64')),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const cms = new SignedData({
    encapContentInfo: new EncapsulatedContentInfo({ eContentType: ContentInfo.DATA }),
    signerInfos: [
      new SignerInfo({
        sid: new IssuerAndSerialNumber({ issuer: cert.issuer, serialNumber: cert.serialNumber }),
      }),
    ],
    certificates: [cert],
  })
  await cms.sign(key, 0, 'SHA-256', data)
  const raw = new ContentInfo({ contentType: ContentInfo.SIGNED_DATA, content: cms.toSchema(true) })
    .toSchema()
    .toBER(false)
  if (raw.byteLength > capacity) throw Error('Signature too large')
  bytes.write(Buffer.from(raw).toString('hex'), start + 1, 'ascii')
  const fingerprint = digest(certBytes)
  if (!(await verifySignature(bytes, fingerprint))) throw new SigningUnavailable()
  return {
    issuedPdf: bytes,
    signature: { sha256: digest(bytes), fingerprint, signedAt: now.toISOString() },
  }
}

export function original(bill: Document) {
  const bytes = Buffer.from(bill.issuedPdf.buffer)
  if (digest(bytes) !== bill.signature.sha256) throw Error('Archived PDF integrity check failed')
  return bytes
}

// Only parse our archived format. The caller compares the complete file digest first,
// including the CMS envelope and padding. Retain the issuance fingerprint across key rotation.
export async function verifySignature(bytes: Buffer, fingerprint: string) {
  const match = /\/ByteRange \[0 (\d+) (\d+) (\d+)\]/.exec(bytes.toString('latin1'))
  if (!match) return false
  const [, start, end, tail] = match.map(Number)
  if (
    !start ||
    end - start !== capacity * 2 + 2 ||
    end + tail !== bytes.length ||
    bytes[start] !== 60 ||
    bytes[end - 1] !== 62
  )
    return false
  const raw = Buffer.from(bytes.toString('ascii', start + 1, end - 1), 'hex')
  const envelope = ContentInfo.fromBER(new Uint8Array(raw).buffer)
  if (envelope.contentType !== ContentInfo.SIGNED_DATA) return false
  const signed = new SignedData({ schema: envelope.content })
  const certificate = signed.certificates?.[0]
  if (
    !(certificate instanceof Certificate) ||
    signed.encapContentInfo.eContent ||
    digest(new Uint8Array(certificate.toSchema().toBER(false))) !== fingerprint
  )
    return false
  const data = new Uint8Array(Buffer.concat([bytes.subarray(0, start), bytes.subarray(end)])).buffer
  return signed.verify({ signer: 0, data, checkChain: false })
}
