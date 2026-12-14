'use client'
import { useEffect, useEffectEvent, useState, useRef } from 'react'
import {
  LayoutGrid,
  Clock3,
  Phone,
  ExternalLink,
  Search,
  Sun,
  Moon,
  Inbox,
  Folder,
  Mail,
  CalendarDays,
  PanelsTopLeft,
  SlidersHorizontal,
  LogOut,
  ArrowUpRight,
  Plus,
  RefreshCw,
  FileText,
  ArrowLeft,
  Check,
  Lock,
  Paperclip,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react'
import { PortfolioDesk, PublicationEditor } from './PortfolioDesk'
import { isPrivateEntry, journalTypes } from '@/lib/projects'
import { Appearance } from './Appearance'
import { ReviewForm } from './Review'
import { Brand } from './Mark'
import {
  api,
  ApiError,
  Editor,
  FilePicker,
  Login,
  form,
  money,
  type RecordData,
  type Run,
} from './forms'
import { defaults, type Site } from '@/lib/content'
import { statuses } from '@/lib/inquiries'
import './workspace.css'

const nav = [
  ['Overview', LayoutGrid],
  ['Inquiries', Inbox],
  ['Projects', Folder],
  ['Schedule', CalendarDays],
  ['Mailbox', Mail],
  ['Documents', FileText],
  ['Portfolio', PanelsTopLeft],
  ['Appearance', SlidersHorizontal],
] as const
const date = (v: string) =>
  v
    ? new Date(v).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Kolkata',
      })
    : ''
