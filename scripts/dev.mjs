import { developmentIdentity } from './signing-key.mjs'
import env from '@next/env'
import { mkdirSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { MongoMemoryServer } from 'mongodb-memory-server-core'
env.loadEnvConfig(process.cwd(), true)
process.env.PDF_SIGNING_IDENTITY ||= await developmentIdentity()
let db
if (!process.env.MONGODB_URI) {
  const dbPath = resolve('.local/mongo')
  mkdirSync(dbPath, { recursive: true, mode: 0o700 })
  db = await MongoMemoryServer.create({
    binary: { version: '8.0.12' },
    instance: { dbPath, port: 27187, storageEngine: 'wiredTiger', ip: '127.0.0.1' },
  })
  process.env.MONGODB_URI = db.getUri('bitmasters')
}
const app = spawn(
  process.execPath,
  ['node_modules/next/dist/bin/next', 'dev', '-H', '127.0.0.1', '-p', process.env.PORT || '3000'],
  { stdio: 'inherit' },
)
for (const name of ['SIGINT', 'SIGTERM']) process.on(name, () => app.kill(name))
app.on('exit', async (code) => {
  await db?.stop({ doCleanup: false })
  process.exit(code || 0)
})
