const site = $('main'),
  path = $('#routeC'),
  sky = $('.sky'),
  pod = $('.pod')
let total = 0,
  r = 0,
  turn1 = 0,
  turn2 = 0,
  start = 0,
  end = 0,
  width = 0
// Lay out the bends between actual form sections so text wrapping never covers the tube.
function route() {
  if (site.hidden || !sky.clientWidth) return
  width = sky.clientWidth
  const mobile = width <= 680
  r = width * (mobile ? 0.063 : 0.042)
  const center = (s) => $(s).offsetTop + $(s).offsetHeight / 2
  start = center('.start')
  turn1 = center('.turn')
  turn2 = center('.return')
  end = center('.end')
  const left = width * (mobile ? 0.12 : 0.16),
    right = width - left,
    curve = r * 2.42
  const d =
    'M ' +
    -3 * r +
    ' ' +
    start +
    ' H ' +
    (right - curve) +
    ' q ' +
    curve +
    ' 0 ' +
    curve +
    ' ' +
    curve +
    ' V ' +
    (turn1 - curve) +
    ' q 0 ' +
    curve +
    ' ' +
    -curve +
    ' ' +
    curve +
    ' H ' +
    (left + curve) +
    ' q ' +
    -curve +
    ' 0 ' +
    -curve +
    ' ' +
    curve +
    ' V ' +
    (turn2 - curve) +
    ' q 0 ' +
    curve +
    ' ' +
    curve +
    ' ' +
    curve +
    ' H ' +
    (right - curve) +
    ' q ' +
    curve +
    ' 0 ' +
    curve +
    ' ' +
    curve +
    ' V ' +
    (end - curve) +
    ' q 0 ' +
    curve +
    ' ' +
    curve +
    ' ' +
    curve +
    ' H ' +
    (width + r * 5)
  path.setAttribute('d', d)
  total = path.getTotalLength()
  const coat = (k, c, y, x = 0) =>
    '<use href="#routeC" transform="translate(' +
    r * x +
    ' ' +
    r * y +
    ')" stroke="' +
    c +
    '" stroke-width="' +
    r * k +
    '" fill="none"/>'
  $('.outer').innerHTML =
    coat(2.18, '#20486d16', 0.26, 0.13) +
    coat(2.05, '#20486d22', 0.2, 0.11) +
    coat(2.09, '#668aac', 0) +
    coat(2.03, '#f3fcff', 0) +
    coat(1.91, '#7495b2', 0) +
    coat(1.79, '#adceec', 0) +
    coat(1.52, '#89b2d6', 0.04, 0.025) +
    coat(1.26, '#9cc4e7', 0.08, 0.06) +
    coat(1, '#c8e9ff', 0.1, 0.08) +
    coat(0.65, '#aed3ec', 0.13, 0.09)
  $('.glints').innerHTML =
    coat(0.16, '#ffffff86', -0.56, -0.56) +
    coat(0.04, '#ffffff', -0.71, -0.71) +
    coat(0.075, '#ffffff7a', 0.67, 0.67)
  let html =
    '<defs><linearGradient id="steelC" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#465975"/><stop offset=".12" stop-color="#c2d6eb"/><stop offset=".23" stop-color="white"/><stop offset=".41" stop-color="#a8b5ce"/><stop offset=".52" stop-color="#e5ecf9"/><stop offset=".7" stop-color="#758295"/><stop offset=".83" stop-color="#3d4e65"/><stop offset=".95" stop-color="#9ca9c0"/><stop offset="1" stop-color="#30435c"/></linearGradient></defs>'
  function collar(x, y, angle) {
    html +=
      '<g transform="translate(' +
      x +
      ' ' +
      y +
      ') rotate(' +
      angle +
      ') scale(' +
      r / 40 +
      ')"><rect x="-19" y="-47" rx="4" width="38" height="94" fill="url(#steelC)" stroke="#415776"/><path d="M-12 -47v94M12 -47v94" stroke="#48596b"/><path d="M-10 -46v92M14 -46v92" stroke="#ffffffa0" stroke-width="2"/></g>'
  }
  collar(width * 0.076, start, 0)
  for (const [x, y1, y2] of [
    [right, start, turn1],
    [left, turn1, turn2],
    [right, turn2, end],
  ]) {
    collar(x, y1 + curve + r, 90)
    collar(x, y2 - curve - r, 90)
  }
  collar(width * 0.5, turn1, 0)
  collar(width * 0.5, turn2, 0)
  $('.joint').innerHTML = html
  pod.style.width = 3.18 * r + 'px'
  pod.style.height = 1.45 * r + 'px'
  track()
}
function track() {
  if (!total || site.hidden) return
  const y = -sky.getBoundingClientRect().top
  const viewport = innerHeight
  const reach = Math.min(end - viewport * 0.52, site.offsetHeight - viewport)
  let target = Math.max(0, Math.min(1, y / Math.max(1, reach)))
  if (less.matches) target = 0
  const dist = width * 0.39 + 3 * r + (total - (width * 0.39 + 3 * r) - r * 5.8) * target
  const at = path.getPointAtLength(dist),
    near = path.getPointAtLength(dist + 1)
  const theta = Math.atan2(near.y - at.y, near.x - at.x)
  pod.style.transform =
    'translate(-50%,-50%) translate(' + at.x + 'px,' + at.y + 'px) rotate(' + theta + 'rad)'
}
// A symmetric table keeps the illustrative rates consistent when the route reverses.
const cities = ['Mumbai', 'Pune', 'Goa', 'Bengaluru', 'Delhi']
const rates = [
  [0, 85, 120, 150, 180],
  [85, 0, 110, 125, 160],
  [120, 110, 0, 115, 195],
  [150, 125, 115, 0, 210],
  [180, 160, 195, 210, 0],
]
const from = $('#from'),
  to = $('#to')
