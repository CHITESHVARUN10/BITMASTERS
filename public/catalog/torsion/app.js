// Torsion: each cut has its own centre, rotation, bevel and studio reflection.
const outline = []
for (let k = 0; k < 4; k++)
  for (let j = 0; j <= 6; j++) {
    const a = (k + j / 6) * PI * 0.5
    outline.push([
      0.71 * Math.sign(cos(((k + 0.5) * PI) / 2)) + 0.16 * cos(a),
      0.71 * Math.sign(sin(((k + 0.5) * PI) / 2)) + 0.16 * sin(a),
    ])
  }
function torsion(t) {
  const cx = w * (mob ? 0.5 : 0.746),
    cy = h * (mob ? 0.49 : 0.516)
  const moving = sin(t * PI) ** 2
  const size = min(w * (mob ? 0.262 : 0.163), h * (mob ? 0.258 : 0.213)) * (1 + 0.11 * moving)
  g.save()
  g.translate(cx, cy)
  g.scale(size, size)
  g.save()
  g.scale(1, 0.15)
  light(0.03, 9.12, 1.55, '#13299862')
  g.restore()
  const segments = 42
  const tilt = 0.39 + 0.19 * sin(t * 3.2),
    roll = 0.24 * cos(t * 3.2) - 0.18 * sin(t * 2.1)
  const layers = []
  for (let i = 0; i < segments; i++) {
    const v = i / (segments - 1),
      u = v - 0.5,
      y = u * (2.17 + 0.34 * moving)
    const a = 0.33 + v * 2.74 + t * 2.52 + 0.31 * sin(v * 6 - t * 4)
    const shift = 0.19 * sin(5.9 * v - 1.4 + t * 3) + 0.27 * sin(v * 4 + t) * moving
    const size = 0.91 + 0.1 * cos(4 * u) + 0.05 * sin(8 * v + t * 2)
    function plate(d, k) {
      return outline.map(([x, z]) =>
        perspective(
          rotate(
            [shift + size * k * (x * cos(a) + z * sin(a)), y + d, size * k * (z * cos(a) - x * sin(a))],
            tilt,
            0,
            roll,
          ),
          7,
        ),
      )
    }
    const top = plate(-0.017, 1),
      bottom = plate(0.017, 1),
      inner = plate(-0.0171, 0.955)
    layers.push({ top, bottom, inner, a, v })
  }
  g.lineJoin = 'round'
  for (let i = layers.length - 1; i >= 0; i--) {
    const { a, v, top, bottom, inner } = layers[i]
    const band = 0.34 * sin(a * 3.1)
    const surface = grad(-1 + band, -1, 0.94 + band, 1, [
      '#132573',
      '#2759e5',
      '#85d7ff',
      '#1943ca',
      '#11277f',
      '#5277fb',
      '#a9edff',
      '#3249ce',
    ])
    path(bottom)
    g.fillStyle = '#0c1b79'
    g.fill()
    for (let j = 0; j < top.length; j++) {
      const k = (j + 1) % top.length
      if (top[k][0] < top[j][0]) continue
      const l = abs(cos(2.2 * (j / 7 + a * 0.6)))
      path([bottom[j], bottom[k], top[k], top[j]])
      g.fillStyle = l > 0.89 ? '#88ceff' : l > 0.5 ? '#233cc9' : '#0b228f'
      g.fill()
    }
    path(top)
    g.fillStyle = surface
    g.fill()
    g.strokeStyle = grad(-1, 0, 1, 0.31, ['#66aaff', '#f2ffff', '#2f63fc', '#e9ffff', '#9adaff'])
    g.lineWidth = 0.006
    g.stroke()
    path(inner)
    g.lineWidth = 0.0055
    g.strokeStyle = '#142876bb'
    g.stroke()
    if (i === 0) {
      g.save()
      g.clip()
      light(0.06, -1, 0.83, '#93f6ff86')
      g.fillStyle = '#131b9742'
      g.fillRect(-2, -2, 4, 4)
      g.restore()
    }
  }
  g.restore()
}
// Create audio only from a user gesture. The same controls update pitch and geometry.
const chords = [
  [60, 64, 67, 71],
  [57, 60, 64, 67],
  [53, 57, 60, 64],
  [55, 59, 62, 64],
]
let context,
  filter,
  gain,
  voices = [],
  chord = 0,
  playing = false
