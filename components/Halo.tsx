import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ArrowDown, Pause, Play, Rotate3D } from 'lucide-react'
import type { Site } from '@/lib/content'
export default function Halo({ site, start }: { site: Site; start: () => void }) {
  const host = useRef<HTMLDivElement>(null)
  const [paused, pause] = useState(false),
    [failed, fallback] = useState(false)
  const send = (detail: string) => host.current?.dispatchEvent(new CustomEvent('halo', { detail }))
  useEffect(() => {
    let dispose = () => {},
      done = false
    fallback(false)
    pause(false)
    import('./haloScene')
      .then(({ createHalo }) => {
        if (!done && host.current) dispose = createHalo(host.current, site.motion, site.accent)
      })
      .catch(() => {
        if (!done) fallback(true)
      })
    return () => {
      done = true
      dispose()
    }
  }, [site.motion, site.accent])
  const words = site.headline.trim().split(/\s+/)
  const split = site.headline.includes('\n')
    ? site.headline.indexOf('\n')
    : words.slice(0, Math.ceil(words.length / 2)).join(' ').length
  const left = site.headline.slice(0, split),
    right = site.headline.slice(split).trim()
  return (
    <>
      <div className="halo-stage">
        <div className="halo-field" aria-hidden>
          <i />
          <i />
          <i />
        </div>
        <h1 className={Math.max(left.length, right.length) > 10 ? 'long' : ''}>
          <span>{left}</span>{' '}
          <span>
            {right}
            <b>.</b>
          </span>
        </h1>
        <div
          className="knot"
          ref={host}
          role="group"
          aria-label="Chrome knot. Drag or use the arrow keys to rotate, Home to reset."
          tabIndex={failed ? undefined : 0}
          onKeyDown={(e) => {
            if (e.key.startsWith('Arrow') || e.key === 'Home') {
              e.preventDefault()
              send(e.key)
            }
          }}
        >
          {failed && (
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
                    (Math.sin(a) + 2 * Math.sin(a * 2)) +
                    ' ' +
                    (Math.cos(a) - 2 * Math.cos(a * 2) + 0.5)
                  )
                }).join(' ')}
                stroke="url(#band)"
                strokeWidth="1.08"
                fill="none"
              />
            </svg>
          )}
        </div>
      </div>
      <div className="halo-copy">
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
      <div className="wrap halo-base">
        <div className="available">
          <b />
          {site.available ? 'Available for new projects' : 'Booking future projects'}
        </div>
        {!failed && (
          <div className="row">
            <button onClick={() => send('spin')}>
              <Rotate3D size={18} /> Turn sculpture
            </button>
            {site.motion && (
              <button
                className="pause"
                aria-label={paused ? 'Play motion' : 'Pause motion'}
                onClick={() => {
                  send(paused ? 'play' : 'pause')
                  pause(!paused)
                }}
              >
                {paused ? <Play size={15} /> : <Pause size={15} />}
              </button>
            )}
          </div>
        )}
      </div>
    </>
  )
}
