import { useState } from 'react'
import { ArrowUpRight, Image as ImageIcon, Link2, Plus, Quote, Users } from 'lucide-react'
import { isSolo, origins, publicationTypes } from '@/lib/projects'
import { FilePicker, form, type RecordData, type Run } from './forms'

const originOf = (item: RecordData) =>
  item.origin || (item.soloFounder ? 'Personal project' : 'BitMasters')
const labels = ['Projects', 'Testimonials', 'Partners']

export function PortfolioDesk({
  works,
  projects,
  edit,
  open,
  type,
  select,
}: {
  works: RecordData[]
  projects: RecordData[]
  edit: (item: RecordData) => void
  open: (id: string) => void
  type: string
  select: (value: string) => void
}) {
  const list = works.filter((r) => r.type === type)
  return (
    <>
      <div className="publication-tabs">
        <div className="queues" role="group" aria-label="Portfolio content">
          {publicationTypes.map((t, i) => (
            <button key={t} aria-pressed={t === type} onClick={() => select(t)}>
              {labels[i]} <span>{works.filter((r) => r.type === t).length}</span>
            </button>
          ))}
        </div>
        <button className="pill" onClick={() => edit({ type })}>
          <Plus size={16} /> Add {type.toLowerCase()}
        </button>
      </div>
      {!list.length ? (
        <div className="empty">
          {type === 'Project'
            ? 'Link a Studio project or add earlier work by you or your team. Start with a private draft.'
            : type === 'Testimonial'
              ? 'Add a quote you have permission to share.'
              : 'Add a partner name and website.'}
        </div>
      ) : (
        <div className="inbox">
          {list.map((item) => {
            const link = projects.find((p) => p._id === item.linkedProject)
            const cover = item.image || item.gallery?.[0]
            return (
              <article className="publication-row" key={item._id}>
                <div className="publication-art">
                  {cover && type === 'Project' ? (
                    <img src={cover} alt="" loading="lazy" />
                  ) : type === 'Testimonial' ? (
                    <Quote />
                  ) : type === 'Partner' ? (
                    <Users />
                  ) : (
                    <ImageIcon />
                  )}
                </div>
                <div>
                  <h4>{item.title}</h4>
                  <p>
                    {type === 'Project'
                      ? [originOf(item), item.soloFounder || item.contributors, item.category]
                          .filter(Boolean)
                          .join(' · ')
                      : type === 'Testimonial'
                        ? '“' + item.body + '”'
                        : item.url}
                  </p>
                  {link && (
                    <button onClick={() => open(link._id)}>
                      <Link2 size={15} />
                      {link.title}
                    </button>
                  )}
                  {item.url && (
                    <a href={item.url} target="_blank" rel="noreferrer">
                      Visit site <ArrowUpRight size={14} />
                    </a>
                  )}
                </div>
                <span className="tag" data-live={item.status === 'Published'}>
                  {item.status}
                </span>
                <button onClick={() => edit(item)} aria-label={'Edit ' + item.title}>
                  Edit
                </button>
              </article>
            )
          })}
        </div>
      )}
    </>
  )
}

