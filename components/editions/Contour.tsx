import { useRef, useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, ArrowDown, Plus, Minus, Shuffle, ArrowLeft } from 'lucide-react'
import { Mark } from '../Mark'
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

function Rosette({ petals, twist, ink }: { petals: number; twist: number; ink: string }) {
  return (
    <svg viewBox="-160 -160 320 320" className="rosette" aria-hidden>
      <g stroke={ink} strokeWidth="1" fill="none">
        {Array.from({ length: petals }, (_, i) => (
          <ellipse
            key={i}
            rx={64 + twist * 0.51}
            ry={twist}
            cx={76 - twist * 0.45}
            transform={'rotate(' + (360 * i) / petals + ')'}
          />
        ))}
      </g>
    </svg>
  )
}
export default function Contour({ site, work, partners, quotes, inquire, review }: EditionProps) {
  const [print, draw] = useState(0),
    [index, turn] = useState(0),
    [active, fold] = useState(0)
  const [lines, setLines] = useState(57),
    [width, setWidth] = useState(39)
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
            <a href="#prints">Work</a>
            <a href="#folds">Services</a>
            <a href="#signatures">People</a>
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
          <a href="#prints">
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
      <div className="printroom" id="prints">
        <div className="typeset">I &nbsp; / &nbsp; {item ? 'Selected projects' : 'Studio study'}</div>
        <div className="print-spread" key={index}>
          <div className="print-art">
            {item ? <Gallery item={item} /> : <Rosette petals={lines} twist={width} ink={inks[print]} />}
          </div>
          <div className="print-notes">
            <h2>{item?.title || 'Line study'}</h2>
            {item ? (
              <>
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
              </>
            ) : (
              <>
                <p>
                  One oval, rotated around a point. Try changing the number of strokes and their width to
                  draw your own print.
                </p>
                <label>
                  Strokes{' '}
                  <input
                    type="range"
                    min="5"
                    max="108"
                    value={lines}
                    onChange={(e) => setLines(+e.target.value)}
                  />
                  {lines}
                </label>
                <label>
                  Width{' '}
                  <input
                    type="range"
                    min="6"
                    max="78"
                    value={width}
                    onChange={(e) => setWidth(+e.target.value)}
                  />
                  {width}
                </label>
              </>
            )}
          </div>
        </div>
      </div>
      <div id="folds" className="folds">
        <div className="typeset">II &nbsp; / &nbsp; Services</div>
        <h2>{site.headline}</h2>
        {site.services.map(([name, body], i) => (
          <div key={i} className="leaf">
            <button aria-expanded={active === i} onClick={() => fold(active === i ? -1 : i)}>
              <small>0{i + 1}</small>
              {name}
              {active === i ? <Minus /> : <Plus />}
            </button>
            {active === i && (
              <div>
                <p>{body}</p>
                <button onClick={() => inquire(i)} className="underline-ink">
                  Discuss this service <ArrowUpRight />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="signatures" id="signatures">
        <div className="typeset">III &nbsp; / &nbsp; The people behind the work</div>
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
                <Rosette petals={[16, 41, 25][i]} twist={[29, 64, 10][i]} ink={inks[i]} />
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
      <div className="endpaper">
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
