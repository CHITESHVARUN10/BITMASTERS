import { random } from './shared'
const TAU = Math.PI * 2
const clamp = (v: number) => Math.min(1, Math.max(0, v))
function smooth(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
function layer(w: number, h: number) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  return el.getContext('2d')!
}
const rand = random(74838)
const lattice = Float32Array.from({ length: 65536 }, rand)
function noise(x: number, y: number) {
  const a = Math.floor(x),
    b = Math.floor(y)
  let u = x - a,
    v = y - b
  u *= u * (3 - 2 * u)
  v *= v * (3 - 2 * v)
  const n = a + b * 256
  return (
    (lattice[n & 65535] * (1 - u) + lattice[(n + 1) & 65535] * u) * (1 - v) +
    (lattice[(n + 256) & 65535] * (1 - u) + lattice[(n + 257) & 65535] * u) * v
  )
}
function rough(x: number, y: number, oct = 6) {
  let sum = 0,
    amp = 0.5
  for (let i = 0; i < oct; i++) {
    sum += noise(x, y) * amp
    const a = x
    x = x * 1.61 + y * 1.23
    y = y * 1.61 - a * 1.23
    amp *= 0.51
  }
  return sum
}
// Each ridge is a small height field. Project samples from back to front and
// use the slope facing the eclipse for light on the rock.
function ridge(index: number) {
  const c = layer(2100, 540),
    seed = 40 + index * 33
  const colors = [
    [152, 83, 67],
    [103, 57, 57],
    [50, 32, 41],
    [20, 18, 30],
    [9, 9, 17],
  ][index]
  const img = c.createImageData(2100, 540)
  const h = new Float32Array(2100)
  for (let z = 0; z < 74; z++) {
    for (let i = 0; i < h.length; i++) {
      const x = i / 2100 - 0.5
      const mass = Math.pow(Math.abs(x) * 2, 0.86)
      const n = rough(i * 0.004, seed + z * 0.027, 7)
      const cap = (0.05 + mass * 0.88) * (0.12 + n * 1.52) * (0.72 + index * 0.052)
      const valley = (0.22 + Math.sin(i * 0.005 + index) * 0.08) * smooth(0.04, 0.32, Math.abs(x))
      const y = 480 - 370 * (cap + valley) * (1 - z / 110) + z * 1.3
      const slope = (h[i] - y) * 0.32 + (i ? h[i - 1] - y : 0) * Math.sign(x)
      const lit = Math.max(0, Math.min(1, slope * 0.3))
      const amount = (1 - z / 80) * (0.3 + 0.7 * lit)
      const strength = (1 - index / 5) * Math.exp(-Math.abs(x) * 2)
      for (let j = Math.max(0, Math.floor(y)); j < Math.min(540, z === 0 ? 540 : h[i] + 2); j++) {
        const k = (j * 2100 + i) * 4
        const detail = (noise(i / 2, j / 3) - 0.5) * 0.115
        for (let p = 0; p < 3; p++)
          img.data[k + p] =
            colors[p] * (0.69 + 0.38 * amount + detail) +
            (lit * amount + detail) * strength * [120, 74, 37][p]
        img.data[k + 3] = 255
      }
      h[i] = y
    }
  }
  c.putImageData(img, 0, 0)
  return c.canvas
}
function cloud() {
  const c = layer(840, 460),
    data = c.createImageData(840, 460)
  for (let y = 0; y < 460; y++)
    for (let x = 0; x < 840; x++) {
      const f = rough(x / 129, y / 36, 7)
      const i = (y * 840 + x) * 4
      data.data[i] = 249
      data.data[i + 1] = 174
      data.data[i + 2] = 134
      data.data[i + 3] = Math.max(0, f - 0.38) * 155 * smooth(0, 110, y) * smooth(460, 350, y)
    }
  c.putImageData(data, 0, 0)
  return c.canvas
}
function radial(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  stops: [number, string][],
) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  for (const [p, col] of stops) g.addColorStop(p, col)
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
export function makeFilm(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d', { alpha: false })!,
    rng = random(28)
  const mist = cloud(),
    layers = [0, 1, 2, 3, 4].map(ridge)
  const stars = Array.from({ length: 1180 }, () => [rng(), rng(), rng(), rng()])
  const grain = layer(240, 240)
  const im = grain.createImageData(240, 240)
  for (let i = 0; i < im.data.length; i += 4) {
    im.data[i] = im.data[i + 1] = im.data[i + 2] = rng() * 255
    im.data[i + 3] = 19
  }
  grain.putImageData(im, 0, 0)
  const texture = c.createPattern(grain.canvas, 'repeat')!
  const reflection = layer(1, 1)
  function valley(
    w: number,
    h: number,
    x: number,
    y: number,
    r: number,
    fly: number,
    dawn: number,
    time: number,
  ) {
    const horizon = h * 0.628
    const sky = c.createLinearGradient(0, 0, 0, horizon)
    sky.addColorStop(0, '#080c1c')
    sky.addColorStop(0.34, dawn ? '#2f4c7b' : '#242338')
    sky.addColorStop(0.65, dawn ? '#a294ad' : '#b06554')
    sky.addColorStop(0.87, '#ffb56d')
    sky.addColorStop(1, '#ffd796')
    c.fillStyle = sky
    c.fillRect(0, 0, w, h)
    c.save()
    c.globalCompositeOperation = 'screen'
    c.drawImage(mist, -w * 0.19 + Math.sin(time * 0.02) * w * 0.04, -h * 0.15, w * 1.48, h * 0.82)
    c.restore()
    for (const [a, b, s] of stars) {
      c.fillStyle = 'rgba(255,235,217,' + s * Math.max(0, 0.8 - b * 1.6) + ')'
      c.fillRect(a * w, b * h, 1 + s, 1 + s)
    }
    radial(c, x, y, r * 3.15, [
      [0, '#fff6d9'],
      [0.28, '#ffcb76ce'],
      [0.42, '#ff965393'],
      [0.7, '#ff693025'],
      [1, '#f96b3600'],
    ])
    radial(c, x, y, r * 1.26, [
      [0, '#fff7c7'],
      [0.79, '#ffd97b'],
      [0.83, '#ffca66ab'],
      [1, '#ff893500'],
    ])
    c.save()
    c.beginPath()
    c.arc(x, y, r, 0, TAU)
    c.clip()
    const disk = c.createLinearGradient(x, y - r, x, y + r)
    disk.addColorStop(0, dawn ? '#fffbd9' : '#090a1b')
    disk.addColorStop(0.62, dawn ? '#ffd694' : '#241929')
    disk.addColorStop(1, dawn ? '#ff9f68' : '#9e4f39')
    c.fillStyle = disk
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
    c.globalAlpha = 0.22
    c.drawImage(mist, x - 1.8 * r, y - 1.1 * r, r * 2.9, r * 2.2)
    c.restore()
    c.save()
    c.shadowColor = '#ffb137'
    c.shadowBlur = 16
    c.strokeStyle = '#fff6b4'
    c.lineWidth = Math.max(1, r * 0.014)
    c.beginPath()
    c.arc(x, y, r, 0, TAU)
    c.stroke()
    c.restore()
    const fx = x + r * 0.76,
      fy = y - r * 0.65
    radial(c, fx, fy, r * 0.38, [
      [0, '#fffef4'],
      [0.1, '#fff4a8'],
      [0.33, '#ffba4290'],
      [1, '#ff8c2600'],
    ])
    c.save()
    c.translate(fx, fy)
    c.scale(1, 0.012)
    radial(c, 0, 0, r * 1.76, [
      [0, '#fffde1'],
      [0.17, '#ffd39d86'],
      [1, '#ffd68500'],
    ])
    c.restore()
    c.globalAlpha = 0.66
    c.drawImage(mist, -w * 0.36 + Math.cos(time * 0.035) * w * 0.06, h * 0.28, w * 1.8, h * 0.29)
    c.globalAlpha = 1
    // The camera passes each ridge at a different depth. The lake mirrors the actual skyline.
    for (let i = 0; i < 5; i++) {
      const depth = 1 / (1 - fly * (0.12 + i * 0.15))
      const width = Math.max(w * 1.55, h * 1.55) * depth
      const height = h * (0.36 + i * 0.021) * depth
      const base = horizon + h * (i - 3) * 0.016 * depth
      c.drawImage(layers[i], x - width * (0.5 + 0.014 * (i - 2)), base - height * 0.89, width, height)
    }
    const line = Math.floor(horizon)
    if (reflection.canvas.width !== w || reflection.canvas.height !== line) {
      reflection.canvas.width = w
      reflection.canvas.height = line
    }
    reflection.drawImage(canvas, 0, 0)
    c.fillStyle = '#151323'
    c.fillRect(0, line, w, h - line)
    for (let j = line; j < h; j += 2) {
      const k = (j - line) / (h - line)
      const dx = (noise(j * 0.135, time * 0.8) - 0.5) * (5 + 58 * k)
      const src = Math.max(0, line - 3 - (j - line) * 0.87 - 4 * Math.sin(j * 2 + time))
      c.drawImage(reflection.canvas, 0, src, w, 2, dx, j, w, 2)
      c.fillStyle = 'rgba(5,8,19,' + (0.16 + k * 0.63) + ')'
      c.fillRect(0, j, w, 2)
    }
    c.save()
    c.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 530; i++) {
      const [a, b, s] = stars[i]
      const glow = Math.max(0, 1 - b * 1.3) * s
      c.fillStyle = 'rgba(233,128,55,' + glow * (0.32 + 0.23 * Math.sin(i + time * 2)) + ')'
      c.fillRect(
        x + (a - 0.5) * (r * 0.66 + b * w * 0.26) + Math.sin(time + i) * 7,
        line + b * (h - line),
        s * 26 + 1,
        1 + s,
      )
    }
    c.restore()
    for (let i = 0; i < 2; i++) {
      c.fillStyle = i ? '#080912' : '#100f1a'
      c.beginPath()
      c.moveTo(0, h)
      for (let j = 0; j <= w; j += 2) {
        const f = rough((j / w) * 7, 14 + i * 32, 6)
        c.lineTo(
          j,
          h *
            (0.73 +
              i * 0.19 +
              0.125 * f +
              0.11 * Math.sin((j / w) * 4.8 - 1.9) -
              fly * 0.02 +
              fly * 0.25),
        )
      }
      c.lineTo(w, h)
      c.fill()
    }
  }
  return (progress: number, time: number) => {
    const w = canvas.width,
      h = canvas.height,
      small = w / h < 0.93
    const go = smooth(0, 0.24, progress),
      back = smooth(0.79, 0.98, progress)
    const tunnel = smooth(0.09, 0.21, progress) * (1 - smooth(0.83, 0.95, progress))
    const x =
      w *
      (small
        ? 0.5
        : 0.705 -
          0.39 * smooth(0.035, 0.18, progress) +
          0.185 * smooth(0.2, 0.38, progress) +
          0.18 * back)
    const y = h * (small ? 0.295 : 0.348) + h * 0.118 * go - h * 0.14 * back
    const r =
      Math.min(h * 0.164, w * 0.246) *
      (1 + 0.36 * go + 5.2 * smooth(0.11, 0.24, progress)) *
      (1 - 0.885 * back)
    if (tunnel < 1) valley(w, h, x, y, r, go * (1 - back), back > 0.03 ? 1 : 0, time)
    if (tunnel > 0) {
      c.save()
      c.globalAlpha = tunnel
      c.fillStyle = '#060814'
      c.fillRect(0, 0, w, h)
      const cx = w * ((small ? 0.5 : 0.285) + 0.065 * Math.sin((progress - 0.49) * 21)),
        cy = h * ((small ? 0.3 : 0.46) + 0.06 * Math.sin(progress * 15))
      radial(c, cx, cy, Math.max(w, h) * 0.7, [
        [0, '#bc828875'],
        [0.3, '#38386971'],
        [1, '#100d2400'],
      ])
      c.globalCompositeOperation = 'lighter'
      const z = progress * 9.8 + time * 0.008
      for (const [a, b, s, d] of stars) {
        const dist = (b + 10 - (z % 1)) % 1,
          theta = a * TAU + progress * 3 + time * 0.012
        const radius = ((0.02 + s * 0.58) * h) / (dist + 0.06)
        const vx = radius * Math.cos(theta),
          vy = radius * Math.sin(theta)
        c.strokeStyle = d > 0.44 ? '#a8c5fc' : '#ffb376'
        c.globalAlpha = tunnel * (1 - dist) * (0.32 + 0.6 * d)
        c.lineWidth = 0.5 + d * 2
        c.beginPath()
        c.moveTo(cx + vx, cy + vy)
        c.lineTo(cx + vx * (1.007 + go * 0.025), cy + vy * (1.007 + go * 0.025))
        c.stroke()
      }
      for (let i = 0; i < 34; i++) {
        const d = (i / 34 + 10 - (z % 1)) % 1
        const rad = (0.055 * h) / (d + 0.015)
        c.save()
        c.translate(cx, cy)
        c.rotate(d * 0.8 + progress * 2)
        c.globalAlpha = tunnel * 0.4 * (1 - d)
        c.strokeStyle = i % 4 ? '#6580ca' : '#ffae63'
        c.beginPath()
        c.ellipse(0, 0, rad * 1.5, rad, 0, 0.2, 5.95)
        c.stroke()
        c.restore()
      }
      c.restore()
    }
    const shade = c.createLinearGradient(0, 0, small ? 0 : w, small ? h : 0)
    shade.addColorStop(
      0,
      small
        ? '#08071428'
        : 'rgba(6,9,19,' +
            (0.68 - 0.55 * smooth(0.07, 0.16, progress) + 0.55 * smooth(0.83, 0.91, progress)) +
            ')',
    )
    shade.addColorStop(0.53, small ? '#09081641' : '#08091400')
    shade.addColorStop(1, small ? '#060712df' : '#07091438')
    c.fillStyle = shade
    c.fillRect(0, 0, w, h)
    const fade = c.createLinearGradient(0, h * 0.56, 0, h)
    fade.addColorStop(0, '#06071100')
    fade.addColorStop(1, '#040510dc')
    c.fillStyle = fade
    c.fillRect(0, 0, w, h)
    c.fillStyle = texture
    c.fillRect(0, 0, w, h)
  }
}
