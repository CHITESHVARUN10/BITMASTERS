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
 void main(){
   n=normalMatrix*normal;
   pos=(modelViewMatrix*vec4(position,1.)).xyz;
   coords=uv;
   gl_Position=projectionMatrix*vec4(pos,1.);
 }`
// Soft boxes reflected in the curved surface. Thin-film bands follow the viewing angle.
const fragment = `
 varying vec3 n;
 varying vec3 pos;
 varying vec2 coords;
 uniform float clock;
 uniform vec3 tint;
 uniform float detail;
 float band(float x,float w){return exp(-x*x/(w*w));}
 void main(){
   vec3 N=normalize(n);
   vec3 V=normalize(vec3(-pos.xy*.055,1.));
   vec3 R=reflect(-V,N);
   float grazing=1.-max(dot(N,V),0.);
   float u=coords.x*6.283185;
   float ripple=sin(u*3.+clock*.48);
   float h=R.y+.32*R.x+.18*sin(R.z*4.+clock*.2)+.17*ripple;
   float phase=1.9*R.x+1.3*R.z+grazing*5.+ripple*.93+clock*.22;
   vec3 film=.53+.47*cos(phase+vec3(1.3,3.6,5.35));
   vec3 silver=mix(vec3(.82,.91,1.),tint,.45);
   vec3 color=vec3(.008,.008,.048)+(.10+.27*R.z*R.z)*film*vec3(.64,.75,1.);
   color*=.27+.73*smoothstep(-.28,.32,h);
   color+=vec3(.042,.016,.16)*(1.1+R.x);
   color+=silver*(1.19*band(h-.59,.175)+.67*band(h+.61,.12));
   color+=vec3(.38,.81,1.)*band(h+.48,.038);
   color+=vec3(.55,.33,.98)*band(h+.08,.16)*(.6+.45*R.y);
   color+=film*(band(R.x+.2*R.z+.72,.095)+band(h-.25,.095))*.77;
   color+=silver*(band(R.x+.25*R.z-.74,.13)*1.3+band(h-.19,.025)*.55);
   color+=band(h-.74,.04)*vec3(1.);
   color+=pow(grazing,2.8)*(.52*film+.69*silver);
   color+=band(grazing-.78,.034)*vec3(.2,.4,.59);
   float seam=abs(fract(coords.x*3.+.16)-.5);
   color*=1.-detail*.65*band(seam,.0021);
   color+=detail*band(seam-.004,.0012)*.54;
   color*=.65+.35*smoothstep(-19.,-16.,pos.z);
   gl_FragColor=vec4(color,1.);
   #include <colorspace_fragment>
 }`
export function createHalo(host: HTMLElement, motion: boolean, accent: string) {
  return mountScene(host, motion, 8.8, 7.8, ({ scene, canvas, invalidate, reduced }) => {
    const piece = new T.Group()
    const material = new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: { clock: { value: 0 }, tint: { value: new T.Color(accent) }, detail: { value: 1 } },
    })
    const knot = new T.Mesh(new T.TubeGeometry(new Trefoil(), 384, 0.682, 64, true), material)
    const curve = new Trefoil().getPoints(64)
    const bounds = new T.Box3(),
      point = new T.Vector3()
    piece.add(knot)
    scene.add(piece)
    const beadMaterial = material.clone()
    beadMaterial.uniforms.detail.value = 0
    const beads = [0.18, 0.09, 0.245].map((size) => {
      const mesh = new T.Mesh(new T.SphereGeometry(size, 32, 22), beadMaterial)
      scene.add(mesh)
      return mesh
    })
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
        beadMaterial.uniforms.clock.value = phase
        piece.rotation.set(
          0.13 + Math.sin(phase * 0.35) * 0.14 + x + scroll * 2.4,
          -0.11 + Math.sin(phase * 0.41) * 0.29 + y + scroll * 1.7,
          Math.PI + 0.32 + 0.12 * Math.sin(phase * 0.3) + scroll * 0.6,
        )
        // Keep the asymmetric silhouette centred between the two headline fragments.
        bounds.makeEmpty()
        for (const v of curve) bounds.expandByPoint(point.copy(v).applyQuaternion(piece.quaternion))
        piece.position.copy(bounds.getCenter(point)).multiplyScalar(-0.92)
        piece.position.z = 0
        piece.scale.setScalar(1 + scroll * 0.22)
        beads.forEach((m, i) => {
          const a = [0.38, 2.78, 3.56][i] + 0.14 * Math.sin(phase * 0.28 + i)
          m.position.set(3.99 * Math.cos(a), 3.2 * Math.sin(a), 1.6 * Math.sin(a * 2))
        })
        return !paused || Math.abs(x - angleX) + Math.abs(y - angleY) > 0.0005
      },
      dispose() {
        host.removeEventListener('halo', input)
      },
    }
  })
}
