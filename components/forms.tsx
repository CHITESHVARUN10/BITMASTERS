'use client'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Plus, Trash2, ArrowRight } from 'lucide-react'
import { foreground, defaults, type Site } from '@/lib/content'
import { names, presets } from '@/lib/themes'
import { Mark, Brand } from './Mark'
export type RecordData = Record<string, any>
export type Run = (
  action: string,
  data: RecordData,
  done?: (result: RecordData) => void,
) => Promise<void>
export const money = (value: number) =>
  value.toLocaleString('en-IN', { style: 'currency', currency: 'INR' })
export const form = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault()
  return Object.fromEntries(new FormData(e.currentTarget)) as RecordData
}
export async function api(action: string, data?: RecordData) {
  const r = await fetch(
    '/api/' + action,
    data
      ? data instanceof FormData
        ? { method: 'POST', body: data }
        : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }
      : { cache: 'no-store' },
  )
  const result = await r.json()
  if (!r.ok) throw Error(result.error)
  return result
}
export function Login({ admin, invite, run }: { admin: boolean; invite: string; run: Run }) {
  return (
    <main className="signin">
      <div>
        <Brand />
        <h1>{invite ? 'Set your password' : admin ? 'Founder studio' : 'Client portal'}</h1>
        <p>
          {invite
            ? 'Your invitation can be used once. Choose at least 12 characters.'
            : admin
              ? 'Sign in with your individual founder account.'
              : 'Use the email associated with your project. New clients need an invitation from BitMasters.'}
        </p>
        <form
          onSubmit={(e) =>
            run(
              invite ? 'claim' : 'login',
              { ...form(e), invite, role: admin ? 'founder' : 'client' },
              () => {
                history.replaceState({}, '', location.pathname)
                location.reload()
              },
            )
          }
        >
          {!invite && (
            <label>
              {admin ? 'Username' : 'Email'}
              <input name="login" type={admin ? 'text' : 'email'} autoComplete="username" required />
            </label>
          )}
          <label>
            {invite ? 'New password' : 'Password'}
            <input
              name="password"
              type="password"
              minLength={12}
              maxLength={256}
              required
              autoComplete={invite ? 'new-password' : 'current-password'}
            />
          </label>
          <button className="pill hot">
            {invite ? 'Activate account' : 'Sign in'} <ArrowRight size={18} />
          </button>
        </form>
        <a href="/">Return to BitMasters</a>
      </div>
    </main>
  )
}
export function FilePicker({ initial = '', project = '', name = 'image' }) {
  const [path, set] = useState(initial),
    [msg, error] = useState('')
  return (
    <div className="upload">
      <input name={name} value={path} readOnly type="hidden" />
      {path ? (
        <div className="row">
          {project ? <span>Attachment ready</span> : <span>Image selected</span>}
          <button type="button" onClick={() => set('')}>
            Remove
          </button>
        </div>
      ) : (
        <label>
          {project ? 'Screenshot or PDF' : 'Image'} · max 4 MB
          <input
            type="file"
            accept={'image/png,image/jpeg,image/webp' + (project ? ',application/pdf' : '')}
            onChange={async (e) => {
              const input = e.currentTarget,
                file = input.files?.[0]
              if (!file) return
              input.setCustomValidity('Wait for the upload to finish.')
              error('Uploading…')
              const data = new FormData()
              data.append('file', file)
              data.append('project', project)
              try {
                const r = await api('upload', data)
                input.setCustomValidity('')
                set(r.path)
                error('')
              } catch (e) {
                input.setCustomValidity('')
                input.value = ''
                error((e as Error).message)
              }
            }}
          />
        </label>
      )}
      {msg}
    </div>
  )
}
export const statuses = [
  'New inquiry',
  'Prospect',
  'Reviewed',
  'Contacted',
  'Meeting',
  'Proposal sent',
  'Won',
  'Lost',
]
export const projectStates = [
  'Planning',
  'Design',
  'Development',
  'Testing',
  'Launched',
  'Maintenance',
  'On hold',
]
export function Editor({
  mode,
  item = {},
  site,
  run,
  close,
  records,
}: {
  mode: string
  item?: RecordData
  site: Site
  run: Run
  close: () => void
  records: RecordData[]
}) {
  const [lines, setLines] = useState([{ item: '', qty: 1, rate: 0 }])
  const [amounts, setAmounts] = useState({ tax: 0, discount: 0, paid: 0, tds: 0 })
  const [recipient, setTo] = useState(item.email || '')
  const [content, setContent] = useState(item.type || 'Project')
  const [individual, setIndividual] = useState(Boolean(item.soloFounder))
  const [creator, setCreator] = useState<string>(item.soloFounder || '')
  const owners = ['Unassigned', ...site.founders.map((f) => f.name)]
  function field(
    name: string,
    title: string,
    type: string | string[] = 'text',
    required = false,
    value = item[name],
  ) {
    return (
      <label key={name}>
        {title}
        {required ? ' *' : ''}
        {Array.isArray(type) ? (
          <select name={name} defaultValue={value || type[0]} required={required}>
            {type.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        ) : type === 'textarea' ? (
          <textarea name={name} required={required} defaultValue={value} />
        ) : (
          <input
            type={type}
            name={name}
            required={required}
            defaultValue={value}
            readOnly={name === 'client' && !!item._id}
            min={type === 'number' ? 0 : undefined}
            max={name === 'progress' ? 100 : undefined}
            step={type === 'number' ? '0.01' : undefined}
          />
        )}
      </label>
    )
  }
  const fields: Record<string, ReactNode> = {
    lead: (
      <>
        {field('name', 'Contact or business', 'text', true)}
        {field('company', 'Company')}
        {field('type', 'Opportunity', 'text', true, item.type || 'Website redesign')}
        {field('url', 'Website', 'url')}
        {field('email', 'Email', 'email')}
        {field('phone', 'Phone')}
        {field('method', 'Preferred channel')}
        {field('timing', 'Available times (IST)')}
        {field('body', 'Brief or review findings', 'textarea')}
        {field('notes', 'Private notes', 'textarea')}
        {field('budget', 'Budget')}
        {field('deadline', 'Target launch', 'date')}
        {field('owner', 'Assigned to', owners)}
        {field('status', 'Stage', statuses, true, item.status || 'Prospect')}
        {field('next', 'Next follow-up (IST)', 'datetime-local')}
      </>
    ),
    project: (
      <>
        {field('title', 'Project name', 'text', true)}
        {field('name', 'Client name', 'text', true)}
        {field('client', 'Client email (permanent)', 'email', true)}
        {field('url', 'Preview URL', 'url')}
        {field('owner', 'Lead', owners)}
        {field('deadline', 'Target date', 'date')}
        {field('status', 'Phase', projectStates)}
        {field('progress', 'Progress (%)', 'number', true, item.progress ?? 0)}
        {field('body', 'Scope visible to the client', 'textarea')}
        <p>
          All project details above are visible to this client. Use private notes for internal
          discussions.
        </p>
      </>
    ),
    publish: (
      <>
        <label>
          Content
          <select name="type" value={content} onChange={(e) => setContent(e.target.value)}>
            <option>Project</option>
            <option>Testimonial</option>
            <option>Partner</option>
          </select>
        </label>
        {field('title', 'Project, person or partner', 'text', true)}
        {field('category', 'Category')}
        <label>
          Public credit / organisation
          <input
            name="credit"
            defaultValue={item.credit}
            disabled={content === 'Project' && individual}
          />
        </label>
        {content === 'Project' && (
          <div className="wide">
            <label className="check">
              <input
                type="checkbox"
                role="switch"
                checked={individual}
                onChange={(e) => setIndividual(e.target.checked)}
              />
              Individual project
            </label>
            {individual && (
              <>
                <label>
                  Created by (studio only)
                  <select
                    name="soloFounder"
                    required
                    value={creator}
                    onChange={(e) => setCreator(e.target.value)}
                  >
                    <option value="">Choose a founder</option>
                    {Array.from(new Set([...site.founders.map((f) => f.name), creator]))
                      .filter(Boolean)
                      .map((name) => (
                        <option key={name}>{name}</option>
                      ))}
                  </select>
                </label>
                <p>The public project will show neither the creator nor an individual credit.</p>
              </>
            )}
          </div>
        )}
        {field('body', 'Case study or testimonial', 'textarea')}
        {field('url', 'Public link', 'url')}
        <FilePicker initial={item.image} />
        <details className="wide">
          <summary>More project screenshots</summary>
          <div className="gridform">
            {[0, 1, 2, 3, 4].map((i) => (
              <FilePicker key={i} initial={item.gallery?.[i]} name={'shot' + i} />
            ))}
          </div>
        </details>
        {field('status', 'Visibility', ['Draft', 'Published'])}
      </>
    ),
    mail: (
      <>
        {
          <label>
            Recipient
            <input
              type="email"
              required
              name="email"
              value={recipient}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
        }
        {field('subject', 'Subject', 'text', true)}
        {field('body', 'Message', 'textarea', true)}
        <label>
          Attach a document
          <select name="attachment">
            <option value="">None</option>
            {records
              .filter((r) => r.kind === 'bill' && r.client === recipient.toLowerCase())
              .map((r) => (
                <option key={r._id} value={r._id}>
                  {r.number} — {r.title}
                </option>
              ))}
          </select>
        </label>
        <input type="hidden" name="reply" value={item.reply || ''} />
      </>
    ),
    bill: (
      <>
        {field('type', 'Document', ['Invoice', 'Quotation', 'Receipt'])}
        {field('title', 'Title', 'text', true)}
        {field('deadline', 'Due or valid until', 'date')}
        {field('details', 'Bank or UPI details for this document', 'textarea')}
        <div className="wide">
          {lines.map((line, i) => (
            <div className="line" key={i}>
              <label>
                Description
                <input
                  required
                  maxLength={54}
                  value={line.item}
                  onChange={(e) =>
                    setLines(lines.map((x, j) => (i === j ? { ...x, item: e.target.value } : x)))
                  }
                />
              </label>
              <label>
                Qty
                <input
                  required
                  min={1}
                  type="number"
                  value={line.qty || ''}
                  onChange={(e) =>
                    setLines(lines.map((x, j) => (i === j ? { ...x, qty: +e.target.value } : x)))
                  }
                />
              </label>
              <label>
                Rate ₹
                <input
                  required
                  min={0}
                  step=".01"
                  type="number"
                  value={line.rate || ''}
                  onChange={(e) =>
                    setLines(lines.map((x, j) => (i === j ? { ...x, rate: +e.target.value } : x)))
                  }
                />
              </label>
              {lines.length > 1 && (
                <button
                  aria-label="Delete line"
                  type="button"
                  onClick={() => setLines(lines.filter((_, j) => j !== i))}
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}
          {lines.length < 8 && (
            <button type="button" onClick={() => setLines([...lines, { item: '', qty: 1, rate: 0 }])}>
              <Plus size={16} />
              Add item
            </button>
          )}
        </div>
        {Object.entries({
          tax: 'Tax',
          discount: 'Discount',
          paid: 'Amount received',
          tds: 'TDS recorded',
        }).map(([key, title]) => (
          <label key={key}>
            {title} ₹
            <input
              type="number"
              min={0}
              step=".01"
              defaultValue={0}
              onChange={(e) => setAmounts({ ...amounts, [key]: +e.target.value })}
            />
          </label>
        ))}
        {field('body', 'Notes and terms', 'textarea')}
        <div>
          Balance
          <h3>
            {money(
              lines.reduce((s, x) => s + x.qty * x.rate, 0) +
                amounts.tax -
                amounts.discount -
                amounts.paid -
                amounts.tds,
            )}
          </h3>
          <p>Saved as a private PDF until you share it.</p>
        </div>
      </>
    ),
  }
  return (
    <div className="sheet">
      <div className="row between">
        <h3>
          {
            {
              lead: 'Contact details',
              project: 'Project details',
              bill: 'Create document',
              publish: 'Website content',
              mail: 'New company email',
            }[mode]
          }
        </h3>
        <button onClick={close}>Cancel</button>
      </div>
      <form
        className="gridform"
        onSubmit={(e) => {
          const data = form(e)
          if (mode === 'publish') {
            if (data.soloFounder) data.credit = item.credit || ''
            data.gallery = [0, 1, 2, 3, 4].map((i) => data['shot' + i]).filter(Boolean)
          }
          if (mode === 'project') data.progress = Number(data.progress)
          run(
            mode,
            {
              ...data,
              id: item._id,
              ...(mode === 'bill' ? { project: item.project, lines, ...amounts } : {}),
            },
            close,
          )
        }}
      >
        {fields[mode]}
        <div className="wide">
          <button className="pill">
            {mode === 'mail' ? 'Send email' : mode === 'bill' ? 'Generate PDF' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  )
}

export function Appearance({ site, versions, run }: { site: Site; versions: RecordData[]; run: Run }) {
  const [draft, set] = useState(site)
  const selected = presets[names.find((x) => x === draft.theme) ?? 'Assembly']
  const preset = (theme: string, accent: string) => set({ ...draft, theme, accent })
  return (
    <form
      className="sheet"
      onSubmit={(e) => {
        const v = form(e)
        run('site', {
          ...draft,
          founders: draft.founders.map((f, i) => ({ ...f, image: v['photo' + i] })),
        })
      }}
    >
      <h3>Public appearance</h3>
      <p>Preview your changes here. Open pages pick up published settings within 30 seconds.</p>
      <div className="toolbar">
        {names.map((t) => (
          <button
            className={'swatch ' + t}
            key={t}
            type="button"
            aria-pressed={t === draft.theme}
            onClick={() => preset(t, presets[t].accent)}
          >
            <i style={{ background: presets[t].accent }} />
            {t}
          </button>
        ))}
      </div>
      <div className="gridform">
        <div>
          <label>
            Accent · {draft.accent}
            <input
              type="color"
              value={draft.accent}
              onChange={(e) => set({ ...draft, accent: e.target.value })}
            />
          </label>
          <button
            type="button"
            disabled={draft.accent.toLowerCase() === selected.accent}
            onClick={() => set({ ...draft, accent: selected.accent })}
          >
            Restore default accent ({selected.accent})
          </button>
        </div>
        <div>
          {(['motion', 'cursor', 'available'] as const).map((k) => (
            <label className="check" key={k}>
              <input
                type="checkbox"
                checked={draft[k]}
                onChange={(e) => set({ ...draft, [k]: e.target.checked })}
              />
              {
                {
                  motion: 'Motion effects',
                  cursor: 'Interactive cursor',
                  available: 'Available for projects',
                }[k]
              }
            </label>
          ))}
        </div>
        <label>
          Heading (two short lines)
          <textarea
            required
            maxLength={42}
            value={draft.headline}
            onChange={(e) => set({ ...draft, headline: e.target.value })}
          />
        </label>
        <label>
          Introduction
          <textarea
            required
            maxLength={220}
            value={draft.intro}
            onChange={(e) => set({ ...draft, intro: e.target.value })}
          />
        </label>
      </div>
      <section className={'sample ' + draft.theme} aria-label="Theme preview">
        <div>
          <h4>
            {draft.headline}
            <span style={{ color: draft.accent }}>.</span>
          </h4>
          <p>{draft.intro}</p>
          <span style={{ background: draft.accent, color: foreground(draft.accent) }}>
            Start a project
          </span>
        </div>
        <Mark />
      </section>
      <div className="toolbar between">
        <p>{selected.description}</p>
        <a
          href={'/?theme=' + draft.theme + '&accent=' + draft.accent.slice(1)}
          target="_blank"
          rel="noreferrer"
        >
          Open full theme preview ↗
        </a>
      </div>
      <h3>Founder profiles</h3>
      {draft.founders.map((f, i) => (
        <div key={i} className="gridform">
          {(['name', 'field', 'url'] as const).map((k) => (
            <label key={k}>
              {{ name: 'Name', field: 'Specialisation', url: 'Portfolio URL' }[k]}
              <input
                type={k === 'url' ? 'url' : 'text'}
                required={k !== 'url'}
                value={f[k]}
                onChange={(e) =>
                  set({
                    ...draft,
                    founders: draft.founders.map((u, j) =>
                      i === j ? { ...u, [k]: e.target.value } : u,
                    ),
                  })
                }
              />
            </label>
          ))}
          <FilePicker key={f.image} initial={f.image} name={'photo' + i} />
        </div>
      ))}
      <details>
        <summary>Edit services</summary>
        {draft.services.map((pair, i) => (
          <div className="gridform" key={i}>
            {pair.map((v, j) => (
              <label key={j}>
                {j ? 'Description' : 'Service'}
                <textarea
                  required
                  value={v}
                  onChange={(e) =>
                    set({
                      ...draft,
                      services: draft.services.map((p, k) =>
                        k === i ? p.map((a, h) => (h === j ? e.target.value : a)) : p,
                      ),
                    })
                  }
                />
              </label>
            ))}
          </div>
        ))}
      </details>
      <div className="toolbar">
        <button className="pill">Publish settings</button>
        <button type="button" onClick={() => set(defaults)}>
          Load original defaults
        </button>
      </div>
      {versions.length > 0 && (
        <details>
          <summary>Previous settings</summary>
          {versions.map((v) => (
            <p key={v._id}>
              <button
                type="button"
                onClick={() => {
                  set(v.data)
                  window.scrollTo(0, 0)
                }}
              >
                Load {v.data.theme} from before {new Date(v.created).toLocaleString('en-IN')}
              </button>
            </p>
          ))}
        </details>
      )}
    </form>
  )
}
