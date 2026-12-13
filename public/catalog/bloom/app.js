let stems = 9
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
    formatINR(stems * 300 + Number(delivery.value))
}
all('fieldset button').forEach(
  (b, i) =>
    (b.onclick = () => {
      stems = [5, 9, 15][i]
      update()
    }),
)
all('textarea,select').forEach((el) => (el.oninput = update))
$('button.cta').onclick = () =>
  saveDemo('Petal-House', [
    'Petal House · Coral peonies',
    $('output').textContent,
    $('select').selectedOptions[0].textContent + ' ribbon',
    $('textarea').value.trim() || 'No message',
    'Sample only. No order has been placed.',
  ])
update()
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
