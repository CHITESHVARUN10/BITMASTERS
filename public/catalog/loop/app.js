// Loop: a printed continuous tape wrapped around a spatial figure eight.
let tape
function makeTape() {
  tape = document.createElement('canvas')
  tape.width = 4096
  tape.height = 192
  const c = tape.getContext('2d')
  c.fillStyle = '#181619'
  c.fillRect(0, 0, 4096, 192)
  c.fillStyle = '#fbefdb'
  for (let y of [9, 180]) c.fillRect(0, y, 4096, 2)
  const stamp = new Path2D('M0 15H14V0H26V15H40V26H26V40H14V26H0Z')
  for (let i = 0; i < 6; i++) {
    c.save()
    c.translate((4096 * i) / 6, 0)
    c.fillStyle = $('#ink').value
    c.save()
    c.translate(18, 55)
    c.scale(2.1, 2.1)
    c.fill(stamp)
    c.restore()
    c.font = '800 122px Poster, sans-serif'
    c.fillStyle = $('#ink').value
    const word = $('#print').value.trim().toUpperCase() || 'STAMP LOOP'
    c.save()
    c.translate(120, 0)
    c.scale(510 / c.measureText(word).width, 1)
    c.fillText(word, 0, 137)
    c.restore()
    for (let j = 0; j < 9; j++) c.fillRect(648, 36 + 13 * j, 16, j % 2 ? 2 : 5)
    c.restore()
  }
}
function loop(t) {
  if (!tape) makeTape()
  const size = min(w / (mob ? 5.2 : 5.58), h / (mob ? 3.64 : 4.58)) * (1 + sin(PI * t) ** 4 * 0.09)
  g.save()
  g.translate(w * 0.5, h * (mob ? 0.49 : 0.548))
  g.scale(size, size)
  const turn = t * PI * 0.66,
    twist = 0.52 * sin(t * 2.2)
  function point(a, v) {
    const x = 2.18 * cos(a),
      y = 0.65 * sin(2 * a),
      z = -1.02 * sin(a)
    const normal = cos(a) * 0.64 + twist
    return perspective(
      rotate(
        [x + 0.33 * v * sin(a) * sin(normal), y + v * 0.355 * cos(normal), z + v * 0.355 * sin(normal)],
        0.072 + 0.064 * sin(turn),
        0.29 * sin(turn),
        -0.088 * cos(turn) - 0.018,
      ),
      7,
    )
  }
  const n = 320,
    faces = []
  for (let j = 0; j < n; j++) {
    const a = (j * tau) / n,
      b = ((j + 1) * tau) / n
    const p = point(a, -1),
      q = point(b, -1),
      r = point(b, 1),
      s = point(a, 1)
    faces.push({ p, q, r, s, a, j, z: (p[2] + q[2] + r[2] + s[2]) / 4 })
  }
  faces.sort((a, b) => a.z - b.z)
  for (const { p, q, r, s, a, j, z } of faces) {
    const step = 4096 / n,
      x = (((j * step + 4096 * (t * 0.183 + 0.315)) % 4096) + 4096) % 4096
    const dx = (q[0] - p[0] + r[0] - s[0]) * 0.5,
      dy = (q[1] - p[1] + r[1] - s[1]) * 0.5
    const front = dx * (s[1] - p[1]) - dy * (s[0] - p[0]) > 0
    const run = hypot(dx, dy),
      over = min(0.0029, run * 0.24) / max(0.00001, run)
    const poly = [
      [p[0] - dx * over, p[1] - dy * over],
      [q[0] + dx * over, q[1] + dy * over],
      [r[0] + dx * over, r[1] + dy * over],
      [s[0] - dx * over, s[1] - dy * over],
    ]
    path(poly)
    g.fillStyle = front ? '#181619' : '#211d20'
    g.fill()
    if (front) {
      g.save()
      g.transform(dx / step, dy / step, (s[0] - p[0]) / 192, (s[1] - p[1]) / 192, p[0], p[1])
      g.drawImage(tape, x, 0, step, 192, -over * step, 0, step * (1 + 2 * over), 192)
      g.restore()
    } else {
      g.beginPath()
      g.moveTo(p[0] * 0.93 + s[0] * 0.07, p[1] * 0.93 + s[1] * 0.07)
      g.lineTo(q[0] * 0.93 + r[0] * 0.07, q[1] * 0.93 + r[1] * 0.07)
      g.lineWidth = 0.016
      g.strokeStyle = '#ff64344f'
      g.stroke()
    }
    const sheen = pow(abs(sin(a * 2 + 0.28 + turn)), 11)
    path(poly)
    g.fillStyle = 'rgba(0,0,0,' + clamp(0.2 - z * 0.24, 0, 0.65) + ')'
    g.fill()
    g.fillStyle = 'rgba(255,235,222,' + sheen * 0.23 + ')'
    g.fill()
  }
  g.restore()
}
// Reuse the live print texture as the proof, so the wording and ink stay in sync.
let angle = 0
const redraw = scene((t) => loop(t + angle))
function refresh() {
  makeTape()
  const value = $('#print').value.trim().toUpperCase() || 'STAMP LOOP'
  $('.proof').textContent = (' + ' + value + ' ').repeat(18)
  $('.proof').style.color = $('#ink').value
  redraw()
}
function quote() {
  const qty = Number($('#qty').value),
    price = qty >= 50 ? 95 : qty >= 20 ? 110 : 125
  $('.count').textContent = qty
  $('.total').textContent = formatINR(price) + ' × ' + qty + ' rolls = ' + formatINR(price * qty)
}
$('.rotate').onclick = () => {
  angle += 0.23
  redraw()
}
$('#qty').oninput = quote
$('#print').oninput = $('#ink').onchange = refresh
$('.save').onclick = () =>
  saveDemo('Stamp-Loop', [
    'Stamp Loop · Sample quote',
    ($('#print').value.trim() || 'Stamp Loop').toUpperCase(),
    $('#ink').selectedOptions[0].textContent + ' ink on black · 48 mm × 50 m',
    $('.total').textContent,
  ])
refresh()
quote()
document.fonts.ready.then(refresh)
