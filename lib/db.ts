import { AsyncLocalStorage } from 'node:async_hooks'
import { MongoClient } from 'mongodb'
import { defaults, type Exhibit } from './content'

const store = globalThis as typeof globalThis & { mongo?: Promise<MongoClient> }
const workerRequest = new AsyncLocalStorage<{ client?: Promise<MongoClient> }>()
let workerIndexesReady = false

export async function withDatabase<T>(run: () => Promise<T>): Promise<T> {
  if (process.env.BITMASTERS_WORKER !== '1' || workerRequest.getStore()) return run()

  // Workers cannot reuse sockets between requests. Reuse the client within this request only.
  const scope: { client?: Promise<MongoClient> } = {}
  return workerRequest.run(scope, async () => {
    try {
      return await run()
    } finally {
      const client = await scope.client?.catch(() => undefined)
      await client?.close()
    }
  })
}

async function connect(uri: string, worker = false) {
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 5000,
    ...(worker && { maxPoolSize: 2 }),
  })
  try {
    await client.connect()
    if (!worker || !workerIndexesReady) {
      const d = client.db()
      await Promise.all([
        d.collection('users').createIndex({ login: 1 }, { unique: true }),
        d.collection('sessions').createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
        d.collection('limits').createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
        d.collection('counts').createIndex({ type: 1 }, { unique: true }),
        d.collection('sites').createIndex({ current: 1 }, { unique: true }),
        d.collection('records').createIndex({ kind: 1, project: 1 }),
      ])
      if (worker) workerIndexesReady = true
    }
    return client
  } catch (error) {
    await client.close()
    throw error
  }
}

export async function db() {
  const uri = process.env.MONGODB_URI
  if (!uri) throw Error('Set MONGODB_URI')
  if (process.env.BITMASTERS_WORKER === '1') {
    const scope = workerRequest.getStore()
    if (!scope) throw Error('Missing Worker database scope')
    scope.client ??= connect(uri, true)
    return (await scope.client).db()
  }
  store.mongo ??= connect(uri).catch((error) => {
    store.mongo = undefined
    throw error
  })
  return (await store.mongo).db()
}
export async function published() {
  const d = await db()
  const config = await d.collection('sites').findOne({ current: true })
  const entries = await d
    .collection('records')
    .find({ kind: 'publish', status: 'Published' })
    .sort({ updated: -1 })
    .toArray()
  const list = (type: string) =>
    entries
      .filter((x) => x.type === type)
      .map(
        (x) =>
          ({
            _id: String(x._id),
            title: x.title,
            category: x.category,
            body: x.body,
            image: x.image,
            gallery: x.gallery || [],
            url: x.url,
            // Only the public work label leaves Studio. The project link and contributor names stay private.
            credit:
              type !== 'Project'
                ? x.credit
                : [
                    x.origin || (x.soloFounder ? 'Personal project' : ''),
                    !x.soloFounder && x.credit !== x.origin && x.credit,
                  ]
                    .filter(Boolean)
                    .join(' · '),
          }) as Exhibit,
      )
  return {
    site: config?.data ?? defaults,
    work: list('Project'),
    quotes: list('Testimonial'),
    partners: list('Partner'),
  }
}
