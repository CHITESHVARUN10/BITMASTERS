import type { Scene } from './Showcase'
import { random } from './shared'

const { sin, cos, PI, abs } = Math
const tau = PI * 2
type Point = [number, number, number]

// Corresponding points on seven surfaces. Keeping the same point identities
// makes the transition reversible at any scroll speed.
function surface(shape: number, u: number, v: number, index: number, harbour: boolean): Point {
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
      if (harbour) {
        // Trace the rounded screen radially so the smaller field still has continuous edges.
        const r = (abs(cos(a)) ** 9 + abs(sin(a)) ** 9) ** (-1 / 9)
        const x = cos(a) * r,
          y = sin(a) * r
        if (index % 10 < 4) {
          const app = Math.floor(index / 10) % 6
          return [((app % 3) - 1) * 0.22 + x * 0.065, Math.floor(app / 3) * 0.23 - 0.4 + y * 0.065, 0.12]
        }
        return [width * x, (0.86 + 0.035 * cos(b)) * y, depth]
      }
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

export const particles: Scene = (root, site, motion) => {
  const canvas = root.querySelector('canvas')!
  const ctx = canvas.getContext('2d')
  if (!ctx) return { render() {} }
  const harbour = site.theme === 'Monsoon'
  const rand = random(817)
  const rows = harbour ? (innerWidth < 700 ? 32 : 54) : innerWidth < 700 ? 48 : 86,
    cols = rows * 3
  const count = cols * rows
  const shapes: Float32Array[] = []
  function pointsFor(shape: number) {
    if (shapes[shape]) return shapes[shape]
    const noiseSource = harbour ? random(817 + shape) : rand
    const points = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      let u = (i % cols) / cols,
        v = Math.floor(i / cols) / rows
      if (shape === 1) {
        if (i % 2 === 0) u = Math.floor(u * 24) / 24
        else v = Math.floor(v * 14) / 14
      }
      // Stagger adjacent rows to avoid visible gaps along the straight edges.
      if (harbour && (shape === 2 || shape === 3)) u = (u + Math.floor(i / cols) * 0.618034) % 1
      const xyz = surface(shape, u, v, i, harbour)
      const noise = i % 11 === 0 ? 0.1 : 0.006
      for (let k = 0; k < 3; k++) points[i * 3 + k] = xyz[k] + (noiseSource() - 0.5) * noise
    }
    shapes[shape] = points
    return points
  }
  // Flux uses one seeded stream in chapter order. Monsoon can defer each surface until needed.
  if (!harbour) for (let i = 0; i <= 6; i++) pointsFor(i)
  const palette = harbour
    ? ['#21b5bf', '#66e4d6', '#c1fff1', '#ff9960', site.accent, '#fffbe7']
    : ['#3958ca', '#387bd5', '#20bdce', '#68decd', site.accent, '#ecffe7']
  let x = 0,
    y = 0,
    goalX = 0,
    goalY = 0,
    frame = 0,
    position = 0,
    t = 0
  const paint = () => {
    if (harbour && !position) return
    const w = canvas.width,
      h = canvas.height
    const chapter = Math.floor(position)
    const from = pointsFor(chapter),
      to = t ? pointsFor(Math.min(6, chapter + 1)) : from
    const blend = Math.sin(t * PI)
    const phoneTurn = harbour ? 0.18 * Math.max(0, 1 - abs(position - 2)) : 0
    const axis = phoneTurn + 0.35 + 0.26 * sin(position * 2.5) + x + blend * 0.82
    const tilt = 0.16 + y + 0.38 * Math.cos(position * 2)
    const ca = cos(axis),
      sa = sin(axis),
      ct = cos(tilt),
      st = sin(tilt)
    const radius = Math.min(w, h) * (harbour ? 0.4 - 0.11 * blend : 0.49 - 0.088 * Math.min(1, position))
    ctx.clearRect(0, 0, w, h)
    ctx.globalCompositeOperation = harbour ? 'source-over' : 'lighter'
    const dot = Math.max(1.1, (radius / rows) * (harbour ? 0.54 : 0.38))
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
      const dx = w / 2 + radius * scale * a
      const dy = h / 2 + radius * scale * vertical
      ctx.fillRect(dx, dy, size, size)
      // A few longer cross-shaped highlights pick up the light of the harbour.
      if (harbour && i % 173 === 0 && depth > 0) {
        ctx.fillStyle = palette[5]
        ctx.fillRect(dx - size, dy, size * 3, size * 0.4)
        ctx.fillRect(dx, dy - size * 1.6, size * 0.4, size * 4)
      }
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
    if (event.pointerType !== 'mouse' || (harbour && !position)) return
    const box = canvas.getBoundingClientRect()
    if (box.bottom < 0 || box.top > innerHeight) return
    goalX = (event.clientX / innerWidth - 0.5) * 0.52
    goalY = (event.clientY / innerHeight - 0.5) * 0.52
    if (!frame) frame = requestAnimationFrame(move)
  }
  if (motion && site.cursor) window.addEventListener('pointermove', pointer)
  return {
    render(p) {
      const chapter = Math.max(harbour ? 1 : 0, Math.floor(p))
      const phase = Math.min(1, Math.max(0, (p - chapter - 0.18) / 0.64))
      t = phase * phase * (3 - 2 * phase)
      if (harbour) {
        // Let the cover breathe. Each new service moves the same cloud across the water.
        const reveal = Math.min(1, Math.max(0, (p - 0.28) / 0.6))
        root.style.setProperty('--light', String(reveal))
        root.style.setProperty('--bank', String((chapter % 2 ? -1 : 1) * cos(PI * t)))
        root.style.setProperty('--rise', String(sin(PI * t)))
        position = reveal ? Math.max(1, p) : 0
        if (!reveal) return
      } else {
        position = p
        root.style.setProperty('--intro', String(Math.max(0, 1 - p * 1.4)))
      }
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
