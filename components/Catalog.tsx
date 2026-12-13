'use client'

import { useState } from 'react'
import { ArrowUpRight, Plus } from 'lucide-react'
import './catalog.css'

const groups = ['All', 'Storefronts', 'Services', 'Interactive tools'] as const
type Group = (typeof groups)[number]

// These are sample businesses. Keep them separate from the projects a founder publishes.
const demos = [
  ['loupe', 'Sona Atelier', 'Fine jewellery', 'Storefronts', 'Inspect a setting and plan a viewing.'],
  ['pneumatic', 'ParcelPop', 'Courier', 'Services', 'Compare delivery rates and make a waybill.'],
  [
    'cutaway',
    'Form & Field',
    'Architecture',
    'Interactive tools',
    'Explore a building and plan a space.',
  ],
  ['split', 'Night Shift', 'Running club', 'Services', 'Choose a pace and preview a run pass.'],
  ['bloom', 'Petal House', 'Florist', 'Storefronts', 'Compose a bouquet and write a gift card.'],
  [
    'loop',
    'Stamp Loop',
    'Custom printing',
    'Interactive tools',
    'Print your own words on a moving roll of tape.',
  ],
  [
    'gully',
    'Gully Market',
    'Local marketplace',
    'Storefronts',
    'Build an order for a neighbourhood shop.',
  ],
  ['torsion', 'Prism Audio', 'Sound design', 'Interactive tools', 'Play a chord and adjust its sound.'],
  ['open-file', 'Paper Trail', 'Travel planning', 'Services', 'Plan a trip around your interests.'],
] as const

export default function Catalog({ discuss }: { discuss: (name: string) => void }) {
  const [group, setGroup] = useState<Group>('All')
  const shown = demos.filter(([, , , category]) => group === 'All' || category === group)
  return (
    <section id="catalog" className="catalog" aria-labelledby="catalog-title">
      <div className="catalog-intro">
        <h2 id="catalog-title">Catalog</h2>
        <p>
          Try a working demo for a fictional business. Pick one as a starting point for your own project.
        </p>
      </div>
      <div className="catalog-filters" role="group" aria-label="Filter demos">
        {groups.map((label) => (
          <button key={label} aria-pressed={label === group} onClick={() => setGroup(label)}>
            {label}
          </button>
        ))}
        <span role="status">{shown.length} demos</span>
      </div>
      <div className="catalog-grid">
        {shown.map(([slug, name, field, , interaction]) => (
          <article key={slug}>
            <a
              href={`/catalog/${slug}/index.html`}
              target="_blank"
              rel="noopener"
              aria-label={`Open ${name} demo in a new tab`}
            >
              <div className="catalog-cover">
                <img
                  width="800"
                  height="520"
                  src={`/catalog/previews/${slug}.webp`}
                  loading="lazy"
                  decoding="async"
                  alt=""
                />
              </div>
              <small>{field}</small>
              <div className="catalog-title">
                <h3>{name}</h3>
                <ArrowUpRight aria-hidden size={22} />
              </div>
            </a>
            <p>{interaction}</p>
            <button onClick={() => discuss(name)} aria-label={`Use ${name} as a project reference`}>
              <Plus aria-hidden size={16} />
              Use as reference
            </button>
          </article>
        ))}
      </div>
    </section>
  )
}
