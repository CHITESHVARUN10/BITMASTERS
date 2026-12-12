import * as T from 'three'
import { mountScene } from './scene'

// Parametric trefoil. A single closed tube passes over and under itself three times.
class Trefoil extends T.Curve<T.Vector3> {
  constructor() {
    super()
  }
  getPoint(t: number, target = new T.Vector3()) {
    const a = t * Math.PI * 2
    return target.set(
      Math.sin(a) + 2 * Math.sin(2 * a),
      Math.cos(a) - 2 * Math.cos(2 * a) + 0.5,
      -0.96 * Math.sin(3 * a),
    )
  }
}
const vertex = `
 varying vec3 n;
 varying vec3 pos;
 varying vec2 coords;
 varying float exposure;
 attribute float ambient;
 void main(){
   n=normalMatrix*normal;
   pos=(modelViewMatrix*vec4(position,1.)).xyz;
   coords=uv;
   exposure=ambient;
   gl_Position=projectionMatrix*vec4(pos,1.);
 }`

// Long studio lights reflected across the fluted glass. Filter the grooves
// at grazing angles so the hairlines don't flicker as the object turns.
const fragment = `
 varying vec3 n;
 varying vec3 pos;
 varying vec2 coords;
 varying float exposure;
 uniform float clock;
 uniform vec3 dye;
 uniform vec3 edge;
 float strip(float x,float width){return exp(-x*x/(width*width));}
 void main(){
   vec3 N=normalize(n);
   vec3 V=normalize(vec3(-pos.xy*.038,1.));
   float rim=1.-max(dot(N,V),0.);
   float u=coords.x*6.283185;
   float v=coords.y*6.283185;
   float groove=v*64.+sin(u*3.)*12.;
   float clarity=1.-smoothstep(.75,3.15,fwidth(groove));
   float ridge=cos(groove)*clarity;
   vec3 R=reflect(-V,N);
   float h=R.y+.19*R.x+.16*sin(3.*R.z+clock*.21)+.036*ridge;
   float k=R.x+.28*R.z+.08*sin(clock*.3+u*3.);
   vec3 pearl=mix(vec3(1.),dye,.28);
   float front=smoothstep(-19.4,-16.8,pos.z);
   vec3 color=mix(vec3(.004,.004,.012),dye,.036+.38*strip(h-.26,.44));
   color+=dye*(.34*strip(k+.78,.26)+.72*strip(h+.53,.135));
   color+=edge*(.27*strip(k-.52,.19)+.68*strip(h-.64,.13));
   color+=pearl*(1.3*strip(h-.78,.08)+.9*strip(k+.67,.042)+.41*strip(h+.45,.024));
   color+=vec3(1.)*(strip(k-.84,.037)+.83*strip(h-.33,.018));
   color*=.78+.22*ridge;
   color+=.24*pearl*pow(max(ridge,0.),6.);
   color+=pow(rim,2.5)*(.47*pearl+edge*.46);
   color*=exposure*(.39+.61*front);
   gl_FragColor=vec4(color,1.);
   #include <colorspace_fragment>
 }`

// Estimate occlusion against the other two lobes once, in object space.
function flutedGlass(path: Trefoil) {
  const geometry = new T.TubeGeometry(path, 480, 0.78, 96, true)
  const points = path.getSpacedPoints(48)
  const { position, normal } = geometry.attributes
  const light = new Float32Array(position.count)
  const p = new T.Vector3(),
    n = new T.Vector3(),
    delta = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    n.fromBufferAttribute(normal, i)
    let shade = 0
    for (const point of points) {
      delta.subVectors(point, p)
      const d = delta.length()
      shade = Math.max(shade, (n.dot(delta) / d) * Math.max(0, 1 - (d - 0.78) / 1.7))
    }
    light[i] = 1 - 0.86 * shade
  }
  geometry.setAttribute('ambient', new T.BufferAttribute(light, 1))
  return geometry
}

