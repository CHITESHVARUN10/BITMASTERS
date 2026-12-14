import { portraitDrift, type Scene } from './Showcase'
import { surfaces } from './particleField'
import { random } from './shared'

const { sin, cos, PI, min, max, abs } = Math
function smooth(t: number) {
  const x = min(1, max(0, t))
  return x * x * (3 - 2 * x)
}

// Soft cores, a translucent halo and occasional four-point flares. Rasterise once
// so the thousands of lights don't build gradients or paths on every frame.
function lightMap(colours: string[]) {
  const map = document.createElement('canvas')
  map.width = colours.length * 64
  map.height = 128
  const brush = map.getContext('2d')!
  colours.forEach((colour, i) => {
    const x = i * 64 + 32
    for (const y of [32, 96]) {
      const glow = brush.createRadialGradient(x, y, 0, x, y, 32)
      glow.addColorStop(0, '#fffff4')
      glow.addColorStop(0.14, colour)
      glow.addColorStop(0.26, colour + 'be')
      glow.addColorStop(0.52, colour + '35')
      glow.addColorStop(1, colour + '00')
      brush.fillStyle = glow
      brush.fillRect(x - 32, y - 32, 64, 64)
    }
    brush.fillStyle = '#fffbe3'
    brush.beginPath()
    brush.moveTo(x, 64)
    for (const [dx, dy] of [
      [2, -2],
      [25, 0],
      [2, 2],
      [0, 32],
      [-2, 2],
      [-25, 0],
      [-2, -2],
    ])
      brush.lineTo(x + dx, 96 + dy)
    brush.fill()
  })
  return map
}

