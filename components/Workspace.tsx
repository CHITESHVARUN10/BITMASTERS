'use client'
import { useEffect, useState, useRef } from 'react'
import {
  LayoutGrid,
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
  ArrowRight,
} from 'lucide-react'
import { ReviewForm } from './Review'
import { Brand } from './Mark'
import {
  api,
  Appearance,
  Editor,
  FilePicker,
  Login,
  form,
  money,
  type RecordData,
  type Run,
} from './forms'
import { defaults, type Site } from '@/lib/content'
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
  async function refresh() {
    try {
      const data = await api('state')
      setState(data)
      if (!admin && !pid) {
        const p = data.records.filter((x: RecordData) => x.kind === 'project')
        if (p.length === 1) focus(p[0]._id)
      }
    } catch (e) {
      setState(null)
      if ((e as Error).message !== 'Sign in first.') warn((e as Error).message)
    } finally {
      setReady(true)
    }
  }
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
      await refresh()
      done?.(result)
      say(
        action === 'mail'
          ? 'Email sent'
          : action === 'sync'
            ? 'Mailbox synced'
            : action === 'site'
              ? 'Published'
              : 'Saved',
      )
    } catch (e) {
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
  const p = projects.find((x) => x._id === pid)
  const schedule = records
    .filter(
      (r) =>
        (r.next || r.deadline) &&
        (r.kind !== 'bill' || (r.outstanding ?? r.balance) > 0) &&
        !['Done', 'Won', 'Lost', 'Launched'].includes(r.status) &&
        ['lead', 'entry', 'project', 'bill'].includes(r.kind),
    )
    .sort((a, b) => (a.next || a.deadline).localeCompare(b.next || b.deadline))
  const filter = (rows: RecordData[]) =>
    rows.filter((r) => Object.values(r).join(' ').toLowerCase().includes(query.toLowerCase()))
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
      placeholder="Search…"
      aria-label="Search records"
      onChange={(e) => search(e.target.value)}
    />
  )
  const leadRow = (r: RecordData) => (
    <article className="card" key={r._id}>
      <div className="toolbar between">
        <h4>{r.company || r.name}</h4>
        <span className="tag">{r.status}</span>
      </div>
      <p>
        {r.type} · {r.owner || 'Unassigned'} · {date(r.created)}
      </p>
      <p>{[r.name, r.email, r.phone].filter(Boolean).join(' / ')}</p>
      <div className="copy">{r.body}</div>
      {r.url && (
        <a href={r.url} target="_blank" rel="noreferrer">
          Website <ArrowUpRight size={14} />
        </a>
      )}
      <p>
        {[r.method, r.timing, r.budget, r.deadline, r.next && 'Follow up ' + r.next.replace('T', ' ')]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {r.notes && <p>Internal notes — {r.notes}</p>}
      <div className="toolbar">
        <button onClick={() => newEditor('lead', r)}>Update contact</button>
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
    </article>
  )
  function detail(project: RecordData) {
    const updates = entries.filter((x) => x.project === pid),
      docs = bills.filter((x) => x.project === pid)
    return (
      <>
        <button onClick={() => go('Projects')}>
          <ArrowLeft size={17} /> All projects
        </button>
        <section className="sheet">
          <div className="toolbar between">
            <span className="tag">{project.status}</span>
            <b>{project.progress}% complete</b>
          </div>
          <progress max="100" value={project.progress} />
          <p>
            {project.name} · {project.client} {project.deadline && ' / Target ' + project.deadline}
          </p>
          <div className="copy">{project.body}</div>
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
        <div className="columns">
          <div>
            <h3>Project journal</h3>
            <form
              className="card"
              key={draft}
              onSubmit={(e) => {
                const data = form(e)
                run('entry', { project: pid, type: kind, owner: '', deadline: '', ...data }, () =>
                  bump(draft + 1),
                )
              }}
            >
              {admin && (
                <label>
                  Entry type
                  <select value={kind} onChange={(e) => setKind(e.target.value)}>
                    {['Note', 'Task', 'Milestone', 'Update', 'Approval', 'Message', 'Handover'].map(
                      (k) => (
                        <option key={k}>{k}</option>
                      ),
                    )}
                  </select>
                </label>
              )}
              <p>
                {['Note', 'Task'].includes(kind) ? (
                  <>
                    <Lock size={13} /> Private to founders
                  </>
                ) : (
                  'Shared with the project team and client'
                )}
              </p>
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
                <textarea name="body" required maxLength={6000} />
              </label>
              <FilePicker project={pid} />
              <button className="pill">
                {['Note', 'Task'].includes(kind) ? 'Save privately' : 'Share ' + kind.toLowerCase()}
              </button>
            </form>
            {updates.map((r) => (
              <article className="card" key={r._id}>
                <div className="toolbar between">
                  <b>
                    {!r.shared && <Lock size={14} />} {r.type}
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
                    <button onClick={() => run('decision', { id: r._id, approve: true })}>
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
    <main className={dark ? 'desk studio-dark' : 'desk'}>
      <aside>
        <Brand />
        <p>{admin ? 'Founder studio' : 'Client portal'}</p>
        <nav>
          {nav
            .filter(([label]) => admin || ['Projects', 'Documents'].includes(label))
            .map(([label, Icon]) => (
              <button key={label} className={tab === label ? 'selected' : ''} onClick={() => go(label)}>
                <Icon size={18} />
                {label}
                {label === 'Inquiries' && leads.some((x) => x.status === 'New inquiry') && <i />}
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
          {toggle}
          <button
            aria-label="Refresh"
            onClick={() => {
              refresh()
              say('Refreshing')
            }}
          >
            <RefreshCw size={18} />
          </button>
        </div>
        {editor ? (
          <Editor {...editor} site={site} run={run} records={records} close={() => edit(null)} />
        ) : tab === 'Overview' ? (
          <>
            <div className="metrics">
              {[
                ['Inquiries', leads.filter((x) => x.status === 'New inquiry').length, 'New inquiries'],
                ['Projects', projects.filter((x) => x.status !== 'Launched').length, 'Active projects'],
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
              </div>
            </div>
          </>
        ) : tab === 'Inquiries' ? (
          <>
            <div className="toolbar between">
              {searchBox}
              {create('lead', 'Add prospect')}
            </div>
            {filter(leads).map(leadRow)}
            {!filter(leads).length && empty('No matching inquiries or prospects.')}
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
          <>
            {create('publish', 'Add content')}
            <p>Publish projects, testimonials and partners on the public site.</p>
            {works.map((r) => (
              <button className="card projectrow" key={r._id} onClick={() => newEditor('publish', r)}>
                <div>
                  <h4>{r.title}</h4>
                  <p>
                    {r.type} · {r.status}
                    {r.soloFounder && ' · Individual project by ' + r.soloFounder}
                  </p>
                </div>{' '}
                Edit
              </button>
            ))}
          </>
        ) : (
          <Appearance site={site} versions={state.versions} run={run} />
        )}
      </div>
      {alerts}
    </main>
  )
}
