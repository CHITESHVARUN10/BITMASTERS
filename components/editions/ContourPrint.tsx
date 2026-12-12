import { useEffect, useRef } from 'react'

const paper = '#f8f7ee',
  black = '#1b1c20',
  orange = '#fe5735',
  gold = '#edb936'
const { sin, cos, PI } = Math
const tau = 2 * PI
type Point = [number, number]

// Orthographic projection. The page faces the reader at zero pitch and yaw.
// Draw from the back of each solid to the front, like successive passes of ink.
function engrave(ctx: CanvasRenderingContext2D, plate: number, ink: string, t: number, lean: number) {
  const spot = plate % 3 === 2 ? gold : orange
  function line(points: Point[], color = ink, weight = 1, fill = '') {
    ctx.beginPath()
    for (const [x, y] of points) ctx.lineTo(x, y)
    if (fill) {
      ctx.closePath()
      ctx.fillStyle = fill
      ctx.fill()
    }
    ctx.strokeStyle = color
    ctx.lineWidth = weight
    ctx.stroke()
  }
  function dot(x: number, y: number, r: number, fill: string, stroke = fill, weight = 1) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, tau)
    ctx.fillStyle = fill
    ctx.fill()
    ctx.strokeStyle = stroke
    ctx.lineWidth = weight
    ctx.stroke()
  }
  function slab(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill = paper,
    stroke = ink,
    weight = 1.6,
  ) {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fillStyle = fill
    ctx.fill()
    ctx.strokeStyle = stroke
    ctx.lineWidth = weight
    ctx.stroke()
  }
  function view(yaw: number, pitch: number, roll: number) {
    ctx.rotate(roll)
    const project = (x: number, y: number, z: number): Point => [
      x * cos(yaw) + z * sin(yaw),
      y * cos(pitch) + (x * sin(yaw) - z * cos(yaw)) * sin(pitch),
    ]
    function layer(z: number, draw: () => void) {
      ctx.save()
      ctx.transform(...project(1, 0, 0), ...project(0, 1, 0), ...project(0, 0, z))
      draw()
      ctx.restore()
    }
    return { project, layer }
  }
  ctx.lineJoin = ctx.lineCap = 'round'
  dot(plate % 2 ? -150 : 150, -105 + t * 33, 98, spot)
  ctx.beginPath()
  ctx.ellipse(0, 0, 304, 112, plate % 2 ? 0.52 : -0.52, 0, tau)
  ctx.strokeStyle = black
  ctx.lineWidth = 1.15
  ctx.stroke()

  if (plate === 0) {
    // A browser page opening into a landscape of Bézier-like waves.
    const { layer, project } = view(-0.53 + lean, 0.32 + t * 0.18, -0.27 + t * 0.12)
    for (let z = -48; z <= 0; z += 4) layer(z, () => slab(-210, -149, 420, 298, 14))
    layer(0, () => {
      line([
        [-210, -110],
        [210, -110],
      ])
      for (let x = -185; x <= -145; x += 20) dot(x, -129, 5, x === -185 ? spot : ink)
      slab(-99, -136, 208, 14, 7, paper, ink, 1)
      for (let i = 0; i < 3; i++)
        line([
          [170, -134 + i * 5],
          [188, -134 + i * 5],
        ])
    })
    for (let i = 0; i <= 60; i++) {
      const v = i / 60
      const ridge: Point[] = []
      for (let j = 0; j <= 100; j++) {
        const u = j / 100
        const h = sin(u * PI) * sin(v * PI)
        ridge.push(
          project(
            394 * u - 197,
            -7 + v * 142 + h * (77 * sin(7 * u - 4 * v + t) - 55),
            4 + v * 24 + h * 95,
          ),
        )
      }
      line(ridge, ink, 1.2)
    }
    layer(85 + t * 26, () => {
      line(
        [
          [128, 45],
          [136, 113],
          [152, 94],
          [169, 123],
          [182, 115],
          [164, 87],
          [192, 84],
          [128, 45],
        ],
        black,
        2,
        spot,
      )
    })
  } else if (plate === 1) {
    // A phone, a route on its screen and a raised location pin.
    const { layer } = view(0.57 + lean, 0.26 + t * 0.24, 0.31 + t * 0.12)
    for (let z = -32; z <= 0; z += 4) layer(z, () => slab(-126, -218, 252, 436, 35))
    layer(1, () => {
      slab(-116, -208, 232, 416, 27)
      ctx.save()
      ctx.clip()
      ctx.rotate(-0.33)
      for (let i = -12; i <= 12; i++) {
        line(
          [
            [i * 23, -250],
            [i * 23, 250],
          ],
          ink,
          0.6,
        )
        line(
          [
            [-260, i * 36],
            [260, i * 36],
          ],
          ink,
          0.6,
        )
      }
      const route: Point[] = [
        [-55, 135],
        [-55, 36],
        [23, 36],
        [23, -36],
        [-46, -36],
        [-46, -72],
        [69, -72],
      ]
      line(route, paper, 14)
      line(route, ink, 7)
      dot(-55, 135, 11, paper, ink, 5)
      ctx.restore()
      slab(-37, -194, 74, 16, 8, black, black)
      slab(-39, 190, 78, 4, 2, black, black)
    })
    for (let z = 6; z <= 48; z += 3)
      layer(z + 5 * t, () => {
        ctx.beginPath()
        ctx.arc(42, -137, 39, PI * 0.8, PI * 2.2)
        ctx.lineTo(42, -90)
        ctx.closePath()
        ctx.fillStyle = z === 48 ? spot : paper
        ctx.fill()
        ctx.strokeStyle = black
        ctx.stroke()
        dot(42, -137, 14, paper, black)
      })
    layer(60 + t * 22, () => {
      slab(-110, 63, 252, 86, 17, paper, black)
      dot(-68, 106, 24, ink)
      line(
        [
          [-80, 106],
          [-70, 116],
          [-54, 95],
        ],
        paper,
        4,
      )
      line(
        [
          [-22, 97],
          [112, 97],
        ],
        black,
        5,
      )
      line(
        [
          [-22, 115],
          [67, 115],
        ],
        black,
        2,
      )
    })
  } else if (plate === 2) {
    // Three independently wired layers of a system.
    const { layer, project } = view(0, 0.99, 0)
    const gap = 112 + t * 30
    for (let i = -1; i <= 1; i++) {
      for (let z = -14; z <= 0; z += 3.5)
        layer(i * gap + z, () => {
          ctx.rotate(0.72 + lean + i * t * 0.18)
          slab(-155, -155, 310, 310, 20)
          if (z !== 0) return
          for (let j = -4; j <= 4; j++) {
            for (let k = 0; k < 4; k++) {
              ctx.rotate(PI / 2)
              const y = j * 15
              line(
                [
                  [56, y],
                  [83, y],
                  [105, y * 1.5],
                  [130, y * 1.5],
                ],
                ink,
                1.6,
              )
              dot(130, y * 1.5, 3, paper, ink, 1.6)
            }
          }
          slab(-62, -62, 124, 124, 8, ink)
          slab(-46, -46, 92, 92, 4, spot, black)
          for (let j = -36; j <= 36; j += 4)
            line(
              [
                [j, -36],
                [j, 36],
              ],
              black,
              1,
            )
        })
      if (i < 1)
        for (const x of [-175, 0, 175]) {
          const y = x === 0 ? 175 : 0
          line([project(x, y, i * gap), project(x, y, (i + 1) * gap)], black, 1.5)
          dot(...project(x, y, i * gap), 5, black)
        }
    }
  } else if (plate === 3) {
    // Sampled data points become a continuous surface.
    ctx.scale(0.9, 0.9)
    const { project } = view(-0.52 + lean, 0.78 + t * 0.16, -0.16)
    for (let j = -24; j <= 24; j++) {
      const row: Point[] = []
      for (let i = -24; i <= 24; i++) {
        const z = 87 * sin(i / 8 + t) * cos(j / 8) + 38 * cos((i + j) / 7)
        const p = project(i * 8, j * 8, z)
        if (j % 6 === 0 && i % 6 === 0) line([project(i * 8, j * 8, -84), p], ink, 0.6)
        if (i < -7) dot(...p, 1.7, ink)
        else row.push(p)
        if (i % 12 === 0 && j % 12 === 0) dot(...p, 5, spot, black)
      }
      line(row, ink, 1.25)
    }
  } else if (plate === 4) {
    // A torus swept from circular sections, sorted by camera depth.
    const { project } = view(0, 0.84 + t * 0.46, -0.56 + lean)
    const rings = Array.from({ length: 160 }, (_, i) => (tau * i) / 160).sort((a, b) => sin(a) - sin(b))
    for (const a of rings) {
      const ring: Point[] = []
      for (let i = 0; i <= 64; i++) {
        const b = (tau * i) / 64
        const r = 153 + 73 * cos(b)
        ring.push(project(r * cos(a), r * sin(a), 73 * sin(b) + 48 * sin(3 * a + t)))
      }
      line(ring, ink, 1.4, paper)
    }
  } else {
    const { layer } = view(-0.3 + lean, 0.51 + t * 0.2, -0.52)
    for (const side of [-1, 1]) {
      for (let z = -36; z <= 0; z += 3)
        layer(z, () => {
          ctx.translate(side * 124, 0)
          ctx.rotate(side * t * 0.72 + (side === 1 ? (-0.12 * tau) / 16 : 0))
          const teeth: Point[] = []
          for (let i = 0; i < 16; i++) {
            for (const [offset, r] of [
              [0, 111],
              [0.12, 137],
              [0.5, 137],
              [0.62, 111],
            ]) {
              const a = (tau * (i + offset)) / 16
              teeth.push([r * cos(a), r * sin(a)])
            }
          }
          line(teeth, ink, 1.4, paper)
          if (z !== 0) return
          for (let r = 96; r >= 40; r -= 3) dot(0, 0, r, paper, ink)
          dot(0, 0, 31, spot, black, 2)
          dot(0, 0, 12, black)
        })
    }
  }
}