for (const s of [from, to]) cities.forEach((city, i) => s.add(new Option(city, i)))
to.value = '1'
function update(e) {
  if (from.value === to.value) {
    const other = e.target === from ? to : from
    other.selectedIndex = (e.target.selectedIndex + 1) % cities.length
  }
  const kg = +$('#weight').value
  const base = rates[from.value][to.value] + (kg - 1) * 35
  const express = $('[name=speed]:checked').value === '1',
    packing = $('#pack').checked
  const sum = base + (express ? 90 : 0) + (packing ? 40 : 0)
  all('.control b')[0].textContent = formatINR(base)
  all('.control b')[1].textContent = formatINR(base + 90)
  all('.route').forEach(
    (el) => (el.textContent = cities[from.value] + ' → ' + cities[to.value] + ' · Up to ' + kg + ' kg'),
  )
  $('.plan').textContent =
    (express ? 'Express · 1–2 business days' : 'Standard · 3–5 business days') +
    (packing ? ' · Packing included' : '')
  $('.total b').textContent = formatINR(sum)
  shipment(0)
}
$('.swap').onclick = () => {
  ;[from.value, to.value] = [to.value, from.value]
  update()
}
all('.sky select,.sky input').forEach((el) => (el.onchange = update))
all('.dispatch').forEach((b, i) => (b.onclick = () => $(i ? '#record' : '#proof').scrollIntoView()))
$('.save').onclick = () =>
  saveDemo('ParcelPop', [
    'ParcelPop · Sample waybill',
    $('.waybill').textContent,
    $('#window').value + ' IST',
    $('.arrival').textContent,
    $('.route').textContent,
    $('.plan').textContent,
    'Estimate ' + $('.total b').textContent,
    'Demo only. No shipment booked.',
  ])
let step = 0
update()
new ResizeObserver(route).observe(sky)
let frame
addEventListener(
  'scroll',
  () => {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0
        track()
      })
  },
  { passive: true },
)
less.addEventListener('change', track)
route()

// A local waybill advances one scan at a time. Editing the quote restarts the journey.
function shipment(n) {
  const express = $('[name=speed]:checked').value === '1'
  const delivery = express ? 2 : 4
  const origin = cities[from.value],
    dest = cities[to.value]
  const events = [
    'Label ready in ' + origin,
    'Picked up in ' + origin,
    'Departed ' + origin + ' hub',
    'Out for delivery in ' + dest,
    'Delivered in ' + dest,
  ]
  const days = [0, 1, 1, 1 + delivery, 1 + delivery]
  function dateAfter(days) {
    const date = new Date(Date.now() + 19800000)
    while (days > 0) {
      date.setUTCDate(date.getUTCDate() + 1)
      if (![0, 6].includes(date.getUTCDay())) days--
    }
    return date.toLocaleDateString('en-IN', {
      timeZone: 'UTC',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    })
  }
  step = n
  $('.waybill').textContent =
    'PP–' +
    [
      from.value,
      to.value,
      $('#weight').value,
      Number(express),
      Number($('#pack').checked),
      $('#window').selectedIndex,
    ].join('')
  $('.arrival').textContent =
    'Sample delivery by ' + dateAfter(1 + delivery) + ' · ' + $('.total b').textContent
  $('.scan').textContent = [
    'Simulate pickup',
    'Scan at origin hub',
    'Start last mile',
    'Mark delivered',
    'Restart tracking',
  ][step]
  $('#tracking ol').replaceChildren(
    ...events.map((label, i) => {
      const li = document.createElement('li')
      li.textContent = label
      li.dataset.scanned = i <= step
      if (i <= step)
        li.append(
          Object.assign(document.createElement('small'), {
            textContent: dateAfter(days[i]) + (i === 1 ? ' · ' + $('#window').value : ''),
          }),
        )
      if (i === step) li.setAttribute('aria-current', 'step')
      return li
    }),
  )
  $('.event').textContent =
    step === 4
      ? 'Delivery complete in this simulation.'
      : 'Demo scans only. No pickup has been requested.'
}
$('.scan').onclick = () => shipment((step + 1) % 5)
$('#window').onchange = () => shipment(0)
