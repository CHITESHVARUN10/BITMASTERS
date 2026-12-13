import { useEffect, useState, useRef, type ReactNode } from 'react'
import type { Site, Exhibit } from '@/lib/content'
import { ArrowUpRight, X } from 'lucide-react'
export type EditionProps = {
  catalog: ReactNode
  site: Site
  work: Exhibit[]
  partners: Exhibit[]
  quotes: Exhibit[]
  inquire: (index?: number) => void
  review: () => void
}
export const studioStory =
  'All three of us earned diplomas in Information Technology at Vidyalankar Polytechnic. Now in our third year of engineering, we’re building BitMasters together in India.'
export const answers = [
  [
    'How does a project start?',
    'Send a short brief and a convenient time to call. Together we’ll agree on the scope, milestones and quote.',
  ],
  [
    'Can you improve my existing website?',
    'Yes. Send your site and tell us what visitors should be able to do more easily. We’ll review it with you.',
  ],
  [
    'How do you price the work?',
    'We quote in rupees based on the scope. A rough budget helps us prioritise the first release.',
  ],
  [
    'Where can I see progress?',
    'Sign in to your client portal to review screenshots, track milestones, share feedback and approve work.',
  ],
]
export function StudioDetails({ quotes, partners }: { quotes: Exhibit[]; partners: Exhibit[] }) {
  return (
    <div className="edition-details">
      {quotes.map((q) => (
        <blockquote key={q._id}>
          “{q.body}”<cite>{[q.title, q.credit].filter(Boolean).join(', ')}</cite>
        </blockquote>
      ))}
      {partners.length > 0 && (
        <p>
          Our partners{' '}
          {partners.map((p) =>
            p.url ? (
              <a key={p._id} href={p.url} target="_blank" rel="noreferrer">
                {p.title} <ArrowUpRight size={14} />
              </a>
            ) : (
              <span key={p._id}>{p.title}</span>
            ),
          )}
        </p>
      )}
      {answers.map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  )
}
export function Sheet({
  children,
  title,
  close,
}: {
  children: ReactNode
  title: string
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      className="edition-sheet"
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div>
        <div className="sheetbar">
          <strong>{title}</strong>
          <button aria-label="Close" onClick={close}>
            <X size={22} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function useMotion(enabled: boolean) {
  const [reduce, set] = useState(true)
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const read = () => set(media.matches)
    read()
    media.addEventListener('change', read)
    return () => media.removeEventListener('change', read)
  }, [])
  return enabled && !reduce
}
export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
