import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUpRight, Keyboard } from 'lucide-react'
import { type Site } from '@/lib/content'

export default function Switch({
  site,
  start,
  activate,
  chosen,
}: {
  site: Site
  start: () => void
  activate: (i: number) => void
  chosen: number
}) {
  const host = useRef<HTMLDivElement>(null)
  const [failed, fallback] = useState(false)
  useEffect(() => {
    let dispose = () => {},
      done = false
    fallback(false)
    import('./keypadScene')
      .then(({ createKeypad }) => {
        if (!done && host.current)
          dispose = createKeypad(host.current, site.accent, site.motion, site.services, activate)
      })
      .catch(() => {
        if (!done) fallback(true)
      })
    return () => {
      done = true
      dispose()
    }
  }, [site.accent, site.motion, site.services, activate])
  const pick = (i: number) => {
    activate(i)
    host.current?.dispatchEvent(new CustomEvent('keypad', { detail: i }))
  }
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.repeat ||
        document.querySelector('dialog[open]') ||
        window.scrollY > innerHeight * 0.55 ||
        !/^[1-6]$/.test(e.key)
      )
        return
      pick(Number(e.key) - 1)
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  })
  return (
    <>
      <div className="switch-layout wrap">
        <div className="poster">
          <div className="available">
            <b />
            {site.available ? 'Available for new projects' : 'Booking future projects'}
          </div>
          <h1 className={site.headline.length > 21 ? 'long' : ''}>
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
        <div className="instrument">
          <div className="keypad" ref={host} aria-hidden="true" />
          {failed && (
            <div className="flat-keys">
              {site.services.map(([s], i) => (
                <button onClick={() => pick(i)} key={i}>
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="switch-strip wrap">
        <div className="selector">
          <Keyboard size={24} />
          <strong>Try the keys</strong>
          <div className="keyset">
            {site.services.map(([name], i) => (
              <button
                key={i}
                onClick={() => pick(i)}
                aria-label={'Select ' + name}
                aria-pressed={chosen === i}
                title={name}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>
        <div aria-live="polite" className="readout">
          {chosen < 0 ? (
            <span>Press a key to explore our services</span>
          ) : (
            <a href="#services" key={chosen}>
              {site.services[chosen][0]}
              <ArrowDown size={19} />
            </a>
          )}
        </div>
      </div>
    </>
  )
}
