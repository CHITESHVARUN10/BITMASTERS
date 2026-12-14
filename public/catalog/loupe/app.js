const photo = $('.photo'),
  lens = $('.glass'),
  glass = $('.optics')
const spots = [
  [0.65, 0.235],
  [0.38, 0.625],
  [0.34, 0.81],
]
let [x, y] = spots[1],
  width,
  height,
  radius,
  frame
// Keep the glass and image registered when the product description expands.
function measure() {
  width = photo.clientWidth
  height = photo.clientHeight
  radius = lens.offsetWidth / 2
  const scale = Math.max(width / 1086, height / 1448)
  glass.style.backgroundSize = 1086 * scale * 2 + 'px ' + 1448 * scale * 2 + 'px'
  draw()
}
function draw() {
  const a = x * width,
    b = y * height
  lens.style.transform = 'translate(' + (a - radius) + 'px,' + (b - radius) + 'px)'
  lens.style.setProperty(
    '--angle',
    x > 0.5 ? (y > 0.5 ? '209deg' : '138deg') : y > 0.53 ? '-42deg' : '43deg',
  )
  glass.style.backgroundPosition =
    'calc(50% + ' + (width - 2 * a) + 'px) calc(50% + ' + (height - 2 * b) + 'px)'
}
function move(a, b) {
  x = Math.max(0.19, Math.min(0.81, a))
  y = Math.max(0.17, Math.min(0.83, b))
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(draw)
}
function inspect(e) {
  if (lens.hidden) return
  const rect = photo.getBoundingClientRect()
  move((e.clientX - rect.left) / width, (e.clientY - rect.top) / height)
}
photo.onpointermove = photo.onpointerdown = inspect
photo.onkeydown = (e) => {
  const offset = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
  if (offset) {
    e.preventDefault()
    toggle(false)
    move(x + offset[0] * 0.05, y + offset[1] * 0.05)
  }
}
const buttons = all('.inspect button')
function toggle(hide) {
  lens.hidden = hide
  buttons[3].textContent = hide ? 'Show lens' : 'Hide lens'
  if (!hide) measure()
}
buttons.forEach(
  (button, i) =>
    (button.onclick = () => {
      if (i === 3) toggle(!lens.hidden)
      else {
        toggle(false)
        move(...spots[i])
      }
      photo.scrollIntoView({ block: 'center' })
    }),
)
new ResizeObserver(measure).observe(photo)
const date = $('input[type=date]')
const now = new Date()
now.setDate(now.getDate() + 1)
date.min = date.value = [
  now.getFullYear(),
  String(now.getMonth() + 1).padStart(2, '0'),
  String(now.getDate()).padStart(2, '0'),
].join('-')
$('form').oninput = () => ($('.card').hidden = true)
$('form').onsubmit = (e) => {
  e.preventDefault()
  $('.card').hidden = false
  $('output').textContent =
    'Sona Atelier · ' +
    pieces
      .filter((_, i) => picks[i].checked)
      .map((p) => p.name)
      .join(', ') +
    ' · Mumbai · ' +
    date.value +
    ' at ' +
    $('input[name=slot]:checked').value +
    ' IST'
  $('.card').scrollIntoView({ block: 'nearest' })
}
$('.card button').onclick = () =>
  saveDemo('Sona-viewing', [$('output').textContent, 'Demo only. No booking.'])

