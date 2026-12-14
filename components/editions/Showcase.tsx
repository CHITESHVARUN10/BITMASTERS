import { useEffect, useRef, type ReactNode } from 'react'
import { ArrowDown, ArrowUpRight, ArrowUp } from 'lucide-react'
import EditionNav from './EditionNav'
import { Mark } from '../Mark'
import Portfolio from '../Portfolio'
import { StudioDetails, studioStory, useMotion, type EditionProps } from './shared'
import type { Site } from '@/lib/content'
import './showcase.css'

export type Scene = (
  element: HTMLElement,
  site: Site,
  motion: boolean,
) => {
  render: (position: number) => void
  dispose?: () => void
}

type Props = EditionProps & { artwork: ReactNode; scene: Scene }

// On phones the free space moves below the outgoing copy, then rises
// with the next heading. Ease to rest at each end, including reverse scroll.
export function portraitDrift(position: number) {
  const fraction = position % 1
  const peak = 0.33
  const t = fraction < peak ? fraction / peak : (1 - fraction) / (1 - peak)
  return 0.55 * t * t * (3 - 2 * t)
}

// Measure real chapter centres so text can reflow, even with custom studio copy.
// Position 0 is the cover. Positions 1–6 are the six services.
function useStory(scene: Scene, site: Site) {
  const story = useRef<HTMLDivElement>(null)
  const motion = useMotion(site.motion)
  useEffect(() => {
    const root = story.current!
    const art = root.querySelector<HTMLElement>('.story-art')!
    const chapters = Array.from(root.querySelectorAll<HTMLElement>('.story-page'))
    const player = scene(art, site, motion)
    let centers: number[] = []
    let frame = 0
    let last = -1
    function draw() {
      frame = 0
      const y = -root.getBoundingClientRect().top
      const i = centers.findIndex((center) => center > y)
      const raw =
        i < 0
          ? centers.length - 1
          : i === 0
            ? 0
            : i - 1 + (y - centers[i - 1]) / (centers[i] - centers[i - 1])
      const position = motion ? raw : Math.round(raw)
      if (position === last) return
      last = position
      art.style.setProperty('--drift', String(portraitDrift(position)))
      player.render(position)
    }
    function request() {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    function measure() {
      const top = root.getBoundingClientRect().top
      const middle = art.offsetHeight / 2
      centers = chapters.map((chapter, i) => {
        const rect = chapter.getBoundingClientRect()
        return i === 0 ? 0 : rect.top - top + rect.height / 2 - middle
      })
      last = -1
      request()
    }
    const resize = new ResizeObserver(measure)
    resize.observe(root)
    resize.observe(art)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', request, { passive: true })
    measure()
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', measure)
      resize.disconnect()
      player.dispose?.()
    }
  }, [site, scene, motion])
  return story
}

export default function Showcase({
  artwork,
  scene,
  site,
  work,
  partners,
  quotes,
  catalog,
  inquire,
  review,
}: Props) {
  const story = useStory(scene, site)
  return (
    <div className="showcase" id="top">
      <div className="story" ref={story}>
        <div className="story-art" aria-hidden>
          {artwork}
        </div>
        <div className="story-bar">
          <a className="brand" href="#top">
            <Mark />
            BitMasters
          </a>
          <EditionNav>
            <a href="#services">Services</a>
            <a href="#work">Work</a>
            <a href="#catalog">Catalog</a>
            <a href="#studio">Studio</a>
            <a href="#contact">Contact</a>
          </EditionNav>
          <a href="/portal">
            Client portal <ArrowUpRight size={17} />
          </a>
        </div>
        <div className="story-page story-cover">
          <div>
            <h1 className={site.headline.length > 22 ? 'long' : ''}>{site.headline}</h1>
            <p>{site.intro}</p>
            <button className="story-cta" onClick={() => inquire()}>
              Start a project <ArrowUpRight />
            </button>
          </div>
          <a href="#services" className="story-scroll">
            <ArrowDown size={19} />
            Explore services
          </a>
        </div>
        <section id="services" aria-label="Services">
          {site.services.map(([title, body], i) => (
            <article key={i} className="story-page" id={'service-' + i}>
              <div>
                <div className="story-sequence">
                  <span>
                    0{i + 1} / 0{site.services.length}
                  </span>
                  {site.services.map(([name], j) => (
                    <a key={j} href={'#service-' + j} aria-label={name} aria-current={i === j} />
                  ))}
                </div>
                <h2>{title}</h2>
                <p>{body}</p>
                <button onClick={() => inquire(i)}>
                  Discuss this service <ArrowUpRight size={20} />
                </button>
              </div>
            </article>
          ))}
        </section>
      </div>
      <section id="work" className="show-block">
        <div className="wrap">
          <h2>Selected projects</h2>
          <Portfolio work={work} />
        </div>
      </section>
      <section id="catalog" className="catalog-section show-block" aria-labelledby="catalog-title">
        <div className="wrap">{catalog}</div>
      </section>
      <section id="studio" className="show-block">
        <div className="wrap">
          <h2>The studio</h2>
          <p>{studioStory}</p>
          <div className="show-people">
            {site.founders.map(({ name, field, url, image }, i) => (
              <div key={i}>
                {image ? (
                  <img src={image} alt="" loading="lazy" />
                ) : (
                  <span aria-hidden>
                    {name
                      .split(' ')
                      .map((part) => part[0])
                      .join('')
                      .slice(0, 2)}
                  </span>
                )}
                <h3>{name}</h3>
                <p>{field}</p>
                {url && (
                  <a href={url} target="_blank" rel="noreferrer">
                    Portfolio <ArrowUpRight size={18} />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
      <footer id="contact" className="show-block">
        <div className="wrap">
          <div>
            <h2>Get in touch</h2>
            <button className="story-cta" onClick={() => inquire()}>
              Start a project <ArrowUpRight />
            </button>
            <button onClick={review}>
              Website review <ArrowUpRight size={18} />
            </button>
          </div>
          <StudioDetails quotes={quotes} partners={partners} />
          <a href="#top">
            Back to top <ArrowUp size={18} />
          </a>
        </div>
      </footer>
    </div>
  )
}
