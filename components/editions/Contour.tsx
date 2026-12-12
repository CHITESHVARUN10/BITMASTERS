import { useRef, useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, ArrowDown, Shuffle, ArrowLeft } from 'lucide-react'
import { Mark } from '../Mark'
import ContourPrint from './ContourPrint'
import Gallery from '../Gallery'
import { type EditionProps, StudioDetails, studioStory, useMotion } from './shared'
import '@fontsource-variable/bodoni-moda/standard.css'
import '@fontsource-variable/bodoni-moda/standard-italic.css'
import './contour.css'

const inks = ['var(--accent)', '#348963', '#b23634']
const titles = ['Tidal fold', 'Double knot', 'Slipstream']
function Ribbon({ print, follow }: { print: number; follow: boolean }) {
  const svg = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const el = svg.current!
    if (!follow) return
    const point = (e: PointerEvent) => {
      el.style.setProperty('--dx', (e.clientX / innerWidth - 0.5) * 28 + 'px')
      el.style.setProperty('--dy', (e.clientY / innerHeight - 0.5) * 30 + 'px')
    }
    window.addEventListener('pointermove', point)
    return () => window.removeEventListener('pointermove', point)
  }, [follow])
  return (
    <svg ref={svg} className="ribbon" viewBox="0 0 1400 840" aria-hidden preserveAspectRatio="none">
      <circle
        cx={print === 1 ? 930 : 1140}
        cy={print === 2 ? 530 : 283}
        r="134"
        fill={print === 2 ? '#edb936' : '#fe5735'}
      />
      <g key={print} fill="none" stroke={inks[print]} strokeWidth="1.12">
        {Array.from({ length: 58 }, (_, i) => {
          const t = i / 57,
            bend = Math.sin(t * Math.PI),
            u = print === 1 ? -44 : print === 2 ? 115 : 0
          const d = [
            'M',
            -100,
            620 + t * 265,
            'C',
            340,
            975 - t * 330,
            620 + u,
            780 + t * 140,
            800 + u + t * 164,
            407 - t * 140,
            'C',
            900 + u + t * 110,
            176 - t * 95,
            1310 + u - t * 250,
            65 + t * 150,
            1220 + u - t * 190,
            231 + t * 238,
            'C',
            1160 + u - t * 270,
            500 + t * 130,
            763 - t * 185,
            510 - t * 430 + u,
            856 + u + t * 145,
            280 - t * 82 + bend * 46,
            'S',
            1030,
            820 - t * 290 - u,
            1520,
            497 + t * 224,
          ].join(' ')
          return <path key={i} d={d} pathLength="1" />
        })}
      </g>
      <path
        d="M 1520 434 C 830 1000 740 -62 1033 140 S 1338 970 514 886"
        fill="none"
        stroke="#171717"
        strokeWidth="1.5"
      />
    </svg>
  )
}

