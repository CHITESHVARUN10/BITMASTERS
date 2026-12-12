import { MongoClient } from 'mongodb'
import { defaults, type Exhibit } from './content'
const store = globalThis as typeof globalThis & { mongo?: Promise<MongoClient> }
export async function db() {
  const uri = process.env.MONGODB_URI
  if (!uri) throw Error('Set MONGODB_URI')
  store.mongo ??= new MongoClient(uri, { serverSelectionTimeoutMS: 5000 })
    .connect()
    .then(async (c) => {
      const d = c.db()
      await Promise.all([
        d.collection('users').createIndex({ login: 1 }, { unique: true }),
        d.collection('sessions').createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
        d.collection('limits').createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
        d.collection('counts').createIndex({ type: 1 }, { unique: true }),
        d.collection('sites').createIndex({ current: 1 }, { unique: true }),
        d.collection('records').createIndex({ kind: 1, project: 1 }),
      ])
      return c
    })
    .catch((e) => {
      store.mongo = undefined
      throw e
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
            credit: type === 'Project' && x.soloFounder ? '' : x.credit,
          }) as Exhibit,
      )
  return {
    site: config?.data ?? defaults,
    work: list('Project'),
    quotes: list('Testimonial'),
    partners: list('Partner'),
  }
}
