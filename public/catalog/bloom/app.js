let stems = 9,
  chosen
function update() {
  all('fieldset button').forEach((b, i) => b.setAttribute('aria-pressed', stems === [5, 9, 15][i]))
  $('.note').style.setProperty('--ribbon', $('select').value)
  $('.note p').textContent = $('textarea').value.trim() || 'A little something for you…'
  const delivery = $('#area')
  $('output').textContent =
    stems +
    ' stems · ' +
    delivery.selectedOptions[0].textContent +
    ' · ' +
    formatINR(stems * chosen.price + Number(delivery.value))
}
all('fieldset button').forEach(
  (b, i) =>
    (b.onclick = () => {
      stems = [5, 9, 15][i]
      update()
    }),
)
all('textarea,select').forEach((el) => (el.oninput = update))
$('.preview .cta').onclick = () =>
  saveDemo('Petal-House', [
    'Petal House · ' + chosen.name,
    $('output').textContent,
    $('select').selectedOptions[0].textContent + ' ribbon',
    $('textarea').value.trim() || 'No message',
    'Sample only. No order has been placed.',
  ])
// Tie the falling petals to the hero’s travel, including when scrolling back up.
let frame
function paint() {
  frame = 0
  const mast = $('.mast').getBoundingClientRect()
  const t = less.matches ? 0 : Math.max(0, Math.min(1, -mast.top / mast.height))
  $('.flower').style.transform = 'translateY(' + t * 14 + '%)'
  all('.petals i').forEach((el, i) => {
    el.style.transform =
      'translate3d(' +
      t * 105 * Math.sin(i) +
      'px,' +
      t * (90 + i * 45) +
      'px,0) rotateX(' +
      t * 230 +
      'deg) rotateZ(' +
      t * 160 +
      'deg)'
  })
}
addEventListener(
  'scroll',
  () => {
    if (!frame) frame = requestAnimationFrame(paint)
  },
  { passive: true },
)
less.addEventListener('change', paint)

function flower(kind) {
  const poppy = kind === 'poppy'
  const n = poppy ? 7 : 22
  const petals = Array.from(
    { length: n },
    (_, i) =>
      `<path transform="rotate(${(i * 360) / n} 160 160)" fill="url(#${kind})" stroke="#f8e4c8" stroke-width=".55" d="${poppy ? 'M160 164Q63 105 93 63Q121 20 161 38Q208 14 227 74Q237 120 160 164' : 'M160 170Q113 24 160 26Q204 43 160 170'}"/>`,
  ).join('')
  const heart = Array.from(
    { length: 150 },
    (_, i) =>
      `<circle cx="${160 + Math.sqrt(i) * 2.8 * Math.cos(i * 2.4)}" cy="${160 + Math.sqrt(i) * 2.8 * Math.sin(i * 2.4)}" r="2.4" fill="${i % 4 ? '#ffb940' : '#87421c'}"/>`,
  ).join('')
  return `<svg viewBox="0 0 320 320" aria-hidden="true"><defs><linearGradient id="${kind}" x2=".15" y2=".95"><stop stop-color="${poppy ? '#ff995a' : '#fffff6'}"/><stop offset=".56" stop-color="${poppy ? '#e44032' : '#f8cddd'}"/><stop offset="1" stop-color="${poppy ? '#801732' : '#d57d6a'}"/></linearGradient></defs>${petals}<g transform="translate(160 160) scale(.76) rotate(24) translate(-160 -160)">${petals}</g><circle cx="160" cy="160" r="37" fill="#8b4215"/>${heart}</svg>`
}
const flowers = [
  {
    slug: 'coral',
    name: 'Coral peonies',
    price: 300,
    art: '<img src="peony.webp" alt="Coral peony">',
    description:
      'Full, ruffled heads tied with eucalyptus. The petals slowly open from warm coral to a soft cream.',
    detail: 'For anniversaries · Wrapped in ivory tissue.',
  },
  {
    slug: 'poppy',
    name: 'Paprika poppies',
    price: 190,
    art: flower('poppy'),
    description:
      'Paper-thin orange petals and winding stems make a loose, bright bunch. Paired with oat grass.',
    detail: 'For a sunny table · Wrapped in kraft paper.',
  },
  {
    slug: 'daisy',
    name: 'Blush daisies',
    price: 120,
    art: flower('daisy'),
    description:
      'Pale pink rays surround a honey-coloured centre. White waxflower fills the spaces between the stems.',
    detail: 'For a thank-you · Wrapped in rose paper.',
  },
]
const bag = []
function bagView() {
  $('.bag').hidden = !bag.length
  $('.review').hidden = true
  $('.bouquets').replaceChildren(
    ...bag.map((row, i) => {
      const el = document.createElement('div'),
        p = document.createElement('p')
      p.textContent = row.details + '\n' + formatINR(row.price * row.qty)
      el.append(p)
      for (const amount of [-1, 1]) {
        const b = document.createElement('button')
        b.textContent = amount === 1 ? '+' : '−'
        b.setAttribute('aria-label', (amount === 1 ? 'Add one ' : 'Remove one ') + row.name)
        b.onclick = () => {
          row.qty += amount
          if (!row.qty) bag.splice(i, 1)
          bagView()
          if (!bag.length) {
            $('.bag-add').focus()
          } else
            $('.bouquets')
              .children[Math.min(i, bag.length - 1)].querySelector(
                amount === 1 ? 'button:last-child' : 'button',
              )
              .focus({ preventScroll: true })
        }
        el.append(b)
        if (amount === -1) el.append(String(row.qty))
      }
      return el
    }),
  )
  $('.bag-total').textContent =
    'Total including fulfilment · ' + formatINR(bag.reduce((n, x) => n + x.price * x.qty, 0))
}
$('.bag-add').onclick = () => {
  const note = $('textarea').value.trim()
  bag.push({
    qty: 1,
    name: chosen.name,
    price: stems * chosen.price + Number($('#area').value),
    details:
      chosen.name +
      ' · ' +
      stems +
      ' stems · ' +
      $('select').selectedOptions[0].textContent +
      ' ribbon · ' +
      $('#area').selectedOptions[0].textContent +
      (note ? '\n“' + note + '”' : ''),
  })
  bagView()
  $('.bag').scrollIntoView({ block: 'center' })
}
$('.checkout').onclick = () => {
  $('.review').hidden = false
  $('.review').scrollIntoView({ block: 'nearest' })
}
$('.save-bag').onclick = () =>
  saveDemo('Petal-House-bag', [
    'Petal House · Sample only',
    ...bag.map((row) => row.qty + ' × ' + row.details + ' · ' + formatINR(row.price * row.qty)),
    $('.bag-total').textContent,
  ])
function compose(item) {
  chosen = item
  $('.variety').textContent = item.name + ' · ' + formatINR(item.price) + ' per stem'
  $('.note-art').innerHTML = item.art.replaceAll('id="', 'id="note-').replaceAll('url(#', 'url(#note-')
  update()
}
compose(flowers[0])
collection(
  flowers.map((p) => ({ ...p, unit: 'per stem', action: 'Compose a bouquet', target: '#order' })),
  compose,
)
