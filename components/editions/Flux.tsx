import Showcase, { type Scene } from './Showcase'
import { type EditionProps, random } from './shared'
import './flux.css'

const { sin, cos, PI, abs } = Math
const tau = PI * 2
type Point = [number, number, number]

// Corresponding points on seven surfaces. Keeping the same point identities
// makes the transition reversible at any scroll speed.
function surface(shape: number, u: number, v: number, index: number): Point {
  const a = u * tau,
    b = v * tau
  switch (shape) {
    case 0: {
      const twist = b + a * 3 + 0.42 * sin(a * 6 + b)
      const r = 0.66 + 0.28 * cos(twist) + 0.08 * sin(a * 5)
      const z = 0.35 * sin(twist) + 0.46 * sin(3 * a)
      return [r * cos(a), 0.85 * r * sin(a) + 0.52 * z, 0.85 * z - 0.52 * r * sin(a)]
    }
    case 1: {
      // spherical network with latitude and longitude bands
      const lat = PI * (v - 0.5)
      const r = index % 5 === 0 ? 1 : 0.84
      return [r * cos(a) * cos(lat), r * sin(lat), r * sin(a) * cos(lat)]
    }
    case 2: {
      const rounded = (x: number) => Math.sign(x) * abs(x) ** 0.21
      const depth = 0.12 * sin(b)
      const width = 0.425 + 0.035 * cos(b)
      if (index % 10 === 0) return [(u - 0.5) * 0.28, -0.73 + 0.026 * sin(b), 0.12]
      if (index % 10 === 1) return [(u - 0.5) * 0.42, 0.77 + 0.014 * sin(b), 0.12]
      return [width * rounded(cos(a)), (0.86 + 0.035 * cos(b)) * rounded(sin(a)), depth]
    }
    case 3: {
      const angle = (Math.floor(a / (PI / 2)) * PI) / 2
      const x = (((u * 4) % 1) - 0.5) * 1.23
      const z = 0.615
      return [
        x * cos(angle) + z * sin(angle),
        ((index % 3) - 1) * 0.47 + 0.16 * (v - 0.5),
        z * cos(angle) - x * sin(angle),
      ]
    }
    case 4: {
      const node = index % 9
      const x = ((node % 3) - 1) * 0.58,
        y = (Math.floor(node / 3) - 1) * 0.58
      const radius = 0.16 + 0.09 * cos(node * 3)
      if (index % 7 === 0) return [x * (1 - u), y * (1 - u), 0.2 * sin(node) * u]
      return [
        x + radius * cos(a) * sin(b),
        y + radius * sin(a) * sin(b),
        radius * cos(b) + 0.2 * sin(node),
      ]
    }
    case 5: {
      const r = 0.64 + 0.21 * cos(b)
      const t = a * 2
      return [
        r * cos(t) * cos(a) - 0.3 * sin(a),
        r * cos(t) * sin(a) + 0.3 * cos(a),
        0.65 * sin(t) + 0.19 * sin(b),
      ]
    }
    default: {
      return [
        sin(a) * (0.78 + 0.15 * cos(b)),
        sin(2 * a) * 0.43 + 0.15 * sin(b),
        0.3 * cos(a) + 0.14 * cos(b),
      ]
    }
  }
}

const particles: Scene = (root, site, motion) => {
  const canvas = root.querySelector('canvas')!
  const ctx = canvas.getContext('2d')
  if (!ctx) return { render() {} }
  const rand = random(817)
  const rows = innerWidth < 700 ? 48 : 86,
    cols = rows * 3
  const count = cols * rows
  const shapes = Array.from({ length: 7 }, (_, shape) => {
    const points = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      let u = (i % cols) / cols,
        v = Math.floor(i / cols) / rows
      if (shape === 1) {
        if (i % 2 === 0) u = Math.floor(u * 24) / 24
        else v = Math.floor(v * 14) / 14
      }
      const xyz = surface(shape, u, v, i)
      const noise = i % 11 === 0 ? 0.1 : 0.006
      for (let k = 0; k < 3; k++) points[i * 3 + k] = xyz[k] + (rand() - 0.5) * noise
    }
    return points
  })
  const palette = ['#3958ca', '#387bd5', '#20bdce', '#68decd', site.accent, '#ecffe7']
  let x = 0,
    y = 0,
    goalX = 0,
    goalY = 0,
    frame = 0,
    position = 0
  const paint = () => {
    const w = canvas.width,
      h = canvas.height
    const chapter = Math.floor(position)
    const from = shapes[chapter],
      to = shapes[Math.min(6, chapter + 1)]
    const f = Math.min(1, Math.max(0, (position - chapter - 0.18) / 0.64))
    const t = f * f * (3 - 2 * f)
    const blend = Math.sin(t * PI)
    const axis = 0.35 + 0.26 * sin(position * 2.5) + x + blend * 0.82
    const tilt = 0.16 + y + 0.38 * Math.cos(position * 2)
    const ca = cos(axis),
      sa = sin(axis),
      ct = cos(tilt),
      st = sin(tilt)
    const radius = Math.min(w, h) * (0.49 - 0.088 * Math.min(1, position))
    ctx.clearRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'lighter'
    const dot = Math.max(1.1, (radius / rows) * 0.38)
    for (let i = 0; i < count; i++) {
      const k = i * 3
      const scatter = blend * 0.23
      const px = from[k] * (1 - t) + to[k] * t + scatter * sin(i * 3)
      const py = from[k + 1] * (1 - t) + to[k + 1] * t + scatter * cos(i * 5)
      const pz = from[k + 2] * (1 - t) + to[k + 2] * t
      const a = px * ca + pz * sa,
        b = pz * ca - px * sa
      const vertical = py * ct - b * st,
        depth = b * ct + py * st
      const scale = 1 / (1 - depth * 0.18)
      const size = dot * (0.83 + depth * 0.48) * (i % 31 === 0 ? 1.85 : 1)
      const band = Math.max(
        0,
        Math.min(5, Math.floor(2.6 + depth * 1.7 - vertical * 2 - a + sin(i * 0.76) * 0.35)),
      )
      ctx.fillStyle = palette[band]
      ctx.globalAlpha = Math.min(1, 0.58 + depth * 0.36 + (i % 4) * 0.06)
      ctx.fillRect(w / 2 + radius * scale * a, h / 2 + radius * scale * vertical, size, size)
    }
  }
  function move() {
    frame = 0
    x += (goalX - x) * 0.14
    y += (goalY - y) * 0.14
    paint()
    if (abs(goalX - x) + abs(goalY - y) > 0.002) frame = requestAnimationFrame(move)
  }
  function pointer(event: PointerEvent) {
    if (event.pointerType !== 'mouse') return
    const box = canvas.getBoundingClientRect()
    if (box.bottom < 0 || box.top > innerHeight) return
    goalX = (event.clientX / innerWidth - 0.5) * 0.52
    goalY = (event.clientY / innerHeight - 0.5) * 0.52
    if (!frame) frame = requestAnimationFrame(move)
  }
  if (motion && site.cursor) window.addEventListener('pointermove', pointer)
  return {
    render(p) {
      position = p
      root.style.setProperty('--intro', String(Math.max(0, 1 - p * 1.4)))
      const size = Math.min(1500, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)))
      if (canvas.width !== size) canvas.width = canvas.height = size
      paint()
    },
    dispose() {
      window.removeEventListener('pointermove', pointer)
      cancelAnimationFrame(frame)
    },
  }
}

export default function Flux(props: EditionProps) {
  return <Showcase {...props} scene={particles} artwork={<canvas />} />
}
