import { random } from './shared'

// A continuous overhead stretch of water below the lake. Cache one repeating
// pair of bends. The current, koi and petals are drawn over it independently.
export function river(ctx: CanvasRenderingContext2D, night: boolean) {
  const { width: w, height: h } = ctx.canvas
  const { sin, cos, round } = Math
  const rand = random(2718)
  const strip = document.createElement('canvas')
  strip.width = w
  strip.height = h * 2
  const banks = strip.getContext('2d')!
  let c = banks
  const water = night
    ? ['#161e42', '#212d60', '#2a4271', '#377097', '#70b4c0']
    : ['#153a50', '#205369', '#206880', '#338da0', '#9ce1ce']
  const grass = night
    ? ['#181930', '#17354a', '#175358', '#24726a', '#638e70']
    : ['#27243b', '#174847', '#30735b', '#679746', '#9dbd45']
  const flower = night ? ['#6b3462', '#c55787', '#ff9ba0'] : ['#b44262', '#ec7781', '#ffc4b9']
  function rect(x: number, y: number, a: number, b: number, color: string) {
    c.fillStyle = color
    c.fillRect(round(x), round(y), round(a), round(b))
  }
  function oval(x: number, y: number, r: number, s: number, color: string) {
    for (let k = -s; k <= s; k++) {
      const dx = round(r * Math.sqrt(1 - (k / s) ** 2))
      rect(x - dx, y + k, dx * 2 + 1, 1, color)
    }
  }
  const mid = (y: number) => w * (0.5 + (w > h ? 0.215 : 0.105) * sin((Math.PI * y) / h))
  const width = (y: number) => w * (0.234 + 0.034 * cos((Math.PI * y * 3) / h))
  for (let y = 0; y < h * 2; y++) {
    const x = mid(y),
      r = width(y)
    rect(0, y, w, 1, grass[1])
    for (let j = 0; j < 5; j++) {
      const size = r + 19 - j * 7
      const a = x - size + sin(y * 0.11) * 4 + sin(y * 0.28) * 2 + rand() * 3,
        b = x + size + sin(y * 0.08) * 5 + rand() * 3
      rect(a, y, b - a, 1, j === 0 ? grass[0] : water[j - 1])
    }
    for (let i = 0; i < 3; i++)
      rect(x + (rand() * 2 - 1) * r * 0.91, y, 1 + rand() * 8, 1, night ? '#badfff19' : '#bfffe121')
  }
  // Terraced, flowering banks, with little lily pads along the inside edge.
  for (let y = 0; y < h * 2; y += 3) {
    for (const side of [-1, 1]) {
      const x = mid(y) + side * width(y)
      for (let j = 0; j < 6; j++) {
        const a = x + side * (17 + rand() * w * 0.53)
        const r = round(5 + rand() * 16)
        oval(a, y, r, 9, grass[1])
        oval(a, y - 3, r - 2, 8, grass[2])
        oval(a, y - 6, r - 4, 5, grass[3])
        for (let n = 0; n < 7; n++) rect(a + rand() * r - r / 2, y - rand() * 9, 2, 2, grass[4])
      }
      if (rand() < 0.17) {
        const a = x + side * (21 + rand() * 24)
        for (let k = 0; k < 14; k++) {
          const px = a + rand() * 34 - 17,
            py = y + rand() * 17
          oval(px, py, 8, 6, flower[0])
          oval(px, py - 3, 7, 5, flower[1])
          for (let z = 0; z < 8; z++) rect(px + rand() * 12 - 6, py - rand() * 6 - 1, 2, 1, flower[2])
        }
      } else if (rand() < 0.21) {
        const a = x - side * (rand() * 19 + 10)
        oval(a, y + 2, 7, 5, water[0])
        oval(a, y, 7, 5, grass[2])
        oval(a - 1, y - 1, 6, 4, grass[4])
        rect(a, y, 7, 1, water[1])
        if (rand() < 0.4) {
          oval(a, y - 2, 3, 2, flower[2])
          rect(a, y - 3, 2, 2, '#fff1ba')
        }
      }
    }
  }
  c = ctx
  const flakes = Array.from({ length: 130 }, () => [rand(), rand(), rand()])
  const fish = [
    '....ww....',
    '...wrrw...',
    '..drwrrd..',
    '..wrrwww..',
    '..wwwwrw..',
    'wwwwrrrwww',
    '.wwrrwwww.',
    '..rwwwrw..',
    '...wwrr...',
    '...wrrw...',
    '....ww....',
    '....rw....',
    '...wwww...',
    '..ww..ww..',
  ]
  const ink: Record<string, string> = { w: night ? '#c0d0f0' : '#ffefdb', d: '#212038', r: '#f26738' }
  return (offset: number, t: number) => {
    const top = h - offset
    const start = Math.floor(offset / (2 * h)) * 2 * h
    for (const y of [top + start, top + start - 2 * h]) if (y >= top) c.drawImage(strip, 0, y)
    for (let j = 0; j < 6; j++) {
      const y = (h * (1 + j * 0.245) - t * 6 + offset * 0.07) % (h * 1.47)
      const py = top + ((y + h * 1.47) % (h * 1.47)) + Math.floor((offset - h) / (h * 1.47)) * h * 1.47
      const screenY = py < -22 ? py + h * 1.47 : py
      if (screenY > h || screenY < top + 54) continue
      const row = screenY - top
      const x = mid(row) + width(row) * sin(j * 19 + t * 0.38) * 0.56
      oval(x + 3, screenY + 11, 5, 8, '#06264170')
      fish.forEach((line, i) => {
        const shift = sin(i * 0.36 + t * 4 + j) * i * 0.16
        for (let k = 0; k < line.length; k++)
          if (line[k] !== '.') rect(x + k - 5 + shift, screenY + i, 1, 1, ink[line[k]])
      })
    }
    for (const [a, b, f] of flakes) {
      const y = (b * 2 * h + t * (10 + f * 9) + offset * 0.22) % (2 * h)
      const py = top + y + Math.floor((offset - y) / (2 * h)) * 2 * h
      if (py < top || py < 0) continue
      const x = mid(y) + (a - 0.5) * width(y) * 1.7 + sin(t * 1.7 + a * 50) * 3
      if (f < 0.46) rect(x, py, 1, 4 + f * 9, water[4] + '88')
      else {
        rect(x, py, 3, 2, flower[1])
        rect(x + 1, py - 1, 2, 2, flower[2])
      }
    }
    if (top >= -60) {
      const l = round(w * 0.31),
        r = round(w * 0.59)
      for (let x = 0; x < w; x++) {
        const height = round(11 + sin(x * 0.17) * 6 + sin(x * 0.48) * 2)
        rect(x, top, 1, height, grass[0])
        rect(x, top + height, 1, 3, grass[1])
        if (x % 7 === 1) rect(x, top + height, 2, 5, grass[2])
      }
      for (let x = l; x < r; x++) {
        // Extend the channel up behind the map as the waterfall enters view.
        const lip = Math.min(offset, round(h * 0.125))
        const dx = x + sin(x) * 2
        const begin = lip * (1 - Math.abs((x - l) / (r - l) - 0.5) * 0.26)
        rect(x, top - begin, 1, begin + 1, water[2 + round(sin(x * 0.21) * 0.8)])
        rect(x, top - begin, 1, 2, water[4])
        if (begin > 10) rect(x, top - begin + ((x * 2 + t * 39) % (begin - 7)), 1, 6, water[4] + '80')
        rect(x, top, 1, 39 + sin(x) * 3, water[2 + round(sin(x * 0.21) * 0.8)])
        rect(x, top + ((x * 73 + t * 48) % 27), 1, 9, water[4] + '9c')
        oval(dx, top + 40 + sin(t * 3 + x * 0.3) * 3, 4, 3, water[4])
        if (x % 4 === 0) rect(x, top + 40 + sin(x) * 6, 3, 2, '#fffacc')
      }
    }
  }
}
