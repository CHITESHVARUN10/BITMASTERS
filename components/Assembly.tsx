'use client'
import { useEffect, useRef, useState } from 'react'
import { mark } from '@/lib/content'
import { Rotate3D, Layers, Box, RotateCcw } from 'lucide-react'

export default function Assembly({ accent, motion }: { accent: string; motion: boolean }) {
  const mount = useRef<HTMLDivElement>(null),
    expanded = useRef(false)
  const [open, setOpen] = useState(false),
    [failed, setFailed] = useState(false)
  useEffect(() => {
    let disposed = false,
      cleanup = () => {}
    const host = mount.current!
    Promise.all([import('three'), import('three/examples/jsm/geometries/RoundedBoxGeometry.js')])
      .then(([T, { RoundedBoxGeometry }]) => {
        if (disposed) return
        const renderer = new T.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: 'low-power',
        })
        const canvas = renderer.domElement
        host.appendChild(canvas)
        const scene = new T.Scene(),
          group = new T.Group()
        scene.add(group)
        const cam = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 60)
        cam.position.z = 15
        const textures: import('three').Texture[] = []
        function painted(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
          const el = document.createElement('canvas')
          el.width = w
          el.height = h
          draw(el.getContext('2d')!)
          const t = new T.CanvasTexture(el)
          t.colorSpace = T.SRGBColorSpace
          t.anisotropy = 8
          textures.push(t)
          return t
        }
        const env = painted(1024, 512, (c) => {
          const g = c.createLinearGradient(0, 0, 0, 512)
          for (const [p, color] of [
            [0, '#fff'],
            [0.22, '#e3e6ef'],
            [0.38, '#777980'],
            [0.45, '#161719'],
            [0.52, '#333438'],
            [0.54, '#d5d5d5'],
            [0.72, '#414141'],
            [1, '#aaa'],
          ] as const)
            g.addColorStop(p, color)
          c.fillStyle = g
          c.fillRect(0, 0, 1024, 512)
          for (const x of [0, 190, 405, 532, 770, 944]) {
            c.fillStyle = '#fff'
            c.fillRect(x, 80, 50, 286)
            c.fillRect(x + 55, 80, 4, 286)
            c.fillStyle = '#15151a'
            c.fillRect(x + 65, 106, 64, 232)
          }
        })
        env.mapping = T.EquirectangularReflectionMapping
        scene.environment = env
        const surface = painted(1024, 1024, (c) => {
          c.fillStyle = '#d9dadc'
          c.fillRect(0, 0, 1024, 1024)
          for (let i = 0; i < 80000; i++) {
            c.fillStyle = Math.random() > 0.5 ? '#00000009' : '#ffffff28'
            c.fillRect(Math.random() * 1024, Math.random() * 1024, Math.random() * 68, 1)
          }
        })
        const badge = painted(1024, 1024, (c) => {
          c.save()
          c.translate(358, 348)
          c.scale(8, 8)
          const path = new Path2D(mark)
          c.fillStyle = 'white'
          c.translate(0, 4)
          c.fill(path)
          c.translate(0, -4)
          const grad = c.createLinearGradient(0, 0, 36, 36)
          grad.addColorStop(0, '#070708')
          grad.addColorStop(0.55, '#38393d')
          grad.addColorStop(1, '#101112')
          c.fillStyle = grad
          c.fill(path)
          c.restore()
          c.fillStyle = '#4a4b50'
          c.font = '600 20px monospace'
          c.fillText('BM—03   /   ASSEMBLY', 112, 905)
          for (let i = 0; i < 45; i++) c.fillRect(703 + i * 4.6, 881, i % 3 === 0 ? 3 : 1, 26)
          for (const x of [78, 946])
            for (const y of [78, 946]) {
              c.beginPath()
              c.arc(x, y, 15, 0, 7)
              c.fillStyle = '#545559'
              c.fill()
              c.strokeStyle = '#fff'
              c.lineWidth = 2
              c.stroke()
              c.beginPath()
              c.arc(x, y, 11, 0, 7)
              c.fillStyle = '#a0a2a6'
              c.fill()
              c.beginPath()
              for (let i = 0; i <= 6; i++)
                c.lineTo(x + 6 * Math.cos((i * Math.PI) / 3), y + 6 * Math.sin((i * Math.PI) / 3))
              c.fillStyle = '#313235'
              c.fill()
            }
        })
        const standard = (color: string, metalness = 0.8, roughness = 0.26) =>
          new T.MeshStandardMaterial({ color, metalness, roughness })
        const silver = standard('#f5f5f6', 0.7, 0.32)
        silver.map = surface
        const steel = standard('#eeeeef', 0.95, 0.17),
          dark = standard('#343538', 0.62, 0.26),
          black = standard('#121315', 0.48, 0.28)
        const core = standard(accent, 0.23, 0.17)
        core.emissive.set(accent)
        core.emissiveIntensity = 0.46
        const glow = new T.MeshBasicMaterial({
          color: new T.Color(accent).lerp(new T.Color('#ffedb8'), 0.46),
        })
        const edge = new T.MeshBasicMaterial({ color: accent })
        const parts = [new T.Group(), new T.Group(), new T.Group()]
        const [top, mid, base] = parts
        group.add(...parts)
        function box(
          parent: import('three').Object3D,
          w: number,
          h: number,
          d: number,
          r: number,
          m: import('three').Material,
          x = 0,
          y = 0,
          z = 0,
        ) {
          const mesh = new T.Mesh(
            r ? new RoundedBoxGeometry(w, h, d, 5, r) : new T.BoxGeometry(w, h, d),
            m,
          )
          mesh.position.set(x, y, z)
          parent.add(mesh)
          return mesh
        }
        const slab = (
          p: import('three').Object3D,
          w: number,
          h: number,
          r: number,
          m: import('three').Material,
          y = 0,
        ) => box(p, w, h, w, r, m, 0, y)
        slab(top, 3.62, 0.49, 0.145, silver)
        slab(top, 3.55, 0.1, 0.047, steel, -0.225)
        slab(top, 3.42, 0.12, 0.06, black, -0.293)
        const logo = new T.Mesh(
          new T.PlaneGeometry(3.6, 3.6),
          new T.MeshBasicMaterial({ map: badge, transparent: true, depthWrite: false }),
        )
        logo.rotation.x = -Math.PI / 2
        logo.position.y = 0.247
        top.add(logo)
        slab(mid, 3.35, 0.33, 0.122, core)
        slab(mid, 3.36, 0.033, 0.016, glow, -0.04)
        slab(mid, 3.18, 0.053, 0.025, edge, 0.168)
        slab(mid, 3.2, 0.045, 0.02, edge, -0.168)
        slab(base, 3.61, 0.51, 0.153, dark)
        slab(base, 3.49, 0.1, 0.05, black, 0.23)
        slab(base, 3.41, 0.09, 0.042, steel, 0.29)
        slab(base, 3.24, 0.13, 0.06, black, -0.256)
        for (const p of [mid, base]) {
          for (let i = 0; i < 6; i++) {
            const ring = new T.Mesh(
              new T.TorusGeometry(0.32 + i * 0.118, 0.012, 6, 80),
              p === mid ? glow : edge,
            )
            ring.rotation.x = Math.PI / 2
            ring.position.y = p === mid ? 0.2 : 0.35
            p.add(ring)
          }
          for (const x of [-1.29, 1.29])
            for (const z of [-1.29, 1.29]) {
              const pin = new T.Mesh(new T.CylinderGeometry(0.078, 0.078, 0.19, 24), steel)
              pin.position.set(x, p === mid ? 0.22 : 0.37, z)
              p.add(pin)
            }
        }

        // Etched signal paths and solder pads are visible as the board opens.
        const tracks = painted(1024, 1024, (c) => {
          c.strokeStyle = '#343841'
          c.fillStyle = '#c5c7cb'
          c.lineWidth = 4
          for (let j = 0; j < 4; j++) {
            c.save()
            c.translate(512, 512)
            c.rotate((j * Math.PI) / 2)
            for (let i = 0; i < 16; i++) {
              const x = i * 28 - 218,
                y = 330 + (i % 4) * 23
              c.beginPath()
              c.moveTo(x * 0.83, -235)
              c.lineTo(x * 0.83, -280)
              c.lineTo(x, -303)
              c.lineTo(x, -y)
              c.stroke()
              c.beginPath()
              c.arc(x, -y, 7, 0, Math.PI * 2)
              c.fill()
              c.stroke()
            }
            c.restore()
          }
        })
        const pcb = new T.Mesh(
          new T.PlaneGeometry(3.34, 3.34),
          new T.MeshBasicMaterial({ map: tracks, transparent: true, depthWrite: false }),
        )
        pcb.rotation.x = -Math.PI / 2
        pcb.position.y = 0.34
        base.add(pcb)
        for (let i = 0; i < 22; i++) {
          box(base, 0.04, 0.233, 0.026, 0.012, black, -1.39 + i * 0.084, 0, 1.805)
          box(top, 0.024, 0.16, 0.044, 0.011, dark, -1.81, 0, -1.32 + i * 0.076)
        }
        for (let i = 0; i < 3; i++)
          box(base, 0.09, 0.033, 0.024, 0.01, i === 0 ? glow : edge, 1 + i * 0.155, 0, 1.805)
        box(top, 0.54, 0.084, 0.02, 0.01, black, 1.07, 0, 1.81)
        box(top, 0.4, 0.026, 0.025, 0.01, edge, 1.07, 0, 1.815)
        for (const x of [-1, 1]) {
          const light = new T.PointLight(accent, 4, 2.8)
          light.position.set(x * 1.2, 0, 1.83)
          group.add(light)
        }
        const key = new T.DirectionalLight('#ffffff', 2.05)
        key.position.set(-3, 7, 3)
        scene.add(key)
        const back = new T.DirectionalLight('#e3ebff', 1.4)
        back.position.set(4, 4, -4)
        scene.add(back)
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || !motion
        const hero = host.closest<HTMLElement>('.hero')!
        const sequence = hero.parentElement!
        let previous = 0,
          frame = 0,
          dx = 0,
          dy = 0,
          drag = false,
          px = 0,
          py = 0,
          yaw = -0.67,
          pitch = 0.55,
          rx = 0.55,
          ry = -0.67,
          spread = reduced ? 0.32 : 1.24,
          entrance = reduced ? 0 : 1,
          visible = true,
          last = 0
        const resize = new ResizeObserver(() => {
          const w = host.clientWidth,
            h = host.clientHeight
          if (!w || !h) return
          renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
          renderer.setSize(w, h)
          const unit = Math.min(w / 6.15, h / 6.15)
          cam.left = -w / unit / 2
          cam.right = -cam.left
          cam.top = h / unit / 2
          cam.bottom = -cam.top
          cam.updateProjectionMatrix()
          last = 0
          wake()
        })
        const view = new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting
          wake()
        })
        function wake() {
          if (!frame && visible && !disposed) frame = requestAnimationFrame(draw)
        }
        function draw(t: number) {
          frame = 0
          if (!visible) return
          const clamp = (v: number) => Math.min(1, Math.max(0, v))
          const span = sequence.offsetHeight - hero.offsetHeight
          const progress = reduced ? 0 : clamp(scrollY / (span > 0 ? span : innerHeight * 0.92))
          const scroll = progress * progress * (3 - 2 * progress)
          const pull = span > 0 ? scroll : 0
          hero.style.setProperty('--turn', String(pull))
          hero.style.setProperty('--out', String(clamp(1 - pull * 3)))
          hero.style.setProperty('--in', String(clamp((pull - 0.54) * 3)))
          hero.classList.toggle('inspect', pull > 0.46)
          host.tabIndex = pull > 0.46 ? -1 : 0
          const target = expanded.current ? 1.08 : 0.32 + scroll * 0.76
          const elapsed = previous ? Math.max(0, t - previous) : 16
          previous = t
          const ease = reduced ? 1 : 1 - Math.exp(-elapsed / 145)
          const tx = pitch + dy - scroll * 0.44 + pull * (0.55 - pitch - dy),
            ty = yaw + dx + scroll * 3.98 + pull * (-0.67 - yaw - dx)
          rx += (tx - rx) * ease
          ry += (ty - ry) * ease
          spread += (target - spread) * ease
          entrance *= Math.exp(-elapsed / 210)
          group.rotation.set(rx + entrance * 0.36, ry - entrance * 0.82, -0.13 + scroll * 0.13, 'ZXY')
          top.rotation.y = entrance * 0.52
          base.rotation.y = -entrance * 0.46
          mid.rotation.y = Math.sin(scroll * Math.PI) * 0.54
          top.position.y = 0.56 + spread
          base.position.y = -0.56 - spread
          group.scale.setScalar(1 - Math.max(0, spread - 0.4) * 0.125)
          if (
            !last ||
            entrance + Math.abs(rx - tx) + Math.abs(ry - ty) + Math.abs(spread - target) > 0.0004 ||
            reduced
          ) {
            renderer.render(scene, cam)
            last = t
          }
          if (
            !reduced &&
            entrance + Math.abs(rx - tx) + Math.abs(ry - ty) + Math.abs(spread - target) > 0.0004
          )
            wake()
          else previous = 0
        }
        const reset = () => {
          yaw = -0.67
          pitch = 0.55
          dx = 0
          dy = 0
          wake()
        }
        host.addEventListener('resetview', reset)
        host.onkeydown = (e) => {
          if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Home'].includes(e.key)) return
          e.preventDefault()
          if (e.key === 'Home') reset()
          if (e.key === 'ArrowRight') yaw += 0.22
          if (e.key === 'ArrowLeft') yaw -= 0.22
          if (e.key === 'ArrowUp') pitch = Math.min(1.4, pitch + 0.18)
          if (e.key === 'ArrowDown') pitch = Math.max(-1.3, pitch - 0.18)
          wake()
        }
        canvas.onpointerdown = (e) => {
          drag = true
          px = e.clientX
          py = e.clientY
          canvas.setPointerCapture(e.pointerId)
        }
        canvas.onlostpointercapture = () => {
          drag = false
        }
        canvas.onpointermove = (e) => {
          if (drag) {
            yaw += (e.clientX - px) * 0.012
            pitch = Math.min(1.4, Math.max(-1.3, pitch + (e.clientY - py) * 0.01))
            px = e.clientX
            py = e.clientY
          } else if (!reduced) {
            dx = (e.offsetX / host.clientWidth - 0.5) * 0.34
            dy = (e.offsetY / host.clientHeight - 0.5) * 0.18
          }
          wake()
        }
        canvas.onpointerleave = () => {
          dx = dy = 0
          wake()
        }
        const refresh = () => {
          last = 0
          wake()
        }
        window.addEventListener('scroll', wake)
        host.addEventListener('explode', refresh)
        view.observe(host)
        resize.observe(host)
        wake()
        cleanup = () => {
          host.removeEventListener('resetview', reset)
          host.onkeydown = null
          hero.removeAttribute('style')
          hero.classList.remove('inspect')
          window.removeEventListener('scroll', wake)
          host.removeEventListener('explode', refresh)
          resize.disconnect()
          view.disconnect()
          cancelAnimationFrame(frame)
          scene.traverse((m) => {
            if (m instanceof T.Mesh) {
              m.geometry.dispose()
              m.material.dispose()
            }
          })
          textures.forEach((t) => t.dispose())
          renderer.dispose()
          canvas.remove()
        }
      })
      .catch(() => {
        if (!disposed) setFailed(true)
      })
    return () => {
      disposed = true
      cleanup()
    }
  }, [accent, motion])
  return (
    <div className={'exhibit ' + (open ? 'expanded' : '')}>
      <div className="reticle" aria-hidden>
        <i />
        <i />
        <i />
        <i />
      </div>
      <div
        ref={mount}
        className="model"
        role="group"
        tabIndex={failed ? undefined : 0}
        aria-label="BitMasters three-layer assembly. Drag or use arrow keys to rotate. Press Home to reset."
      >
        {failed && (
          <div className="backup">
            <i />
            <i />
            <i>
              <svg viewBox="0 0 40 40">
                <path d={mark} />
              </svg>
            </i>
          </div>
        )}
      </div>
      <div className="model-tools">
        {!failed && (
          <span>
            <Rotate3D size={17} />
            Drag to rotate
          </span>
        )}
        <button
          onClick={() => {
            setOpen(!open)
            expanded.current = !open
            mount.current?.dispatchEvent(new Event('explode'))
          }}
        >
          {open ? <Box size={16} /> : <Layers size={16} />}
          {open ? 'Assemble' : 'Explode view'}
        </button>
        {!failed && (
          <button
            className="resetview"
            aria-label="Reset model rotation"
            title="Reset rotation"
            onClick={() => mount.current?.dispatchEvent(new Event('resetview'))}
          >
            <RotateCcw size={15} />
          </button>
        )}
      </div>
    </div>
  )
}