export default function ContourPrint({
  plate,
  ink,
  motion,
  cursor,
}: {
  plate: number
  ink: string
  motion: boolean
  cursor: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let frame = 0,
      visible = false,
      lean = 0,
      target = 0
    function paint() {
      frame = 0
      if (!visible || !ctx) return
      const box = canvas.getBoundingClientRect()
      const width = Math.round(box.width * Math.min(devicePixelRatio, 2))
      if (canvas.width !== width) {
        canvas.width = width
        canvas.height = Math.round((width * 540) / 660)
      }
      const scale = width / 660
      ctx.resetTransform()
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.setTransform(scale, 0, 0, scale, width / 2, canvas.height / 2)
      const t = motion ? (innerHeight - 2 * box.top - box.height) / (innerHeight + box.height) : 0
      lean += (target - lean) * 0.18
      engrave(ctx, plate, ink, t, lean)
      if (Math.abs(target - lean) > 0.001) schedule()
    }
    function schedule() {
      if (visible && !frame) frame = requestAnimationFrame(paint)
    }
    function move(e: PointerEvent) {
      if (e.pointerType === 'touch') return
      target = e.type === 'pointerleave' ? 0 : (e.offsetX / canvas.clientWidth - 0.5) * 0.42
      schedule()
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      schedule()
    })
    observer.observe(canvas)
    window.addEventListener('resize', schedule)
    if (motion) window.addEventListener('scroll', schedule)
    if (motion && cursor) {
      canvas.addEventListener('pointermove', move)
      canvas.addEventListener('pointerleave', move)
    }
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('scroll', schedule)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerleave', move)
    }
  }, [plate, ink, motion, cursor])
  return <canvas ref={ref} width="660" height="540" aria-hidden="true" />
}
