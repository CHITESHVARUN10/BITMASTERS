const { PI, sin, cos, min, max, abs, round, hypot, pow } = Math,
  tau = PI * 2
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
  mix = (a, b, p) => a + (b - a) * p

function rotate([x, y, z], ax, ay, az) {
  const a = x * cos(ay) + z * sin(ay),
    b = z * cos(ay) - x * sin(ay),
    d = y * cos(ax) - b * sin(ax)
  return [a * cos(az) - d * sin(az), a * sin(az) + d * cos(az), y * sin(ax) + b * cos(ax)]
}
function perspective([x, y, z], f = 6) {
  const k = f / (f - z)
  return [k * x, k * y, z]
}
function path(points) {
  g.beginPath()
  for (const a of points) g.lineTo(a[0], a[1])
  g.closePath()
}
function grad(x1, y1, x2, y2, colors) {
  const f = g.createLinearGradient(x1, y1, x2, y2)
  colors.forEach((s, i) => f.addColorStop(i / (colors.length - 1), s))
  return f
}
function light(x, y, r, c) {
  const f = g.createRadialGradient(x, y, 0, x, y, r)
  f.addColorStop(0, c)
  f.addColorStop(1, c.slice(0, 7) + '00')
  g.fillStyle = f
  g.fillRect(x - r, y - r, r * 2, r * 2)
}
// Shared projection and redraw scheduling for the two sculptural product demos.
// Redraw on input and scroll only. A stationary page uses no animation loop.
const canvas = $('canvas'),
  g = canvas.getContext('2d')
let w, h, mob, scale
function scene(render) {
  let goal = 0,
    turn = 0,
    frame = 0
  function draw() {
    frame = 0
    const rect = canvas.getBoundingClientRect()
    if (!w || rect.bottom < 0 || rect.top > innerHeight) return
    turn = less.matches ? 0 : mix(turn, goal, 0.14)
    const progress = less.matches ? 0 : clamp(-rect.top / h)
    g.setTransform(scale, 0, 0, scale, 0, 0)
    g.clearRect(0, 0, w, h)
    render(progress * 1.35 + turn)
    if (!less.matches && abs(goal - turn) > 0.002) update()
  }
  function update() {
    if (!frame) frame = requestAnimationFrame(draw)
  }
  function resize() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    mob = w < 680
    scale = min(2, devicePixelRatio || 1, 2100 / w)
    canvas.width = round(w * scale)
    canvas.height = round(h * scale)
    draw()
  }
  new ResizeObserver(resize).observe(canvas)
  canvas.parentElement.onpointermove = (e) => {
    if (e.pointerType === 'touch' || less.matches) return
    goal = ((e.clientX - canvas.getBoundingClientRect().left) / w - 0.5) * 0.33
    update()
  }
  canvas.parentElement.onpointerleave = () => {
    goal = 0
    update()
  }
  addEventListener('scroll', update, { passive: true })
  less.addEventListener('change', update)
  resize()
  return update
}
