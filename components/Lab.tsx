'use client'
import { useEffect, useRef } from 'react'

// Sample edges in object space. Stable particle indices keep the transitions reversible.
type Point = [number, number, number]
function shape(index: number) {
  const points: Point[] = []
  function segment(a: Point, b: Point) {
    const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 28)
    for (let i = 0; i < n; i++) points.push(a.map((v, k) => v + ((b[k] - v) * i) / n) as Point)
  }
  function frame(w: number, h: number, z: number, x = 0, y = 0) {
    const p: Point[] = [
      [-w + x, h + y, z],
      [w + x, h + y, z],
      [w + x, -h + y, z],
      [-w + x, -h + y, z],
    ]
    p.forEach((v, k) => segment(v, p[(k + 1) % 4]))
  }
  if (index === 0) {
    for (let i = 0; i < 4; i++) {
      const z = i * 0.25 - 0.375
      frame(1.45, 0.94, z)
      segment([-1.45, 0.62, z], [1.45, 0.62, z])
    }
    frame(0.49, 0.54, 0.38, -0.76, -0.16)
    for (let i = 0; i < 7; i++)
      segment([-0.02, 0.33 - i * 0.13, 0.38], [1.2 - (i % 3) * 0.12, 0.33 - i * 0.13, 0.38])
  } else if (index === 1) {
    for (let i = -3; i <= 3; i++) frame(0.71, 1.36, 0.045 * i)
    frame(0.62, 1.1, 0.14)
    frame(0.22, 0.04, 0.15, 0, 1.23)
    for (let i = 0; i < 4; i++) frame(0.5, 0.14, 0.16, 0, 0.75 - i * 0.48)
  } else if (index === 2) {
    for (let i = 0; i < 5; i++) {
      const x = Math.sin((2 * Math.PI * i) / 5) * 0.92,
        y = Math.cos((2 * Math.PI * i) / 5) * 0.92
      for (let j = 0; j < 5; j++) frame(0.47, 0.32, -0.5 + i * 0.22 + 0.03 * j, x, y)
      segment([0, 0, 0], [x, y, -0.5 + i * 0.22])
    }
  } else if (index === 3) {
    for (let i = 0; i < 1700; i++) {
      const y = 1 - i / 850,
        r = Math.sqrt(1 - y * y),
        t = i * 2.39996
      points.push([r * Math.cos(t) * 1.34, 1.34 * y, r * Math.sin(t) * 1.34])
    }
  } else if (index === 4) {
    for (const rad of [0.48, 0.76, 1.04]) {
      for (const z of [-rad, rad]) frame(rad, rad, z)
      for (const x of [-rad, rad]) for (const y of [-rad, rad]) segment([x, y, -rad], [x, y, rad])
    }
  } else {
    for (let i = 0; i < 1800; i++) {
      const t = (i * Math.PI) / 900,
        r = 1 + 0.36 * Math.cos(3 * t)
      points.push([r * Math.cos(2 * t), r * Math.sin(2 * t), 0.66 * Math.sin(3 * t)])
    }
  }
  return Array.from({ length: 1600 }, (_, i) => points[Math.floor((i * points.length) / 1600)])
}
export default function Lab({
  active,
  accent,
  motion,
}: {
  active: number
  accent: string
  motion: boolean
}) {
  const node = useRef<HTMLCanvasElement>(null),
    target = useRef(active)
  useEffect(() => {
    target.current = active
    node.current?.dispatchEvent(new Event('change'))
  }, [active])
  useEffect(() => {
    const el = node.current!,
      ctx = el.getContext('2d')!
    const reduced = !motion || matchMedia('(prefers-reduced-motion: reduce)').matches
    const shapes = Array.from({ length: 6 }, (_, i) => shape(i))
    const particles = shapes[target.current].map((p) => p.slice())
    let frame = 0,
      visible = false,
      tiltX = 0.26,
      tiltY = -0.52,
      x = 0.26,
      y = -0.52,
      t = 0
    const wake = () => {
      if (!frame && visible) frame = requestAnimationFrame(draw)
    }
    function draw() {
      frame = 0
      if (!visible) return
      t += 0.008
      x += (tiltX - x) * 0.09
      y += (tiltY - y) * 0.09
      const a = y + (reduced ? 0 : Math.sin(t) * 0.28),
        b = x + (reduced ? 0 : Math.cos(t) * 0.09)
      const cos = Math.cos(a),
        sin = Math.sin(a),
        c = Math.cos(b),
        s = Math.sin(b)
      ctx.clearRect(0, 0, 980, 820)
      const ink = getComputedStyle(el).color
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i],
          dest = shapes[target.current][i]
        for (let j = 0; j < 3; j++) p[j] += (dest[j] - p[j]) * (reduced ? 1 : 0.062 + (i % 9) * 0.004)
        const q = p[0] * cos + p[2] * sin,
          r = p[2] * cos - p[0] * sin,
          u = p[1] * c - r * s,
          z = p[1] * s + r * c
        const f = 215 / (1 - z * 0.085)
        ctx.globalAlpha = Math.min(1, Math.max(0.14, 0.69 + z * 0.35))
        ctx.fillStyle = i % 6 === 0 || z > 0.8 ? accent : ink
        ctx.beginPath()
        ctx.arc(490 + q * f, 410 - u * f, 2.6 + z * 0.8, 0, Math.PI * 2)
        ctx.fill()
      }
      if (!reduced) wake()
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      wake()
    })
    observer.observe(el)
    el.onpointermove = (e) => {
      if (reduced) return
      tiltY = (e.offsetX / el.clientWidth - 0.5) * 2
      tiltX = (0.5 - e.offsetY / el.clientHeight) * 1.7
    }
    el.onpointerleave = () => {
      tiltY = -0.52
      tiltX = 0.26
    }
    el.addEventListener('change', wake)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      el.removeEventListener('change', wake)
    }
  }, [accent, motion])
  return <canvas className="lab" width="980" height="820" ref={node} aria-hidden />
}
