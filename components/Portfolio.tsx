import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, X } from 'lucide-react'
import type { Exhibit } from '@/lib/content'
import Gallery from './Gallery'
import { Mark } from './Mark'
import './portfolio.css'

// First-party work only. Published projects replace this collection as a whole.
const studioWork = [
  {
    title: 'Client portal',
    category: 'Project management',
    summary: 'A private space to follow a build, review each milestone and sign off on the work.',
    body: 'A client invitation opens a project timeline with progress, screenshots and shared documents. Clients can leave feedback beside the work and approve a milestone without searching through email. Internal notes stay in the founder studio.',
  },
  {
    title: 'Founder studio',
    category: 'Operations software',
    summary: 'The workspace we use to take an inquiry from the first conversation to the final invoice.',
    body: 'An inquiry becomes a project with an owner, a deadline and a shared history. We can schedule a call, prepare a quotation and record payments in the same workspace. The studio also publishes our portfolio and lets us preview each edition of this site.',
  },
  {
    title: 'Website reviews',
    category: 'Design tools',
    summary: 'A visual report that lets a client compare a page with a proposed redesign.',
    body: 'We pair specific findings with before and after images. Dragging a divider reveals where the layout, typography and navigation change. A private link lets the recipient read the recommendations and print a copy without creating an account.',
  },
]

// Illustrative product views, with no live customer data.
function ProductPrint({ index }: { index: number }) {
  return (
    <div className="product-print" aria-hidden>
      <div className="product-window">
        <div className="product-bar">
          <Mark /> BitMasters <span>●　●　●</span>
        </div>
        {index === 0 ? (
          <>
            <strong>Storefront redesign</strong>
            <div className="product-meter">
              <i />
            </div>
            {['Discovery', 'Product pages', 'Checkout'].map((text, i) => (
              <div key={text} className="product-task">
                <i>{i < 2 && <Check />}</i>
                {text}
                <span>{i < 2 ? 'Approved' : 'In review'}</span>
              </div>
            ))}
          </>
        ) : index === 1 ? (
          <>
            <strong>Studio overview</strong>
            <div className="product-stats">
              {['Inquiries', 'Projects', 'Documents'].map((text, i) => (
                <div key={text}>
                  {text}
                  <b>{[12, 4, 26][i]}</b>
                </div>
              ))}
            </div>
            <div className="product-task">
              <i>
                <Check />
              </i>
              Design review<span>14:00</span>
            </div>
          </>
        ) : (
          <>
            <strong>Before &amp; after</strong>
            <div className="product-compare">
              <b>Forma</b>
              <div>
                <b>Forma</b>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function ReviewDemo() {
  const [split, setSplit] = useState(50)
  return (
    <div style={{ '--split': split + '%' } as React.CSSProperties}>
      <ProductPrint index={2} />
      <label className="review-demo">
        Compare the two designs
        <input type="range" value={split} onChange={(event) => setSplit(Number(event.target.value))} />
      </label>
    </div>
  )
}

export default function Portfolio({ work }: { work: Exhibit[] }) {
  const [index, show] = useState(0)
  const detail = useRef<HTMLDialogElement>(null)
  const count = work.length || studioWork.length
  const item = work[index]
  const project = item || studioWork[index]
  const category = [project.category, item ? item.credit : 'In-house'].filter(Boolean).join(' · ')
  const art = item ? <Gallery item={item} /> : <ProductPrint index={index} />
  return (
    <div className="portfolio">
      {count > 1 && (
        <div className="case-nav">
          <button aria-label="Previous project" onClick={() => show((index + count - 1) % count)}>
            <ArrowLeft size={21} />
          </button>
          <span aria-live="polite">
            {index + 1} / {count}
          </span>
          <button aria-label="Next project" onClick={() => show((index + 1) % count)}>
            <ArrowRight size={21} />
          </button>
        </div>
      )}
      <article className="case-spread">
        <div className="case-art" key={index}>
          {item ? (
            art
          ) : (
            <button aria-label={'View ' + project.title} onClick={() => detail.current?.showModal()}>
              {art}
            </button>
          )}
        </div>
        <div className="case-copy">
          <div key={index}>
            <small>{category}</small>
            <h3>{project.title}</h3>
            <p>{item ? item.body : studioWork[index].summary}</p>
          </div>
          <button className="case-open" onClick={() => detail.current?.showModal()}>
            Project details <ArrowUpRight size={19} />
          </button>
        </div>
      </article>
      <dialog ref={detail} className="case-detail" aria-label={project.title + ' details'}>
        <div className="row between">
          <small>{category}</small>
          <button aria-label="Close project" onClick={() => detail.current?.close()}>
            <X />
          </button>
        </div>
        <h3>{project.title}</h3>
        <div key={index}>{!item && index === 2 ? <ReviewDemo /> : art}</div>
        <p>{project.body}</p>
        {item?.url && (
          <a className="case-open" href={item.url} target="_blank" rel="noreferrer">
            Visit project <ArrowUpRight size={19} />
          </a>
        )}
      </dialog>
    </div>
  )
}
