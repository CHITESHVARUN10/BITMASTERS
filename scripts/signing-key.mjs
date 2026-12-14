import { AttributeTypeAndValue, Certificate, Extension } from 'pkijs'
import { BitString, Integer, Utf8String } from 'asn1js'
import { randomBytes } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

// Provision once outside the request path. Never send the private key to the browser or MongoDB.
export async function createIdentity(name = 'BitMasters') {
  const pair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      hash: 'SHA-256',
      publicExponent: new Uint8Array([1, 0, 1]),
      modulusLength: 3072,
    },
    true,
    ['sign', 'verify'],
  )
  const cert = new Certificate()
  cert.version = 2
  cert.serialNumber = new Integer({ valueHex: new Uint8Array([1, ...randomBytes(16)]).buffer })
  cert.subject.typesAndValues.push(
    new AttributeTypeAndValue({ type: '2.5.4.3', value: new Utf8String({ value: name }) }),
  )
  cert.issuer = cert.subject
  cert.notBefore.value = new Date(Date.now() - 60000)
  cert.notAfter.value = new Date()
  cert.notAfter.value.setUTCFullYear(cert.notAfter.value.getUTCFullYear() + 3)
  cert.extensions = [
    new Extension({
      extnID: '2.5.29.15',
      critical: true,
      extnValue: new BitString({ unusedBits: 7, valueHex: new Uint8Array([128]).buffer }).toBER(false),
    }),
  ]
  await cert.subjectPublicKeyInfo.importKey(pair.publicKey)
  await cert.sign(pair.privateKey, 'SHA-256')
  return [await crypto.subtle.exportKey('pkcs8', pair.privateKey), cert.toSchema().toBER(false)]
    .map((bytes) => Buffer.from(bytes).toString('base64'))
    .join('.')
}

export async function developmentIdentity() {
  const file = '.local/dev-signing-key'
  try {
    return (await readFile(file, 'utf8')).trim()
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  await mkdir('.local', { recursive: true, mode: 0o700 })
  const key = await createIdentity('BitMasters local demo')
  await writeFile(file, key, { mode: 0o600, flag: 'wx' })
  return key
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await mkdir('.local', { recursive: true, mode: 0o700 })
  await writeFile('.local/signing.env', 'PDF_SIGNING_IDENTITY=' + (await createIdentity()) + '\n', {
    flag: 'wx',
    mode: 0o600,
  })
  console.log(
    'Created .local/signing.env. Back it up securely and set PDF_SIGNING_IDENTITY as a server secret.',
  )
}