function Seal({ name, index, ink }: { name: string; index: number; ink: string }) {
  const initials = name
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 3)
  return (
    <div className="founder-seal" aria-hidden>
      <svg viewBox="-160 -160 320 320" className="rosette">
        <g stroke={ink} strokeWidth="1.35" fill="none">
          {Array.from({ length: 96 }, (_, i) => {
            const angle = (2 * Math.PI * i) / 96
            const wave = Math.sin(angle * [5, 3, 8][index])
            return (
              <ellipse
                key={i}
                rx={34 + wave * 9}
                ry={18 + wave * 12}
                transform={`rotate(${(360 * i) / 96}) translate(${102 + wave * 9} 0) rotate(${wave * 50})`}
              />
            )
          })}
        </g>
      </svg>
      <em>{initials}</em>
    </div>
  )
}
export default function Contour({ site, work, partners, quotes, inquire, review }: EditionProps) {
  const [print, draw] = useState(0),
    [index, turn] = useState(0)
  const palette = [site.accent, ...inks.slice(1)]
  const item = work[index],
    motion = useMotion(site.motion)
  return (
    <div className="folio" id="top">
      <div className="frontispiece">
        <Ribbon print={print} follow={motion && site.cursor} />
        <div className="binding">
          <a href="#top" aria-label="BitMasters cover">
            <Mark />
          </a>
          <div>
            <a href="#folds">Services</a>
            {item && <a href="#prints">Work</a>}
            <a href="#signatures">People</a>
            {!item && <a href="#contact">Contact</a>}
          </div>
          <a href="/portal">
            Client portal <ArrowUpRight size={16} />
          </a>
        </div>
        <div className="ink-title">
          <div className="typeset">
            <i /> Independent software studio &nbsp; / &nbsp; India
          </div>
          <h1>
            Bit<em>Masters</em>
          </h1>
          <p>{site.intro}</p>
          <button className="underline-ink" onClick={() => inquire()}>
            Start a project <ArrowUpRight size={21} />
          </button>
        </div>
        <div className="colophon">
          <a href="#folds">
            <ArrowDown size={17} />
            Open folio
          </a>
          <button onClick={() => draw((print + 1) % 3)}>
            <span aria-live="polite">
              Fig. 0{print + 1} &nbsp; {titles[print]}
            </span>
            <Shuffle size={17} />
            Redraw
          </button>
        </div>
      </div>
      <section id="folds" className="folds" aria-label="Services">
        <div className="folio-heading">
          <div className="typeset">I &nbsp; / &nbsp; Services</div>
          <h2>{site.headline}</h2>
        </div>
        {site.services.map(([name, body], i) => (
          <article className="ink-plate" key={i}>
            <ContourPrint
              plate={i}
              ink={palette[(print + i) % 3]}
              motion={motion}
              cursor={site.cursor}
            />
            <div>
              <div className="typeset">
                <i style={{ background: palette[(print + i) % 3] }} /> Plate 0{i + 1} / 0
                {site.services.length}
              </div>
              <h3>{name}</h3>
              <p>{body}</p>
              <button
                onClick={() => inquire(i)}
                className="underline-ink"
                aria-label={'Discuss this service — ' + name}
              >
                Discuss this service <ArrowUpRight size={20} />
              </button>
            </div>
          </article>
        ))}
      </section>
      {item && (
        <div className="printroom" id="prints">
          <div className="typeset">II &nbsp; / &nbsp; Selected projects</div>
          <div className="print-spread" key={index}>
            <div className="print-art">
              <Gallery item={item} />
            </div>
            <div className="print-notes">
              <h2>{item.title}</h2>
              <strong>{[item.category, item.credit].filter(Boolean).join(' · ')}</strong>
              <p>{item.body}</p>
              {item.url && (
                <a className="underline-ink" href={item.url} target="_blank" rel="noreferrer">
                  Explore project <ArrowUpRight size={20} />
                </a>
              )}
              {work.length > 1 && (
                <div className="page-turn">
                  <button
                    aria-label="Previous project"
                    onClick={() => turn((index + work.length - 1) % work.length)}
                  >
                    <ArrowLeft />
                  </button>
                  {index + 1} / {work.length}
                  <button aria-label="Next project" onClick={() => turn((index + 1) % work.length)}>
                    <ArrowRight />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      <div className="signatures" id="signatures">
        <div className="typeset">{item ? 'III' : 'II'} &nbsp; / &nbsp; The people behind the work</div>
        <h2>
          Signed by <em>three.</em>
        </h2>
        <p>{studioStory}</p>
        <div className="bylines">
          {site.founders.map(({ name, field, url, image }, i) => (
            <div key={name}>
              {image ? (
                <img src={image} alt={name} />
              ) : (
                <Seal name={name} index={i} ink={palette[(print + i) % 3]} />
              )}
              <h3>{name}</h3>
              <p>{field}</p>
              {url && (
                <a href={url} target="_blank" rel="noreferrer">
                  Portfolio <ArrowUpRight size={16} />
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="endpaper" id="contact">
        <div>
          <div className="typeset">
            {site.available ? 'Open for commissions' : 'Booking future work'}
          </div>
          <h2>
            Drop us <em>a line.</em>
          </h2>
          <button className="underline-ink" onClick={() => inquire()}>
            Start a project <ArrowUpRight />
          </button>
          <button className="underline-ink" onClick={review}>
            Website review <ArrowUpRight />
          </button>
        </div>
        <StudioDetails partners={partners} quotes={quotes} />
        <a href="#top">Back to cover ↑</a>
      </div>
    </div>
  )
}
