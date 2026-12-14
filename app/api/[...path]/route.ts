import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { MongoServerError, ObjectId, type WithId, type Document } from 'mongodb'
import { ZodError } from 'zod'
import { db, withDatabase } from '@/lib/db'
import { current, derive, hash, signIn, token, verify } from '@/lib/auth'
import * as s from '@/lib/schema'
import { issuePdf } from '@/lib/pdf'
import { original, SigningUnavailable, verifySignature } from '@/lib/signature'
import { send, sync, mailReady, inboxReady } from '@/lib/mail'
import { isPrivateEntry } from '@/lib/projects'
import { defaults } from '@/lib/content'

export const runtime = 'nodejs'
const json = (v: unknown, status = 200) =>
  NextResponse.json(v, { status, headers: { 'Cache-Control': 'no-store' } })
const fail = (error: string, status = 400) => json({ error }, status)
const denied = () => fail('Access denied.', 403)
const oid = (id: string) => new ObjectId(s.id.parse(id))
const cents = (n: number) => Math.round(n * 100) / 100
async function handle(req: NextRequest) {
  const [, , action, key] = req.nextUrl.pathname.split('/')
  const post = req.method === 'POST'
  if (post) {
    const origin = req.headers.get('origin')
    const local =
      process.env.NODE_ENV === 'development' && origin === 'http://127.0.0.1:' + req.nextUrl.port
    if (!local && origin !== (process.env.SITE_URL || req.nextUrl.origin)) return denied()
    if (Number(req.headers.get('content-length')) > (action === 'upload' ? 4300000 : 100000))
      return fail('Request too large.', 413)
    if (action !== 'upload' && !req.headers.get('content-type')?.startsWith('application/json'))
      return fail('Expected JSON.')
  }
  const d = await db(),
    store = d.collection('records'),
    users = d.collection('users'),
    files = d.collection('files')
  const now = new Date(),
    created = now.toISOString()
  if (!post && action === 'theme') {
    const config = await d.collection('sites').findOne({ current: true }, { projection: { data: 1 } })
    return json(config?.data ?? defaults)
  }
  const body = post && action !== 'upload' ? await req.json() : {}
  if (post && ['login', 'claim', 'inquiry'].includes(action)) {
    const ipHeader = process.env.BITMASTERS_WORKER === '1' ? 'cf-connecting-ip' : 'x-real-ip'
    const bucket = hash(
      [action, req.headers.get(ipHeader) || 'local', Math.floor(Date.now() / 600000)].join('/'),
    )
    const hit = await d
      .collection('limits')
      .findOneAndUpdate(
        { _id: new ObjectId(bucket.slice(0, 24)) },
        { $inc: { count: 1 }, $setOnInsert: { expires: new Date(Date.now() + 1200000) } },
        { upsert: true, returnDocument: 'after' },
      )
    if ((hit?.count || 0) > 35) return fail('Please wait a few minutes and try again.', 429)
  }
  if (post && action === 'inquiry') {
    const lead = s.inquiry.parse(body)
    const r = await store.insertOne({
      ...lead,
      kind: 'lead',
      status: 'New inquiry',
      created,
      updated: created,
      owner: '',
      next: '',
      notes: '',
      author: lead.name,
    })
    return json({ id: r.insertedId })
  }
  if (post && action === 'login') {
    const u = await verify(
      s.text.parse(body.login).toLowerCase(),
      typeof body.password === 'string' ? body.password : '',
    )
    if (!u || body.role !== u.role) return fail('Check your login and password.', 401)
    await signIn(u._id)
    return json({ ok: true })
  }
  if (post && action === 'claim') {
    if (typeof body.password !== 'string' || body.password.length < 12 || body.password.length > 256)
      return fail('Use a password with 12–256 characters.')
    const filter = {
      invite: hash(s.text.parse(body.invite)),
      until: { $gt: now },
      role: body.role === 'client' ? 'client' : 'founder',
    }
    if (!(await users.findOne(filter))) return fail('This invitation is invalid or expired.')
    const salt = token(),
      key = (await derive(body.password, salt)).toString('hex')
    const u = await users.findOneAndUpdate(filter, {
      $set: { key, salt },
      $unset: { invite: 1, until: 1 },
    })
    if (!u) return denied()
    await d.collection('sessions').deleteMany({ user: u._id })
    await signIn(u._id)
    return json({ ok: true })
  }
  if (post && action === 'logout') {
    const jar = await cookies()
    await d.collection('sessions').deleteOne({ digest: hash(jar.get('bm')?.value || '') })
    jar.delete('bm')
    return json({ ok: true })
  }
  if (post && action === 'presentation') {
    const raw = s.text.parse(body.token)
    if (raw.length !== 64) return denied()
    const lead = await store.findOne({
      kind: 'lead',
      reviewDigest: hash(raw),
      reviewUntil: { $gt: now },
    })
    if (!lead) return denied()
    const review = s.review.parse(lead.review)
    for (const field of ['before', 'after'] as const) {
      if (!review[field]) continue
      const file = await files.findOne({ _id: oid(review[field].split('/').pop()!), project: '' })
      review[field] = file ? 'data:' + file.mime + ';base64,' + file.data.buffer.toString('base64') : ''
    }
    return json(review)
  }
  const user = await current()
  const admin = user?.role === 'founder'
  if (!post && action === 'file') {
    const f = await files.findOne({ _id: oid(key) })
    if (!f) return fail('File not found.', 404)
    if (!admin) {
      const path = '/api/file/' + key
      if (f.project) {
        if (
          !user ||
          !(await store.findOne({ kind: 'project', _id: oid(f.project), client: user.login })) ||
          !(await store.findOne({ kind: 'entry', project: f.project, shared: true, image: path }))
        )
          return denied()
      } else if (
        !(await store.findOne({
          kind: 'publish',
          status: 'Published',
          $or: [{ image: path }, { gallery: path }],
        })) &&
        !(await d.collection('sites').findOne({ current: true, 'data.founders.image': path }))
      )
        return denied()
    }
    return new Response(new Uint8Array(f.data.buffer), {
      headers: {
        'Content-Type': f.mime,
        'Cache-Control': 'private, no-store',
        'Content-Disposition':
          f.mime === 'application/pdf' ? 'attachment; filename="document.pdf"' : 'inline',
      },
    })
  }
  if (!user) return fail('Sign in first.', 401)
  // Older records predate signing. Archive the first signed copy exactly once, even
  // when a client and a founder request the same original concurrently.
  async function documentBytes(b: WithId<Document>) {
    if (b.signature || b.issuedPdf) return original(b)
    const issued = await issuePdf(b)
    const saved = await store.updateOne(
      { _id: b._id, kind: 'bill', signature: { $exists: false }, issuedPdf: { $exists: false } },
      { $set: issued },
    )
    if (saved.modifiedCount) return issued.issuedPdf
    const winner = await store.findOne({ _id: b._id, kind: 'bill' })
    if (!winner) throw Error('Bill missing')
    return original(winner)
  }
  const author = user.name
  const projectFor = (id: string) =>
    store.findOne({ _id: oid(id), kind: 'project', ...(!admin ? { client: user.login } : {}) })
  if (!post && action === 'state') {
    if (admin) {
      const records = await store
        .find({}, { projection: { issuedPdf: 0 } })
        .sort({ created: -1 })
        .toArray()
      const config = await d.collection('sites').findOne({ current: true })
      const founders = await users.distinct('name', { role: 'founder' })
      const versions = await d.collection('history').find().sort({ _id: -1 }).limit(10).toArray()
      const clients = await users
        .find({ role: 'client' }, { projection: { login: 1, salt: 1 } })
        .toArray()
      return json({
        user,
        records,
        site: config?.data ?? defaults,
        revision: config?.revision ?? null,
        publishedBy: config?.author,
        founders,
        dashboards: {
          Cloudflare: process.env.STUDIO_CLOUDFLARE_URL || 'https://dash.cloudflare.com/',
          Vercel: process.env.STUDIO_VERCEL_URL || 'https://vercel.com/dashboard',
          'MongoDB Atlas': process.env.STUDIO_MONGODB_URL || 'https://cloud.mongodb.com/',
        },
        versions,
        clients: clients.filter((x) => x.salt).map((x) => x.login),
        smtp: mailReady(),
        imap: inboxReady(),
      })
    }
    const projects = await store
      .find({ kind: 'project', client: user.login }, { projection: { responsibilities: 0 } })
      .toArray()
    const records = await store
      .find(
        {
          project: { $in: projects.map((x) => String(x._id)) },
          kind: { $in: ['entry', 'bill'] },
          shared: true,
        },
        { projection: { issuedPdf: 0 } },
      )
      .sort({ created: -1 })
      .toArray()
    return json({ user, records: [...projects, ...records] })
  }
  if ((!post && action === 'pdf') || (post && action === 'verify-pdf')) {
    const b = await store.findOne({ _id: oid(key), kind: 'bill' })
    if (!b || (!admin && (!b.shared || !(await projectFor(b.project))))) return denied()
    if (post) {
      if (!b.signature) return fail('No signed original yet. Download a new copy to issue one.', 409)
      if (typeof body.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(body.sha256))
        return fail('Invalid file digest.')
      if (body.sha256 !== b.signature.sha256) return json({ valid: false })
      const valid = await verifySignature(original(b), b.signature.fingerprint)
      return json({ valid, signedAt: b.signature.signedAt, fingerprint: b.signature.fingerprint })
    }
    return new Response(new Uint8Array(await documentBytes(b)), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="' + b.number + '.pdf"',
        'Cache-Control': 'no-store',
      },
    })
  }
  if (!post) return fail('Unknown route.', 404)
  if (action === 'upload') {
    const form = await req.formData()
    const file = form.get('file'),
      project = String(form.get('project') || '')
    if (project ? !(await projectFor(project)) : !admin) return denied()
    if (!(file instanceof File) || file.size > 4000000) return fail('Choose a file under 4 MB.')
    const data = Buffer.from(await file.arrayBuffer())
    const mime =
      data.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
        ? 'image/png'
        : data.subarray(0, 3).toString('hex') === 'ffd8ff'
          ? 'image/jpeg'
          : data.toString('ascii', 8, 12) === 'WEBP'
            ? 'image/webp'
            : project && data.toString('ascii', 0, 5) === '%PDF-'
              ? 'application/pdf'
              : ''
    if (!mime) return fail('Use PNG, JPG or WebP. Projects also accept PDF.')
    const r = await files.insertOne({ data, mime, project, created, author, owner: user._id })
    return json({ path: '/api/file/' + r.insertedId })
  }
  const validImage = async (path: string, project = '') =>
    !path ||
    !!(await files.findOne(
      { _id: oid(path.split('/').pop()!), project, ...(!admin ? { owner: user._id } : {}) },
      { projection: { _id: 1 } },
    ))
  const insert = async (kind: string, data: object) => {
    const r = await store.insertOne({ ...data, kind, author, created, updated: created })
    return json({ id: r.insertedId })
  }
  if (action === 'entry') {
    const v = s.entry.parse(body)
    if (
      !(await projectFor(v.project)) ||
      !(await validImage(v.image, v.project)) ||
      (!admin && v.type !== 'Message')
    )
      return denied()
    const shared = !isPrivateEntry(v.type)
    return insert('entry', {
      ...v,
      shared,
      status: v.type === 'Approval' ? 'Pending' : ['Milestone', 'Task'].includes(v.type) ? 'Open' : '',
    })
  }
  if (action === 'decision') {
    const doc = await store.findOne({ _id: oid(body.id), kind: 'entry' })
    if (!doc || !(await projectFor(doc.project))) return denied()
    if (
      admin
        ? !['Task', 'Milestone'].includes(doc.type)
        : doc.type !== 'Approval' || !doc.shared || doc.status !== 'Pending'
    )
      return denied()
    const status = admin
      ? doc.status === 'Open'
        ? 'Done'
        : 'Open'
      : body.approve
        ? 'Approved'
        : 'Changes requested'
    const r = await store.updateOne(
      { _id: doc._id, status: doc.status },
      { $set: { status, updated: created, decidedBy: author } },
    )
    return r.modifiedCount ? json({ ok: true }) : fail('Already changed. Refresh to continue.', 409)
  }
  if (!admin) return denied()
  if (action === 'review') {
    const review = s.review.parse(body)
    if (!(await validImage(review.before)) || !(await validImage(review.after))) return denied()
    const raw = token()
    const result = await store.updateOne(
      { kind: 'lead', _id: oid(body.id) },
      { $set: { review, reviewDigest: hash(raw), reviewUntil: new Date(Date.now() + 604800000) } },
    )
    return result.matchedCount ? json({ path: '/review#' + raw }) : denied()
  }
  if (action === 'revoke') {
    await store.updateOne(
      { kind: 'lead', _id: oid(body.id) },
      { $unset: { reviewDigest: 1, reviewUntil: 1 } },
    )
    return json({ ok: true })
  }
  if (action === 'invite') {
    const p = await projectFor(body.project)
    if (!p) return denied()
    const raw = token()
    await users.updateOne(
      { login: p.client, role: 'client' },
      { $set: { name: p.name, invite: hash(raw), until: new Date(Date.now() + 86400000) } },
      { upsert: true },
    )
    return json({ path: '/portal#invite=' + raw })
  }
  if (action === 'triage') {
    // Change one field only. A colleague can update the stage while we assign the owner.
    const { id, field, previous, value } = s.triage.parse(body)
    if (field === 'owner' && value && !(await users.findOne({ role: 'founder', name: value })))
      return fail('Choose a founder from this studio.')
    const result = await store.updateOne(
      { _id: oid(id), kind: 'lead', [field]: previous },
      { $set: { [field]: value, updated: created, editor: author } },
    )
    return result.matchedCount
      ? json({ ok: true })
      : fail('This inquiry changed. Check the latest assignment and stage.', 409)
  }
  if (action === 'site') {
    const data = s.site.parse(body)
    for (const f of data.founders) if (!(await validImage(f.image))) return denied()
    // Old installations have a current document without a revision until the first publish.
    const revision = token()
    const base = body.revision === null ? null : s.text.parse(body.revision)
    const conflict = () =>
      fail('Another founder published changes. Review the latest settings before publishing.', 409)
    try {
      const prev = await d
        .collection('sites')
        .findOneAndUpdate(
          { current: true, revision: base },
          { $set: { data, author, created, revision } },
          { upsert: base === null },
        )
      if (!prev && base !== null) return conflict()
      await d.collection('history').insertOne({ data: prev?.data ?? defaults, author, created })
      return json({ revision })
    } catch (e) {
      if (e instanceof MongoServerError && e.code === 11000) return conflict()
      throw e
    }
  }
  if (['lead', 'project', 'publish'].includes(action)) {
    const data =
      action === 'lead'
        ? s.lead.parse(body)
        : action === 'project'
          ? s.project.parse(body)
          : s.publish.parse(body)
    if ('linkedProject' in data && data.linkedProject && !(await projectFor(data.linkedProject)))
      return fail('Choose an existing Studio project.')
    if ('image' in data && !(await validImage(data.image))) return denied()
    if ('gallery' in data)
      for (const image of data.gallery) if (!(await validImage(image))) return denied()
    if (
      action === 'lead' &&
      'owner' in data &&
      data.owner &&
      !(await users.findOne({ role: 'founder', name: data.owner }))
    )
      return fail('Choose a founder from this studio.')
    if (!body.id) return insert(action, data)
    const result = await store.updateOne(
      {
        _id: oid(body.id),
        kind: action,
        ...('client' in data ? { client: data.client } : {}),
        ...(action === 'lead' && { updated: s.text.parse(body.updated) }),
      },
      { $set: { ...data, updated: created, editor: author } },
    )
    if (!result.matchedCount && action === 'lead')
      return fail(
        'Another founder changed this inquiry. Reopen the contact to review their changes.',
        409,
      )
    return result.matchedCount ? json({ id: body.id }) : fail('Unable to update this record.')
  }
  if (action === 'bill') {
    const v = s.bill.parse(body)
    const p = await projectFor(v.project)
    if (!p) return denied()
    const subtotal = cents(v.lines.reduce((a, l) => a + cents(l.qty * l.rate), 0)),
      total = cents(subtotal + v.tax - v.discount),
      balance = cents(total - v.paid - v.tds)
    if (balance < 0 || total < 0) return fail('Check the discount, payments and TDS amounts.')
    if (!process.env.PDF_SIGNING_IDENTITY) throw new SigningUnavailable()
    const counter = await d
      .collection('counts')
      .findOneAndUpdate(
        { type: 'billing' },
        { $inc: { value: 1 } },
        { upsert: true, returnDocument: 'after' },
      )
    const number = 'BM-' + created.slice(0, 4) + '-' + String(counter!.value).padStart(4, '0')
    const bill = {
      ...v,
      subtotal,
      total,
      balance,
      number,
      name: p.name,
      client: p.client,
      shared: false,
      created,
    }
    return insert('bill', { ...bill, ...(await issuePdf(bill)) })
  }
  if (action === 'payment') {
    const v = s.payment.parse(body)
    const bill = await store.findOne({ _id: oid(v.id), kind: 'bill', type: 'Invoice' })
    if (!bill) return denied()
    const due = bill.outstanding ?? bill.balance
    const outstanding = cents(due - v.amount - v.tds)
    if (outstanding < 0 || outstanding >= due)
      return fail('Enter a positive payment within the remaining balance.')
    const payments = [
      ...(bill.payments || []),
      { amount: v.amount, tds: v.tds, reference: v.reference, created, author },
    ]
    const result = await store.updateOne(
      { _id: bill._id, outstanding: bill.outstanding ?? null },
      { $set: { payments, outstanding, updated: created } },
    )
    return result.modifiedCount
      ? json({ ok: true })
      : fail('Payment history changed. Refresh first.', 409)
  }
  if (action === 'share') {
    const r = await store.updateOne(
      { _id: oid(body.id), kind: 'bill' },
      { $set: { shared: true, updated: created } },
    )
    return r.matchedCount ? json({ ok: true }) : denied()
  }
  if (action === 'sync') {
    if (!inboxReady()) return fail('Connect IMAP first.')
    await sync(d)
    return json({ ok: true })
  }
  if (action === 'mail') {
    const v = s.outgoing.parse(body)
    if (!mailReady()) return fail('Connect the company mailbox first.')
    const attached = []
    if (v.attachment) {
      const b = await store.findOne({ _id: oid(v.attachment), kind: 'bill', client: v.email })
      if (!b) return denied()
      attached.push({ filename: b.number + '.pdf', content: await documentBytes(b) })
    }
    const messageId = await send(v.email, v.subject, v.body, v.reply, attached)
    return insert('mail', { ...v, messageId, status: 'Sent' })
  }
  return fail('Unknown action.', 404)
}
async function api(req: NextRequest) {
  try {
    return await withDatabase(() => handle(req))
  } catch (e) {
    if (e instanceof SigningUnavailable)
      return fail(
        'PDF signing is unavailable. Ask a founder to check the server signing certificate.',
        503,
      )
    if (e instanceof ZodError)
      return fail('Check the ' + e.issues[0].path.join(' ') + ' field. ' + e.issues[0].message)
    if (e instanceof SyntaxError) return fail('Invalid request.')
    console.error(
      'API failure',
      req.nextUrl.pathname.split('/')[2],
      e instanceof Error ? e.name : 'error',
    )
    return fail('The operation could not be completed. Check the server configuration.', 500)
  }
}
export { api as GET, api as POST }
