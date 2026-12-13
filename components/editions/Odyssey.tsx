import { useEffect, useState, useRef, type CSSProperties } from 'react'
import {
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  Play,
  Pause,
  Menu,
  ChevronDown,
  RotateCcw,
} from 'lucide-react'
import { Brand, Mark } from '../Mark'
import Portfolio from '../Portfolio'
import { Sheet, StudioDetails, studioStory, useMotion, type EditionProps } from './shared'
import { FlightModel } from './FlightModel'
import './flightModel.css'
import './odyssey.css'

const secondsPerScene = 6
const clock = (seconds: number) =>
  [Math.floor(seconds / 60), Math.floor(seconds % 60)].map((n) => String(n).padStart(2, '0')).join(':')
const number = (n: number) => String(n).padStart(2, '0')
const clamp = (n: number) => Math.min(1, Math.max(0, n))

export default function Odyssey({
  site,
  work,
  partners,
  quotes,
  inquire,
  review,
  catalog,
}: EditionProps) {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null)
  const motion = useMotion(site.motion)
  const [playing, play] = useState(false),
    [sheet, set] = useState(''),
    [p, update] = useState(0)
  const labels = ['Opening', ...site.services.map(([title]) => title), 'Our studio', 'Contact']
  const count = labels.length,
    seconds = count * secondsPerScene
  const chapter = Math.min(count - 1, Math.floor(p * count))
  const local = motion ? p * count - chapter : 0.5
  const service = chapter - 1,
    capability = site.services[service]
  const ending = chapter === count - 1
  const running = useRef(false)
  function playback(on: boolean) {
    running.current = on
    play(on)
  }
  // The gallery is outside this distance. Scrolling past the last frame must
  // never seek the film, even when the project gallery changes height.
  function distance() {
    return Math.max(1, root.current!.offsetHeight - canvas.current!.clientHeight)
  }
  function seek(v: number) {
    playback(false)
    window.scrollTo({ top: v * distance(), behavior: 'instant' })
    update(v)
  }
  function jump(i: number) {
    set('')
    playback(false)
    const target = i === 0 ? 0 : (i + 0.5) / count
    window.scrollTo({ top: target * distance(), behavior: motion ? 'smooth' : 'instant' })
  }
  function openCatalog() {
    set('')
    playback(false)
    document.getElementById('catalog')?.scrollIntoView({ behavior: motion ? 'smooth' : 'instant' })
  }
  function projects() {
    set('')
    playback(false)
    document.getElementById('work')?.scrollIntoView({ behavior: motion ? 'smooth' : 'instant' })
  }
  useEffect(() => {
    if (!motion) playback(false)
    let frame = 0,
      last = 0,
      position = clamp(scrollY / distance()),
      phase = 0,
      done = false,
      dirty = true,
      render: ReturnType<typeof import('./odysseyFilm').makeFilm> | undefined
    const el = canvas.current!
    function resize() {
      const scale = Math.min(1.5, 1700 / el.clientWidth, 1400 / el.clientHeight, devicePixelRatio)
      el.width = Math.round(el.clientWidth * scale)
      el.height = Math.round(el.clientHeight * scale)
      change()
    }
    function wake() {
      if (!frame && !done) frame = requestAnimationFrame(tick)
    }
    function tick(now: number) {
      frame = 0
      if (document.hidden || done) return
      const length = distance()
      const elapsed = last ? Math.min(0.1, (now - last) / 1000) : 0
      const idle = !!document.querySelector('dialog[open]')
      if (running.current && !idle) {
        if (Math.abs(position * length - scrollY) > 1) position = clamp(scrollY / length)
        position = Math.min(1, position + elapsed / seconds)
        window.scrollTo({ top: position * length, behavior: 'instant' })
        if (position === 1) playback(false)
      } else position = clamp(scrollY / length)
      if (!idle && (dirty || now - last > 40 || running.current)) {
        phase += motion ? elapsed : 0
        const still = Math.min(count - 1, Math.floor(position * count))
        render?.(motion ? position : still === 0 ? 0 : (still + 0.5) / count, phase)
        update(position)
        last = now
        dirty = false
      }
      if (motion && scrollY < root.current!.offsetHeight) wake()
    }
    function change() {
      dirty = true
      wake()
    }
    function stop() {
      if (running.current) playback(false)
    }
    function key(e: KeyboardEvent) {
      if (
        ['PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key) ||
        (e.key === ' ' && !(e.target instanceof HTMLButtonElement))
      )
        stop()
    }
    const controller = new AbortController(),
      opts = { signal: controller.signal, passive: true }
    window.addEventListener('wheel', stop, opts)
    window.addEventListener('touchmove', stop, opts)
    window.addEventListener('keydown', key, opts)
    window.addEventListener('scroll', change, opts)
    window.addEventListener('resize', resize, opts)
    document.addEventListener('visibilitychange', change, opts)
    resize()
    import('./odysseyFilm').then(({ makeFilm }) => {
      if (!done) {
        render = makeFilm(el)
        change()
      }
    })
    return () => {
      done = true
      cancelAnimationFrame(frame)
      controller.abort()
    }
  }, [motion, count, seconds])
  const open = (mode: string) => {
    playback(false)
    set(mode)
  }
  const contact = (i?: number) => {
    playback(false)
    inquire(i)
  }
  const enter = chapter === 0 ? 1 : clamp(local * 7)
  const leave = ending ? 1 : clamp((1 - local) * 7)
  const style = {
    '--travel': local - 0.5,
    opacity: motion ? 0.6 + 0.4 * Math.min(enter, leave) : 1,
    transform: motion ? `translateY(${(leave - enter) * 3}vh)` : undefined,
  } as CSSProperties
  return (
    <>
      <div
        className="filmroll"
        ref={root}
        id="top"
        style={{ height: `calc(100dvh + ${count * 85}svh)` }}
      >
        <div className="projection">
          <canvas ref={canvas} aria-hidden />
          <div className="film-nav">
            <Brand />
            <div>
              <button className="film-work" onClick={projects}>
                Projects
              </button>
              <button className="film-catalog" aria-controls="catalog" onClick={openCatalog}>
                Catalog
              </button>
              <a href="/portal">Client portal</a>
              <button className="chapter-button" aria-label="Chapters" onClick={() => open('Chapters')}>
                <span>Chapters</span> <Menu size={18} />
              </button>
            </div>
          </div>
          <div
            className={
              'film-shot ' +
              (capability
                ? 'flight-service'
                : ending
                  ? 'flight-contact'
                  : chapter
                    ? 'flight-team'
                    : 'flight-intro')
            }
            key={chapter}
            style={style}
          >
            {chapter === 0 && (
              <div className="film-copy">
                <h1>{site.headline}.</h1>
                <p>{site.intro}</p>
                <div className="film-actions">
                  {motion && (
                    <button onClick={() => playback(!playing)}>
                      {playing ? <Pause size={17} /> : <Play fill="currentColor" size={16} />}{' '}
                      {playing ? 'Pause tour' : 'Play studio tour'}
                    </button>
                  )}
                  <button onClick={() => contact()}>
                    Start a project <ArrowUpRight size={19} />
                  </button>
                </div>
                <button className="explore-film" onClick={() => jump(1)}>
                  Scroll to explore <ChevronDown size={17} />
                </button>
              </div>
            )}
            {capability && (
              <>
                <FlightModel scene={service} progress={local} />
                <div className="film-copy">
                  <div className="cue">
                    Capabilities &nbsp; / &nbsp; {number(chapter)} of {number(site.services.length)}
                  </div>
                  <h2>{capability[0]}</h2>
                  <p>{capability[1]}</p>
                  <button className="discuss-flight" onClick={() => contact(service)}>
                    Discuss this service <ArrowUpRight size={18} />
                  </button>
                </div>
              </>
            )}
            {chapter === count - 2 && (
              <>
                <div className="studio-orbit" aria-hidden>
                  <Mark />
                  <Mark />
                  <Mark />
                </div>
                <div className="film-copy">
                  <div className="cue">The people behind the work</div>
                  <h2>We’re BitMasters.</h2>
                  <p>{studioStory}</p>
                  <div className="credits">
                    {site.founders.map((f, i) => (
                      <div key={i}>
                        {f.image ? (
                          <img src={f.image} alt="" />
                        ) : (
                          <i>
                            {f.name
                              .split(' ')
                              .map((w) => w[0])
                              .join('')
                              .slice(0, 3)}
                          </i>
                        )}
                        <strong>
                          {f.url ? (
                            <a href={f.url} target="_blank" rel="noreferrer">
                              {f.name}
                              <ArrowUpRight size={15} />
                            </a>
                          ) : (
                            f.name
                          )}
                        </strong>
                        <span>{f.field}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
            {ending && (
              <div className="film-copy">
                <div className="cue">
                  {site.available ? 'Available for new projects' : 'Booking future projects'}
                </div>
                <h2>What’s your story?</h2>
                <p>Tell us about the product you want to make.</p>
                <div className="film-actions">
                  <button onClick={() => contact()}>
                    Start a project <ArrowUpRight size={18} />
                  </button>
                  <button
                    onClick={() => {
                      playback(false)
                      review()
                    }}
                  >
                    Website review
                  </button>
                  <button onClick={() => open('Working together')}>Studio FAQ</button>
                </div>
                <button className="explore-film" onClick={projects}>
                  Scroll to projects <ChevronDown size={18} />
                </button>
              </div>
            )}
          </div>
          <div className="film-deck">
            <div className="film-caption">
              <span>
                {number(chapter + 1)} / {number(count)} &nbsp; {labels[chapter]}
              </span>
              <span>
                {clock(p * seconds)} &nbsp;/&nbsp; {clock(seconds)}
              </span>
            </div>
            <div className="timeline">
              {motion && (
                <button
                  aria-label={playing ? 'Pause film' : p === 1 ? 'Replay film' : 'Play film'}
                  onClick={() => {
                    if (p === 1) seek(0)
                    playback(!playing)
                  }}
                >
                  {playing ? (
                    <Pause />
                  ) : p === 1 ? (
                    <RotateCcw />
                  ) : (
                    <Play fill="currentColor" size={20} />
                  )}
                </button>
              )}
              <div className="track">
                <div style={{ width: p * 100 + '%' }} />
                {labels.map((l, i) => (
                  <b key={i} style={{ left: (i / count) * 100 + '%' }} />
                ))}
                <input
                  aria-label="Film position"
                  aria-valuetext={labels[chapter] + ', ' + clock(p * seconds)}
                  type="range"
                  min={0}
                  max={motion ? count * 100 : count - 1}
                  value={motion ? Math.round(p * count * 100) : chapter}
                  onChange={(e) =>
                    motion ? seek(+e.target.value / (count * 100)) : jump(+e.target.value)
                  }
                />
              </div>
              <button
                aria-label="Previous chapter"
                disabled={chapter === 0}
                onClick={() => jump(chapter - 1)}
              >
                <ArrowLeft size={18} />
              </button>
              <button
                aria-label={ending ? 'View projects' : 'Next chapter'}
                onClick={() => (ending ? projects() : jump(chapter + 1))}
              >
                {ending ? <ChevronDown size={20} /> : <ArrowRight size={18} />}
              </button>
            </div>
          </div>
        </div>
      </div>
      <section className="odyssey-work" id="work" aria-label="Selected projects">
        <div className="wrap">
          <h2>Selected projects</h2>
          <Portfolio work={work} />
          <div className="film-actions">
            <a href="#catalog">
              Browse the Catalog <ChevronDown size={18} />
            </a>
          </div>
        </div>
      </section>
      <section id="catalog" className="section catalog-section" aria-labelledby="catalog-title">
        <div className="wrap">
          {catalog}
          <div className="film-actions">
            <button onClick={() => contact()}>
              Start a project <ArrowUpRight size={18} />
            </button>
            <button onClick={() => jump(0)}>
              <RotateCcw size={16} /> Back to the opening
            </button>
          </div>
        </div>
      </section>
      {sheet && (
        <Sheet title={sheet} close={() => set('')}>
          {sheet === 'Chapters' ? (
            <div className="film-menu">
              {labels.map((label, i) => (
                <button key={i} onClick={() => jump(i)}>
                  {number(i + 1)} &nbsp; {label}
                  <ArrowUpRight />
                </button>
              ))}
              <button onClick={openCatalog}>
                Catalog <ChevronDown />
              </button>
              <button onClick={projects}>
                Selected projects <ChevronDown />
              </button>
              <a href="/portal">Client portal</a>
              <button onClick={() => set('Working together')}>Studio FAQ</button>
            </div>
          ) : (
            <StudioDetails partners={partners} quotes={quotes} />
          )}
        </Sheet>
      )}
    </>
  )
}
