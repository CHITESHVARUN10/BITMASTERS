import { MongoClient } from 'mongodb'
import { randomBytes, createHash } from 'node:crypto'
import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import env from '@next/env'
env.loadEnvConfig(process.cwd(), true)
const inviteDir = process.env.BITMASTERS_INVITE_DIR || '.local'
const client = await new MongoClient(
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27187/bitmasters',
).connect()
try {
  const users = client.db().collection('users')
  await users.createIndex({ login: 1 }, { unique: true })
  mkdirSync(inviteDir, { recursive: true, mode: 0o700 })
  for (const [login, name] of [
    ['pranav', 'Pranav Sawant'],
    ['chitesh', 'Chitesh Varun'],
    ['mohammad', 'Mohammad Ali Sayyed'],
  ]) {
    const old = await users.findOne({ login })
    if (old && process.argv[2] !== login) continue
    const secret = randomBytes(32).toString('hex')
    await users.updateOne(
      { login },
      {
        $set: {
          name,
          role: 'founder',
          invite: createHash('sha256').update(secret).digest('hex'),
          until: new Date(Date.now() + 86400000),
        },
      },
      { upsert: true },
    )
    writeFileSync(
      join(inviteDir, login + '.txt'),
      'Login: ' +
        login +
        '\n' +
        (process.env.SITE_URL || 'http://localhost:3000') +
        '/studio#invite=' +
        secret +
        '\n',
      { mode: 0o600 },
    )
    console.log('One-time setup link saved for ' + login + ' (expires in 24h).')
  }
} finally {
  await client.close()
}
