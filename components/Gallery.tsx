import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Maximize2, X } from 'lucide-react'
import { Mark } from './Mark'
import type { Exhibit } from '@/lib/content'

export default function Gallery({ item }: { item: Exhibit }) {
  const [selected, show] = useState(0)
  const viewer = useRef<HTMLDialogElement>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const images = Array.from(new Set([item.image, ...item.gallery].filter(Boolean)))
  if (!images.length)
    return (
      <div className="workType">
        <Mark />
      </div>
    )
  const step = (by: number) => show((i) => (i + images.length + by) % images.length)
  const alt = item.title + ' screenshot ' + (selected + 1)
  return (
    <div className="gallery">
      <button className="cover" aria-label={'Expand ' + alt} onClick={() => viewer.current?.showModal()}>
        <img key={selected} src={images[selected]} alt={alt} />
        <span>
          <Maximize2 size={19} />
        </span>
      </button>
      {images.length > 1 && (
        <div className="row">
          {images.map((path, i) => (
            <button
              key={path}
              aria-pressed={i === selected}
              aria-label={'Screenshot ' + (i + 1)}
              onClick={() => show(i)}
            >
              <img src={path} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
      <dialog
        className="viewer"
        ref={viewer}
        aria-label={item.title + ' gallery'}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault()
            step(e.key === 'ArrowRight' ? 1 : -1)
          }
        }}
      >
        <div className="between row">
          <strong>{item.title}</strong>
          <button aria-label="Close gallery" onClick={() => viewer.current?.close()}>
            <X />
          </button>
        </div>
        <div
          className="frame"
          onTouchStart={(e) => {
            const t = e.touches[0]
            start.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null
          }}
          onTouchEnd={(e) => {
            const origin = start.current
            start.current = null
            if (!origin || e.touches.length) return
            const t = e.changedTouches[0],
              dx = t.clientX - origin.x,
              dy = t.clientY - origin.y
            if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) step(dx < 0 ? 1 : -1)
          }}
        >
          <img key={selected} src={images[selected]} alt={alt} />
        </div>
        {images.length > 1 && (
          <div className="viewer-controls row">
            <button aria-label="Previous screenshot" onClick={() => step(-1)}>
              <ArrowLeft size={21} />
            </button>
            <span aria-live="polite">
              {selected + 1} / {images.length}
            </span>
            <button aria-label="Next screenshot" onClick={() => step(1)}>
              <ArrowRight size={21} />
            </button>
          </div>
        )}
      </dialog>
    </div>
  )
}
