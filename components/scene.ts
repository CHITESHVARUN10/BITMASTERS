import * as T from 'three'

export type Stage = {
  scene: T.Scene
  camera: T.OrthographicCamera
  canvas: HTMLCanvasElement
  invalidate: () => void
  reduced: boolean
}
export type StageBehavior = {
  draw: (time: number, elapsed: number, scroll: number) => boolean
  dispose: () => void
}

// One animation clock per visible canvas. Static scenes only redraw on input.
export function mountScene(
  host: HTMLElement,
  motion: boolean,
  width: number,
  height: number,
  build: (stage: Stage) => StageBehavior,
) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  const canvas = renderer.domElement
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 100)
  camera.position.z = 18
  const reduced = !motion || matchMedia('(prefers-reduced-motion: reduce)').matches
  let visible = false,
    frame = 0,
    clock = 0,
    previous = 0
  function invalidate() {
    if (visible && !frame && !document.hidden) frame = requestAnimationFrame(render)
  }
  const control = build({ scene, camera, canvas, invalidate, reduced })
  function render(now: number) {
    frame = 0
    if (!visible) return
    const delta = previous ? Math.min((now - previous) * 0.001, 0.08) : 0.016
    previous = now
    clock += delta
    const scroll = reduced ? 0 : Math.min(1, window.scrollY / Math.max(innerHeight, 1))
    const animate = control.draw(clock, delta, scroll)
    renderer.render(scene, camera)
    if (animate && !reduced) invalidate()
    else previous = 0
  }
  host.appendChild(canvas)
  const size = new ResizeObserver(() => {
    const w = host.clientWidth,
      h = host.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(2, devicePixelRatio))
    renderer.setSize(w, h)
    const scale = Math.min(w / width, h / height)
    camera.right = w / scale / 2
    camera.left = -camera.right
    camera.top = h / scale / 2
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    invalidate()
  })
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    invalidate()
  })
  observer.observe(host)
  size.observe(host)
  document.addEventListener('visibilitychange', invalidate)
  if (!reduced) window.addEventListener('scroll', invalidate, { passive: true })
  return () => {
    visible = false
    observer.disconnect()
    size.disconnect()
    document.removeEventListener('visibilitychange', invalidate)
    window.removeEventListener('scroll', invalidate)
    cancelAnimationFrame(frame)
    control.dispose()
    const resources = new Set<T.Material | T.BufferGeometry | T.Texture>()
    scene.traverse((m) => {
      if (m instanceof T.Mesh || m instanceof T.Line || m instanceof T.Points) {
        resources.add(m.geometry)
        for (const material of Array.isArray(m.material) ? m.material : [m.material]) {
          resources.add(material)
          for (const texture of Object.values(material))
            if (texture instanceof T.Texture) resources.add(texture)
        }
      }
    })
    resources.forEach((x) => x.dispose())
    renderer.dispose()
    canvas.remove()
  }
}
