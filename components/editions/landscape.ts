import { random } from './shared'
type Point = [number, number]
const round = Math.round
const { sin, cos, abs, floor } = Math

// Paint in whole pixels, keeping the tree and pagoda on separate shores.
export function landscape(canvas: HTMLCanvasElement, night: boolean) {
  const ctx = canvas.getContext('2d')!
  const aspect = canvas.clientWidth / canvas.clientHeight
  const narrow = aspect < 1.06
  const h = (canvas.height = narrow ? 390 : 270),
    w = (canvas.width = Math.max(1, round(h * aspect)))
  const lake = round(h * 0.656),
    sunset = round(w * (narrow ? 0.315 : 0.52))
  const rand = random(5838)
  const color = (day: string, dark: string) => (night ? dark : day)
  function layer() {
    const el = document.createElement('canvas')
    el.width = w
    el.height = h
    return el.getContext('2d')!
  }
  const hills = layer(),
    bank = layer()
  let c = hills
  function box(x: number, y: number, width: number, height: number, col: string) {
    c.fillStyle = col
    c.fillRect(round(x), round(y), Math.max(1, round(width)), Math.max(1, round(height)))
  }
  function blob(x: number, y: number, rx: number, ry: number, col: string) {
    for (let i = -round(ry); i <= round(ry); i++) {
      const a = round(rx * Math.sqrt(Math.max(0, 1 - (i / ry) ** 2)))
      box(x - a, y + i, a * 2 + 1, 1, col)
    }
  }
  const sky = night
    ? ['#131838', '#202354', '#2e2969', '#42377f', '#664b92', '#a45b97', '#e98591']
    : ['#78c7d9', '#92d8df', '#a8e3e0', '#bde9dc', '#e6f1d1', '#fff1c0', '#ffd99f']
  for (let i = 0; i < sky.length; i++)
    box(0, h * [0, 0.08, 0.155, 0.235, 0.32, 0.41, 0.5][i], w, h, sky[i])
  const sy = lake - (narrow ? 78 : 83)
  if (night) {
    // Keep the terrain seed identical in both lighting conditions.
    const star = random(2071)
    for (let i = 0; i < w * 0.62; i++)
      box(star() * w, star() * sy, 1, 1, star() > 0.3 ? '#ffdd9a' : '#fff8ea')
  }
  blob(sunset, sy, 31, 31, color('#fffacc77', '#fee8d31f'))
  if (night) {
    for (let y = -25; y <= 25; y++)
      for (let x = -25; x <= 25; x++) {
        if (x * x + y * y <= 625 && (x - 11) ** 2 + (y + 6) ** 2 > 441)
          box(sunset + x, sy + y, 1, 1, '#fff8d9')
      }
  } else blob(sunset, sy, 25, 25, '#fffde8')
  // Cut flat cloud bases under overlapping banks of warm light.
  function cloud(x: number, y: number, size: number) {
    const shade = color('#ffdbb0', '#604585'),
      light = color('#fff9da', '#89609c')
    for (let j = 0; j < 2; j++) {
      for (let i = -size; i <= size; i++) {
        const peak = (1 - abs(i / size)) ** 0.68
        const v = (9 + size * 0.15 + sin(i * 0.22) * 3 + sin(i * 0.5)) * peak
        box(x + i, y - v + j * 3, 1, v - j * 4, j ? shade : light)
      }
    }
    for (let i = 0; i < 7; i++)
      box(x + rand() * size * 2 - size * 1.2, y + rand() * 5, rand() * size * 0.6, 1, light)
  }
  cloud(w * 0.06, lake - 70, 60)
  cloud(w * 0.37, lake - 56, 37)
  cloud(w * 0.86, lake - 89, 80)
  cloud(w * 0.63, lake - 66, 33)
  // Snow faces break into small facets along the mountain ridges.
  const mountain = round(w * (narrow ? 0.135 : 0.34))
  for (let x = 0; x < w; x++) {
    const n = sin(x * 0.057) * 10 + sin(x * 0.112) * 3 + sin(x * 0.28) * 2 + rand() * 1.6
    const y = lake - 44 - n
    box(x, y, 1, lake - y, color('#94bec1', '#614981'))
    const dx = x - mountain
    const top = lake - 75 + abs(dx) * 0.58 + sin(x * 0.13) * 1.6 + rand() * 1.6
    if (top >= lake) continue
    box(x, top, 1, lake - top, color('#739fae', '#464279'))
    for (let j = 0; j < lake - top; j++) {
      const light = sin(dx - j * 0.41 + sin(j * 0.1)) * 0.6 + sin(dx * 0.34 - j * 0.11) + dx / 18 > 0
      const snow = j + abs(dx) * 0.52 + sin(dx * 0.6) * 4 + sin(dx * 0.2) * 4 + rand() * 3 < 21
      if (snow || light)
        box(
          x,
          top + j,
          1,
          1,
          snow
            ? light
              ? color('#fff7db', '#e7d0ea')
              : color('#cedfda', '#9482c0')
            : color('#98b9ba', '#63578f'),
        )
    }
  }
  const greens = night ? ['#343366', '#242650', '#181b39'] : ['#54939a', '#327882', '#1f515e']
  function pine(x: number, y: number, s: number, col: string) {
    box(x, y - s, 1, s, col)
    for (let i = 2; i < s; i += 2) {
      const r = round(i * 0.24 * rand() + i * 0.06)
      box(x - r, y - s + i, r * 2 + 1, 2, col)
    }
  }
  for (let depth = 0; depth < 3; depth++) {
    for (let x = 0; x < w; x++) {
      const slope = abs(x / w - 0.48) * 1.85
      const y =
        lake -
        (19 - depth * 8) -
        slope * (20 - depth * 4) -
        (sin(x * 0.038 + depth * 2) * 7 + sin(x * 0.083 + depth) * 3) * (1 - depth * 0.22)
      box(x, y, 1, lake - y, greens[depth])
      if (rand() > 0.38) pine(x, y + 2, 3 + rand() * (3 + depth * 4) * slope, greens[depth])
    }
  }
  const building = round(w * (narrow ? 0.16 : 0.135)),
    tile = color('#382f46', '#201735'),
    red = color('#b44937', '#902e49')
  for (let i = -47; i < 44; i++) {
    const y = lake - 3 - (1 - abs(i / 48)) * 7 + sin(i * 0.5)
    box(building + i, y, 1, lake - y, greens[2])
    if (abs(i) > 17 && rand() < 0.25) pine(building + i, y + 3, 11 + rand() * 18, tile)
  }
  const base = lake - 9
  box(building - 12, base - 1, 25, 2, tile)
  for (let j = 0; j < 3; j++) {
    const r = 12 - j * 2,
      y = base - j * 10
    box(building - r + 2, y - 8, 2 * r - 3, 8, red)
    for (let i = -r + 4; i < r - 2; i += 4) box(building + i, y - 6, 2, 5, '#ffcf76')
    box(building - r + 1, y - 8, 2 * r, 3, tile)
    for (let i = -r - 4; i <= r + 4; i++) {
      const raise = (abs(i) / (r + 4)) ** 5 * 3,
        peak = (1 - abs(i) / (r + 4)) ** 3 * (j === 2 ? 11 : 7)
      box(building + i, y - 10 - peak - raise, 1, 3 + peak, tile)
      box(building + i, y - 11 - peak - raise, 1, 1, color('#e36c44', '#ee7856'))
    }
  }
  box(building, base - 50, 1, 11, tile)
  box(building - 1, base - 46, 3, 2, tile)

  // Foreground cliff and flowering tree. Branches taper along hand-drawn paths.
  c = bank
  const rootX = round(w * (narrow ? 0.89 : 0.825)),
    rootY = round(h * 0.766)
  const scale = Math.min(1, w / 232)
  const rock = night
    ? ['#13142e', '#222144', '#393562', '#594776']
    : ['#25253e', '#3e3e56', '#655664', '#a17b68']
  const moss = night
    ? ['#153144', '#185255', '#287362', '#7aaf6a']
    : ['#184c49', '#498049', '#92b649', '#d9df6b']
  function crag(x: number, y: number, r: number) {
    for (let i = -r; i < r; i++) {
      const edge = abs(i / r)
      const top = y + edge ** 4 * r * 0.54 + sin(i * 0.28) + rand() * 2
      box(x + i, top, 1, h - top, rock[i < 0 ? 2 : 1])
      box(x + i, top, 1, rand() * 3 + 5, rock[3])
      box(x + i, top + 9 + rand() * 7, 1, h - top, rock[0])
      box(x + i, top, 1, 5 + rand() * 8, moss[0])
      box(x + i, top - 1, 1, 5 + rand() * 4, moss[1])
      box(x + i, top - 2, 1, 3 + rand() * 2, moss[2])
      if (rand() < 0.6) box(x + i, top - 3, 1, rand() * 3, moss[3])
    }
  }
  crag(rootX + 24, rootY, 75)
  crag(rootX - 39, rootY + 11, 31)
  crag(rootX - 69, rootY + 26, 27)
  for (let i = rootX + 30; i < w + 40; i += 32) crag(i, rootY - 1 + sin(i) * 5, 30)
  for (let i = -10; i < w * 0.31; i += 21) crag(i, h * 0.83 + i * 0.19 + sin(i) * 4, 28)
  const bark = night
    ? ['#14152c', '#321d3f', '#583055', '#985269']
    : ['#291e34', '#4c2937', '#814339', '#c3734b']
  function limb(points: Point[], r: number) {
    for (let k = 1; k < points.length; k++) {
      const [x, y] = points[k - 1],
        [a, b] = points[k]
      const steps = Math.ceil(Math.hypot(a - x, b - y))
      for (let j = 0; j <= steps; j++) {
        const t = j / steps,
          rad = Math.max(0.6, r * scale * (1 - ((k - 1 + t) / (points.length - 1)) * 0.95))
        const px = rootX + (x + (a - x) * t + sin(j * 0.4) * 0.6) * scale,
          py = rootY + (y + (b - y) * t) * scale
        blob(px, py, rad, rad, bark[0])
        if (rad > 1.6) blob(px - rad * 0.17, py - rad * 0.24, rad * 0.68, rad * 0.67, bark[1])
        if (rad > 2)
          box(px - rad * 0.68, py - rad * 0.52, rad * 0.36, rad * 0.32, bark[rand() > 0.86 ? 3 : 2])
      }
    }
  }
  limb(
    [
      [0, -1],
      [-19, -21],
      [-14, -32],
      [6, -46],
      [10, -62],
      [-5, -75],
      [-34, -81],
      [-44, -95],
      [-36, -118],
      [-53, -131],
      [-56, -147],
    ],
    11,
  )
  limb(
    [
      [-10, -11],
      [13, -4],
      [29, 1],
      [45, 1],
    ],
    7,
  )
  limb(
    [
      [-10, -9],
      [-24, -4],
      [-38, -6],
      [-49, 5],
    ],
    5,
  )
  limb(
    [
      [7, -55],
      [31, -69],
      [40, -86],
      [57, -91],
      [68, -106],
    ],
    6,
  )
  limb(
    [
      [-37, -85],
      [-57, -80],
      [-82, -85],
      [-94, -100],
      [-107, -101],
    ],
    5,
  )
  limb(
    [
      [-82, -86],
      [-101, -83],
      [-123, -92],
    ],
    3,
  )
  limb(
    [
      [-40, -106],
      [-22, -122],
      [3, -126],
      [20, -146],
    ],
    5,
  )
  limb(
    [
      [-39, -99],
      [-70, -114],
      [-78, -136],
    ],
    4,
  )
  limb(
    [
      [-13, -32],
      [-40, -35],
      [-49, -48],
      [-67, -55],
    ],
    4,
  )
  limb(
    [
      [0, -70],
      [12, -84],
      [8, -95],
    ],
    3,
  )
  const blooms = night
    ? ['#4d2356', '#82356d', '#ae477d', '#ec7397', '#ffb5b4']
    : ['#8c3151', '#ca4660', '#f36c7f', '#ff9b99', '#ffd2bf']
  function crown(a: number, b: number, r: number) {
    const x = rootX + a * scale,
      y = rootY + b * scale
    r *= scale
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < r * 1.55; i++) {
        const dx = (rand() * 2 - 1) * r,
          dy = -Math.sqrt(1 - (dx / r) ** 2) * r * 0.37
        const px = x + dx,
          py = y + dy * 0.75 - j * 3 * scale + rand() * 6 * scale
        const s = (rand() * 0.14 + 0.08) * r
        blob(px, py, s, s * 0.77, blooms[j])
        for (let q = 0; q < 7; q++) {
          box(
            px + rand() * s * 3 - s * 1.5,
            py + rand() * s * 2 - s,
            1 + rand() * 2,
            1 + rand(),
            blooms[rand() > 0.64 ? j + 1 : j],
          )
        }
      }
    }
  }
  crown(-60, -52, 24)
  crown(-108, -92, 25)
  crown(-78, -102, 24)
  crown(55, -97, 31)
  crown(17, -90, 19)
  crown(-69, -128, 31)
  crown(2, -133, 38)
  crown(-31, -149, 41)
  crown(-48, -116, 24)
  for (let i = 0; i < w * 1.5; i++) {
    const x = rand() * w
    if (x > w * 0.28 && x < rootX - 81) continue
    const y = x < w * 0.28 ? h * 0.834 + x * 0.19 : rootY + 12 + Math.max(0, rootX - x - 42) * 0.54
    const height = rand() * 13
    box(x, y - height, 1, height + 4, moss[floor(rand() * 4)])
    if (rand() < 0.25) blob(x, y - height, 1, 1, rand() < 0.6 ? '#fff4b1' : blooms[3])
  }
  c = ctx
  const petals = Array.from({ length: 53 }, () => [rand(), rand(), rand()])
  return (time: number) => {
    c.drawImage(hills.canvas, 0, 0)
    for (let y = lake; y < h; y++) {
      const z = y - lake
      const shift = round((sin(z * 1.46 + time * 1.7) + cos(z * 0.77 + time * 0.9)) * (1 + z * 0.04))
      c.drawImage(hills.canvas, 0, lake - 1 - floor(z * 0.78), w, 1, shift, y, w, 1)
    }
    box(0, lake, w, h - lake, color('#398fb975', '#30216f94'))
    for (let i = 0; i < 98; i++) {
      const y = lake + 2 + (i % 70),
        x = (i * 151.67 + sin(time + i) * 4) % w
      box(x, y, (i % 10) + 2, 1, color('#fffcce9c', '#9692df9c'))
    }
    for (let i = 0; i < 37; i++) {
      const dx = sin(i * 23 + time) * i * 0.66
      box(sunset + dx, lake + i * 2, 2 + (i % 7), 1, color('#fff6ae', '#d9e0ff'))
    }
    for (let i = 0; i < 4; i++) {
      const x = ((time * (4 + i * 0.16) + w * 0.414 + i * 9) % (w + 15)) - 5,
        y = sy + i * 3 + sin(i + time) * 2
      box(x, y, 1, 1, tile)
      for (const d of [-1, 1]) box(x + d * 2, y + round(sin(time * 4 + i)), 2, 1, tile)
    }
    c.drawImage(bank.canvas, 0, 0)
    for (const [a, b, f] of petals) {
      const t = (b + time * (0.035 + 0.03 * f)) % 1
      const x = rootX + (a * 166 - 118 - t * 87 + cos(t * 10 + a * 10) * 10) * scale,
        y = rootY + (-137 + t * 192) * scale
      if (night && t > 0.54) box(x, y, 2, 2, sin(time * 2 + a * 74) > 0.1 ? '#fff998' : '#fed46655')
      else box(x, y, 1 + f, 1 + cos(t * 25) * 0.7, blooms[3 + round(f)])
    }
  }
}
