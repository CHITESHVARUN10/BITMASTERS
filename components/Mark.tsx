import { mark } from '@/lib/content'
export function Mark() {
  return (
    <svg width="36" height="36" viewBox="0 0 40 40" aria-hidden>
      <path fill="currentColor" d={mark} />
    </svg>
  )
}
export function Brand() {
  return (
    <a className="brand" href="/">
      <Mark />
      BitMasters
    </a>
  )
}
