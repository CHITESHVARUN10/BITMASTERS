import { useEffect, useRef, useState } from 'react'
import { Moon, Sun, ArrowUpRight, ArrowRight } from 'lucide-react'
import Portfolio from '../Portfolio'
import { useMotion, type EditionProps, StudioDetails, studioStory } from './shared'
import { river } from './river'
import { landscape } from './landscape'
import '@fontsource/silkscreen/latin-400.css'
import '@fontsource/silkscreen/latin-700.css'
import './grove.css'

const destinations = ['Services', 'Work', 'Catalog', 'Team', 'Contact']
const stops = ['Workshop', 'Project archive', 'Demo library', 'Tea house', 'Post office']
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
    '............',
    '.dddd..dddd.',
    'dwwwwddwwwwd',
    'dwggwdwrrwwd',
    'dwwwwdwwwwwd',
    'dwoowdwyoowd',
    'dwwwwdwwwwwd',
    'ddddwddwdddd',
    'drrrddddrrrd',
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
    const hero = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    let id = 0,
      last = 0,
      scroll = 0
    let draw: ReturnType<typeof landscape>, stream: ReturnType<typeof river>
    function schedule() {
      if (!id && !document.hidden) id = requestAnimationFrame(frame)
    }
    function frame(now: number) {
      id = 0
      const y = Math.max(0, -canvas.parentElement!.getBoundingClientRect().top)
      if (!document.querySelector('dialog[open]') && (now - last > 60 || y !== scroll || !last)) {
        const t = move ? now / 1000 : 0
        const h = canvas.height,
          offset = Math.round((y * h) / canvas.clientHeight)
        if (offset < h) {
          draw(t + (move ? offset * 0.022 : 0))
          ctx.drawImage(hero, 0, -offset)
        }
        if (offset > 0) stream(offset, t)
        last = now
        scroll = y
      }
      if (move) schedule()
    }
    function refresh() {
      if (!canvas.clientHeight || !canvas.clientWidth) return
      draw = landscape(hero, night, canvas.clientWidth / canvas.clientHeight)
      canvas.width = hero.width
      canvas.height = hero.height
      stream = river(ctx, night)
      last = 0
      schedule()
    }
    const observer = new ResizeObserver(refresh)
    observer.observe(canvas)
    refresh()
    window.addEventListener('scroll', schedule, { passive: true })
    document.addEventListener('visibilitychange', schedule)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(id)
      window.removeEventListener('scroll', schedule)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [night, move])
  return <canvas ref={el} aria-hidden />
}
export default function Grove({ site, work, partners, quotes, inquire, review, catalog }: EditionProps) {
  const [night, toggle] = useState(false),
    [service, pick] = useState(0)
  const motion = useMotion(site.motion)

  return (
    <div className={'garden' + (night ? ' moonlit' : '')}>
      <Garden night={night} move={motion} />
      <div className="garden-top" id="top">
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
          <button className="pixel peach" onClick={() => inquire()}>
            Start a project <ArrowRight size={20} />
          </button>
        </div>
        <div className="garden-map" role="group" aria-label="Visit the garden">
          {destinations.map((title, i) => (
            <a key={title} title={stops[i]} href={'#' + title.toLowerCase()}>
              <Sprite i={i} />
              {title}
            </a>
          ))}
        </div>
      </div>
      {destinations.map((name, i) => (
        <section className="landing" id={name.toLowerCase()} key={name} aria-label={name}>
          <div className="river-sign">
            <div className="sheetbar">
              <Sprite i={i} />
              {stops[i]}
            </div>
            {name === 'Services' && (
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
                <button className="pixel peach" onClick={() => inquire(service)}>
                  Discuss this service <ArrowRight size={18} />
                </button>
              </>
            )}
            {name === 'Work' && <Portfolio work={work} />}
            {name === 'Catalog' && catalog}
            {name === 'Team' && (
              <>
                <h2>Meet the team</h2>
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
            {name === 'Contact' && (
              <>
                <h2>{site.available ? 'Open for projects' : 'Booking ahead'}</h2>
                <div className="plant-list">
                  <button className="pixel peach" onClick={() => inquire()}>
                    Start a project
                  </button>
                  <button className="pixel" onClick={review}>
                    Website review
                  </button>
                </div>
                <StudioDetails partners={partners} quotes={quotes} />
              </>
            )}
            {name === 'Contact' && (
              <a href="#top" className="upstream">
                ↑ Back to the lake
              </a>
            )}
          </div>
        </section>
      ))}
    </div>
  )
}
