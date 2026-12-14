import { createIdentity } from '../scripts/signing-key.mjs'
import { MongoMemoryServer } from 'mongodb-memory-server-core'
import { MongoClient } from 'mongodb'
import { spawn } from 'node:child_process'
import { ContentInfo, SignedData } from 'pkijs'
import { randomBytes, createHash, verify as checkSignature, X509Certificate } from 'node:crypto'
import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
const identity = await createIdentity('BitMasters test')
const mongo = await MongoMemoryServer.create({ binary: { version: '8.0.12' } })
const uri = mongo.getUri('test')
const client = await new MongoClient(uri).connect()
const port = String(35000 + Math.floor(Math.random() * 5000))
const base = 'http://127.0.0.1:' + port
const worker = process.argv.includes('--worker')
const args = worker
  ? [
      'node_modules/wrangler/bin/wrangler.js',
      'dev',
      '--local',
      '--ip',
      '127.0.0.1',
      '--port',
      port,
      '--var',
      'MONGODB_URI:' + uri,
      '--var',
      'SITE_URL:' + base,
      '--var',
      'PDF_SIGNING_IDENTITY:' + identity,
    ]
  : ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', port]
const proc = spawn(process.execPath, args, {
  stdio: 'inherit',
  env: {
    ...process.env,
    WRANGLER_HIDE_BANNER: 'true',
    CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false',
    MONGODB_URI: uri,
    PDF_SIGNING_IDENTITY: identity,
    SITE_URL: base,
    MAIL_USER: '',
    MAIL_PASSWORD: '',
    SMTP_HOST: '',
    IMAP_HOST: '',
  },
})
function agent() {
  let cookie = ''
  return async (path, body, status = 200) => {
    const upload = body instanceof FormData
    const r = await fetch(base + '/api/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { origin: base, cookie, ...(upload ? {} : { 'content-type': 'application/json' }) },
      body: body ? (upload ? body : JSON.stringify(body)) : undefined,
    })
    if (r.headers.get('set-cookie')) cookie = r.headers.get('set-cookie').split(';')[0]
    if (r.status !== status)
      throw Error(path + ' ' + r.status + ' expected ' + status + ' ' + (await r.text()).slice(0, 180))
    return r.headers.get('content-type').includes('json') ? r.json() : Buffer.from(await r.arrayBuffer())
  }
}
try {
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(base + '/portal')).ok) break
    } catch {}
    await wait(150)
  }
  const guest = agent(),
    founder = agent(),
    customer = agent(),
    other = agent()
  await guest('state', null, 401)
  const invite = randomBytes(32).toString('hex'),
    password = randomBytes(24).toString('hex')
  await client
    .db()
    .collection('users')
    .insertOne({
      login: 'tester',
      name: 'Test founder',
      role: 'founder',
      invite: createHash('sha256').update(invite).digest('hex'),
      until: new Date(Date.now() + 300000),
    })
  await founder('claim', { invite, password, role: 'founder' })
  await guest('claim', { invite, password, role: 'founder' }, 400)
  await founder('logout', {})
  await founder('state', null, 401)
  await founder('login', { login: 'tester', password, role: 'founder' })
  const email = 'client@example.test',
    name = 'Test client'
  const inquiry = {
    name,
    email,
    phone: '0000000000',
    method: 'Email',
    timing: 'Weekdays, 4–6 pm IST',
    body: 'Design a website',
    url: '',
    budget: '',
    deadline: '',
    type: 'Website',
    company: '',
  }
  await guest('inquiry', { ...inquiry, timing: 'evening' }, 400)
  await guest('inquiry', { ...inquiry, timing: '' }, 400)
  await guest('inquiry', inquiry)
  const state = await founder('state')
  assert.equal(state.records[0].email, email)
  const leadID = state.records[0]._id
  assert.equal(state.records[0].timing, inquiry.timing)
  assert.equal(Object.keys(state.dashboards).length, 3)
  assert.ok(!('dashboards' in (await guest('theme'))))
  const colleague = agent()
  const invite2 = randomBytes(32).toString('hex')
  await client
    .db()
    .collection('users')
    .insertOne({
      login: 'colleague',
      name: 'Second founder',
      role: 'founder',
      invite: createHash('sha256').update(invite2).digest('hex'),
      until: new Date(Date.now() + 300000),
    })
  await colleague('claim', { invite: invite2, password, role: 'founder' })
  assert.ok((await founder('state')).founders.includes('Second founder'))
  const assign = { id: leadID, field: 'owner', previous: '', value: state.user.name }
  await guest('triage', assign, 401)
  await founder('triage', { ...assign, value: 'Unknown founder' }, 400)
  await founder('triage', { ...assign, field: 'status', value: 'Unknown' }, 400)
  await founder('triage', assign)
  await colleague('triage', { ...assign, value: 'Second founder' }, 409)
  await colleague('triage', { id: leadID, field: 'status', previous: 'New inquiry', value: 'Meeting' })
  const updated = (await founder('state')).records[0]
  assert.equal(updated.owner, state.user.name)
  assert.equal(updated.status, 'Meeting')
  assert.equal(updated.editor, 'Second founder')
  assert.equal(updated.body, inquiry.body)
  await founder('lead', { ...state.records[0], id: leadID }, 409)
  await colleague('triage', { ...assign, previous: state.user.name, value: '' })
  const unassigned = (await founder('state')).records[0]
  assert.equal(unassigned.owner, '')
  await founder('lead', {
    ...unassigned,
    id: leadID,
    owner: 'Second founder',
    notes: 'Ask about delivery',
  })
  const assigned = (await colleague('state')).records[0]
  assert.equal(assigned.owner, 'Second founder')
  assert.equal(assigned.notes, 'Ask about delivery')
  assert.equal(assigned.timing, inquiry.timing)
  console.log('PASS callback windows, founder assignment, stage and stale inquiry protection')
  const review = await founder('review', {
    id: leadID,
    business: 'Sample',
    findings: 'Small text',
    proposal: 'Increase font size',
    timeline: 'One week',
    before: '',
    after: '',
  })
  const token = review.path.split('#')[1]
  const presentation = await guest('presentation', { token })
  assert.equal(presentation.findings, 'Small text')
  assert.equal(presentation.email, undefined)
  await founder('revoke', { id: leadID })
  await guest('presentation', { token }, 403)
  console.log('PASS review sharing and revocation')
  let revision = state.revision
  async function publishTheme(theme) {
    const published = await founder('site', { ...state.site, theme, revision })
    revision = published.revision
  }
  await publishTheme('Glacier')
  await colleague('site', { ...state.site, revision: state.revision }, 409)
  const shared = await colleague('state')
  assert.equal(shared.site.theme, 'Glacier')
  assert.equal(shared.revision, revision)
  assert.equal(shared.publishedBy, state.user.name)
  assert.equal((await guest('theme')).theme, 'Glacier')
  assert.match(await (await fetch(base)).text(), /Glacier/)
  // These first-party demos must remain reachable regardless of the published portfolio.
  const catalog = [
    'loupe',
    'pneumatic',
    'cutaway',
    'split',
    'bloom',
    'loop',
    'gully',
    'torsion',
    'open-file',
  ]
  for (const slug of catalog) {
    const response = await fetch(base + '/catalog/' + slug + '/index.html')
    assert.equal(response.status, 200, slug)
    const html = await response.text()
    assert.match(html, /href="\/#catalog"/)
    assert.match(html, /content="noindex"/)
    for (const suffix of ['-320', '-960', '-1600', '']) {
      const cover = await fetch(base + '/catalog/previews/' + slug + suffix + '.webp')
      assert.equal(cover.status, 200, slug + suffix)
      assert.equal(cover.headers.get('content-type'), 'image/webp', slug + suffix)
      await cover.arrayBuffer()
    }
    for (const [, asset] of html.matchAll(/(?:href|src)="([^"]+\.(?:js|css|svg|webp))"/g)) {
      const file = await fetch(new URL(asset, response.url))
      assert.equal(file.status, 200, slug + ' / ' + asset)
      await file.arrayBuffer()
    }
  }
  console.log('PASS nine catalog demos and previews')
  for (const theme of [
    'Relay',
    'Flux',
    'Monsoon',
    'Assembly',
    'Nocturne',
    'Glacier',
    'Halo',
    'Switch',
    'Odyssey',
    'Contour',
    'Grove',
  ]) {
    const preview = await (await fetch(base + '/?theme=' + theme.toLowerCase())).text()
    assert.match(preview, new RegExp('class="public ' + theme + '"'))
    assert.match(preview, /class="portfolio"/)
    assert.doesNotMatch(
      preview,
      /Available for new projects|Booking future projects|Open for commissions|Open for projects/,
    )
    if (['Contour', 'Flux', 'Relay', 'Monsoon'].includes(theme)) {
      const menu = preview.match(/class="edition-toggle"[^>]*aria-controls="([^"]+)"/)
      assert.ok(menu && preview.includes('<nav id="' + menu[1] + '" aria-label="Main"'), theme)
    }
    assert.equal(preview.match(/id="catalog"/g)?.length, 1, theme)
    // The Catalog must be reachable from the opening navigation and independent of Work.
    const workId = theme === 'Contour' ? 'prints' : 'work'
    const workStart = preview.indexOf('id="' + workId + '"')
    const workEnd = preview.indexOf('</section>', workStart)
    const catalogStart = preview.indexOf('id="catalog"')
    assert.ok(workStart >= 0 && workEnd > workStart && catalogStart > workEnd, theme)
    assert.match(preview.slice(0, workStart), /href="#catalog"|aria-controls="catalog"/)
    const section = preview.slice(catalogStart, preview.indexOf('</section>', catalogStart))
    assert.match(section, /id="catalog-title">Catalog<\/h2>/)
    assert.match(section, /Try our interactive designs/)
    assert.doesNotMatch(section, /fictional businesses/i)
    const picker = section.slice(
      section.indexOf('class="demo-picker"'),
      section.indexOf('class="demo-stage"'),
    )
    assert.equal(picker.match(/aria-pressed="/g)?.length, catalog.length, theme)
    assert.equal(picker.match(/aria-pressed="true"/g)?.length, 1, theme)
    const lead = picker.match(/aria-label="([^"]+)"[^>]*aria-pressed="true"/)?.[1]
    assert.ok(lead && section.includes(`Use ${lead} as a project reference`), theme)
    assert.ok(section.includes(`Open demo for ${lead} in a new tab`), theme)
    assert.match(section, /aria-label="Previous demo"/)
    assert.match(section, /aria-label="Next demo"/)
    for (const slug of catalog) {
      assert.ok(section.includes('href="/catalog/' + slug + '/index.html"'), theme + ' / ' + slug)
      assert.ok(section.includes('/catalog/previews/' + slug + '.webp 2400w'), theme + ' / ' + slug)
    }
    assert.match(preview, /Project details/)
    assert.match(preview, /In-house/)
    if (['Relay', 'Flux', 'Monsoon'].includes(theme)) {
      for (const id of ['services', 'work', 'catalog', 'studio', 'contact']) {
        assert.ok(
          preview.includes('href="#' + id + '"') && preview.includes('id="' + id + '"'),
          theme + id,
        )
      }
      assert.equal(preview.match(/class="story-sequence"/g)?.length, state.site.services.length)
    }
    assert.equal(preview.includes('class="harbour-lights"><canvas'), theme === 'Monsoon', theme)
    if (theme === 'Flux') assert.match(preview, /class="story-art"[^>]*><canvas/)
    if (theme === 'Relay' || theme === 'Monsoon') {
      const assets = [...preview.matchAll(/src="(\/(?:relay|monsoon)\/[^"]+\.webp)"/g)]
      assert.equal(assets.length, theme === 'Relay' ? 8 : 1)
      for (const [, path] of assets) {
        const art = await fetch(base + path)
        assert.equal(art.headers.get('content-type'), 'image/webp', path)
        await art.arrayBuffer()
      }
    }
    if (theme === 'Halo') {
      assert.match(preview, /Trefoil sculpture/)
      assert.match(preview, /class="halo-rings"/)
      for (const section of ['work', 'services', 'studio', 'contact']) {
        assert.ok(preview.includes('id="' + section + '"'))
      }
    }
    if (theme === 'Contour') {
      assert.match(preview, /Redraw/)
      assert.doesNotMatch(preview, /Line study/)
      assert.match(preview, /href="#prints"/)
      assert.equal(preview.match(/class="ink-plate"/g)?.length, state.site.services.length)
      assert.match(preview, /href="#folds"/)
      assert.match(preview, /id="signatures"/)
      assert.doesNotMatch(preview, /Inside the mark/i)
    }
    if (theme === 'Grove') {
      assert.match(preview, /Visit the garden/)
      for (const id of ['services', 'work', 'catalog', 'team', 'contact']) {
        assert.ok(preview.includes('href="#' + id + '"'))
        assert.ok(preview.includes('id="' + id + '"'))
      }
      assert.doesNotMatch(preview, /Inside the mark/i)
    }
    if (theme === 'Odyssey') {
      assert.match(preview, /Film position.*id="work".*Selected projects/s)
      assert.match(preview, /Next chapter/)
      assert.doesNotMatch(preview, /Choose a service|Production notes/)
      assert.doesNotMatch(preview, /Inside the mark/i)
    }
    assert.equal((await guest('theme')).theme, 'Glacier')
    await publishTheme(theme)
    assert.equal((await guest('theme')).theme, theme)
    await publishTheme('Glacier')
  }
  await colleague('site', { ...state.site, revision: shared.revision }, 409)
  await founder('site', { ...state.site, theme: 'Unknown', revision }, 400)
  assert.match(await (await fetch(base + '/?theme=Unknown')).text(), /class="public Glacier"/)
  console.log('PASS login, account activation, sign-out, inquiry, theme previews and publication')
  const projectData = {
    title: 'Test website',
    name,
    client: email,
    body: 'Website scope',
    deadline: '',
    owner: '',
    url: '',
    status: 'Design',
    progress: 30,
    responsibilities: [{ name: 'Test founder', part: 'Private release work' }],
  }
  const { id: project } = await founder('project', projectData)
  const { id: second } = await founder('project', { ...projectData, client: 'other@example.test' })
  for (const [who, p] of [
    [customer, project],
    [other, second],
  ]) {
    const { path } = await founder('invite', { project: p })
    await who('claim', { invite: path.split('=')[1], password, role: 'client' })
  }
  await customer('triage', assign, 403)
  const portalState = await customer('state')
  assert.equal(portalState.dashboards, undefined)
  assert.equal(portalState.founders, undefined)
  assert.equal(portalState.records[0].responsibilities, undefined)
  assert.equal(
    (await founder('state')).records.find((x) => x._id === project).responsibilities[0].part,
    'Private release work',
  )
  const data = { project, type: 'Note', body: 'Confidential', owner: '', deadline: '', image: '' }
  const upload = new FormData()
  upload.append('file', new Blob([Buffer.from('89504e470d0a1a0a', 'hex')]), 'test.png')
  upload.append('project', project)
  const image = (await founder('upload', upload)).path
  await founder('entry', { ...data, image })
  for (const type of ['Meeting', 'Change']) {
    const log = { ...data, type, occurredOn: '2026-12-12', body: 'Internal ' + type }
    await customer('entry', log, 403)
    await founder('entry', log)
    assert.equal((await founder('state')).records.find((x) => x.type === type).shared, false)
    assert.equal(
      (await customer('state')).records.some((x) => x.type === type),
      false,
    )
  }
  await customer(image.slice(5), null, 403)
  await customer('entry', { ...data, type: 'Message', image }, 403)
  await customer('project', projectData, 403)
  await customer('entry', data, 403)
  await other('entry', { ...data, type: 'Message' }, 403)
  await customer('entry', { ...data, type: 'Message', body: 'Hello' })
  const { id } = await founder('entry', { ...data, image, type: 'Approval', body: 'Review layout' })
  await customer(image.slice(5))
  await other(image.slice(5), null, 403)
  await other('decision', { id, approve: true }, 403)
  await customer('decision', { id, approve: true })
  assert.equal(
    (await customer('state')).records.some((x) => x.status === 'Approved'),
    true,
  )
  assert.equal(JSON.stringify(await customer('state')).includes('Confidential'), false)
  assert.equal((await other('state')).records.length, 1)
  console.log('PASS portal separation, private notes, protected uploads, messages and approvals')
  const billInput = {
    type: 'Invoice',
    project,
    title: 'Design',
    lines: [{ item: 'Design', rate: 7500, qty: 2 }],
    details: 'Transfer',
    deadline: '',
    tax: 0,
    discount: 0,
    paid: 12000,
    tds: 1500,
    body: 'Thank you',
  }
  const bill = await founder('bill', billInput)
  await customer('pdf/' + bill.id, null, 403)
  const hashFile = (bytes) => createHash('sha256').update(bytes).digest('hex')
  const archived = await client.db().collection('records').findOne({ kind: 'bill' })
  assert.equal(archived.signature.sha256, hashFile(archived.issuedPdf.buffer))
  const verifyPath = 'verify-pdf/' + bill.id
  const proof = { sha256: archived.signature.sha256 }
  await guest(verifyPath, proof, 401)
  await customer(verifyPath, proof, 403)
  await founder('share', { id: bill.id })
  const pdf = await customer('pdf/' + bill.id)
  assert.equal(pdf.toString('ascii', 0, 4), '%PDF')
  assert.equal(hashFile(pdf), proof.sha256)
  const bytes = pdf.toString('latin1')
  assert.match(bytes, /\/FT \/Sig/)
  const [, start, end, tail] = bytes.match(/\/ByteRange \[0 (\d+) (\d+) (\d+)\]/).map(Number)
  assert.equal(end + tail, pdf.length)
  const cms = ContentInfo.fromBER(Buffer.from(bytes.slice(start + 1, end - 1), 'hex'))
  const envelope = new SignedData({ schema: cms.content })
  const signed = Buffer.concat([pdf.subarray(0, start), pdf.subarray(end)])
  const pinned = new X509Certificate(Buffer.from(identity.split('.')[1], 'base64'))
  const proofBytes = Buffer.from(envelope.signerInfos[0].signature.valueBlock.valueHexView)
  assert.ok(checkSignature('SHA256', signed, pinned.publicKey, proofBytes))
  signed[7] ^= 1
  assert.ok(!checkSignature('SHA256', signed, pinned.publicKey, proofBytes))
  assert.equal((await customer(verifyPath, proof)).valid, true)
  await other(verifyPath, proof, 403)
  await founder(verifyPath, { sha256: '' }, 400)
  const changed = Buffer.from(pdf)
  changed[end - 2] ^= 1
  for (const copy of [changed, Buffer.concat([pdf, Buffer.from('extra')]), signed]) {
    assert.equal((await founder(verifyPath, { sha256: hashFile(copy) })).valid, false)
  }
  assert.ok(!(await founder('state')).records.some((x) => x.issuedPdf))
  assert.ok(!(await customer('state')).records.some((x) => x.issuedPdf))
  console.log('PASS pinned PDF signature, tampering, trailing bytes and copy verification')
  assert.equal((await customer('state')).records.find((x) => x.kind === 'bill').balance, 1500)
  await other('pdf/' + bill.id, null, 403)
  await founder('payment', { id: bill.id, amount: 1400, tds: 100, reference: 'Test transfer' })
  await founder('payment', { id: bill.id, amount: 1, tds: 0, reference: '' }, 400)
  const paid = (await customer('state')).records.find((x) => x.kind === 'bill')
  assert.equal(paid.outstanding, 0)
  assert.equal(paid.balance, 1500)
  assert.equal(paid.payments.length, 1)
  assert.deepEqual(await founder('pdf/' + bill.id), pdf)
  assert.deepEqual(await customer('pdf/' + bill.id), pdf)
  for (const type of ['Quotation', 'Receipt']) {
    const issued = await founder('bill', { ...billInput, type })
    const copy = await founder('pdf/' + issued.id)
    const verified = await founder('verify-pdf/' + issued.id, { sha256: hashFile(copy) })
    assert.equal(verified.valid, true)
    assert.equal(verified.fingerprint, archived.signature.fingerprint)
    assert.equal((await founder(verifyPath, { sha256: hashFile(copy) })).valid, false)
  }
  const legacy = { ...archived, number: 'BM-LEGACY', shared: true }
  delete legacy._id
  delete legacy.issuedPdf
  delete legacy.signature
  const { insertedId } = await client.db().collection('records').insertOne(legacy)
  await founder('verify-pdf/' + insertedId, proof, 409)
  const firstCopies = await Promise.all([founder('pdf/' + insertedId), customer('pdf/' + insertedId)])
  assert.deepEqual(firstCopies[0], firstCopies[1])
  console.log('PASS quotations, receipts, stable originals and legacy issuance')
  const galleryUpload = new FormData()
  galleryUpload.append('file', upload.get('file'))
  const picture = (await founder('upload', galleryUpload)).path
  const work = {
    title: 'Internal example',
    type: 'Project',
    category: 'Site',
    body: 'QA',
    credit: 'Test',
    url: '',
    image: '',
    gallery: [picture],
    status: 'Draft',
  }
  await founder('publish', { ...work, origin: 'Personal project' }, 400)
  await founder('publish', { ...work, linkedProject: leadID }, 400)
  await founder('publish', { ...work, linkedProject: project, image }, 403)
  await customer('publish', { ...work, linkedProject: project }, 403)
  await founder('publish', { ...work, type: 'Testimonial', body: '' }, 400)
  const testimonial = await founder('publish', {
    ...work,
    type: 'Testimonial',
    title: 'A reviewer',
    body: 'Our approved quote',
    status: 'Published',
  })
  const quote = (await founder('state')).records.find((x) => x._id === testimonial.id)
  assert.deepEqual(quote.gallery, [])
  assert.equal(quote.linkedProject, '')
  assert.match(await (await fetch(base)).text(), /Our approved quote/)
  const posted = await founder('publish', work)
  await guest(picture.slice(5), null, 403)
  await founder('publish', { ...work, id: posted.id, status: 'Published' })
  await guest(picture.slice(5))
  assert.match(await (await fetch(base)).text(), /Internal example/)
  const odyssey = await (await fetch(base + '/?theme=Odyssey')).text()
  assert.match(odyssey, /Film position.*id="work".*Internal example/s)
  assert.doesNotMatch(odyssey, /In-house/)
  const contour = await (await fetch(base + '/?theme=Contour')).text()
  assert.match(contour, /href="#prints"/)
  assert.match(contour, /id="folds".*id="prints".*Internal example.*id="signatures"/s)
  await founder('publish', {
    ...work,
    id: posted.id,
    status: 'Published',
    soloFounder: 'Private owner',
    credit: 'Private credit',
  })
  const saved = (await founder('state')).records.find((r) => r._id === posted.id)
  assert.equal(saved.soloFounder, 'Private owner')
  const page = await (await fetch(base)).text()
  assert.match(page, /Internal example/)
  assert.doesNotMatch(page, /Private owner|Private credit|soloFounder/)
  await founder('publish', { ...work, id: posted.id, status: 'Published' })
  assert.equal((await founder('state')).records.find((r) => r._id === posted.id).soloFounder, '')
  await founder('publish', {
    ...work,
    id: posted.id,
    status: 'Published',
    origin: 'Team project',
    linkedProject: project,
    contributors: 'Private contributors',
    url: 'https://example.test/public-work',
  })
  const linked = (await founder('state')).records.find((x) => x._id === posted.id)
  assert.equal(linked.linkedProject, project)
  const publicPage = await (await fetch(base)).text()
  assert.match(publicPage, /Team project/)
  assert.match(publicPage, /https:\/\/example.test\/public-work/)
  assert.ok(!publicPage.includes(project))
  assert.doesNotMatch(
    publicPage,
    /Private contributors|Internal Meeting|Private release work|client@example.test|Website scope/,
  )
  await founder('publish', {
    ...work,
    id: posted.id,
    origin: 'Independent client work',
    soloFounder: 'Private owner',
    status: 'Published',
  })
  assert.match(await (await fetch(base)).text(), /Independent client work/)
  console.log('PASS portfolio origins, links, attribution, testimonials and published media')
  console.log('PASS billing calculations, PDF and sharing rules')
} finally {
  proc.kill('SIGTERM')
  await client.close()
  await mongo.stop()
}