export function createHalo(host: HTMLElement, motion: boolean, accent: string) {
  return mountScene(host, motion, 7.65, 7.45, ({ scene, canvas, invalidate, reduced }) => {
    const finishes = [
      [new T.Color(accent).multiply(new T.Color(0.35, 0.25, 1)), new T.Color('#9edfff')],
      [new T.Color('#8c98ae'), new T.Color('#d4e6ff')],
      [new T.Color('#e85724'), new T.Color('#ffc77b')],
    ]
    let finish = 0,
      settling = 0
    const piece = new T.Group()
    const material = new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        clock: { value: 0 },
        dye: { value: finishes[0][0].clone() },
        edge: { value: finishes[0][1].clone() },
      },
    })
    const knot = new T.Mesh(flutedGlass(new Trefoil()), material)
    const curve = new Trefoil().getPoints(64)
    const bounds = new T.Box3(),
      point = new T.Vector3()
    piece.add(knot)
    scene.add(piece)
    let angleX = 0,
      angleY = 0,
      x = 0,
      y = 0,
      lastX = 0,
      lastY = 0,
      drag = false,
      paused = reduced,
      phase = 0
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId)
      drag = true
      lastX = e.clientX
      lastY = e.clientY
    }
    canvas.onlostpointercapture = () => {
      drag = false
    }
    canvas.onpointermove = (e) => {
      if (!drag) return
      angleY += (e.clientX - lastX) * 0.011
      angleX += (e.clientY - lastY) * 0.011
      lastX = e.clientX
      lastY = e.clientY
      invalidate()
    }
    const input = (e: Event) => {
      const cmd = (e as CustomEvent).detail
      if (cmd.startsWith('finish')) {
        const next = Number(cmd.slice(6))
        if (!finishes[next]) return
        finish = next
        settling = reduced ? 0 : 0.65
      }
      if (cmd === 'pause') paused = true
      if (cmd === 'play') paused = false
      if (cmd === 'spin') angleY += (Math.PI * 2) / 3
      if (cmd === 'Home') {
        angleX = 0
        angleY = 0
      }
      if (cmd === 'ArrowLeft') angleY -= 0.22
      if (cmd === 'ArrowRight') angleY += 0.22
      if (cmd === 'ArrowUp') angleX -= 0.22
      if (cmd === 'ArrowDown') angleX += 0.22
      invalidate()
    }
    host.addEventListener('halo', input)
    return {
      draw(_, dt, scroll) {
        if (!paused) phase += dt
        const ease = reduced ? 1 : 1 - Math.exp(-dt * 11)
        x += (angleX - x) * ease
        y += (angleY - y) * ease
        material.uniforms.clock.value = phase
        const { dye, edge } = material.uniforms
        settling = Math.max(0, settling - dt)
        dye.value.lerp(finishes[finish][0], settling ? ease : 1)
        edge.value.lerp(finishes[finish][1], settling ? ease : 1)
        piece.rotation.set(
          0.31 + Math.sin(phase * 0.32) * 0.22 + x + scroll * 2.4,
          -0.38 + Math.sin(phase * 0.31) * 0.38 + y + scroll * 1.7,
          Math.PI - 0.38 + 0.12 * Math.sin(phase * 0.3) + scroll * 0.6,
        )
        // Centre the silhouette independently of the angle of the knot.
        bounds.makeEmpty()
        for (const v of curve) bounds.expandByPoint(point.copy(v).applyQuaternion(piece.quaternion))
        const scale = Math.min(
          1,
          5.68 / Math.max(bounds.max.x - bounds.min.x, bounds.max.y - bounds.min.y),
        )
        piece.position.copy(bounds.getCenter(point)).multiplyScalar(-scale)
        piece.position.z = 0
        piece.scale.setScalar(scale)
        return !paused || settling > 0 || Math.abs(x - angleX) + Math.abs(y - angleY) > 0.0005
      },
      dispose() {
        host.removeEventListener('halo', input)
      },
    }
  })
}
