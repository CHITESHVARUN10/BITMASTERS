'use client'
import { useEffect, useState } from 'react'
import { api, FilePicker, form, type RecordData, type Run } from './forms'
import { Brand } from './Mark'
import { ArrowUpRight, Printer } from 'lucide-react'
import './review.css'
export function ReviewForm({ lead, run }: { lead: RecordData; run: Run }) {
  const [link, set] = useState('')
  return (
    <details className="report">
      <summary>Redesign review</summary>
      <p>
        Anyone with the link can view this presentation for seven days. Only these fields and images are
        included. A new link replaces the last one.
      </p>
      <form
        onSubmit={(e) =>
          run('review', { id: lead._id, ...form(e) }, (result) => set(location.origin + result.path))
        }
      >
        <label>
          Business name
          <input
            name="business"
            required
            defaultValue={lead.review?.business || lead.company || lead.name}
          />
        </label>
        <label>
          What we noticed
          <textarea name="findings" required defaultValue={lead.review?.findings} />
        </label>
        <label>
          Recommended changes
          <textarea name="proposal" required defaultValue={lead.review?.proposal} />
        </label>
        <label>
          Suggested timeline
          <input name="timeline" defaultValue={lead.review?.timeline} />
        </label>
        <div className="gridform">
          <div>
            Current website
            <FilePicker initial={lead.review?.before} name="before" />
          </div>
          <div>
            Proposed direction
            <FilePicker initial={lead.review?.after} name="after" />
          </div>
        </div>
        <button className="pill">Generate private link</button>
      </form>
      {link && (
        <>
          <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
          <a href={link} target="_blank" rel="noreferrer">
            Open review <ArrowUpRight size={14} />
          </a>
        </>
      )}
      {lead.reviewUntil && (
        <p>
          Expires {new Date(lead.reviewUntil).toLocaleDateString('en-IN')} ·{' '}
          <button onClick={() => run('revoke', { id: lead._id }, () => set(''))}>Revoke link</button>
        </p>
      )}
    </details>
  )
}
export default function Review() {
  const [review, load] = useState<RecordData>(),
    [message, show] = useState('Opening your review…'),
    [split, slide] = useState(50)
  useEffect(() => {
    api('presentation', { token: location.hash.slice(1) })
      .then(load)
      .catch(() => show('This link is invalid or expired. Ask BitMasters for a new link.'))
  }, [])
  return (
    <main className="review">
      <div className="row between">
        <Brand />
        {review && (
          <button onClick={() => window.print()}>
            <Printer size={17} />
            Print or save PDF
          </button>
        )}
      </div>
      {!review ? (
        <p>{message}</p>
      ) : (
        <>
          <p>Website review / Prepared for</p>
          <h1>{review.business}</h1>
          <section>
            <h3>What we noticed</h3>
            <p>{review.findings}</p>
          </section>
          {(review.before || review.after) && (
            <figure>
              <div className="compare">
                <img
                  src={review.after || review.before}
                  alt={review.after ? 'Proposed website' : 'Current website'}
                />
                {review.after && review.before && (
                  <img
                    src={review.before}
                    alt="Current website"
                    style={{ clipPath: 'inset(0 ' + (100 - split) + '% 0 0)' }}
                  />
                )}
              </div>
              {review.after && review.before && (
                <>
                  <input
                    aria-label="Compare website versions"
                    type="range"
                    value={split}
                    onChange={(e) => slide(Number(e.target.value))}
                  />
                  <figcaption className="row between">
                    <span>Current</span>
                    <span>Proposed</span>
                  </figcaption>
                </>
              )}
            </figure>
          )}
          <section>
            <h3>Our recommendation</h3>
            <p>{review.proposal}</p>
          </section>
          {review.timeline && (
            <section>
              <h3>Suggested timeline</h3>
              <p>{review.timeline}</p>
            </section>
          )}
          <a href="/#contact" className="pill hot">
            Discuss your project <ArrowUpRight size={18} />
          </a>
        </>
      )}
    </main>
  )
}
