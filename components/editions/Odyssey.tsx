import { useEffect, useState, useRef } from 'react'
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
import { Brand } from '../Mark'
import Gallery from '../Gallery'
import { Sheet, StudioDetails, studioStory, useMotion, type EditionProps } from './shared'
import './odyssey.css'
const labels = ['Opening', 'Capabilities', 'Screening room', 'Credits', 'Contact']
const seconds = 42
export default function Odyssey({ site, work, partners, quotes, inquire, review }: EditionProps) {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null)
  const motion = useMotion(site.motion)
  const [playing, play] = useState(false),
    [sheet, set] = useState(''),
    [p, update] = useState(0),
    [service, pick] = useState(0),
    [index, show] = useState(0)
  const running = useRef(false)
  useEffect(() => {
    running.current = playing
  }, [playing])
  const chapter = Math.round(p * 4),
    item = work[index]
  const distance = () => Math.max(1, root.current!.offsetHeight - window.innerHeight)
  function seek(v: number) {
    play(false)
    window.scrollTo({ top: v * distance(), behavior: 'instant' })
    update(v)
  }
  function jump(i: number) {
    set('')
    play(false)
    window.scrollTo({ top: (i * distance()) / 4, behavior: motion ? 'smooth' : 'instant' })
  }
  useEffect(() => {
    let frame = 0,
      last = 0,
      playback = scrollY / distance(),
      phase = 0,
      done = false,
      dirty = true,
      render: ReturnType<typeof import('./odysseyFilm').makeFilm> | undefined
    const el = canvas.current!
    function resize() {
      const scale = Math.min(1.5, 1700 / innerWidth, 1400 / innerHeight, devicePixelRatio)
      el.width = Math.round(innerWidth * scale)
      el.height = Math.round(innerHeight * scale)
      dirty = true
      wake()
    }
    function wake() {
      if (!frame && !done) frame = requestAnimationFrame(tick)
    }
    function tick(now: number) {
      frame = 0
      if (document.hidden || done) return
      const elapsed = last ? Math.min(0.1, (now - last) / 1000) : 0
      let position = Math.min(1, Math.max(0, scrollY / distance()))
      const idle = document.querySelector('dialog[open]') !== null
      if (running.current && !idle) {
        if (Math.abs(playback - position) * distance() > 1) playback = position
        playback = position = Math.min(1, playback + elapsed / seconds)
        window.scrollTo({ top: position * distance(), behavior: 'instant' })
        if (position >= 1) play(false)
      } else playback = position
      if (!idle && (dirty || now - last > 40 || running.current)) {
        phase += motion ? elapsed : 0
        render?.(motion ? position : Math.round(position * 4) / 4, phase)
        update(position)
        last = now
        dirty = false
      }
      if (motion) wake()
    }
    function change() {
      dirty = true
      wake()
    }
    function stop() {
      play(false)
    }
    const controller = new AbortController(),
      opts = { signal: controller.signal, passive: true }
    for (const type of ['wheel', 'touchstart', 'keydown']) window.addEventListener(type, stop, opts)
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
  }, [motion])
  const local = p * 4 - chapter
  const open = (mode: string) => {
    play(false)
    set(mode)
  }
  const contact = (i?: number) => {
    play(false)
    inquire(i)
  }
  const opacity = motion ? 1 - Math.pow(Math.abs(local) * 2, 6) * 0.68 : 1
  return (
    <div className="filmroll" ref={root} id="top">
      <div className="projection">
        <canvas ref={canvas} aria-hidden />
        <div className="film-nav">
          <Brand />
          <div>
            <a href="/portal">Client portal</a>
            <button onClick={() => open('Chapters')}>
              Chapters <Menu size={18} />
            </button>
          </div>
        </div>
        <div
          className={'film-shot shot' + chapter}
          style={{
            opacity,
            transform: motion
              ? 'translate3d(0,' + -local * 14 + 'vh,0) scale(' + (1 + local * 0.12) + ')'
              : undefined,
          }}
          key={chapter}
        >
          {chapter === 0 && (
            <>
              <h1>{site.headline}.</h1>
              <p>{site.intro}</p>
              <div className="film-actions">
                <button onClick={() => contact()}>
                  Start a project <ArrowUpRight size={20} />
                </button>
                <button onClick={() => jump(1)}>
                  Scroll to explore <ChevronDown size={17} />
                </button>
              </div>
            </>
          )}
          {chapter === 1 && (
            <>
              <div className="cue">Choose a service</div>
              <h2>{site.services[service][0]}</h2>
              <p>{site.services[service][1]}</p>
              <div className="film-tabs">
                {site.services.map(([title], i) => (
                  <button
                    aria-label={title}
                    aria-pressed={service === i}
                    key={i}
                    onClick={() => {
                      play(false)
                      pick(i)
                    }}
                  >
                    0{i + 1}
                  </button>
                ))}
              </div>
              <button onClick={() => contact(service)}>
                Discuss this service <ArrowUpRight size={17} />
              </button>
            </>
          )}
          {chapter === 2 && (
            <>
              {item ? (
                <>
                  <div className="feature">
                    <Gallery key={item._id} item={item} />
                  </div>
                  <div className="cue">
                    {item.category} {item.credit}
                  </div>
                  <h2>{item.title}</h2>
                  <p>{item.body}</p>
                  <div className="film-actions">
                    {item.url && (
                      <a href={item.url} target="_blank" rel="noreferrer">
                        View project <ArrowUpRight size={18} />
                      </a>
                    )}
                    {work.length > 1 && (
                      <>
                        <button
                          aria-label="Previous project"
                          onClick={() => show((index + work.length - 1) % work.length)}
                        >
                          <ArrowLeft />
                        </button>
                        {index + 1}/{work.length}
                        <button
                          aria-label="Next project"
                          onClick={() => show((index + 1) % work.length)}
                        >
                          <ArrowRight />
                        </button>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="cue">In production at BitMasters</div>
                  <h2>Behind the screen</h2>
                  <p>
                    This flight is drawn in your browser. Scrub the timeline to see the valley, eclipse
                    and star field move at different speeds.
                  </p>
                  <button onClick={() => open('Production notes')}>
                    Read production notes <ArrowUpRight size={18} />
                  </button>
                </>
              )}
            </>
          )}
          {chapter === 3 && (
            <>
              <div className="cue">A film by</div>
              <h2>BitMasters</h2>
              <p>{studioStory}</p>
              <div className="credits">
                {site.founders.map((f, i) => (
                  <div key={i}>
                    {f.image && <img src={f.image} alt="" />}
                    <strong>
                      {f.url ? (
                        <a href={f.url} target="_blank" rel="noreferrer">
                          {f.name}
                          <ArrowUpRight size={16} />
                        </a>
                      ) : (
                        f.name
                      )}
                    </strong>
                    <span>{f.field}</span>
                  </div>
                ))}
              </div>
            </>
          )}
          {chapter === 4 && (
            <>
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
                    play(false)
                    review()
                  }}
                >
                  Website review
                </button>
                <button onClick={() => open('Working together')}>Studio FAQ</button>
              </div>
            </>
          )}
        </div>
        <div className="film-deck">
          <div className="film-caption">
            <span>
              0{chapter + 1} / 05 &nbsp; {labels[chapter]}
            </span>
            <span>00:{String(Math.floor(p * seconds)).padStart(2, '0')} &nbsp;/&nbsp; 00:42</span>
          </div>
          <div className="timeline">
            {motion && (
              <button
                aria-label={playing ? 'Pause film' : p === 1 ? 'Replay film' : 'Play film'}
                onClick={() => {
                  if (p === 1) seek(0)
                  play(!playing)
                }}
              >
                {playing ? <Pause /> : p === 1 ? <RotateCcw /> : <Play fill="currentColor" size={20} />}
              </button>
            )}
            <div className="track">
              <div style={{ width: p * 100 + '%' }} />
              {labels.map((l, i) => (
                <b key={l} style={{ left: i * 25 + '%' }} />
              ))}
              <input
                aria-label="Film position"
                type="range"
                min={0}
                max={1000}
                step={motion ? 1 : 250}
                value={motion ? Math.round(p * 1000) : chapter * 250}
                onChange={(e) => seek(+e.target.value / 1000)}
              />
            </div>
            <button aria-label="Previous chapter" onClick={() => jump(Math.max(0, chapter - 1))}>
              <ArrowLeft size={18} />
            </button>
            <button
              aria-label={chapter === 4 ? 'Restart' : 'Next chapter'}
              onClick={() => jump((chapter + 1) % 5)}
            >
              {chapter === 4 ? <RotateCcw size={18} /> : <ArrowRight size={18} />}
            </button>
          </div>
        </div>
      </div>
      {sheet && (
        <Sheet title={sheet} close={() => set('')}>
          {sheet === 'Chapters' ? (
            <div className="film-menu">
              {labels.map((l, i) => (
                <button key={l} onClick={() => jump(i)}>
                  0{i + 1} &nbsp; {l}
                  <ArrowUpRight />
                </button>
              ))}
              <a href="/portal">Client portal</a>
              <button onClick={() => set('Working together')}>Studio FAQ</button>
            </div>
          ) : sheet === 'Production notes' ? (
            <>
              <p>
                We built this page as a 42-second sequence. The progress bar and your scroll position
                control the same camera.
              </p>
              <p>
                The valley has five ridges, each shaped by a mathematical noise field. The lake reflects
                the sky one strip at a time. As you pass the eclipse, the landscape gives way to more
                than a thousand projected stars.
              </p>
              <button onClick={() => jump(0)}>Back to the opening</button>
            </>
          ) : (
            <StudioDetails partners={partners} quotes={quotes} />
          )}
        </Sheet>
      )}
    </div>
  )
}
