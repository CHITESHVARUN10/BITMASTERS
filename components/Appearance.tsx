import { useState, type CSSProperties } from 'react'
import { ArrowUpRight, Check, RotateCcw } from 'lucide-react'
import { defaults, foreground, type Site } from '@/lib/content'
import { names, presets, type ThemeName } from '@/lib/themes'
import { FilePicker, type Run, type RecordData } from './forms'

// Each miniature mirrors the defining shape of its theme without mounting eleven scenes.
function Motif({ theme }: { theme: ThemeName }) {
  const steps = Array.from({ length: 12 }, (_, i) => i)
  function shapes() {
    switch (theme) {
      case 'Odyssey':
        return (
          <>
            <circle cx="50" cy="50" r="32" fill="currentColor" />
            <circle cx="45" cy="46" r="31" fill="var(--paper)" />
            <ellipse
              cx="50"
              cy="50"
              rx="48"
              ry="12"
              transform="rotate(-28 50 50)"
              stroke="currentColor"
              fill="none"
            />
          </>
        )
      case 'Halo':
        return steps.map((i) => (
          <ellipse
            key={i}
            cx="50"
            cy="50"
            rx="39"
            ry="19"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            transform={'rotate(' + i * 15 + ' 50 50)'}
            opacity={0.36 + i * 0.05}
          />
        ))
      case 'Contour':
        return steps.map((i) => (
          <path
            key={i}
            d={'M6 ' + (55 + i * 2) + ' Q15 ' + (-38 + i * 7) + ' 50 50 T94 ' + (21 + i * 2)}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        ))
      case 'Switch':
        return steps
          .slice(0, 6)
          .map((i) => (
            <rect
              key={i}
              x={6 + (i % 3) * 31}
              y={21 + Math.floor(i / 3) * 34}
              width="26"
              height="29"
              rx="6"
              stroke="var(--ink)"
              strokeWidth="2"
              fill={i === 1 ? 'currentColor' : '#fffdf0'}
            />
          ))
      case 'Grove':
        return (
          <>
            <path d="M46 43h8v42h-8zM24 82h52v5H24z" fill="var(--ink)" />
            <path d="M33 13h34v10h12v14h9v19H68v8H32v-8H12V37h9V23h12z" />
            <path d="M31 23h25v7H31zm-9 9h9v8h-9z" fill="var(--paper)" />
          </>
        )
      case 'Relay':
        return (
          <g transform="rotate(-18 50 50)">
            <rect x="24" y="10" width="52" height="80" rx="9" />
            <rect x="30" y="16" width="40" height="26" rx="3" fill="var(--paper)" />
            <circle cx="50" cy="64" r="13" stroke="var(--paper)" strokeWidth="7" />
          </g>
        )
      case 'Monsoon':
        return (
          <>
            <circle cx="62" cy="40" r="23" />
            <path fill="var(--paper)" d="M0 58 38 41 70 57 100 48V100H0z" />
            {[0, 1, 2, 3].map((i) => (
              <path
                key={i}
                d={'M' + (7 + 3 * i) + ' ' + (62 + 6 * i) + 'q18 -4 40 0t40 0'}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
            ))}
          </>
        )
      case 'Flux':
        return steps.map((i) => (
          <ellipse
            key={i}
            cx="50"
            cy="50"
            rx="41"
            ry="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.7"
            strokeLinecap="round"
            strokeDasharray=".01 7"
            transform={'rotate(' + i * 15 + ' 50 50)'}
          />
        ))
      default:
        return [0, 1, 2].map((i) => (
          <path
            key={i}
            transform={'translate(0 ' + i * -16 + ')'}
            d="M6 67 50 45 94 67 50 90Z"
            fill={i === 1 ? 'currentColor' : 'var(--ink)'}
            stroke="var(--paper)"
            strokeWidth="2"
          />
        ))
    }
  }
  return (
    <svg aria-hidden viewBox="0 0 100 100" fill="currentColor">
      {shapes()}
    </svg>
  )
}

type Props = {
  site: Site
  revision: string | null
  publishedBy?: string
  versions: RecordData[]
  busy: boolean
  run: Run
}