const empty = (title: string) => <div className="empty">{title}</div>
function Attachment({ path }: { path: string }) {
  const [file, isFile] = useState(false)
  return (
    <a className="attachment" target="_blank" rel="noreferrer" href={path}>
      {file ? (
        <>
          <Paperclip size={16} />
          Download attachment
        </>
      ) : (
        <img src={path} alt="Project attachment" onError={() => isFile(true)} />
      )}
    </a>
  )
}
function PdfCheck({ bill }: { bill: RecordData }) {
  const [result, setResult] = useState('')
  const [busy, setBusy] = useState(false)
  const [verified, setVerified] = useState(false)
  const [fingerprint, setFingerprint] = useState('')
  async function check(file: File) {
    setVerified(false)
    setFingerprint('')
    if (file.size > 5000000 || !file.size) {
      setResult('Choose a PDF up to 5 MB.')
      return
    }
    setBusy(true)
    setResult('Checking the signature…')
    try {
      const hash = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
      const sha256 = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('')
      const response = await api('verify-pdf/' + bill._id, { sha256 })
      setVerified(response.valid)
      if (response.valid) setFingerprint(response.fingerprint)
      setResult(
        response.valid
          ? 'Exact match. BitMasters signed this copy on ' + date(response.signedAt) + ' IST.'
          : 'This file does not match the signed original for ' +
              bill.number +
              '. Check the document number or download a fresh copy.',
      )
    } catch (e) {
      setResult(e instanceof ApiError ? e.message : 'Verification unavailable. Try again over HTTPS.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <details className="pdf-check">
      <summary>
        <ShieldCheck size={17} /> Verify a PDF
      </summary>
      <p>Choose your copy of {bill.number}. Only its SHA-256 hash leaves your device.</p>
      <input
        type="file"
        accept=".pdf,application/pdf"
        aria-label={'Check a copy of ' + bill.number}
        disabled={busy}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void check(file)
          else {
            setResult('')
            setFingerprint('')
          }
        }}
      />
      <div role="status" data-match={verified}>
        {result}
      </div>
      {fingerprint && (
        <small>
          Signing certificate · SHA-256 <code>{fingerprint}</code>
        </small>
      )}
    </details>
  )
}
export default function Workspace({ admin }: { admin: boolean }) {
  const [dark, setDark] = useState(false)
  useEffect(() => {
    if (!admin) return
    let mode
    try {
      mode = localStorage.getItem('studio-mode')
    } catch {}
    setDark(mode ? mode === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches)
  }, [admin])
  const toggle = admin && (
    <button
      type="button"
      className="studio-mode"
      aria-label="Dark mode"
      aria-pressed={dark}
      title={dark ? 'Use light mode' : 'Use dark mode'}
      onClick={() => {
        setDark(!dark)
        try {
          localStorage.setItem('studio-mode', dark ? 'light' : 'dark')
        } catch {}
      }}
    >
      {dark ? <Sun size={19} /> : <Moon size={19} />}
    </button>
  )
  const [state, setState] = useState<RecordData | null>(null),
    [ready, setReady] = useState(false),
    [invite, setInvite] = useState(''),
    [busy, setBusy] = useState(false),
    [notice, say] = useState(''),
    [error, warn] = useState('')
  const [tab, select] = useState(admin ? 'Overview' : 'Projects'),
    [pid, focus] = useState(''),
    [editor, edit] = useState<{ mode: string; item?: RecordData } | null>(null),
    [link, setLink] = useState(''),
    [query, search] = useState(''),
    [kind, setKind] = useState(admin ? 'Note' : 'Message'),
    [draft, bump] = useState(0)
  const lock = useRef(false)
  const [refreshing, setRefreshing] = useState(false)
  const [lastSync, setLastSync] = useState(0)
  const [publication, setPublication] = useState('Project')
  const [journal, setJournal] = useState('All')
  const [queue, setQueue] = useState('All')
  const request = useRef(0)
  async function refresh(source: 'manual' | 'initial' | 'save' | 'focus' = 'initial') {
    const id = ++request.current
    setRefreshing(true)
    if (source === 'manual') {
      warn('')
      say('')
    }
    try {
      const data = await api('state')
      // A slow response must never replace the result of a newer refresh.
      if (id !== request.current) return false
      setState(data)
      warn((current) =>
        current.startsWith('Could not refresh.') || current.startsWith('Saved, but') ? '' : current,
      )
      setLastSync(Date.now())
      if (source === 'manual') say('Up to date')
      if (!admin && !pid) {
        const p = data.records.filter((x: RecordData) => x.kind === 'project')
        if (p.length === 1) focus(p[0]._id)
      }
      return true
    } catch (e) {
      if (id !== request.current) return false
      if (e instanceof ApiError && e.status === 401) {
        setState(null)
        if (source !== 'initial') warn('Your session expired. Sign in again.')
      } else {
        warn(
          (source === 'save' ? 'Saved, but the latest data could not load. ' : 'Could not refresh. ') +
            'Check your connection and try again.',
        )
      }
      return false
    } finally {
      if (id === request.current) {
        setRefreshing(false)
        setReady(true)
      }
    }
  }
  const syncOnFocus = useEffectEvent(() => {
    if (
      admin &&
      state &&
      !document.hidden &&
      !lock.current &&
      !refreshing &&
      Date.now() - lastSync > 10000
    )
      void refresh('focus')
  })
  useEffect(() => {
    const check = () => syncOnFocus()
    window.addEventListener('focus', check)
    return () => window.removeEventListener('focus', check)
  }, [])
  useEffect(() => {
    const token = new URLSearchParams(location.hash.slice(1)).get('invite')
    if (token) {
      setInvite(token)
      setReady(true)
    } else void refresh()
  }, [])
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => say(''), 4200)
      return () => clearTimeout(timer)
    }
  }, [notice])
  function go(t: string, id = '') {
    setQueue('All')
    setJournal('All')
    setKind(admin ? 'Note' : 'Message')
    if (t === 'Portfolio') setPublication('Project')
    select(t)
    focus(id)
    edit(null)
    setLink('')
    search('')
    warn('')
    window.scrollTo(0, 0)
  }
  const run: Run = async (action, data, done) => {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    warn('')
    say('')
    try {
      const result = await api(action, data)
      if (['claim', 'login', 'logout'].includes(action)) {
        done?.(result)
        return
      }
      const synced = await refresh('save')
      done?.(result)
      if (!synced) return
      if (action === 'triage') {
        if (data.field === 'status') say('Stage updated')
        else say(data.value ? 'Assigned to ' + data.value : 'Assignment removed')
      } else {
        const messages: Record<string, string> = {
          mail: 'Email sent',
          sync: 'Mailbox synced',
          site: 'Published',
        }
        say(messages[action] || 'Saved')
      }
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setState(null)
      if (e instanceof ApiError && e.status === 409) {
        if (!(await refresh('focus'))) return
      }
      warn((e as Error).message)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  const alerts = (
    <>
      {(error || notice || busy) && (
        <div role={error ? 'alert' : 'status'} className="toast">
          {busy ? 'Working…' : error || notice}
          <button
            aria-label="Dismiss"
            onClick={() => {
              warn('')
              say('')
            }}
          >
            ×
          </button>
        </div>
      )}
    </>
  )
  if (!ready)
    return (
      <div className={dark ? 'signin studio-dark' : 'signin'}>
        <Brand />
      </div>
    )
  if (!state)
    return (
      <>
        <div className={dark ? 'studio-dark' : ''}>
          <Login run={run} invite={invite} admin={admin} />
          {toggle}
        </div>
        {alerts}
      </>
    )
  const logout = () => run('logout', {}, () => location.reload())
  if (admin !== (state.user.role === 'founder'))
    return (
      <div className={dark ? 'signin studio-dark' : 'signin'}>
        <div>
          <Brand />
          <p>This session belongs to a different workspace.</p>
          <a className="pill" href={admin ? '/portal' : '/studio'}>
            Go to your workspace
          </a>{' '}
          <button onClick={logout}>Sign out</button>
        </div>
      </div>
    )
  const records: RecordData[] = state.records,
    site: Site = state.site || defaults
  const list = (k: string) => records.filter((r) => r.kind === k)
  const projects = list('project'),
    leads = list('lead'),
    bills = list('bill'),
    entries = list('entry'),
    mails = list('mail'),
    works = list('publish')
  const founders: string[] = state.founders ?? []
  const unassigned = (r: RecordData) => !r.owner || r.owner === 'Unassigned'
  const queues = [
    { label: 'All', rows: leads },
    { label: 'New', rows: leads.filter((r) => r.status === 'New inquiry') },
    { label: 'Unassigned', rows: leads.filter(unassigned) },
    { label: 'Mine', rows: leads.filter((r) => r.owner === state.user.name) },
  ]
  const p = projects.find((x) => x._id === pid)
  const schedule = records
    .filter(
      (r) =>
        (r.next || r.deadline) &&
        (r.kind !== 'bill' || (r.outstanding ?? r.balance) > 0) &&
        !['Done', 'Won', 'Lost', 'Launched', 'Completed'].includes(r.status) &&
        ['lead', 'entry', 'project', 'bill'].includes(r.kind),
    )
    .sort((a, b) => (a.next || a.deadline).localeCompare(b.next || b.deadline))
  const filter = (rows: RecordData[]) =>
    !query
      ? rows
      : rows.filter((r) => {
          const reference = 'BM-' + r._id.slice(-8)
          return (reference + ' ' + Object.values(r).join(' '))
            .toLowerCase()
            .includes(query.trim().toLowerCase())
        })
  const newEditor = (mode: string, item?: RecordData) => {
    edit({ mode, item })
    warn('')
    window.scrollTo(0, 0)
  }
  const create = (mode: string, label: string, item?: RecordData) => (
    <button className="pill" onClick={() => newEditor(mode, item)}>
      <Plus size={16} />
      {label}
    </button>
  )
  const message = (r: RecordData) => (
    <button
      disabled={!state.smtp}
      title={state.smtp ? 'Send via company mailbox' : 'Set up SMTP to send email'}
      onClick={() =>
        newEditor('mail', {
          email: r.email,
          subject: r.subject ? 'Re: ' + r.subject : '',
          reply: r.messageId,
        })
      }
    >
      <Mail size={16} />
      {r.subject ? 'Reply' : 'Email'}
    </button>
  )
  const searchBox = (
    <input
      type="search"
      value={query}
      placeholder={tab === 'Inquiries' ? 'Search inquiries or BM reference' : 'Search…'}
      aria-label="Search records"
      onChange={(e) => search(e.target.value)}
    />
  )
  const latestLead =
    editor?.mode === 'lead' && editor.item?._id ? leads.find((r) => r._id === editor.item?._id) : null
  const matching = filter(queues.find((q) => q.label === queue)!.rows)
  const control = (r: RecordData, field: 'owner' | 'status') => {
    const isOwner = field === 'owner'
    const options = isOwner ? founders : [...statuses]
    const current = isOwner && unassigned(r) ? '' : r[field]
    return (
      <label>
        {isOwner ? 'Assigned to' : 'Stage'}
        <select
          aria-label={(isOwner ? 'Assign ' : 'Stage for ') + (r.company || r.name)}
          value={current}
          disabled={busy}
          onChange={(e) =>
            run('triage', { id: r._id, field, previous: r[field], value: e.target.value })
          }
        >
          {isOwner && <option value="">Unassigned</option>}
          {current && !options.includes(current) && <option disabled>{current}</option>}
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>
    )
  }
  const leadRow = (r: RecordData) => (
    <article className="lead-entry" key={r._id} data-new={r.status === 'New inquiry'}>
      <div className="lead-main">
        <div className="lead-identity">
          <span>{r.type}</span>
          <time dateTime={r.created}>{date(r.created)} IST</time>
        </div>
        <h4>{r.company || r.name}</h4>
        <div className="lead-contacts">
          {r.company && r.name !== r.company && <span>{r.name}</span>}
          {r.email && (
            <a href={'mailto:' + r.email}>
              <Mail size={15} />
              {r.email}
            </a>
          )}
          {r.phone && (
            <a href={'tel:' + r.phone.replace(/[^+0-9]/g, '')}>
              <Phone size={15} />
              {r.phone}
            </a>
          )}
          {r.url && (
            <a href={r.url} target="_blank" rel="noreferrer">
              Website <ArrowUpRight size={14} />
            </a>
          )}
        </div>
        {r.body && <div className="copy">{r.body}</div>}
        {(r.timing || r.method) && (
          <div className="contact-window">
            <Clock3 size={16} />
            {[r.method, r.timing].filter(Boolean).join(' / ')}
          </div>
        )}
        {(r.budget || r.deadline || r.next) && (
          <p>
            {[
              r.budget && 'Budget ' + r.budget,
              r.deadline && 'Launch ' + r.deadline,
              r.next && 'Follow up ' + r.next.replace('T', ' ') + ' IST',
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}
        {r.notes && <p>Internal notes — {r.notes}</p>}
      </div>
      <div className="lead-controls">
        {control(r, 'owner')}
        {control(r, 'status')}
        <small>BM-{r._id.slice(-8).toUpperCase()}</small>
      </div>
      <div className="lead-actions">
        <button onClick={() => newEditor('lead', r)}>Edit details</button>
        {r.email && message(r)}
        {r.email && (
          <button
            onClick={() =>
              newEditor('project', {
                client: r.email,
                name: r.name,
                title: (r.company || r.name) + ' / ' + r.type,
                body: '',
                owner: r.owner,
              })
            }
          >
            Create project <ArrowRight size={15} />
          </button>
        )}
      </div>
      <ReviewForm lead={r} run={run} />
    </article>
  )
  const projectRow = (r: RecordData) => (
    <button key={r._id} className="card projectrow" onClick={() => go('Projects', r._id)}>
      <div>
        <h4>{r.title}</h4>
        <p>
          {r.name} · {r.status}
        </p>
        <progress max="100" value={r.progress} /> {r.progress}%
      </div>
      <ArrowUpRight />
    </button>
  )
  const billRow = (r: RecordData) => (
    <article className="card" key={r._id}>
      <div className="toolbar between">
        <h4>
          {r.type} {r.number}
        </h4>
        <span className="tag">{r.shared ? 'Shared' : 'Private'}</span>
      </div>
      <p>
        {r.name} · {r.title} · {date(r.created)}
      </p>
      <b>{money(r.total)}</b> / Balance {money(r.outstanding ?? r.balance)}
      {r.payments?.map((x: RecordData) => (
        <p key={x.created}>
          {date(x.created)} · Received {money(x.amount)} · TDS {money(x.tds)} · {x.reference}
        </p>
      ))}
      {admin && r.type === 'Invoice' && (r.outstanding ?? r.balance) > 0 && (
        <details className="payment">
          <summary>Record a payment</summary>
          <form
            onSubmit={(e) => {
              const el = e.currentTarget
              const data = form(e)
              run(
                'payment',
                { id: r._id, amount: +data.amount, tds: +data.tds, reference: data.reference },
                () => el.reset(),
              )
            }}
          >
            <p>Updates the balance in both workspaces. The issued PDF stays unchanged.</p>
            <label>
              Received ₹<input name="amount" type="number" step=".01" min="0" defaultValue={0} />
            </label>
            <label>
              TDS ₹<input name="tds" type="number" step=".01" min="0" defaultValue={0} />
            </label>
            <label>
              Reference visible to client
              <input name="reference" maxLength={80} />
            </label>
            <button className="pill">Save payment</button>
          </form>
        </details>
      )}
      <div className="toolbar">
        <a href={'/api/pdf/' + r._id}>
          <FileText size={16} /> Download PDF
        </a>
        {admin && !r.shared && (
          <button onClick={() => run('share', { id: r._id })}>Share with client</button>
        )}
      </div>
      <PdfCheck bill={r} />
    </article>
  )
  function detail(project: RecordData) {
    const updates = entries.filter((x) => x.project === pid),
      docs = bills.filter((x) => x.project === pid)
    const linked = works.find((w) => w.linkedProject === pid)
    const pending = updates.filter((r) => r.type === 'Approval' && r.status === 'Pending')
    const visible = updates.filter((r) => journal === 'All' || r.type === journal)
    return (
      <>
        <button onClick={() => go('Projects')}>
          <ArrowLeft size={17} /> All projects
        </button>
        <section className="sheet project-overview">
          <div className="project-phase">
            <div>
              <span className="tag">{project.status}</span>
              <div className="copy">{project.body}</div>
            </div>
            <div className="completion">
              <b>{project.progress}%</b> complete
            </div>
          </div>
          <progress max="100" aria-label="Project progress" value={project.progress} />
          <div className="project-facts">
            <div>
              <span>Client</span>
              {project.name}
              {admin && <p>{project.client}</p>}
            </div>
            {project.owner && project.owner !== 'Unassigned' && (
              <div>
                <span>Project lead</span>
                {project.owner}
              </div>
            )}
            {project.deadline && (
              <div>
                <span>Target date</span>
                {new Date(project.deadline + 'T00:00:00').toLocaleDateString('en-IN', {
                  dateStyle: 'medium',
                })}
              </div>
            )}
            {pending.length > 0 && (
              <a href={'#entry-' + pending[0]._id} onClick={() => setJournal('All')}>
                {pending.length} awaiting approval <ArrowRight size={15} />
              </a>
            )}
          </div>
          {admin && !!project.responsibilities?.length && (
            <div className="responsibilities">
              <strong>
                <Lock size={14} /> Team responsibilities
              </strong>
              {project.responsibilities.map((r: RecordData, i: number) => (
                <div key={i}>
                  <b>{r.name}</b>
                  <span>{r.part}</span>
                </div>
              ))}
            </div>
          )}
          <div className="toolbar">
            {project.url && (
              <a target="_blank" href={project.url} rel="noreferrer">
                Open preview <ArrowUpRight size={16} />
              </a>
            )}
            {admin && (
              <>
                <button onClick={() => newEditor('project', project)}>Edit project</button>
                <button
                  onClick={() =>
                    newEditor(
                      'publish',
                      linked || {
                        type: 'Project',
                        origin: 'BitMasters',
                        linkedProject: pid,
                        title: project.title,
                      },
                    )
                  }
                >
                  {linked ? 'Edit portfolio entry' : 'Add to portfolio'}
                </button>
                <button
                  onClick={() => {
                    if (
                      state!.clients.includes(project.client) &&
                      !confirm('Create a password reset link for this client?')
                    )
                      return
                    run('invite', { project: pid }, (r) => setLink(location.origin + r.path))
                  }}
                >
                  {state!.clients.includes(project.client)
                    ? 'Reset client access'
                    : 'Create client invitation'}
                </button>
                {message({ email: project.client })}
              </>
            )}
          </div>
          {link && (
            <div>
              <p>
                Private one-time link for {project.client}. Expires in 24 hours and replaces any previous
                invitation. Share only with the verified client.
              </p>
              <input value={link} readOnly onFocus={(e) => e.target.select()} />
              <button
                onClick={() =>
                  navigator.clipboard
                    .writeText(link)
                    .then(() => say('Copied'))
                    .catch(() => warn('Select and copy the link above.'))
                }
              >
                Copy link
              </button>
            </div>
          )}
        </section>
        <div className="columns journal-layout">
          <div>
            <div className="journal-heading">
              <h3>{admin ? 'Project journal' : 'Project updates'}</h3>
              <select
                aria-label="Filter project updates"
                value={journal}
                onChange={(e) => setJournal(e.target.value)}
              >
                <option value="All">All entries</option>
                {journalTypes
                  .filter((t) => admin || !isPrivateEntry(t))
                  .map((t) => (
                    <option key={t}>{t}</option>
                  ))}
              </select>
            </div>
            <details className="journal-composer" key={draft} open={admin && updates.length === 0}>
              <summary>
                <Plus size={17} />
                {admin ? 'Log an entry' : 'Send a message'}
              </summary>
              <form
                onSubmit={(e) => {
                  const data = form(e)
                  run('entry', { project: pid, type: kind, owner: '', deadline: '', ...data }, () => {
                    setJournal('All')
                    setKind(admin ? 'Note' : 'Message')
                    bump(draft + 1)
                  })
                }}
              >
                {admin && (
                  <label>
                    Entry type
                    <select value={kind} onChange={(e) => setKind(e.target.value)}>
                      {journalTypes.map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  </label>
                )}
                <p>
                  {isPrivateEntry(kind) ? (
                    <>
                      <Lock size={13} /> Private to founders
                    </>
                  ) : (
                    'Shared with the project team and client'
                  )}
                </p>
                {['Meeting', 'Change'].includes(kind) && (
                  <label>
                    {kind === 'Meeting' ? 'Meeting date' : 'Change date'}
                    <input
                      required
                      type="date"
                      name="occurredOn"
                      defaultValue={new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' })}
                    />
                  </label>
                )}
                {['Task', 'Milestone'].includes(kind) && (
                  <div className="gridform">
                    <label>
                      Owner
                      <select name="owner">
                        {site.founders.map((f) => (
                          <option key={f.name}>{f.name}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Due
                      <input type="date" name="deadline" />
                    </label>
                  </div>
                )}
                <label>
                  {admin ? 'Details' : 'Message or feedback'}
                  <textarea
                    name="body"
                    required
                    maxLength={6000}
                    placeholder={
                      kind === 'Meeting'
                        ? 'Who attended, decisions and next steps'
                        : kind === 'Change'
                          ? 'What changed, why and how you tested it'
                          : undefined
                    }
                  />
                </label>
                <FilePicker project={pid} />
                <button className="pill">
                  {isPrivateEntry(kind) ? 'Save privately' : 'Share ' + kind.toLowerCase()}
                </button>
              </form>
            </details>
            {!visible.length &&
              empty(
                journal === 'All' ? 'Project updates will appear here.' : 'No entries of this type yet.',
              )}
            {visible.map((r) => (
              <article className="card journal-entry" key={r._id} id={'entry-' + r._id}>
                <div className="toolbar between">
                  <b>
                    {!r.shared && <Lock size={14} />} {r.type}
                    {r.occurredOn && ' · ' + r.occurredOn}
                  </b>
                  {r.status && <span className="tag">{r.status}</span>}
                </div>
                <p>
                  {r.author} · {date(r.created)}
                </p>
                <div className="copy">{r.body}</div>
                {r.image && <Attachment path={r.image} />}
                <p>
                  {[r.owner, r.deadline, r.decidedBy && r.decidedBy + ' / ' + date(r.updated)]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {admin && ['Task', 'Milestone'].includes(r.type) && (
                  <button onClick={() => run('decision', { id: r._id })}>
                    <Check size={16} />
                    {r.status === 'Open' ? 'Mark complete' : 'Reopen'}
                  </button>
                )}
                {!admin && r.type === 'Approval' && r.status === 'Pending' && (
                  <div className="toolbar">
                    <button
                      className="pill"
                      onClick={() => run('decision', { id: r._id, approve: true })}
                    >
                      Approve
                    </button>
                    <button onClick={() => run('decision', { id: r._id, approve: false })}>
                      Request changes
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
          <div>
            <h3>Documents</h3>
            {admin && create('bill', 'New document', { project: pid })}
            {docs.length ? docs.map(billRow) : empty('No documents yet.')}
          </div>
        </div>
      </>
    )
  }
  return (
    <main className={dark ? 'desk studio-dark' : 'desk'} data-studio={admin || undefined}>
      <aside>
        <Brand />
        <p>{admin ? 'Founder studio' : 'Client portal'}</p>
        {admin && (
          <select
            className="studio-jump"
            aria-label="Studio section"
            value={tab}
            onChange={(e) => go(e.target.value)}
          >
            {nav.map(([label]) => (
              <option key={label} value={label}>
                {label}
                {label === 'Inquiries' && queues[1].rows.length
                  ? ' (' + queues[1].rows.length + ' new)'
                  : ''}
              </option>
            ))}
          </select>
        )}
        <nav aria-label={admin ? 'Studio sections' : 'Client sections'}>
          {nav
            .filter(([label]) => admin || ['Projects', 'Documents'].includes(label))
            .map(([label, Icon]) => (
              <button
                key={label}
                aria-current={tab === label ? 'page' : undefined}
                className={tab === label ? 'selected' : ''}
                onClick={() => go(label)}
              >
                <Icon size={18} />
                {label}
                {label === 'Inquiries' && queues[1].rows.length > 0 && (
                  <span className="new-count" aria-label={queues[1].rows.length + ' new inquiries'}>
                    {queues[1].rows.length}
                  </span>
                )}
              </button>
            ))}
        </nav>
        <div className="account">
          <strong>{state.user.name}</strong>
          <p>{state.user.login}</p>
          <button onClick={logout}>
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>
      <div className="workspace">
        <div className="toolbar between heading">
          <h2>{p?.title || tab}</h2>
          <div className="sync-tools">
            {admin && (
              <span>
                {refreshing
                  ? 'Updating…'
                  : 'Updated ' +
                    new Date(lastSync).toLocaleTimeString('en-IN', {
                      hour: 'numeric',
                      minute: '2-digit',
                      second: '2-digit',
                      timeZone: 'Asia/Kolkata',
                    }) +
                    ' IST'}
              </span>
            )}
            <button
              className="refresh"
              aria-label="Refresh"
              aria-busy={refreshing}
              disabled={busy || refreshing}
              onClick={() => refresh('manual')}
            >
              <RefreshCw size={17} />
              <span>Refresh</span>
            </button>
            {toggle}
          </div>
        </div>
        {latestLead && latestLead.updated !== editor?.item?.updated && (
          <div className="conflict" role="alert">
            <p>
              {latestLead.editor || 'A founder'} updated this inquiry. Your edits are still here. Copy
              anything you want to keep before reloading.
            </p>
            <button onClick={() => newEditor('lead', latestLead)}>Discard edits and load latest</button>
          </div>
        )}
        {editor?.mode === 'publish' ? (
          <PublicationEditor
            item={editor.item || { type: 'Project' }}
            projects={projects}
            founders={founders}
            run={run}
            close={() => edit(null)}
          />
        ) : editor ? (
          <Editor
            key={editor.item?.updated}
            {...editor}
            founders={founders}
            site={site}
            run={run}
            records={records}
            close={() => edit(null)}
          />
        ) : tab === 'Overview' ? (
          <>
            <div className="metrics">
              {[
                ['Inquiries', leads.filter((x) => x.status === 'New inquiry').length, 'New inquiries'],
                [
                  'Projects',
                  projects.filter((x) => !['Launched', 'Completed'].includes(x.status)).length,
                  'Active projects',
                ],
                ['Schedule', schedule.length, 'Scheduled items'],
              ].map(([t, n, k]) => (
                <button key={k} onClick={() => go(String(t))}>
                  <span>{k}</span>
                  <strong>{n}</strong>
                  <ArrowUpRight size={20} />
                </button>
              ))}
            </div>
            <div className="columns">
              <div>
                <h3>Recent activity</h3>
                {records.length
                  ? records.slice(0, 12).map((r) => (
                      <button
                        key={r._id}
                        className="activity"
                        onClick={() =>
                          go(
                            (
                              {
                                lead: 'Inquiries',
                                mail: 'Mailbox',
                                publish: 'Portfolio',
                                bill: 'Documents',
                              } as Record<string, string>
                            )[r.kind] || 'Projects',
                            r.kind === 'project' ? r._id : r.kind === 'entry' ? r.project : '',
                          )
                        }
                      >
                        <b>{r.title || r.subject || r.name || r.type}</b>
                        <p>
                          {r.author} · {date(r.created)}
                        </p>
                      </button>
                    ))
                  : empty('New inquiries and team updates will appear here.')}
              </div>
              <div>
                <h3>Quick actions</h3>
                <div className="stack">
                  {create('lead', 'Add prospect')}
                  {create('project', 'New project')}
                  {create('publish', 'Add public work')}
                  <a href="/" target="_blank">
                    Visit website <ArrowUpRight size={16} />
                  </a>
                </div>
                <h3>Dashboards</h3>
                <div className="dashboard-links">
                  {Object.entries(state.dashboards as Record<string, string>).map(([name, url]) => (
                    <a key={name} href={url} target="_blank" rel="noopener noreferrer">
                      {name}
                      <ExternalLink size={16} />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </>
        ) : tab === 'Inquiries' ? (
          <>
            <div className="inbox-tools">
              <div className="lead-search">
                <Search size={17} />
                {searchBox}
              </div>
              {create('lead', 'Add prospect')}
            </div>
            <div className="queues" role="group" aria-label="Filter inquiries">
              {queues.map(({ label, rows }) => (
                <button key={label} aria-pressed={queue === label} onClick={() => setQueue(label)}>
                  {label}
                  <span>{filter(rows).length}</span>
                </button>
              ))}
            </div>
            <div className="inbox">
              {matching.map(leadRow)}
              {!matching.length &&
                empty(
                  leads.length
                    ? 'No matches. Choose All or clear your search.'
                    : 'New inquiries will appear here. Add a prospect to start a conversation.',
                )}
            </div>
          </>
        ) : tab === 'Projects' ? (
          p ? (
            detail(p)
          ) : (
            <>
              <div className="toolbar between">
                {searchBox}
                {admin && create('project', 'New project')}
              </div>
              {filter(projects).map(projectRow)}
              {!filter(projects).length && empty('No matching projects.')}
            </>
          )
        ) : tab === 'Schedule' ? (
          <>
            <p>Follow-ups, project deadlines, tasks and documents · IST</p>
            {schedule.length
              ? schedule.map((r) => (
                  <button
                    key={r._id}
                    className="activity"
                    onClick={() => go(r.kind === 'lead' ? 'Inquiries' : 'Projects', r.project || r._id)}
                  >
                    <b>
                      {(r.next || r.deadline).replace('T', ' ')} / {r.title || r.name || r.body}
                    </b>
                    <p>{r.owner || r.type || r.author}</p>
                  </button>
                ))
              : empty('No scheduled items.')}
          </>
        ) : tab === 'Mailbox' ? (
          <>
            <div className="toolbar between">
              {searchBox}
              {state.imap && <button onClick={() => run('sync', {})}>Sync mailbox</button>}
              {state.smtp && create('mail', 'Compose')}
            </div>
            {(!state.smtp || !state.imap) && (
              <p>
                Configure {!state.smtp ? 'SMTP for sending ' : ''}
                {!state.imap ? 'IMAP for syncing' : ''} in the server environment to connect your company
                mailbox.
              </p>
            )}
            {filter(mails).map((r) => (
              <details className="card" key={r._id}>
                <summary>
                  {r.subject} / {r.email} · {r.status}
                </summary>
                <p>
                  {r.author} · {date(r.created)}
                </p>
                <div className="copy">{r.body}</div>
                {r.attachment && <a href={'/api/pdf/' + r.attachment}>Attachment</a>}
                <div className="toolbar">{message(r)}</div>
              </details>
            ))}
            {!mails.length && empty('No messages synced yet.')}
          </>
        ) : tab === 'Documents' ? (
          <>
            {searchBox}
            {admin && <p>Create quotations, invoices and receipts from a project.</p>}
            {filter(bills).map(billRow)}
            {!bills.length && empty('No documents yet.')}
          </>
        ) : tab === 'Portfolio' ? (
          <PortfolioDesk
            works={works}
            projects={projects}
            edit={(item) => newEditor('publish', item)}
            open={(id) => go('Projects', id)}
            type={publication}
            select={setPublication}
          />
        ) : (
          <Appearance
            site={site}
            revision={state.revision}
            publishedBy={state.publishedBy}
            busy={busy}
            versions={state.versions}
            run={run}
          />
        )}
      </div>
      {alerts}
    </main>
  )
}
