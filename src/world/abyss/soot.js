import { BufferAttribute, BufferGeometry, Points, ShaderMaterial } from 'three'
import { period } from '../cycle.js'

// A dark streak and a fleck of vermilion above the last bird on the
// panel. Scatter a few translucent marks from each release in sky space.
export function soot(w, head, flock) {
  const geometry = new BufferGeometry()
  const positions = [],
    marks = []
  for (const { at, birth, firstAt, firstBirth } of flock) {
    for (const [start, point] of [
      [at, birth],
      [firstAt, firstBirth],
    ]) {
      for (let j = 0; j < 10; j++) {
        positions.push(...point.toArray())
        marks.push(start + 0.014 * j, j, start * 3.73 + j * 2.13)
      }
    }
  }
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('mark', new BufferAttribute(new Float32Array(marks), 3))
  geometry.computeBoundingSphere()
  geometry.boundingSphere.radius += 2
  const beat = { value: 0 }
  const material = new ShaderMaterial({
    uniforms: { beat, period: { value: period }, height: { value: 640 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float beat,period,height;
      attribute vec3 mark;
      varying vec3 stroke;
      void main(){
        float dt=mod(beat-mark.x+period,period);
        float spark=1.-step(2.,mark.y);
        float life=dt/(1.13+sin(mark.z)*.16-spark*.69);
        vec3 p=position+vec3(-.061,.063,0.);
        p+=vec3(-.25*dt+.21*dt*sin(mark.z+dt*2.), dt*(1.08+.22*cos(mark.z))-.27*spark*dt,.053*sin(mark.z)+.19*dt*cos(mark.z));
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        float width=mix(.137+life*.3,.035,spark);
        gl_PointSize=clamp(width*height*projectionMatrix[1][1]/max(.001,-2.*v.z),1.,128.);
        if (life>=1.) gl_Position=vec4(2.,2.,2.,1.);
        stroke=vec3(life,spark,mark.z);
      }`,
    fragmentShader: `
      varying vec3 stroke;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        q.x+=.118*sin(7.*q.y+stroke.z);
        float a=1.-smoothstep(.1,.99,dot(q,q));
        a*=smoothstep(.0,.12,stroke.x)*(1.-smoothstep(.21,1.,stroke.x));
        vec3 c=mix(vec3(.041,.026,.018),vec3(1.,.61,.17),stroke.y);
        gl_FragColor=vec4(c,a*mix(.175,.84,stroke.y));
      }`,
  })
  const trail = new Points(geometry, material)
  trail.position.copy(head.position)
  trail.name = 'Чёрный след в воздухе'
  trail.onBeforeRender = (renderer) => {
    material.uniforms.height.value = renderer.domElement.height
  }
  w.scene.add(trail)
  w.animate.push(() => {
    const t = (beat.value = w.judgement.pose.t)
    trail.visible = t < 1.3 || (t >= 12.81 && t < 15.5) || t >= 30.17
  })
}