export const harbourLights: Scene = (root, site, motion) => {
  const canvas = root.querySelector('canvas')!
  const ctx = canvas.getContext('2d')
  if (!ctx) return { render() {} }
  const rows = min(innerWidth, innerHeight) < 700 ? 30 : 45,
    count = rows * rows * 3
  const shape = surfaces(rows, true)
  const map = lightMap(['#3fcad8', '#78f5ef', '#edfff5', '#ffac58', site.accent, '#fff2c7'])
  const rand = random(391)
  const seeds = Array.from({ length: count }, () => ({
    lag: rand(),
    wave: rand() * PI * 2,
    power: rand(),
  }))
  let current = 0,
    goal = 0,
    frame = 0,
    last = 0,
    dx = 0,
    dy = 0,
    tx = 0,
    ty = 0
  function paint() {
    if (!ctx) return
    const reveal = smooth((current - 0.23) / 0.65)
    root.style.setProperty('--light', String(reveal))
    if (!reveal) return
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const pixel = min(devicePixelRatio, 2, 2400 / max(w, h))
    if (canvas.width !== Math.round(w * pixel) || canvas.height !== Math.round(h * pixel)) {
      canvas.width = Math.round(w * pixel)
      canvas.height = Math.round(h * pixel)
    }
    ctx.setTransform(pixel, 0, 0, pixel, 0, 0)
    ctx.clearRect(0, 0, w, h)
    const wide = w >= 560 && h <= 550
    const stacked = w <= 840 && !wide
    const span = stacked ? 0.048 : wide ? 0.29 : w <= 1050 ? 0.26 : 0.24
    const radius = stacked
      ? min(w * 0.374, h * 0.18)
      : wide
        ? min(w * 0.15, h * 0.27)
        : min(w * 0.182, h * 0.29)
    const p = max(1, current),
      chapter = Math.floor(p),
      fraction = p - chapter
    const bank = chapter % 2 ? -1 : 1
    const from = shape(chapter),
      to = fraction > 0.1 && chapter < 6 ? shape(chapter + 1) : from
    const phase = smooth((fraction - 0.11) / 0.78)
    const change = sin(phase * PI)
    const center = w * (0.5 + span * bank * cos(phase * PI))
    const crossing = stacked ? span + 0.34 * change ** 2 : span
    const level = h * (stacked ? 0.22 + portraitDrift(p) : 0.415 + 0.085 * change)
    const turn = 0.36 + 0.22 * sin(p * 2.5) + 0.22 * max(0, 1 - abs(p - 2)) + dx
    const tilt = 0.13 + 0.4 * cos(p * 2) + dy
    const ca = cos(turn),
      sa = sin(turn),
      ct = cos(tilt),
      st = sin(tilt)
    const size = max(4.4, (radius / rows) * 1.68) * (1 - 0.27 * change)
    const water = h * (stacked ? 0.88 : 0.755)
    // A broad cool shade behind the highlights allows the harbour to show through.
    const haze = ctx.createRadialGradient(center, level, 0, center, level, radius * 1.62)
    haze.addColorStop(0, '#002441b5')
    haze.addColorStop(0.53, '#002c4b7a')
    haze.addColorStop(1, '#001e3600')
    ctx.fillStyle = haze
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < count; i++) {
      const { lag, wave, power } = seeds[i]
      // Each point travels on its own tide. The same position on a reverse
      // scroll reconstructs the same ribbons, even after jumping a chapter.
      const t = from === to ? 0 : smooth((fraction - 0.1 - 0.29 * lag) / 0.51)
      const flow = 1 - (1 - sin(PI * t)) ** 4
      const k = i * 3
      const x = from[k] + (to[k] - from[k]) * t
      const y = from[k + 1] + (to[k + 1] - from[k + 1]) * t
      const z = from[k + 2] + (to[k + 2] - from[k + 2]) * t
      const side = x * ca + z * sa,
        back = z * ca - x * sa
      const up = y * ct - back * st,
        depth = back * ct + y * st
      const scale = radius / (1 - 0.16 * depth)
      const curl = sin(PI * 2 * t + wave * 0.065 + (i % 3) * 2.09)
      const px =
        w * (0.5 + bank * crossing * (1 - 2 * t)) +
        scale * (side * (1 - 0.96 * flow) + flow * 0.045 * sin(wave))
      const py =
        level +
        scale * (up * (1 - 0.93 * flow) + flow * (0.34 * curl + 0.035 * cos(wave))) +
        (1 - reveal) * (water - level + 0.3 * radius * sin(wave))
      const band = min(
        5,
        max(0, Math.floor(2.55 - depth * 0.4 - up * 2.55 - side + 0.75 * sin(wave) + 0.115 * p)),
      )
      const flare = power > 0.994 && depth > -0.18
      const d = size * (0.77 + 0.31 * depth + 0.44 * power) * (flare ? 2.5 : 1)
      ctx.globalAlpha = min(1, 0.54 + 0.29 * depth + 0.31 * power)
      ctx.drawImage(map, band * 64, flare ? 64 : 0, 64, 64, px - d / 2, py - d / 2, d, d)
      if (i % (stacked ? 12 : 7) === 0) {
        const line = water + (1 - up) * h * (stacked ? 0.052 : 0.101)
        const ripple = sin(line * 0.53 + p * 9)
        ctx.globalAlpha = (0.14 + power * 0.34) * reveal
        ctx.drawImage(
          map,
          band * 64,
          0,
          64,
          64,
          px + (11 + power * 10) * ripple - d * 1.3,
          line,
          d * 2.6,
          1.3 + power * 2,
        )
      }
    }
    ctx.globalAlpha = 1
  }
  function tick(now: number) {
    frame = 0
    const follow = 1 - Math.exp(-min(80, max(1, now - last)) / 57)
    last = now
    current += (goal - current) * follow
    dx += (tx - dx) * follow
    dy += (ty - dy) * follow
    if (abs(goal - current) + abs(tx - dx) + abs(ty - dy) > 0.0006) frame = requestAnimationFrame(tick)
    else {
      current = goal
      dx = tx
      dy = ty
    }
    paint()
  }
  function schedule() {
    if (!frame) {
      last = performance.now() - 8
      frame = requestAnimationFrame(tick)
    }
  }
  function pointer(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || goal < 0.23 || canvas.getBoundingClientRect().bottom <= 0) return
    tx = (e.clientX / innerWidth - 0.5) * 0.32
    ty = (e.clientY / innerHeight - 0.5) * 0.22
    schedule()
  }
  if (motion && site.cursor) window.addEventListener('pointermove', pointer)
  return {
    render(p) {
      // Only jump when the actual scroll target skips a large distance.
      // Accumulated easing lag during a fast continuous scroll must not snap.
      const jump = abs(p - goal) > 0.6
      goal = p
      if (!motion || jump || p === current || p < 0.23) {
        current = goal
        paint()
      } else schedule()
    },
    dispose() {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', pointer)
    },
  }
}
