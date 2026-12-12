import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowUpRight, ArrowDown, Pause, Play, Rotate3D } from 'lucide-react'
import { useMotion } from './editions/shared'
import type { Site } from '@/lib/content'
export function HaloRings() {
  return (
    <div className="halo-rings" aria-hidden>
      {Array.from({ length: 14 }, (_, i) => (
        <i key={i} style={{ '--rib': i } as CSSProperties} />
      ))}
    </div>
  )
}

export default function Halo({ site, start }: { site: Site; start: () => void }) {
  const host = useRef<HTMLDivElement>(null)
  const motion = useMotion(site.motion)
  const [finish, setFinish] = useState(0)
  const [paused, pause] = useState(false),
    [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading')
  const send = (detail: string) => host.current?.dispatchEvent(new CustomEvent('halo', { detail }))
  useEffect(() => {
    let dispose = () => {},
      done = false
    setStatus('loading')
    pause(false)
    setFinish(0)
    import('./haloScene')
      .then(({ createHalo }) => {
        if (!done && host.current) {
          dispose = createHalo(host.current, motion, site.accent)
          setStatus('ready')
        }
      })
      .catch(() => {
        if (!done) setStatus('fallback')
      })
    return () => {
      done = true
      dispose()
    }
  }, [motion, site.accent])
  return (
    <div className="halo-stage wrap">
      <div className="halo-copy">
        <div className="available">
          <b />
          {site.available ? 'Available for new projects' : 'Booking future projects'}
        </div>
        <h1 className={site.headline.length > 22 ? 'long' : ''}>
          {site.headline}
          <span>.</span>
        </h1>
        <p>{site.intro}</p>
        <div className="buttons row">
          <button className="pill hot" onClick={start}>
            Start a project <ArrowUpRight size={20} />
          </button>
          <a href="#work">
            Our work <ArrowDown size={18} />
          </a>
        </div>
      </div>
      <div className="halo-exhibit">
        <div className="halo-floor" aria-hidden />
        <div
          className="knot"
          ref={host}
          role="group"
          aria-label={
            status === 'ready'
              ? 'Trefoil sculpture. Drag or use the arrow keys to rotate, Home to reset.'
              : 'Trefoil sculpture'
          }
          tabIndex={status === 'ready' ? 0 : undefined}
          onKeyDown={(e) => {
            if (e.key.startsWith('Arrow') || e.key === 'Home') {
              e.preventDefault()
              send(e.key)
            }
          }}
        >
          {status !== 'ready' && (
            <svg className="fallback-knot" viewBox="-4 -4 8 8" aria-hidden>
              <defs>
                <linearGradient id="band" x2="1" y2=".4">
                  <stop stopColor="#83efff" />
                  <stop offset=".4" stopColor="#7355ff" />
                  <stop offset=".64" stopColor="#fbeaff" />
                  <stop offset="1" stopColor="#5846db" />
                </linearGradient>
              </defs>
              <path
                d={Array.from({ length: 260 }, (_, i) => {
                  const a = (i * Math.PI * 2) / 259
                  return (
                    (i ? 'L' : 'M') +
                    (Math.sin(a) + 2 * Math.sin(a * 2)).toFixed(4) +
                    ' ' +
                    (Math.cos(a) - 2 * Math.cos(a * 2) + 0.5).toFixed(4)
                  )
                }).join(' ')}
                stroke="url(#band)"
                strokeWidth="1.08"
                fill="none"
              />
            </svg>
          )}
        </div>
        {status === 'ready' && (
          <div className="halo-controls">
            <div className="finishes" role="group" aria-label="Sculpture finish">
              {['Iris', 'Silver', 'Ember'].map((name, i) => (
                <button
                  key={name}
                  aria-label={name}
                  title={name}
                  aria-pressed={finish === i}
                  onClick={() => {
                    setFinish(i)
                    send('finish' + i)
                  }}
                >
                  <i />
                </button>
              ))}
            </div>
            <button className="turn-halo" onClick={() => send('spin')}>
              <Rotate3D size={18} /> Turn sculpture
            </button>
            {motion && (
              <button
                className="pause"
                aria-label={paused ? 'Play motion' : 'Pause motion'}
                onClick={() => {
                  send(paused ? 'play' : 'pause')
                  pause(!paused)
                }}
              >
                {paused ? <Play size={16} /> : <Pause size={16} />}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
