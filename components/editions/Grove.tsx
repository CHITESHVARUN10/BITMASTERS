import { useEffect, useRef, useState } from 'react'
import { Moon, Sun, ArrowUpRight, ArrowLeft, ArrowRight } from 'lucide-react'
import Gallery from '../Gallery'
import { useMotion, type EditionProps, Sheet, StudioDetails, studioStory } from './shared'
import { landscape } from './landscape'
import '@fontsource/silkscreen/latin-400.css'
import '@fontsource/silkscreen/latin-700.css'
import './grove.css'

const destinations = ['Services', 'Work', 'Team', 'Contact']
const stops = ['Workshop', 'Project archive', 'Tea house', 'Post office']
const sprites = [
  [
    '....gg...ggg',
    '..ggllg.gllg',
    '..ggglggllg.',
    '....gggggg..',
    '......g.....',
    '..dddddddd..',
    '..drrrrrrd..',
    '...doooor...',
    '...doorrr...',
    '...drrrrd...',
    '....dddd....',
  ],
  [
    '............',
    '.ddddd......',
    '.dyoydddddd.',
    '.dyyyyyyyyd.',
    '.dddddddddd.',
    '.dooooooood.',
    '.doyyyyyyod.',
    '.doyyyyyyod.',
    '.dooooooood.',
    '.dddddddddd.',
    '............',
  ],
  [
    '...o..o.....',
    '..o..o......',
    '...o..o.....',
    '............',
    '.ddddddddd..',
    '.dwwwwwwddd.',
    '.dgglllgd.d.',
    '.dggggggddd.',
    '..dggggd....',
    '...dddd.....',
    '.ddddddddd..',
  ],
  [
    '............',
    '............',
    'dddddddddddd',
    'drwwwwwwwwrd',
    'dwrwwwwwwrwd',
    'dwwrrwwrrwwd',
    'dwwwwrrwwwwd',
    'dwrrwwwwrrwd',
    'drwwwwwwwwrd',
    'dddddddddddd',
    '............',
  ],
]
const fills: Record<string, string> = {
  g: '#207557',
  l: '#9fd05f',
  r: '#cb534a',
  w: '#fffdf1',
  o: '#ef8848',
  d: '#322743',
  y: '#ffd974',
}
function Sprite({ i }: { i: number }) {
  return (
    <svg viewBox="0 0 12 11" width="36" height="33" shapeRendering="crispEdges" aria-hidden>
      {sprites[i].flatMap((row, y) =>
        [...row].map((ch, x) =>
          ch === '.' ? null : (
            <rect key={x + y * 12} x={x} y={y} width="1" height="1" fill={fills[ch]} />
          ),
        ),
      )}
    </svg>
  )
}
function Garden({ night, move }: { night: boolean; move: boolean }) {
  const el = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = el.current!
    let id = 0,
      draw: ReturnType<typeof landscape>,
      last = 0
    function frame(now: number) {
      if (document.hidden || !move) return
      if (now - last > 64 && !document.querySelector('dialog[open]')) {
        draw(now / 1000)
        last = now
      }
      id = requestAnimationFrame(frame)
    }
    function refresh() {
      cancelAnimationFrame(id)
      if (!canvas.clientHeight || !canvas.clientWidth) return
      draw = landscape(canvas, night)
      draw(0)
      if (move) id = requestAnimationFrame(frame)
    }
    const observer = new ResizeObserver(refresh)
    observer.observe(canvas)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(id)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [night, move])
  return <canvas ref={el} aria-hidden />
}
export default function Grove({ site, work, partners, quotes, inquire, review }: EditionProps) {
  const [night, toggle] = useState(false),
    [place, visit] = useState(-1),
    [index, select] = useState(0),
    [service, pick] = useState(0)
  const motion = useMotion(site.motion),
    item = work[index]
  const close = () => visit(-1)
  function send(i?: number) {
    close()
    inquire(i)
  }
  return (
    <div className={'garden' + (night ? ' moonlit' : '')}>
      <Garden night={night} move={motion} />
      <div className="garden-nav">
        <button
          className="pixel"
          aria-label={night ? 'Switch to day' : 'Switch to night'}
          onClick={() => toggle(!night)}
        >
          {night ? <Sun size={20} /> : <Moon size={20} />}
        </button>
        <a className="pixel" href="/portal">
          Client portal <ArrowUpRight size={17} />
        </a>
      </div>
      <div className="garden-title">
        <h1>BitMasters</h1>
        <p>{site.intro}</p>
        <button className="pixel peach" onClick={() => send()}>
          Start a project <ArrowRight size={20} />
        </button>
      </div>
      <div className="garden-map" role="group" aria-label="Visit the garden">
        {destinations.map((title, i) => (
          <button key={title} title={stops[i]} onClick={() => visit(i)}>
            <Sprite i={i} />
            {title}
          </button>
        ))}
      </div>
      {place >= 0 && (
        <Sheet close={close} title={stops[place]}>
          {place === 0 && (
            <>
              <h2>{site.headline}</h2>
              <div className="plant-list">
                {site.services.map(([title], i) => (
                  <button key={i} aria-pressed={service === i} onClick={() => pick(i)}>
                    {title}
                  </button>
                ))}
              </div>
              <p aria-live="polite">{site.services[service][1]}</p>
              <button className="pixel peach" onClick={() => send(service)}>
                Discuss this service <ArrowRight size={18} />
              </button>
            </>
          )}
          {place === 1 &&
            (item ? (
              <div className="garden-work">
                {work.length > 1 && (
                  <div className="row between">
                    <button
                      aria-label="Previous project"
                      onClick={() => select((index + work.length - 1) % work.length)}
                    >
                      <ArrowLeft />
                    </button>
                    {index + 1} / {work.length}
                    <button aria-label="Next project" onClick={() => select((index + 1) % work.length)}>
                      <ArrowRight />
                    </button>
                  </div>
                )}
                <h2>{item.title}</h2>
                <Gallery key={item._id} item={item} />
                <p>{[item.category, item.credit].filter(Boolean).join(' · ')}</p>
                <p>{item.body}</p>
                {item.url && (
                  <a className="pixel" href={item.url} target="_blank" rel="noreferrer">
                    Visit project <ArrowUpRight size={18} />
                  </a>
                )}
              </div>
            ) : (
              <>
                <h2>Growing Grove</h2>
                <strong>Studio project · Interactive illustration</strong>
                <p>
                  We drew this garden one pixel at a time in your browser. A set of branching paths
                  shapes the bonsai, while the water mirrors thin slices of the hills and the pagoda.
                </p>
                <p>
                  Change the time of day to see the colours shift from sunlit pinks to indigo. Look for
                  fireflies just above the moss.
                </p>
                <button
                  className="pixel peach"
                  onClick={() => {
                    toggle(!night)
                    close()
                  }}
                >
                  {night ? 'Watch the sunrise' : 'Visit after dark'}
                </button>
              </>
            ))}
          {place === 2 && (
            <>
              <p>{studioStory}</p>
              {site.founders.map(({ name, url, image, field }, i) => (
                <div className="garden-member" key={name}>
                  {image ? <img src={image} alt={name} /> : <Sprite i={i} />}
                  <div>
                    <strong>{name}</strong>
                    <p>{field}</p>
                    {url && (
                      <a href={url} target="_blank" rel="noreferrer">
                        Portfolio <ArrowUpRight size={14} />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </>
          )}
          {place === 3 && (
            <>
              <h2>{site.available ? 'Open for projects' : 'Booking ahead'}</h2>
              <div className="plant-list">
                <button className="pixel peach" onClick={() => send()}>
                  Start a project
                </button>
                <button
                  className="pixel"
                  onClick={() => {
                    close()
                    review()
                  }}
                >
                  Website review
                </button>
              </div>
              <StudioDetails partners={partners} quotes={quotes} />
            </>
          )}
        </Sheet>
      )}
    </div>
  )
}
