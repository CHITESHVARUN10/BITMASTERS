'use client'

import { useRef, useState, type KeyboardEvent } from 'react'
import { findTheme, type ThemeName } from '@/lib/themes'
import { ArrowLeft, ArrowRight, ArrowUpRight, Plus } from 'lucide-react'
import './catalog.css'

const groups = ['All', 'Storefronts', 'Services', 'Interactive tools'] as const
type Group = (typeof groups)[number]

// These are sample businesses. Keep them separate from the projects a founder publishes.
const demos = [
  [
    'loupe',
    'Sona Atelier',
    'Fine jewellery',
    'Storefronts',
    'Inspect a setting and shortlist pieces for a viewing.',
  ],
  [
    'pneumatic',
    'ParcelPop',
    'Courier',
    'Services',
    'Price a shipment and track it from pickup to delivery.',
  ],
  [
    'cutaway',
    'Form & Field',
    'Architecture',
    'Interactive tools',
    'Divide a floor plan into rooms and compare two briefs.',
  ],
  [
    'split',
    'Night Shift',
    'Running club',
    'Services',
    'Find your crew and plan each kilometre of a 5K.',
  ],
  [
    'bloom',
    'Petal House',
    'Florist',
    'Storefronts',
    'Choose flowers, personalise bouquets and build a gift bag.',
  ],
  [
    'loop',
    'Stamp Loop',
    'Custom printing',
    'Interactive tools',
    'Design a tape roll, estimate quantities and export a proof.',
  ],
  [
    'gully',
    'Gully Market',
    'Local marketplace',
    'Storefronts',
    'Shop the lane and track a custom order.',
  ],
  [
    'torsion',
    'Prism Audio',
    'Sound design',
    'Interactive tools',
    'Arrange four bars and download your loop as a WAV.',
  ],
  [
    'open-file',
    'Paper Trail',
    'Travel planning',
    'Services',
    'Reorder travel days, add stops and price a group trip.',
  ],
] as const

// Lead with a demo that suits each edition. Keep the same order within each collection.
const editions = {
  Assembly: ['index', 'pneumatic'],
  Nocturne: ['gallery', 'split'],
  Glacier: ['gallery', 'torsion'],
  Halo: ['gallery', 'bloom'],
  Switch: ['console', 'loop'],
  Odyssey: ['console', 'loupe'],
  Contour: ['index', 'cutaway'],
  Grove: ['index', 'gully'],
  Relay: ['console', 'torsion'],
  Flux: ['gallery', 'split'],
  Monsoon: ['index', 'gully'],
} as const satisfies Record<ThemeName, [string, (typeof demos)[number][0]]>

const number = (n: number) => String(n).padStart(2, '0')