// Faceted centre stones, bead-set halos and a fine chain drawn at any magnification.
function atelier(kind) {
  const ring = kind === 'ring'
  const id = ring ? 'ring' : 'pendant'
  const points = (n, rx, ry, offset = 0) =>
    Array.from({ length: n }, (_, i) => {
      const a = (2 * Math.PI * i) / n + offset
      return [160 + rx * Math.cos(a), 157 + ry * Math.sin(a)]
    })
  const outer = points(12, 51, 60),
    inner = points(12, 30, 37, 0.18)
  const facets = outer
    .map(
      (p, i) =>
        `<polygon points="${p} ${outer[(i + 1) % 12]} ${inner[i]}" fill="${['#5fecb1', '#0d8664', '#003e39', '#21a77f'][i % 4]}"/><polygon points="${inner[i]} ${inner[(i + 1) % 12]} ${outer[(i + 1) % 12]}" fill="${i % 2 ? '#008365' : '#053e2e'}"/>`,
    )
    .join('')
  const beads = points(32, 62, 71)
    .map(
      ([x, y]) =>
        `<circle cx="${x}" cy="${y}" r="6.2" fill="url(#${id}pearl)" stroke="#dcad62" stroke-width="1.4"/>`,
    )
    .join('')
  return `<svg viewBox="0 0 320 320" aria-hidden="true"><defs>
  <linearGradient id="${id}gold" x2=".8" y2=".4"><stop stop-color="#92592c"/><stop offset=".26" stop-color="#fff7bf"/><stop offset=".42" stop-color="#c68032"/><stop offset=".68" stop-color="#ffffd3"/><stop offset="1" stop-color="#a96c24"/></linearGradient>
  <radialGradient id="${id}pearl" cx=".3" cy=".3" r=".8"><stop stop-color="white"/><stop offset=".58" stop-color="#f5edd7"/><stop offset="1" stop-color="#866345"/></radialGradient>
  </defs><g transform="rotate(${ring ? -26 : 0} 160 157)">
  <g fill="none" stroke="url(#${id}gold)">
  ${ring ? '<ellipse cx="162" cy="158" rx="110" ry="63" stroke-width="19"/><ellipse cx="162" cy="158" rx="117" ry="70" stroke-width="2"/>' : '<path d="M43 -10L160 76 277 -10" stroke-width="5" stroke-dasharray="4 1"/><ellipse cx="160" cy="78" rx="9" ry="15" stroke-width="6"/>'}
  <ellipse cx="160" cy="157" rx="59" ry="68" stroke-width="21"/></g>
  ${beads}<polygon points="${inner.join(' ')}" fill="#075441"/>${facets}
  <path d="M122 145l31-37 23 1-52 58z" fill="#d1fff9" opacity=".23"/>
  ${ring ? '' : '<path d="M160 228v16" stroke="#edc489" stroke-width="6"/><circle cx="160" cy="254" r="15" fill="url(#pendantpearl)"/>'}
  <path fill="white" d="M117 89l3 18 16 2-16 3-3 18-3-18-16-3 16-2z"/></g></svg>`
}
const pieces = [
  {
    slug: 'jhumka',
    name: 'Emerald Jhumka',
    price: 86000,
    unit: 'per pair',
    art: '<img src="jewel.webp" alt="Emerald and pearl earrings" loading="lazy">',
    description: 'A pear-cut emerald above a filigree dome. Tiny seed pearls move with the light.',
    detail: '18k gold · 42 mm drop · Pair with the Lotus pendant.',
  },
  {
    slug: 'lotus',
    name: 'Lotus pendant',
    price: 52000,
    unit: 'with chain',
    art: atelier('pendant'),
    description: 'A scalloped pearl halo follows the oval emerald down to a single freshwater drop.',
    detail: '18k gold · 45 cm adjustable chain · 31 mm pendant.',
  },
  {
    slug: 'nadi',
    name: 'Nadi ring',
    price: 46500,
    unit: 'per ring',
    art: atelier('ring'),
    description:
      'A low oval setting brings a deep green centre stone close to the hand. A fine border of pearls catches the light.',
    detail: '18k gold · 14 mm face · Try sizes 10–16 at the salon.',
  },
]
const picks = pieces.map((piece, i) => {
  const label = document.createElement('label'),
    input = document.createElement('input')
  input.type = 'checkbox'
  input.checked = i === 0
  input.onchange = tray
  label.append(input, ' ' + piece.name)
  $('.shortlist').append(label)
  return input
})
function tray() {
  const items = pieces.filter((_, i) => picks[i].checked)
  $('.selection').textContent = items.length
    ? 'Selection total · ' + formatINR(items.reduce((n, x) => n + x.price, 0))
    : 'Select a piece to try on.'
  $('form .cta').disabled = !items.length
  $('.card').hidden = true
}
tray()
collection(
  pieces.map((p) => ({ ...p, action: 'Add to viewing tray', target: '#visit' })),
  (item) => {
    picks[pieces.findIndex((p) => p.slug === item.slug)].checked = true
    tray()
  },
)