export function PublicationEditor({
  item,
  projects,
  founders,
  run,
  close,
}: {
  item: RecordData
  projects: RecordData[]
  founders: string[]
  run: Run
  close: () => void
}) {
  const type = item.type || 'Project'
  const project = type === 'Project',
    quote = type === 'Testimonial'
  const [origin, setOrigin] = useState(originOf(item))
  const [linked, setLinked] = useState(item.linkedProject || '')
  const [title, setTitle] = useState(item.title || '')
  const [url, setUrl] = useState(item.url || '')
  const [status, setStatus] = useState(item.status || 'Draft')
  const [slots, setSlots] = useState(Math.min(5, (item.gallery?.length || 0) + 1))
  const source = projects.find((p) => p._id === linked)
  return (
    <form
      className="sheet publication-form"
      onSubmit={(e) => {
        const data = form(e)
        run(
          'publish',
          {
            id: item._id,
            type,
            status,
            title,
            url,
            category: '',
            body: '',
            credit: '',
            image: '',
            ...data,
            ...(project && {
              origin,
              linkedProject: linked,
              gallery: Array.from({ length: slots }, (_, i) => data['shot' + i]).filter(Boolean),
            }),
          },
          close,
        )
      }}
    >
      <div className="toolbar between">
        <h3>
          {item._id ? 'Edit' : 'New'} {project ? 'portfolio project' : type.toLowerCase()}
        </h3>
        <button type="button" onClick={close}>
          Cancel
        </button>
      </div>
      {project && (
        <div className="publication-source">
          <div className="gridform">
            <label>
              Project origin
              <select value={origin} onChange={(e) => setOrigin(e.target.value)}>
                {origins.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            {isSolo(origin) ? (
              <label>
                Creator · private
                <select name="soloFounder" defaultValue={item.soloFounder || ''} required>
                  <option value="">Choose a founder</option>
                  {Array.from(new Set([...founders, item.soloFounder]))
                    .filter(Boolean)
                    .map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                </select>
              </label>
            ) : (
              <label>
                Contributors · private
                <input
                  name="contributors"
                  defaultValue={item.contributors}
                  placeholder="Names and roles"
                />
              </label>
            )}
            <label className="wide">
              Linked Studio project · private
              <select
                value={linked}
                onChange={(e) => {
                  const next = projects.find((p) => p._id === e.target.value)
                  if (!title || title === source?.title) setTitle(next?.title || '')
                  if (url && url === source?.url) setUrl('')
                  setLinked(e.target.value)
                }}
              >
                <option value="">Standalone portfolio project</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.title} / {p.status} / {p.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p>
            Only the work type and the public details below appear on your site. Linking suggests a title
            and keeps the project records separate.
          </p>
        </div>
      )}
      <div className="gridform">
        <label>
          {project ? 'Public project title' : quote ? 'Person’s name' : 'Partner name'}
          <input value={title} required onChange={(e) => setTitle(e.target.value)} />
        </label>
        {project && (
          <label>
            Category
            <input name="category" placeholder="e.g. Mobile app" defaultValue={item.category} />
          </label>
        )}
        {(quote || (project && !isSolo(origin))) && (
          <label className={project ? 'wide' : ''}>
            {quote ? 'Role or organisation (optional)' : 'Public credit (optional)'}
            <input name="credit" defaultValue={item.credit} />
          </label>
        )}
        {(project || quote) && (
          <label className="wide">
            {quote ? 'Testimonial' : 'Project description'}
            <textarea
              name="body"
              required={quote}
              defaultValue={item.body}
              placeholder={
                quote
                  ? 'Enter the approved quote without quotation marks.'
                  : 'What did you build and what did it help people do?'
              }
            />
          </label>
        )}
        {!quote && (
          <div className={project ? 'wide' : ''}>
            <label>
              {project ? 'Live website or app URL (optional)' : 'Partner website (optional)'}
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://"
              />
            </label>
            {source?.url && source.url !== url && (
              <button type="button" onClick={() => setUrl(source.url)}>
                Use project preview URL
              </button>
            )}
          </div>
        )}
      </div>
      {project && (
        <section className="screenshots">
          <h4>Public screenshots</h4>
          <p>
            Upload a cover and up to five more views. Check that the images and live link are safe to
            share.
          </p>
          <div className="screen-grid">
            <FilePicker initial={item.image} preview="Cover" />
            {Array.from({ length: slots }, (_, i) => (
              <FilePicker
                key={i}
                name={'shot' + i}
                initial={item.gallery?.[i]}
                preview={'Screenshot ' + (i + 1)}
              />
            ))}
          </div>
          {slots < 5 && (
            <button type="button" onClick={() => setSlots(slots + 1)}>
              <Plus size={16} /> Add screenshot
            </button>
          )}
        </section>
      )}
      <div className="toolbar between save-publication">
        <label>
          Visibility
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option>Draft</option>
            <option>Published</option>
          </select>
        </label>
        <button className="pill">
          {status === 'Published'
            ? item.status === 'Published'
              ? 'Update live ' + type.toLowerCase()
              : 'Publish ' + type.toLowerCase()
            : item.status === 'Published'
              ? 'Unpublish and save draft'
              : 'Save draft'}
        </button>
      </div>
    </form>
  )
}
