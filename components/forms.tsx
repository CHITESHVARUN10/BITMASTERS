'use client'
import { useState, useEffect, useRef, type FormEvent, type ReactNode } from 'react'
import { Plus, Trash2, ArrowRight } from 'lucide-react'
import { type Site } from '@/lib/content'
import { Brand } from './Mark'
import { statuses } from '@/lib/inquiries'
import { Availability } from './Availability'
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
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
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
  if (!r.ok) throw new ApiError(result.error, r.status)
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
export function FilePicker({
  initial = '',
  project = '',
  name = 'image',
  preview,
  onChange,
}: {
  initial?: string
  project?: string
  name?: string
  preview?: string
  onChange?: (path: string) => void
}) {
  // Use the latest draft when an upload finishes after other inputs have changed.
  const notify = useRef(onChange)
  useEffect(() => {
    notify.current = onChange
    return () => {
      notify.current = undefined
    }
  }, [onChange])
  const [path, set] = useState(initial),
    [msg, error] = useState('')
  return (
    <div className="upload">
      {preview && path && <img src={path} alt={preview} />}
      <input name={name} value={path} readOnly type="hidden" />
      {path ? (
        <div className="row">
          {project ? <span>Attachment ready</span> : <span>Image selected</span>}
          <button
            type="button"
            onClick={() => {
              set('')
              onChange?.('')
            }}
          >
            Remove
          </button>
        </div>
      ) : (
        <label>
          {project ? 'Screenshot or PDF' : preview || 'Image'} · max 4 MB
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
                notify.current?.(r.path)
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
export const projectStates = [
  'Planning',
  'Design',
  'Development',
  'Testing',
  'Launched',
  'Completed',
  'Maintenance',
  'On hold',
]
export function Editor({
  mode,
  founders,
  item = {},
  site,
  run,
  close,
  records,
}: {
  mode: string
  founders: string[]
  item?: RecordData
  site: Site
  run: Run
  close: () => void
  records: RecordData[]
}) {
  const [lines, setLines] = useState([{ item: '', qty: 1, rate: 0 }])
  const [amounts, setAmounts] = useState({ tax: 0, discount: 0, paid: 0, tds: 0 })
  const [recipient, setTo] = useState(item.email || '')
  const [parts, setParts] = useState<{ name: string; part: string }[]>(item.responsibilities || [])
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
        <div className="wide">
          <Availability initial={item.timing} />
        </div>
        {field('body', 'Brief or review findings', 'textarea')}
        {field('notes', 'Private notes', 'textarea')}
        {field('budget', 'Budget')}
        {field('deadline', 'Target launch', 'date')}
        {field('owner', 'Assigned to', ['Unassigned', ...founders])}
        {field('status', 'Stage', [...statuses], true, item.status || 'Prospect')}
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
        {field('body', 'Project description and scope', 'textarea')}
        <p>Clients can see the scope, lead, phase, progress, link and target date.</p>
        <section className="wide team-plan">
          <h4>Team responsibilities</h4>
          <p>Visible to founders only. Assign a part of the build to each person.</p>
          {parts.map((part, i) => (
            <div className="part-line" key={i}>
              <label>
                Team member
                <select
                  required
                  value={part.name}
                  onChange={(e) =>
                    setParts(parts.map((p, j) => (i === j ? { ...p, name: e.target.value } : p)))
                  }
                >
                  <option value="">Choose a founder</option>
                  {Array.from(new Set([...founders, part.name]))
                    .filter(Boolean)
                    .map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                </select>
              </label>
              <label>
                Responsibility
                <input
                  required
                  maxLength={240}
                  value={part.part}
                  placeholder="e.g. Checkout and payments"
                  onChange={(e) =>
                    setParts(parts.map((p, j) => (i === j ? { ...p, part: e.target.value } : p)))
                  }
                />
              </label>
              <button
                type="button"
                aria-label={'Remove responsibility ' + (i + 1)}
                onClick={() => setParts(parts.filter((_, j) => i !== j))}
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
          {parts.length < 15 && (
            <button type="button" onClick={() => setParts([...parts, { name: '', part: '' }])}>
              <Plus size={16} /> Assign responsibility
            </button>
          )}
        </section>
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
        <p className="wide">
          BitMasters will digitally sign and save this PDF. Check the details before issuing it. Sharing
          with the client is a separate step.
        </p>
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
          if (mode === 'project') {
            data.progress = Number(data.progress)
            data.responsibilities = parts
          }
          run(
            mode,
            {
              ...data,
              id: item._id,
              ...(mode === 'lead' && {
                updated: item.updated,
                owner: data.owner === 'Unassigned' ? '' : data.owner,
              }),
              ...(mode === 'bill' ? { project: item.project, lines, ...amounts } : {}),
            },
            close,
          )
        }}
      >
        {fields[mode]}
        <div className="wide">
          <button className="pill">
            {mode === 'mail' ? 'Send email' : mode === 'bill' ? 'Sign and save PDF' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  )
}
