import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mark, foreground, services } from '@/lib/content'
import { mountScene } from './scene'

function imprint(draw: (c: CanvasRenderingContext2D) => void, w = 512, h = 512) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  const c = el.getContext('2d')!
  draw(c)
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
}
// Print the six pictograms on the top surfaces instead of projecting a flat keyboard image.
function face(index: number, ink: string, title: string) {
  return imprint((c) => {
    c.strokeStyle = c.fillStyle = ink
    c.lineWidth = 17
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.font = 'bold 44px monospace'
    c.fillText('0' + (index + 1), 34, 68)
    c.translate(256, 248)
    function ring(x: number, y: number, r: number, s = 1) {
      c.beginPath()
      c.ellipse(x, y, r * s, r, 0, 0, Math.PI * 2)
      c.stroke()
    }
    function rect(x: number, y: number, w: number, h: number, r: number) {
      c.beginPath()
      c.roundRect(x, y, w, h, r)
      c.stroke()
    }
    function stroke(path: string) {
      c.stroke(new Path2D(path))
    }
    switch (index) {
      case 0:
        ring(0, 0, 118)
        ring(0, 0, 118, 0.47)
        stroke('M-116 0H116 M-97 -66 Q0 -48 97 -66 M-97 66Q0 48 97 66')
        break
      case 1:
        rect(-76, -123, 152, 246, 25)
        stroke('M-23 -92H23 M-11 91H11')
        break
      case 2:
        stroke('M-58 -60L-121 0L-58 60 M58 -60L121 0L58 60 M28 -108L-28 108')
        break
      case 3:
        for (let i = 0; i < 12; i++) {
          c.rotate(Math.PI / 6)
          stroke('M0 0V-120')
        }
        break
      case 4:
        stroke('M0 -132L115 -64V64L0 132L-115 64V-64Z M-115 -64L0 0L115 -64 M0 0V132 M-56 -96L57 -32')
        break
      case 5:
        stroke(
          'M-92 -26C-58 -121 95 -115 95 -5L46 -48 M95 -5L136 -56 M92 26C58 121 -95 115 -95 5L-46 48 M-95 5L-136 56',
        )
    }
    c.font = 'bold 39px Arial'
    c.textAlign = 'center'
    const label =
      title === services[index][0]
        ? ['Web', 'Mobile', 'Software', 'AI + Data', 'Design', 'Automate'][index]
        : title
    c.fillText(label.length > 20 ? label.slice(0, 19) + '…' : label, 0, 217, 420)
  })
}
export function createKeypad(
  host: HTMLElement,
  accent: string,
  motion: boolean,
  topics: string[][],
  select: (key: number) => void,
) {
  return mountScene(host, motion, 9.2, 8.65, ({ scene, camera, canvas, reduced, invalidate }) => {
    const base = new T.Group()
    scene.add(base)
    const enamel = (color: string, roughness = 0.57) =>
      new T.MeshStandardMaterial({ color, roughness, metalness: 0.035 })
    const shell = enamel('#f2ebd7'),
      trim = enamel('#524b44'),
      dark = enamel('#1e1b1c'),
      silver = enamel('#bcb29b'),
      black = enamel('#111119')
    const keylight = new T.DirectionalLight('#fff7ed', 2.26)
    keylight.position.set(-3, 6, 8)
    const fill = new T.DirectionalLight('#fff', 1.12)
    fill.position.set(4, -2, 5)
    scene.add(keylight, fill, new T.HemisphereLight('#fff9ee', '#d4bfac', 1.22))
    function box(
      parent: T.Group,
      w: number,
      h: number,
      d: number,
      r: number,
      material: T.Material,
      x: number,
      y: number,
      z: number,
    ) {
      const mesh = new T.Mesh(new RoundedBoxGeometry(w, h, d, 5, r), material)
      mesh.position.set(x, y, z)
      parent.add(mesh)
      return mesh
    }
    function print(
      parent: T.Group,
      w: number,
      h: number,
      m: T.Material,
      x: number,
      y: number,
      z: number,
    ) {
      const mesh = new T.Mesh(new T.PlaneGeometry(w, h), m)
      mesh.position.set(x, y, z)
      parent.add(mesh)
      return mesh
    }
    box(base, 6.68, 5.48, 0.38, 0.19, silver, 0, 0.18, -0.43)
    box(base, 6.65, 5.46, 0.13, 0.064, trim, 0, 0.18, -0.24)
    box(base, 6.72, 5.52, 0.67, 0.22, shell, 0, 0.18, 0.12)
    box(base, 6.24, 4.2, 0.19, 0.09, silver, 0, -0.22, 0.387)
    box(base, 6.14, 4.1, 0.09, 0.044, black, 0, -0.22, 0.45)
    const stamp = imprint(
      (c) => {
        c.save()
        c.fillStyle = '#262522'
        c.scale(4, 4)
        c.fill(new Path2D(mark))
        c.restore()
        c.font = 'bold 123px Arial'
        c.fillText('BitMasters', 185, 126)
        c.font = 'bold 84px monospace'
        c.fillText('BM–06', 1040, 120)
      },
      1340,
      165,
    )
    print(base, 3.58, 0.44, stamp, -1.24, 2.49, 0.46)
    for (let i = 0; i < 20; i++)
      box(base, 0.033, 0.32, 0.016, 0.008, trim, 0.81 + i * 0.071, 2.48, 0.457)
    box(base, 0.76, 0.26, 0.075, 0.037, dark, 2.66, 2.48, 0.454)
    const indicators = [0, 1, 2].map((i) =>
      box(
        base,
        0.135,
        0.12,
        0.045,
        0.022,
        new T.MeshBasicMaterial({ color: i ? '#69645f' : '#ff6840' }),
        2.45 + 0.214 * i,
        2.48,
        0.495,
      ),
    )
    for (let i = 0; i < 18; i++)
      box(base, 0.047, 0.022, 0.24, 0.01, trim, -2.69 + i * 0.088, -2.582, 0.105)
    const label = imprint(
      (c) => {
        c.fillStyle = '#292622'
        c.font = 'bold 61px monospace'
        c.fillText('SERIES   01', 18, 73)
        for (let i = 0; i < 34; i++) c.fillRect(476 + i * 14, 21, i % 2 ? 8 : 3, 52)
      },
      960,
      100,
    )
    print(base, 1.75, 0.185, label, 1.97, -2.584, 0.096).rotation.x = Math.PI / 2
    const keys: T.Group[] = [],
      hits: T.Mesh[] = []
    const colors = [accent, '#fffcf0', '#fffcf0', '#fffcf0', '#282828', '#ff6142']
    const capShape = new RoundedBoxGeometry(1.9, 1.9, 0.69, 8, 0.175)
    const pos = capShape.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      const s = 1 - (pos.getZ(i) + 0.345) * 0.147
      pos.setXY(i, pos.getX(i) * s, pos.getY(i) * s)
    }
    capShape.computeVertexNormals()
    for (let i = 0; i < 6; i++) {
      const key = new T.Group()
      key.position.set(((i % 3) - 1) * 2.022, i < 3 ? 0.79 : -1.23, 0.76)
      base.add(key)
      const mat = enamel(colors[i], 0.56)
      const cap = new T.Mesh(capShape, mat)
      cap.userData.index = i
      hits.push(cap)
      key.add(cap)
      print(key, 1.46, 1.46, face(i, foreground(colors[i]), topics[i][0]), 0, 0, 0.352)
      keys.push(key)
    }
    const ray = new T.Raycaster(),
      mouse = new T.Vector2()
    let hover = -1,
      held = -1,
      current = -1,
      pressTime = 0,
      tiltX = 0,
      tiltY = 0,
      rx = 0,
      ry = 0,
      arrival = reduced ? 0 : 1
    function hit(e: PointerEvent) {
      const r = canvas.getBoundingClientRect()
      mouse.set(((e.clientX - r.left) * 2) / r.width - 1, 1 - ((e.clientY - r.top) * 2) / r.height)
      ray.setFromCamera(mouse, camera)
      return ray.intersectObjects(hits, false)[0]?.object.userData.index ?? -1
    }
    function play(i: number) {
      current = i
      pressTime = 0.19
      select(i)
      invalidate()
    }
    canvas.onpointermove = (e) => {
      hover = hit(e)
      canvas.style.cursor = hover < 0 ? 'default' : 'pointer'
      if (e.pointerType === 'mouse') {
        tiltX = -mouse.y * 0.085
        tiltY = mouse.x * 0.13
      }
      invalidate()
    }
    canvas.onpointerleave = () => {
      tiltX = tiltY = 0
      hover = held = -1
      invalidate()
    }
    canvas.onpointerdown = (e) => {
      held = hit(e)
      invalidate()
    }
    canvas.onpointerup = (e) => {
      const key = hit(e)
      if (key >= 0 && held === key) play(key)
      held = -1
      if (e.pointerType !== 'mouse') hover = -1
      invalidate()
    }
    canvas.onpointercancel = () => {
      held = -1
      invalidate()
    }
    const shortcut = (e: Event) => play((e as CustomEvent).detail)
    host.addEventListener('keypad', shortcut)
    return {
      draw(_, dt, scroll) {
        const ease = reduced ? 1 : 1 - Math.exp(-dt * 12)
        arrival *= Math.exp(-dt * 6)
        rx += ((reduced ? 0 : tiltX) - rx) * ease
        ry += ((reduced ? 0 : tiltY) - ry) * ease
        base.rotation.set(
          -0.535 + rx + arrival * 0.42 + scroll * 0.47,
          0.36 + ry + scroll * 0.4,
          -0.21 - arrival * 0.19 + scroll * 0.14,
          'ZXY',
        )
        base.position.set(-0.08, -0.13 - arrival * 0.1, 0)
        pressTime = reduced ? 0 : Math.max(0, pressTime - dt)
        let moving = false
        keys.forEach((k, i) => {
          const z =
            i === held || (i === current && pressTime > 0) ? 0.54 : i === hover && !reduced ? 0.84 : 0.76
          k.position.z += (z - k.position.z) * (reduced ? 1 : 1 - Math.exp(-dt * 26))
          if (Math.abs(k.position.z - z) > 0.001) moving = true
          const mat = hits[i].material as T.MeshStandardMaterial
          mat.emissive.setHex(i === hover ? 0x141010 : 0)
        })
        indicators.forEach((light, i) =>
          (light.material as T.MeshBasicMaterial).color.set(
            Math.max(0, current) % 3 === i ? '#ff6537' : '#655f58',
          ),
        )
        return (
          moving ||
          pressTime > 0 ||
          arrival > 0.0005 ||
          Math.abs(tiltX - rx) + Math.abs(tiltY - ry) > 0.001
        )
      },
      dispose() {
        host.removeEventListener('keypad', shortcut)
      },
    }
  })
}
