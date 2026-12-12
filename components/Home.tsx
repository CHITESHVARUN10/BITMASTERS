'use client'
import { useState, useEffect, useCallback, useRef, CSSProperties, FormEvent } from 'react'
import {
  ArrowUpRight,
  ArrowDown,
  ArrowRight,
  Plus,
  Minus,
  X,
  Menu,
  ArrowLeft,
  Check,
} from 'lucide-react'
import dynamic from 'next/dynamic'
import { type EditionProps } from './editions/shared'
import Lab from './Lab'
import Gallery from './Gallery'
import Assembly from './Assembly'
import Halo from './Halo'
import Switch from './Switch'
import { Brand, Mark } from './Mark'
import { foreground, type Site, type Exhibit } from '@/lib/content'

const editions: Record<string, React.ComponentType<EditionProps>> = {
  Contour: dynamic(() => import('./editions/Contour')),
  Grove: dynamic(() => import('./editions/Grove')),
  Odyssey: dynamic(() => import('./editions/Odyssey')),
}
function Inquiry({
  close,
  review,
  service,
  services,
}: {
  close: () => void
  review: boolean
  service: number
  services: Site['services']
}) {
  const options = Array.from(
    new Set([...services.map(([name]) => name), 'Website review', 'Something else']),
  )
  const initial = review ? 'Website review' : services[Math.max(service, 0)][0]
  const [step, setStep] = useState(0),
    [error, err] = useState(''),
    [busy, sending] = useState(false),
    [ref, setRef] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (step < 2) {
      setStep(step + 1)
      return
    }
    for (const f of e.currentTarget.querySelectorAll('fieldset')) f.disabled = false
    const data = Object.fromEntries(new FormData(e.currentTarget))
    for (const f of e.currentTarget.querySelectorAll<HTMLFieldSetElement>('fieldset[hidden]'))
      f.disabled = true
    sending(true)
    err('')
    try {
      const res = await fetch('/api/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const result = await res.json()
      if (!res.ok) throw Error(result.error)
      setRef(result.id.slice(-8).toUpperCase())
      setStep(3)
    } catch (e) {
      err((e as Error).message)
    } finally {
      sending(false)
    }
  }
  return (
    <dialog ref={dialog} onCancel={close} className="inquiry">
      <div className="row between">
        <Brand />
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {step === 3 ? (
        <>
          <h2>Thank you.</h2>
          <p>
            We’ve received your brief. Your reference is BM-{ref}. We’ll follow up using your preferred
            contact method.
          </p>
          <button className="pill" onClick={close}>
            Done <Check size={18} />
          </button>
        </>
      ) : (
        <form onSubmit={submit}>
          <div className="progress-track" aria-hidden>
            <i style={{ width: ((step + 1) / 3) * 100 + '%' }} />
          </div>
          <p aria-live="polite">Project inquiry / {step + 1} of 3</p>
          <fieldset disabled={step !== 0} hidden={step !== 0}>
            <h2>What’s the idea?</h2>
            <label>
              What do you need?
              <select name="type" defaultValue={initial}>
                {options.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Project details
              <textarea
                name="body"
                required
                maxLength={4000}
                placeholder="What would you like to build or improve?"
              />
            </label>
            <label>
              Existing or reference website
              <input name="url" type="url" placeholder="https://" />
            </label>
          </fieldset>
          <fieldset disabled={step !== 1} hidden={step !== 1}>
            <h2>Tell us about you.</h2>
            <label>
              Full name
              <input name="name" required maxLength={100} />
            </label>
            <label>
              Company (optional)
              <input name="company" />
            </label>
            <label>
              Email
              <input type="email" name="email" required />
            </label>
            <label>
              Phone or WhatsApp
              <input type="tel" name="phone" required minLength={7} />
            </label>
          </fieldset>
          <fieldset disabled={step !== 2} hidden={step !== 2}>
            <h2>Let’s find a time.</h2>
            <label>
              Preferred contact
              <select name="method">
                <option>Phone</option>
                <option>Email</option>
                <option>WhatsApp</option>
                <option>Google Meet</option>
              </select>
            </label>
            <label>
              When are you free? (IST)
              <input name="timing" required placeholder="Weekdays, 4–6 pm" />
            </label>
            <label>
              Budget in ₹ (optional)
              <input name="budget" placeholder="A range is fine" />
            </label>
            <label>
              Target launch (optional)
              <input name="deadline" type="date" />
            </label>
          </fieldset>
          {error && <p role="alert">{error}</p>}
          <div className="row between">
            {step > 0 ? (
              <button type="button" onClick={() => setStep(step - 1)}>
                Back
              </button>
            ) : (
              <span />
            )}
            <button disabled={busy} className="pill">
              {busy ? 'Sending…' : step < 2 ? 'Continue' : 'Send inquiry'}
              <ArrowRight size={18} />
            </button>
          </div>
        </form>
      )}
    </dialog>
  )
}

export default function Home({
  site: initial,
  preview,
  work,
  quotes,
  partners,
}: {
  site: Site
  preview: boolean
  work: Exhibit[]
  quotes: Exhibit[]
  partners: Exhibit[]
}) {
  const [menu, setMenu] = useState(false),
    [modal, setModal] = useState(''),
    [selectedService, activate] = useState(-1),
    [index, choose] = useState(0),
    [reveal, flip] = useState(false)
  const active = Math.max(0, selectedService)
  const [collapsed, collapse] = useState(false)
  const selectService = useCallback((i: number) => {
    activate(i)
    collapse(false)
  }, [])
  const [site, setSite] = useState(initial)
  useEffect(() => {
    if (modal || preview) return
    const controller = new AbortController()
    const check = async () => {
      if (document.hidden) return
      try {
        const response = await fetch('/api/theme', { cache: 'no-store', signal: controller.signal })
        if (response.ok) {
          const current = await response.json()
          setSite((old) => (JSON.stringify(old) === JSON.stringify(current) ? old : current))
        }
      } catch {
        /* Keep the last published theme while offline. */
      }
    }
    const timer = setInterval(check, 30000)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    return () => {
      clearInterval(timer)
      controller.abort()
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
    }
  }, [modal, preview])
  const item = work[index]
  const cursor = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (cursor.current) {
        cursor.current.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)'
        cursor.current.style.opacity = (e.target as Element).closest('button,a') ? '1' : '0'
      }
    }
    if (!editions[site.theme] && site.cursor && site.motion) window.addEventListener('pointermove', move)
    const hide = () => {
      if (cursor.current) cursor.current.style.opacity = '0'
    }
    window.addEventListener('scroll', hide)
    document.addEventListener('pointerleave', hide)
    return () => {
      hide()
      window.removeEventListener('pointermove', move)
      window.removeEventListener('scroll', hide)
      document.removeEventListener('pointerleave', hide)
    }
  }, [site])
  const Edition = editions[site.theme]
  function start() {
    setMenu(false)
    setModal('project')
  }
  return (
    <main
      className={'public ' + site.theme + (site.motion ? '' : ' still')}
      style={{ '--accent': site.accent, '--contrast': foreground(site.accent) } as CSSProperties}
    >
      <div className="pointer" ref={cursor} />
      {Edition ? (
        <Edition
          site={site}
          work={work}
          quotes={quotes}
          partners={partners}
          inquire={(i = -1) => {
            activate(i)
            start()
          }}
          review={() => setModal('review')}
        />
      ) : (
        <>
          <div
            className={site.theme === 'Halo' || site.theme === 'Switch' ? 'sculpture' : 'sequence'}
            id="top"
          >
            <section className="hero">
              <header className="wrap">
                <Brand />
                <nav className={menu ? 'show' : ''} onClick={() => setMenu(false)}>
                  <a href="#work">Work</a>
                  <a href="#services">Services</a>
                  <a href="#studio">Studio</a>
                  <a className="mobile" href="/portal">
                    Client portal
                  </a>
                </nav>
                <div className="row actions">
                  <a href="/portal">Client portal</a>
                  <button className="pill" onClick={start}>
                    Let’s talk <ArrowUpRight size={18} />
                  </button>
                  <button
                    aria-label="Menu"
                    aria-expanded={menu}
                    className="mobile"
                    onClick={() => setMenu(!menu)}
                  >
                    {menu ? <X /> : <Menu />}
                  </button>
                </div>
              </header>
              {site.theme === 'Halo' ? (
                <Halo site={site} start={start} />
              ) : site.theme === 'Switch' ? (
                <Switch site={site} start={start} activate={selectService} chosen={selectedService} />
              ) : (
                <>
                  <div className="stage wrap">
                    <div className="lead">
                      <div className="available">
                        <b />
                        {site.available ? 'Available for new projects' : 'Booking future projects'}
                      </div>
                      <h1 onDoubleClick={() => flip(!reveal)}>
                        {site.headline}
                        <span>.</span>
                      </h1>
                      <p>{site.intro}</p>
                      <div className="row buttons">
                        <button className="pill hot" onClick={start}>
                          Start a project <ArrowUpRight size={21} />
                        </button>
                        <a href="#work">
                          Our work <ArrowDown size={17} />
                        </a>
                      </div>
                    </div>
                    <div className="cutaway" aria-hidden>
                      <div>
                        <span>01</span> Interface
                      </div>
                      <div>
                        <span>02</span> Logic
                      </div>
                      <div>
                        <span>03</span> Infrastructure
                      </div>
                    </div>
                    <Assembly accent={site.accent} motion={site.motion} />
                  </div>
                  <div className="wrap footline">
                    <a href="#work">
                      <span className="scroll">
                        <ArrowDown size={16} />
                      </span>
                      Scroll to explore
                    </a>
                    <span className="spec">
                      <i /> {reveal ? 'Three minds. One machine.' : 'Fig. 01 — The Assembly'}
                    </span>
                  </div>
                </>
              )}
            </section>
          </div>
          <section id="work" className="section night">
            <div className="wrap">
              <div className="between row">
                <h2>{item ? 'Selected work' : 'Inside the mark'}</h2>
                {work.length > 1 && (
                  <div className="row">
                    <button
                      aria-label="Previous project"
                      onClick={() => choose((index + work.length - 1) % work.length)}
                    >
                      <ArrowLeft />
                    </button>
                    {index + 1} / {work.length}
                    <button aria-label="Next project" onClick={() => choose((index + 1) % work.length)}>
                      <ArrowRight />
                    </button>
                  </div>
                )}
              </div>
              {item ? (
                <article className="project" key={item._id}>
                  <Gallery item={item} />
                  <div>
                    <small>{[item.category, item.credit].filter(Boolean).join(' / ')}</small>
                    <h3>{item.title}</h3>
                    <p>{item.body}</p>
                    {item.url && (
                      <a className="pill hot" href={item.url} target="_blank" rel="noreferrer">
                        View project <ArrowUpRight />
                      </a>
                    )}
                  </div>
                </article>
              ) : (
                <article className="project">
                  <button
                    className={'markStudy ' + (reveal ? 'unfold' : '')}
                    onClick={() => flip(!reveal)}
                    aria-label={
                      reveal ? 'Reassemble the BitMasters mark' : 'Separate the BitMasters mark'
                    }
                    aria-pressed={reveal}
                  >
                    <Mark />
                    <Mark />
                    <Mark />
                  </button>
                  <div>
                    <small>In-house design study</small>
                    <h3>
                      Three parts.
                      <br />
                      One BitMasters.
                    </h3>
                    <p>
                      Our symbol starts with three individual pieces, one for each engineer.{' '}
                      {site.theme === 'Halo'
                        ? 'The three loops of our sculpture follow the same idea.'
                        : site.theme === 'Switch'
                          ? 'Look for our mark above the six service keys.'
                          : 'The same shapes form the machine on our homepage.'}
                    </p>
                    <button className="textlink" onClick={() => flip(!reveal)}>
                      {reveal ? 'Bring together' : 'Take apart'} <ArrowUpRight size={18} />
                    </button>
                  </div>
                </article>
              )}
            </div>
          </section>
          <section className="wrap section split" id="services">
            <div>
              <h2>What we build</h2>
              <div className="visual">
                <Lab active={active} accent={site.accent} motion={site.motion} />
              </div>
            </div>
            <div>
              {site.services.map(([title, body], i) => (
                <div className="service" key={i}>
                  <button
                    aria-expanded={!collapsed && active === i}
                    onClick={() => (active === i && !collapsed ? collapse(true) : selectService(i))}
                  >
                    {title}
                    {!collapsed && active === i ? <Minus /> : <Plus />}
                  </button>
                  {!collapsed && active === i && (
                    <div className="service-body">
                      <p>{body}</p>
                      <button
                        className="service-cta"
                        onClick={() => {
                          selectService(i)
                          start()
                        }}
                      >
                        Discuss a project <ArrowUpRight size={17} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
          <section id="studio" className="section studio">
            <div className="wrap">
              <div className="split">
                <h2>The studio</h2>
                <p>
                  We earned our diplomas in Information Technology at Vidyalankar Polytechnic. Now in our
                  third year of BTech, the three of us started BitMasters to build dependable software
                  for people and businesses across India.
                </p>
              </div>
              <div className="members">
                {site.founders.map((f, i) => (
                  <article key={i}>
                    {f.image ? (
                      <img src={f.image} alt={f.name} />
                    ) : (
                      <div className={'monogram m' + i}>
                        {f.name
                          .split(' ')
                          .map((x) => x[0])
                          .join('')}
                      </div>
                    )}
                    <h3>{f.name}</h3>
                    <p>{f.field}</p>
                    {f.url && (
                      <a href={f.url} target="_blank" rel="noreferrer">
                        Portfolio <ArrowUpRight size={16} />
                      </a>
                    )}
                  </article>
                ))}
              </div>
            </div>
          </section>
          {quotes.length > 0 && (
            <section className="wrap section">
              {quotes.map((q) => (
                <blockquote key={q._id}>
                  “{q.body}”
                  <p>
                    {q.title} / {q.credit}
                  </p>
                </blockquote>
              ))}
            </section>
          )}
          {partners.length > 0 && (
            <section className="wrap section">
              <h3>Partners</h3>
              <div className="row">
                {partners.map((p) => (
                  <p key={p._id}>
                    {p.url ? (
                      <a href={p.url}>
                        {p.title}
                        <ArrowUpRight size={16} />
                      </a>
                    ) : (
                      p.title
                    )}
                  </p>
                ))}
              </div>
            </section>
          )}
          <section className="wrap section split questions">
            <h2>Working with us</h2>
            <div>
              {[
                [
                  'How do we get started?',
                  'Send us a short brief and a time to call. We’ll discuss what you need, then agree on the scope, milestones and quote together.',
                ],
                [
                  'Can you improve an existing website?',
                  'Yes. Request a review and include your current website. Tell us where customers get stuck and what you’d like them to do instead.',
                ],
                [
                  'What will it cost?',
                  'We quote in rupees after reviewing the work involved. A rough budget helps us suggest what to tackle first.',
                ],
                [
                  'How will I see progress?',
                  'Your private project space holds screenshots, milestones, questions and documents. You can leave feedback and approve work there.',
                ],
              ].map(([q, a]) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </section>
          <footer id="contact" className="night section">
            <div className="wrap">
              <h2>
                Let’s build together<span>.</span>
              </h2>
              <div className="row buttons">
                <button className="pill hot" onClick={start}>
                  Start a project <ArrowUpRight size={20} />
                </button>
                <button onClick={() => setModal('review')}>
                  Request a website review <ArrowUpRight size={17} />
                </button>
              </div>
              <div className="row between end">
                <Brand />
                <a href="/portal">Client portal</a>
                <a href="#top">Back to top ↑</a>
              </div>
            </div>
          </footer>
        </>
      )}
      {modal && (
        <Inquiry
          service={selectedService}
          services={site.services}
          review={modal === 'review'}
          close={() => setModal('')}
        />
      )}
    </main>
  )
}
