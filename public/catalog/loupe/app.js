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
    'Sona Atelier · Emerald Jhumka · Mumbai · ' + date.value + ' at ' + $('input:checked').value + ' IST'
  $('.card').scrollIntoView({ block: 'nearest' })
}
$('.card button').onclick = () =>
  saveDemo('Sona-viewing', [$('output').textContent, 'Demo only. No booking.'])
