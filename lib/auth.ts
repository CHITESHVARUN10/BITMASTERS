import { randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto'
import { Passport } from 'passport'
import { Strategy } from 'passport-local'
import { cookies } from 'next/headers'
import { db } from './db'
import { ObjectId } from 'mongodb'
export const token = () => randomBytes(32).toString('hex')
export const hash = (key: string) => createHash('sha256').update(key).digest('hex')
export const derive = (password: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 2, maxmem: 67108864 }, (e, k) =>
      e ? reject(e) : resolve(k),
    ),
  )
export type User = { _id: ObjectId; name: string; login: string; role: 'founder' | 'client' }
const auth = new Passport()
auth.use(
  new Strategy(async (login, password, done) => {
    try {
      const user = await (await db()).collection('users').findOne({ login })
      const key = await derive(password, user?.salt || 'invalid')
      if (!user?.key || !timingSafeEqual(key, Buffer.from(user.key, 'hex'))) return done(null, false)
      done(null, user)
    } catch (e) {
      done(e)
    }
  }),
)
export function verify(username: string, password: string) {
  return new Promise<User | false>((resolve, reject) =>
    auth.authenticate('local', { session: false }, (e: Error, user: User | false) =>
      e ? reject(e) : resolve(user),
    )({ body: { username, password } } as never, {} as never, reject),
  )
}
export async function current() {
  const secret = (await cookies()).get('bm')?.value
  if (!secret) return null
  const d = await db()
  const session = await d
    .collection('sessions')
    .findOne({ digest: hash(secret), expires: { $gt: new Date() } })
  if (!session) return null
  return d
    .collection<User>('users')
    .findOne({ _id: session.user }, { projection: { login: 1, role: 1, name: 1 } })
}
export async function signIn(user: ObjectId) {
  const secret = token()
  await (
    await db()
  )
    .collection('sessions')
    .insertOne({ user, digest: hash(secret), expires: new Date(Date.now() + 43200000) })
  ;(await cookies()).set('bm', secret, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.SITE_URL?.startsWith('https://') ?? process.env.NODE_ENV === 'production',
    maxAge: 43200,
    path: '/',
  })
}
