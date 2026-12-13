import Showcase, { type Scene } from './Showcase'
import type { EditionProps } from './shared'
import './relay.css'

// Each separate render moves from its place on the cover to the centre of its chapter.
// X, Y and width are in hundredths of the square display.
const parts = [
  ['loop', 74, 77, 25, -1],
  ['web', 100, 22, 0, 1],
  ['phone', 45, 50, 61, 2],
  ['layers', 8, 50, 0, 3],
  ['data', 83, 36, 0, 4],
  ['star', 83, 48, 29, 5],
  ['spring', 18, 82, 31, 6],
  ['play', 70, 20, 29, -1],
] as const

const arrange: Scene = (root) => {
  const pieces = root.querySelectorAll<HTMLElement>('.relay-display img')
  return {
    render(position) {
      const t = Math.min(position * 1.25, 1)
      const unfold = t * t * (3 - 2 * t)
      pieces.forEach((el, i) => {
        const [, x, y, width, chapter] = parts[i]
        const distance = chapter - position
        const amplitude = Math.min(1, Math.max(0, (0.8 - Math.abs(distance)) / 0.6))
        const scale = amplitude * amplitude * (3 - 2 * amplitude)
        const target = chapter === 2 ? 57 : 69
        const cx = x + (50 - x) * unfold + Math.sin(i * 3) * 24 * (1 - amplitude) * unfold
        const cy = y + (50 - y) * unfold + Math.sign(distance) * (1 - amplitude) * 40 * unfold
        el.style.scale = String((width * (1 - unfold) + target * scale) / target)
        el.style.left = cx + '%'
        el.style.top = cy + '%'
        el.style.rotate = (1 - amplitude) * unfold * (i % 2 ? 64 : -60) + 'deg'
      })
      root.style.setProperty('--lift', String(unfold))
    },
  }
}
export default function Relay(props: EditionProps) {
  return (
    <Showcase
      {...props}
      scene={arrange}
      artwork={
        <div className="relay-display">
          {parts.map(([name, x, y, width]) => (
            <img
              key={name}
              src={`/relay/${name}.webp`}
              alt=""
              style={{
                left: x + '%',
                top: y + '%',
                width: (name === 'phone' ? 57 : 69) + '%',
                scale: width / (name === 'phone' ? 57 : 69),
              }}
            />
          ))}
        </div>
      }
    />
  )
}