const redraw = scene((t) => torsion(t + chord * 0.275 + (+$('#tone').value - 950) / 6000))
function update() {
  const name = all('.keys button')[chord].textContent
  all('.keys button').forEach((b, i) => b.setAttribute('aria-pressed', i === chord))
  all('.play').forEach((b) => {
    b.textContent = playing ? '■  Stop sound' : '▶  Play a chord'
    b.setAttribute('aria-pressed', playing)
  })
  $('.state').textContent = (playing ? 'Playing' : 'Sound off') + ' · ' + name
  if (context) {
    const now = context.currentTime
    voices.forEach((v, i) => {
      v.type = $('select').value
      v.frequency.setTargetAtTime(440 * 2 ** ((chords[chord][i] - 69) / 12), now, 0.027)
    })
    filter.frequency.setTargetAtTime(+$('#tone').value, now, 0.023)
    gain.gain.setTargetAtTime(playing ? +$('#level').value / 1300 : 0, now, 0.033)
  }
  redraw()
}
async function toggle() {
  try {
    if (!context) {
      context = new AudioContext()
      gain = context.createGain()
      gain.gain.value = 0
      filter = context.createBiquadFilter()
      filter.connect(gain).connect(context.destination)
      for (let i = 0; i < 4; i++) {
        const osc = context.createOscillator()
        osc.connect(filter)
        osc.start()
        voices.push(osc)
      }
    }
    if (!playing) await context.resume()
    playing = !playing
    update()
  } catch {
    $('.state').textContent = 'Audio unavailable in this browser.'
  }
}
all('.play').forEach(
  (b) =>
    (b.onclick = () => {
      clearLoop()
      toggle()
    }),
)
all('.keys button').forEach(
  (b, i) =>
    (b.onclick = () => {
      clearLoop()
      chord = i
      update()
    }),
)
all('select,input').forEach((el) => (el.oninput = update))
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing) {
    clearLoop()
    playing = false
    update()
  }
})
$('.preset').onclick = () =>
  saveDemo('Prism-patch', [
    'Prism Audio',
    sequence.map((index) => all('.keys button')[index].textContent).join(' / ') +
      ' · ' +
      $('#tempo').value +
      ' bpm',
    all('.keys button')[chord].textContent,
    $('select').selectedOptions[0].textContent,
    'Brightness ' + $('#tone').value + ' Hz',
    'Volume ' + $('#level').value + '%',
  ])
update()

// A four-bar progression shares the synth controls with single-chord mode.
const sequence = [0, 1, 2, 3]
let timer,
  bar = -1
const barLength = () => 240 / Number($('#tempo').value)
sequence.forEach((id, i) => {
  const label = document.createElement('label')
  label.append('Bar ' + (i + 1))
  const select = document.createElement('select')
  all('.keys button').forEach((b, k) => select.add(new Option(b.textContent, k)))
  select.value = id
  select.onchange = () => {
    sequence[i] = Number(select.value)
    if (i === bar) {
      chord = sequence[i]
      update()
    }
  }
  label.append(select)
  $('.steps').append(label)
})
function clearLoop() {
  clearTimeout(timer)
  bar = -1
  $('.start-loop').textContent = 'Play loop'
  $('.start-loop').setAttribute('aria-pressed', false)
  all('.steps label').forEach((label) => label.removeAttribute('aria-current'))
}
function advance() {
  bar = (bar + 1) % sequence.length
  chord = sequence[bar]
  all('.steps label').forEach((label, i) => label.setAttribute('aria-current', i === bar))
  update()
  timer = setTimeout(advance, barLength() * 1000)
}
$('.start-loop').onclick = async () => {
  if (bar !== -1) {
    clearLoop()
    playing = false
    update()
    return
  }
  if (!playing) await toggle()
  if (!playing) {
    $('.audio-status').textContent = 'Audio unavailable in this browser.'
    return
  }
  $('.start-loop').textContent = 'Stop loop'
  $('.start-loop').setAttribute('aria-pressed', true)
  advance()
}
$('#tempo').oninput = () => {
  $('#bpm').textContent = $('#tempo').value
}

// Render one cycle without starting playback. Write mono PCM so the file opens
// in a regular player or a music editor.
$('.render-loop').onclick = async function () {
  this.disabled = true
  const status = $('.audio-status')
  status.textContent = 'Rendering four bars…'
  try {
    const rate = 44100,
      duration = barLength(),
      samples = Math.round(duration * 4 * rate)
    const mix = new OfflineAudioContext(1, samples, rate)
    const low = mix.createBiquadFilter(),
      volume = mix.createGain()
    low.frequency.value = Number($('#tone').value)
    low.connect(volume).connect(mix.destination)
    volume.gain.value = 0
    volume.gain.setTargetAtTime(Number($('#level').value) / 1300, 0, 0.033)
    volume.gain.setTargetAtTime(0, duration * 4 - 0.075, 0.012)
    for (let i = 0; i < 4; i++) {
      const osc = mix.createOscillator()
      osc.type = $('.board select').value
      sequence.forEach((id, k) => {
        const hz = 440 * 2 ** ((chords[id][i] - 69) / 12)
        if (!k) osc.frequency.value = hz
        else osc.frequency.setTargetAtTime(hz, duration * k, 0.027)
      })
      osc.connect(low)
      osc.start()
    }
    const data = (await mix.startRendering()).getChannelData(0)
    const wav = new DataView(new ArrayBuffer(44 + samples * 2))
    const text = (at, str) => [...str].forEach((c, i) => wav.setUint8(at + i, c.charCodeAt(0)))
    text(0, 'RIFF')
    text(8, 'WAVEfmt ')
    text(36, 'data')
    for (const [offset, v] of [
      [4, 36 + samples * 2],
      [16, 16],
      [24, rate],
      [28, rate * 2],
      [40, samples * 2],
    ])
      wav.setUint32(offset, v, true)
    for (const [offset, v] of [
      [20, 1],
      [22, 1],
      [32, 2],
      [34, 16],
    ])
      wav.setUint16(offset, v, true)
    data.forEach((sample, i) => wav.setInt16(44 + i * 2, clamp(sample, -1, 1) * 32767, true))
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }))
    a.download = 'Prism-loop.wav'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
    status.textContent = 'WAV ready · ' + (4 * duration).toFixed(1) + ' seconds'
  } catch {
    status.textContent = 'Audio export is unavailable. You can still save the patch.'
  } finally {
    this.disabled = false
  }
}
