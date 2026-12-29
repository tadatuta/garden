import * as T from 'three'
import { cueCycle, crossedCue } from './events.js'
import { rippleFragment } from './ripples.js'
import { TAU, randomSeed } from '../paint.js'

// The jet is parameterised by time of flight, not arc length. Ripples in
// the column, the streaks of light and individual beads accelerate together.
export function cascade(w, z, spouts, impact, firstHit = 0.17) {
  const positions = [],
    flow = [],
    index = [],
    drops = []
  const r = randomSeed(spouts.length + 6381)
  const sides = w.cpu ? 7 : 10,
    rows = w.cpu ? 48 : 76
  const clocks = []
  for (const [id, [x, d, lip, end, h, width]] of spouts.entries()) {
    const duration = Math.sqrt((2 * h) / 9.81),
      offset = r(0, TAU)
    const clock = { period: duration + 0.79 + id * 0.081, delay: firstHit + 0.384 * id, age: 0 }
    clocks.push(clock)
    const origin = positions.length / 3
    for (let j = 0; j <= rows; j++) {
      const u = j / rows,
        rad = width * (0.56 + 0.47 * Math.exp(-7 * u) + 0.56 * u * u)
      const dist = lip + (end - lip) * u
      const slope = Math.atan2(2 * h * u, end - lip)
      for (let i = 0; i < sides; i++) {
        const angle = (i * TAU) / sides,
          across = Math.cos(angle) * rad,
          out = Math.sin(angle) * rad
        const along = dist + out * Math.sin(slope)
        positions.push(
          x * along + d * across,
          h * (1 - u * u) + out * Math.cos(slope),
          d * along - x * across
        )
        flow.push(u * duration, angle, offset, u)
        const k = origin + j * sides + i,
          b = origin + j * sides + ((i + 1) % sides)
        if (j < rows) index.push(k, b, k + sides, b, b + sides, k + sides)
      }
    }
    for (let j = 0; j < (w.cpu ? 47 : 82); j++) {
      const splash = j % 2 === 0
      drops.push({
        splash,
        clock,
        j,
        x,
        d,
        lip,
        end,
        h,
        width,
        duration,
        phase: r(0, 1),
        angle: r(0, TAU),
        size: r(0.009, 0.029),
        reach: r(0.17, 0.62),
        speed: r(0.75, 1.24),
      })
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('flow', new T.Float32BufferAttribute(flow, 4))
  g.setIndex(index)
  g.computeVertexNormals()
  const material = new T.ShaderMaterial({
    uniforms: { time: w.uniforms.time },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
    uniform float time;
    attribute vec4 flow;
    varying vec3 thread,axis,eye;
    void main(){
      float phase=flow.x-time+flow.z;
      float a=flow.y;
      float f=phase*18.+.8*sin(phase*7.+a);
      vec3 p=position;
      p.xz+=flow.w*vec2(.027*sin(f+a),.022*cos(f*1.7-a));
      thread=vec3(phase,cos(a+flow.w*4.),flow.w);
      axis=normalMatrix*normal;
      vec4 vert=modelViewMatrix*vec4(p,1.);
      eye=-vert.xyz;
      gl_Position=projectionMatrix*vert;
    }`,
    fragmentShader: `
    varying vec3 thread,axis,eye;
    void main(){
     float t=thread.x;
     float stripe=thread.y;
     vec3 n=normalize(axis);
     vec3 v=normalize(eye);
     float edge=1.-abs(dot(v,n));
     float swell=.5+.5*sin(t*16.+1.73*sin(t*8.)+stripe*2.5);
     float phase=t*38.+stripe*5.+sin(t*16.);
     float fleck=pow(.5+.5*cos(phase),5.)*(1.-smoothstep(.52,3.1,fwidth(phase)));
     float silk=pow(.5+.5*sin(stripe*10.+t*4.3+swell*1.73),7.);
     vec3 sky=reflect(-v,n);
     float silver=smoothstep(.36,.93,sky.y+.19*sky.x+.47*swell);
     float pearl=smoothstep(.88,1.,thread.z);
     float light=clamp(.067+.22*swell+.49*fleck+.31*silk+.38*silver+.56*edge+.35*pearl,0.,1.);
     vec3 tint=mix(vec3(.14,.405,.48),vec3(.67,.855,.78),light);
     tint=mix(tint,vec3(1.,.99,.853),smoothstep(.62,1.,light));
     gl_FragColor=vec4(tint,.33+.54*light);
    }`,
  })
  const jet = new T.Mesh(g, material)
  jet.name = 'Падающая вода'
  jet.userData.firstHit = firstHit
  jet.position.z = z
  const spray = new T.InstancedMesh(
    new T.OctahedronGeometry(1, w.cpu ? 0 : 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 bead;
      void main(){
        bead=position;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
      fragmentShader: `varying vec3 bead;
      void main(){
        float glint=smoothstep(-.83,.68,normalize(bead).y);
        gl_FragColor=vec4(mix(vec3(.29,.59,.61),vec3(.99,1.,.875),glint),.52+.41*glint);
      }`,
    }),
    drops.length
  )
  spray.name = 'Брызги'
  spray.frustumCulled = false
  spray.instanceMatrix.setUsage(T.DynamicDrawUsage)
  jet.add(spray)
  const ripples = []
  for (const [id, [x, d, , end, , width]] of spouts.entries()) {
    for (let i = 0; i < 3; i++) {
      const ring = new T.Mesh(
        new T.RingGeometry(0.62, 1, 46),
        new T.ShaderMaterial({
          uniforms: { strength: { value: 0 } },
          vertexShader: `uniform float strength;
          varying vec2 p,place;
          varying float amp;
          void main(){
            p=.5*position.xy;
            amp=strength;
            vec4 hit=modelMatrix*vec4(position,1.);
            place=hit.xz;
            gl_Position=projectionMatrix*viewMatrix*hit;
          }`,
          fragmentShader: rippleFragment,
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
        })
      )
      ring.rotation.x = -Math.PI / 2
      ring.position.set(x * end, 0.023, d * end)
      jet.add(ring)
      ripples.push({ ring, i, width, clock: clocks[id] })
    }
  }
  const pose = new T.Object3D()
  const point = new T.Vector3()
  let previous
  function pour(t) {
    // A pearl leaves each mouth one flight-time before its impact.
    // All satellites and concentric rings share that impact and centre.
    if (impact)
      for (const c of clocks) {
        const cycle = cueCycle(t, c.period, c.delay)
        c.age = t - (c.delay + cycle * c.period)
        c.strike = crossedCue(previous, t, c.period, c.delay, 0.18) !== null
      }
    previous = t
    for (const { ring, i, width, clock } of ripples) {
      if (impact) {
        const age = clock.age - i * 0.145
        const u = Math.max(0, age / 1.37)
        ring.visible = age >= 0 && u < 1
        ring.scale.setScalar(width + u * 1.17)
        ring.material.uniforms.strength.value = 0.81 * (1 - u) ** 2
        if (i === 0 && clock.strike) {
          ring.getWorldPosition(point)
          impact(point.x, point.z, width > 0.08 ? 'web' : 'fin', point.y)
        }
        continue
      }
      const u = (t * 0.64 + i / 3) % 1
      ring.scale.setScalar(width + 0.036 + u * 1.17)
      ring.material.uniforms.strength.value = 0.81 * (1 - u) ** 2
    }
    for (let j = 0; j < drops.length; j++) {
      const { splash, x, d, lip, end, h, width, duration, phase, angle, size, reach, speed } = drops[j]
      if (impact) {
        const { age, period } = drops[j].clock,
          k = drops[j].j
        const lag = k === 1 ? 0 : (k % 9) * 0.011
        const elapsed = age < lag ? age + period - lag : age - lag
        const u = splash ? elapsed / (0.46 * speed) : 1 - (period - elapsed) / duration
        const visible = u >= 0 && u <= 1
        const dist = splash ? end : lip + (end - lip) * u
        const a = splash ? u * reach : Math.sin(u * Math.PI) * reach * 0.34
        pose.position.set(
          x * dist + Math.cos(angle) * a,
          splash ? 0.018 + u * (1 - u) * speed * speed : h * (1 - u * u),
          d * dist + Math.sin(angle) * a
        )
        const scale = visible
          ? (k === 1 ? 0.043 : size) * (splash ? 1 - u * 0.84 : Math.min(1, u * 4))
          : 0
        if (!visible) pose.position.set(x * end, 0, d * end)
        pose.scale.set(scale, scale * (splash ? 1.38 : 1.1 + u * 3.2), scale)
        pose.updateMatrix()
        spray.setMatrixAt(j, pose.matrix)
        continue
      }
      const u = (t / (splash ? 0.48 * speed : duration) + phase) % 1
      const dist = splash ? end : lip + (end - lip) * u
      const a = width * 0.68 + (splash ? u : u * u * 0.41) * reach
      pose.position.set(
        x * dist + Math.cos(angle) * a,
        splash ? 0.018 + u * (1 - u) * speed * speed : h * (1 - u * u),
        d * dist + Math.sin(angle) * a
      )
      const scale = size * (splash ? 1 - u * 0.84 : Math.min(1, u * 4))
      pose.scale.set(scale, scale * (splash ? 1.38 : 1.1 + u * 3.2), scale)
      pose.updateMatrix()
      spray.setMatrixAt(j, pose.matrix)
    }
    spray.instanceMatrix.needsUpdate = true
  }
  pour(0)
  w.after.push(() => w.scene.add(jet))
  w.animate.push(pour)
}
