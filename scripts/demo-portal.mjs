import { developmentIdentity } from './signing-key.mjs'
// This demo always creates its own disposable database, even if the checkout uses Atlas.
import { MongoMemoryServer } from 'mongodb-memory-server-core'
import { MongoClient } from 'mongodb'
import { randomBytes, scryptSync } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'

const port = 3186
const base = 'http://localhost:' + port
const mongo = await MongoMemoryServer.create({
  binary: { version: '8.0.12' },
  instance: { ip: '127.0.0.1' },
})
const uri = mongo.getUri('bitmasters_portal_demo')
const client = new MongoClient(uri)
const login = 'client@example.test'
const password = 'petal-house-demo'
const name = 'Aditi Rao'
const lead = 'Chitesh Varun'
const day = 86400000
const when = (days) => new Date(Date.now() + days * day).toISOString()
const date = (days) => when(days).slice(0, 10)
try {
  const db = (await client.connect()).db()
  const records = db.collection('records')
  const salt = randomBytes(16).toString('hex')
  const key = scryptSync(password, salt, 64, { N: 32768, r: 8, p: 2, maxmem: 67108864 }).toString('hex')
  const user = await db.collection('users').insertOne({ name, login, role: 'client', salt, key })
  const { insertedId } = await records.insertOne({
    kind: 'project',
    title: 'Petal House storefront',
    name,
    client: login,
    owner: lead,
    body: 'A flower shop where customers can build a bouquet, write a gift note and arrange delivery across Mumbai.',
    status: 'Development',
    progress: 68,
    deadline: date(12),
    created: when(-20),
    updated: when(0),
    author: lead,
    url: '/catalog/bloom/index.html',
    responsibilities: [{ name: lead, part: 'Storefront and release coordination' }],
  })
  const project = String(insertedId)
  const screen = await db.collection('files').insertOne({
    project,
    owner: user.insertedId,
    mime: 'image/webp',
    created: when(-1),
    author: lead,
    data: await readFile('public/catalog/previews/bloom.webp'),
  })
  function entry(type, body, ago, extra = {}) {
    return {
      kind: 'entry',
      project,
      type,
      body,
      created: when(-ago),
      updated: when(-ago),
      shared: true,
      author: lead,
      owner: '',
      deadline: '',
      status: '',
      image: '',
      ...extra,
    }
  }
  await records.insertMany([
    entry('Milestone', 'Storefront designs signed off', 10, { status: 'Done', deadline: date(-10) }),
    entry('Update', 'The bouquet builder now updates the price as you choose flowers and wrapping.', 5, {
      author: 'Pranav Sawant',
    }),
    entry('Message', 'Could we include a handwritten gift note with every order?', 3, { author: name }),
    entry('Meeting', 'Internal demo notes for the team only.', 2, {
      shared: false,
      occurredOn: date(-2),
    }),
    entry('Update', 'Gift notes are ready. We also added a preview of the card before checkout.', 1, {
      author: 'Mohammad Ali Sayyed',
    }),
    entry(
      'Approval',
      'Please review the storefront and try a bouquet. Can we use this layout for launch?',
      0,
      { image: '/api/file/' + screen.insertedId, status: 'Pending' },
    ),
    {
      kind: 'bill',
      project,
      type: 'Invoice',
      number: 'BM-DEMO-001',
      name,
      client: login,
      shared: true,
      author: lead,
      title: 'Storefront design and development',
      created: when(-5),
      deadline: date(7),
      lines: [{ item: 'Design and development', qty: 1, rate: 48000 }],
      subtotal: 48000,
      discount: 0,
      tax: 0,
      total: 48000,
      paid: 24000,
      tds: 0,
      balance: 24000,
      body: 'Sample invoice for a local demonstration.',
      details: 'Demo only. No payment required.',
    },
  ])
  const app = spawn(
    process.execPath,
    ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)],
    {
      stdio: 'inherit',
      env: {
        ...process.env,
        PDF_SIGNING_IDENTITY: await developmentIdentity(),
        MONGODB_URI: uri,
        SITE_URL: base,
        BITMASTERS_WORKER: '0',
        SMTP_HOST: '',
        IMAP_HOST: '',
        MAIL_USER: '',
        MAIL_PASSWORD: '',
      },
    },
  )
  console.log('Local portal demo', base + '/portal', login, password)
  for (const sig of ['SIGINT', 'SIGTERM']) process.once(sig, () => app.kill(sig))
  const [code] = await once(app, 'exit')
  process.exitCode = code ?? 0
} finally {
  await client.close()
  await mongo.stop()
}