export default function Catalog({ theme, discuss }: { theme: string; discuss: (name: string) => void }) {
  const [layout, lead] = editions[findTheme(theme) ?? 'Assembly']
  const [group, setGroup] = useState<Group>('All')
  const [selected, setSelected] = useState(0)
  const strip = useRef<HTMLDivElement>(null)
  const touch = useRef<React.Touch | null>(null)
  const start = demos.findIndex(([slug]) => slug === lead)
  const shown = [...demos.slice(start), ...demos.slice(0, start)].filter(
    ([, , , category]) => group === 'All' || category === group,
  )
  const [slug, name, field, , interaction] = shown[selected]
  const count = shown.length

  function choose(index: number, focus = false) {
    const next = (index + count) % count
    setSelected(next)
    const list = strip.current
    const item = list?.children[next]
    if (!list || !(item instanceof HTMLButtonElement)) return
    if (focus) item.focus({ preventScroll: true })
    // Keep mobile thumbnails in view without moving the page or Odyssey's scroll timeline.
    if (list.scrollWidth > list.clientWidth) {
      list.scrollLeft = item.offsetLeft + (item.offsetWidth - list.clientWidth) / 2
    }
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.metaKey || event.ctrlKey) return
    const inStrip = strip.current?.contains(event.target as Node) ?? false
    let next: number
    switch (event.key) {
      case 'ArrowLeft':
        next = selected - 1
        break
      case 'ArrowRight':
        next = selected + 1
        break
      case 'ArrowUp':
        if (!inStrip) return
        next = selected - 1
        break
      case 'ArrowDown':
        if (!inStrip) return
        next = selected + 1
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = count - 1
        break
      default:
        return
    }
    event.preventDefault()
    choose(next, inStrip || (event.target as Element).closest('.demo-stage') !== null)
  }

  return (
    <div className="catalog">
      <div className="catalog-intro">
        <div>
          <h2 id="catalog-title">Catalog</h2>
          <p>
            Try our interactive designs. Pick the features you like and we’ll tailor them to your
            business.
          </p>
        </div>
        <div className="catalog-filters" role="group" aria-label="Filter demos">
          {groups.map((label) => (
            <button
              key={label}
              aria-pressed={label === group}
              onClick={() => {
                setGroup(label)
                setSelected(0)
                if (strip.current) strip.current.scrollLeft = 0
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className={`demo-browser demo-${layout}`} onKeyDown={navigate}>
        <div
          className="demo-picker"
          ref={strip}
          role="group"
          aria-label="Choose a demo"
          aria-description="Use the arrow keys to browse demos."
        >
          {shown.map(([id, title], i) => (
            <button
              key={id}
              aria-label={title}
              title={layout === 'index' ? title : undefined}
              aria-pressed={i === selected}
              tabIndex={i === selected ? 0 : -1}
              onClick={() => choose(i)}
            >
              <span>{number(i + 1)}</span>
              {layout !== 'gallery' && (
                <img
                  src={`/catalog/previews/${id}-320.webp`}
                  width="320"
                  height="208"
                  loading="lazy"
                  alt=""
                />
              )}
              <strong>{title}</strong>
              {layout === 'index' && <ArrowRight size={20} aria-hidden />}
            </button>
          ))}
        </div>

        <div
          className="demo-stage"
          onTouchCancel={() => {
            touch.current = null
          }}
          onTouchStart={(e) => {
            touch.current = e.touches.length === 1 ? e.touches[0] : null
          }}
          onTouchEnd={(e) => {
            if (!touch.current) return
            const dx = e.changedTouches[0].clientX - touch.current.clientX
            const dy = e.changedTouches[0].clientY - touch.current.clientY
            touch.current = null
            if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.4)) choose(selected - Math.sign(dx))
          }}
        >
          {theme === 'Halo' && (
            <div className="demo-orbits" aria-hidden>
              <i />
              <i />
              <i />
            </div>
          )}
          {shown.map(([id, title], i) => {
            // Use the shortest distance around the gallery, including across the ends.
            let offset = i - selected
            if (Math.abs(offset) > count / 2) offset -= Math.sign(offset) * count
            const active = i === selected
            const preview = `/catalog/previews/${id}`
            // Only the front and two neighbouring prints on each side are visible.
            const offstage = layout === 'gallery' && Math.abs(offset) > 2
            return (
              <div
                key={id}
                className="demo-print"
                data-offset={offset}
                hidden={!active && layout !== 'gallery'}
              >
                <a
                  href={`/catalog/${id}/index.html`}
                  target="_blank"
                  rel="noopener"
                  inert={!active}
                  aria-label={`Open ${title} demo in a new tab`}
                >
                  <img
                    width="2400"
                    height="1560"
                    src={`${preview}.webp`}
                    srcSet={`${preview}-320.webp 320w, ${preview}-960.webp 960w, ${preview}-1600.webp 1600w, ${preview}.webp 2400w`}
                    sizes={
                      offstage
                        ? '1px'
                        : layout === 'gallery'
                          ? active
                            ? '(max-width: 880px) 85vw, 54vw'
                            : '30vw'
                          : '(max-width: 880px) 100vw, 70vw'
                    }
                    loading="lazy"
                    decoding="async"
                    alt=""
                    draggable={false}
                  />
                </a>
                {layout === 'gallery' && !active && Math.abs(offset) <= 2 && (
                  <button tabIndex={-1} aria-label={`Select ${title}`} onClick={() => choose(i)} />
                )}
              </div>
            )
          })}
        </div>

        <div className="demo-details">
          <div aria-live="polite" aria-atomic="true">
            <small>{field}</small>
            <h3>{name}</h3>
            <p>{interaction}</p>
          </div>
          <div className="demo-links">
            <a
              href={`/catalog/${slug}/index.html`}
              target="_blank"
              rel="noopener"
              aria-label={`Open demo for ${name} in a new tab`}
            >
              Open demo <ArrowUpRight size={19} aria-hidden />
            </a>
            <button onClick={() => discuss(name)} aria-label={`Use ${name} as a project reference`}>
              <Plus aria-hidden size={16} /> Use as reference
            </button>
          </div>
        </div>
        <div className="demo-pager">
          <button aria-label="Previous demo" onClick={() => choose(selected - 1)}>
            <ArrowLeft aria-hidden />
          </button>
          <span role="status" aria-label={`Demo ${selected + 1} of ${count}`}>
            {number(selected + 1)} <span>/ {number(count)}</span>
          </span>
          <button aria-label="Next demo" onClick={() => choose(selected + 1)}>
            <ArrowRight aria-hidden />
          </button>
        </div>
      </div>
    </div>
  )
}