export function Appearance({ site, revision, publishedBy, versions, busy, run }: Props) {
  // A clean editor follows shared state. An edited draft retains its own base until reviewed.
  const [edits, change] = useState<{ data: Site; base: string | null } | null>(null)
  const draft = edits?.data ?? site
  const stale = !!edits && edits.base !== revision
  const set = (data: Site) =>
    change(
      JSON.stringify(data) === JSON.stringify(site)
        ? null
        : { data, base: edits ? edits.base : revision },
    )
  const theme = names.find((t) => t === draft.theme) ?? 'Assembly'
  const selected = presets[theme]
  function choose(t: ThemeName) {
    if (t !== theme)
      set({ ...draft, theme: t, accent: t === site.theme ? site.accent : presets[t].accent })
  }
  return (
    <form
      className="appearance"
      onSubmit={(e) => {
        e.preventDefault()
        if (edits && !stale) run('site', { ...draft, revision: edits.base }, () => change(null))
      }}
    >
      <div className="publish-tools">
        <div>
          <strong>Live site · {site.theme}</strong>
          <p role="status">
            {stale
              ? 'New version available'
              : edits
                ? 'Unpublished changes'
                : publishedBy
                  ? 'Published by ' + publishedBy
                  : 'Current settings'}
          </p>
        </div>
        {edits && (
          <button type="button" disabled={busy} onClick={() => change(null)}>
            Discard draft
          </button>
        )}
        <button className="pill" disabled={!edits || stale || busy}>
          Publish settings
        </button>
      </div>
      {stale && (
        <div className="conflict" role="alert">
          <strong>{publishedBy || 'A founder'} published new settings while you were editing.</strong>
          <p>
            Your draft is still here. Discard it to load the latest settings, or keep it to replace the
            live settings the next time you publish.
          </p>
          <button type="button" onClick={() => change({ data: draft, base: revision })}>
            Keep my draft
          </button>
        </div>
      )}
      <fieldset disabled={busy}>
        <div className="theme-studio">
          <label className="theme-jump">
            Website theme
            <select value={theme} onChange={(e) => choose(e.target.value as ThemeName)}>
              {names.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <div className="theme-list" role="group" aria-label="Website theme">
            {names.map((t) => (
              <button key={t} type="button" aria-pressed={t === theme} onClick={() => choose(t)}>
                <span className={t} style={{ color: presets[t].accent }}>
                  <Motif theme={t} />
                </span>
                {t}
                {t === theme && <Check size={16} />}
              </button>
            ))}
          </div>
          <div className="theme-focus">
            <section
              className={'sample ' + theme}
              aria-label="Style sample"
              style={{ '--sample-accent': draft.accent } as CSSProperties}
            >
              <div>
                <h4>
                  {draft.headline}
                  <span style={{ color: draft.accent }}>.</span>
                </h4>
                <p>{draft.intro}</p>
                <span style={{ background: draft.accent, color: foreground(draft.accent) }}>
                  Start a project
                </span>
              </div>
              <Motif theme={theme} />
            </section>
            <div className="preview-link">
              <strong>{theme}</strong>
              <a
                href={'/?theme=' + theme + '&accent=' + draft.accent.slice(1)}
                target="_blank"
                rel="noreferrer"
              >
                Open theme preview <ArrowUpRight size={16} />
              </a>
            </div>
            <p>{selected.description}. The full preview uses your published content.</p>
            <div className="accent-line">
              <label>
                <input
                  type="color"
                  value={draft.accent}
                  onChange={(e) => set({ ...draft, accent: e.target.value })}
                />{' '}
                Accent {draft.accent}
              </label>
              <button
                type="button"
                disabled={draft.accent.toLowerCase() === selected.accent}
                onClick={() => set({ ...draft, accent: selected.accent })}
              >
                <RotateCcw size={15} /> Restore default accent
              </button>
            </div>
            <div className="studio-switches">
              {(['motion', 'cursor', 'available'] as const).map((k) => (
                <label className="check" key={k}>
                  <input
                    type="checkbox"
                    role="switch"
                    checked={draft[k]}
                    onChange={(e) => set({ ...draft, [k]: e.target.checked })}
                  />
                  {
                    {
                      motion: 'Motion effects',
                      cursor: 'Interactive cursor',
                      available: 'Available for projects',
                    }[k]
                  }
                </label>
              ))}
            </div>
          </div>
        </div>
        <div className="gridform">
          <label>
            Heading (two short lines)
            <textarea
              required
              maxLength={42}
              value={draft.headline}
              onChange={(e) => set({ ...draft, headline: e.target.value })}
            />
          </label>
          <label>
            Introduction
            <textarea
              required
              maxLength={220}
              value={draft.intro}
              onChange={(e) => set({ ...draft, intro: e.target.value })}
            />
          </label>
        </div>
        <h3>Founder profiles</h3>
        {draft.founders.map((f, i) => (
          <div key={i} className="gridform">
            {(['name', 'field', 'url'] as const).map((k) => (
              <label key={k}>
                {{ name: 'Name', field: 'Specialisation', url: 'Portfolio URL' }[k]}
                <input
                  type={k === 'url' ? 'url' : 'text'}
                  required={k !== 'url'}
                  value={f[k]}
                  onChange={(e) =>
                    set({
                      ...draft,
                      founders: draft.founders.map((u, j) =>
                        i === j ? { ...u, [k]: e.target.value } : u,
                      ),
                    })
                  }
                />
              </label>
            ))}
            <FilePicker
              key={f.image}
              initial={f.image}
              name={'photo' + i}
              onChange={(image) =>
                set({
                  ...draft,
                  founders: draft.founders.map((u, j) => (i === j ? { ...u, image } : u)),
                })
              }
            />
          </div>
        ))}
        <details>
          <summary>Edit services</summary>
          {draft.services.map((pair, i) => (
            <div className="gridform" key={i}>
              {pair.map((v, j) => (
                <label key={j}>
                  {j ? 'Description' : 'Service'}
                  <textarea
                    required
                    value={v}
                    onChange={(e) =>
                      set({
                        ...draft,
                        services: draft.services.map((p, k) =>
                          k === i ? p.map((a, h) => (h === j ? e.target.value : a)) : p,
                        ),
                      })
                    }
                  />
                </label>
              ))}
            </div>
          ))}
        </details>
        <div className="toolbar">
          <button type="button" onClick={() => set(defaults)}>
            Load original defaults
          </button>
        </div>
        {versions.length > 0 && (
          <details>
            <summary>Previous settings</summary>
            {versions.map((v) => (
              <p key={v._id}>
                <button
                  type="button"
                  onClick={() => {
                    set(v.data)
                    window.scrollTo(0, 0)
                  }}
                >
                  Load {v.data.theme} from before {new Date(v.created).toLocaleString('en-IN')}
                </button>
              </p>
            ))}
          </details>
        )}
      </fieldset>
    </form>
  )
}
