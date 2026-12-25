import * as T from 'three'
import { TAU, randomSeed } from '../paint.js'

// The jet is parameterised by time of flight, not arc length. Ripples in
// the column, the streaks of light and individual beads accelerate together.
export function cascade(w, z, spouts) {
  const positions = [],
    flow = [],
    index = [],
    drops = []
  const r = randomSeed(spouts.length + 6381)
  const sides = w.cpu ? 7 : 10,
    rows = w.cpu ? 48 : 76
  for (const [x, d, lip, end, h, width] of spouts) {
    const duration = Math.sqrt((2 * h) / 9.81),
      offset = r(0, TAU)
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
  const material = new T.ShaderMaterial({
    uniforms: { time: w.uniforms.time },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
    uniform float time;
    attribute vec4 flow;
    varying vec3 thread;
    void main(){
      float phase=flow.x-time+flow.z;
      float a=flow.y;
      float f=phase*18.+.8*sin(phase*7.+a);
      vec3 p=position;
      p.xz+=flow.w*vec2(.027*sin(f+a),.022*cos(f*1.7-a));
      thread=vec3(phase,cos(a+flow.w*4.),flow.w);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `
    varying vec3 thread;
    void main(){
     float t=thread.x;
     float stripe=thread.y;
     float swell=.5+.5*sin(t*22.+2.3*sin(t*9.)+stripe*3.);
     float fleck=pow(.5+.5*cos(t*42.+stripe*6.+sin(t*16.)),5.);
     float pearl=smoothstep(.91,1.,thread.z);
     float light=clamp(.18+.21*stripe+.39*swell+.61*fleck+.36*pearl,0.,1.);
     gl_FragColor=vec4(mix(vec3(.26,.52,.57),vec3(.99,.99,.87),light),.3+.62*light);
    }`,
  })
  const jet = new T.Mesh(g, material)
  jet.name = 'Падающая вода'
  jet.position.z = z
  const spray = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xf2fded, transparent: true, depthWrite: false, opacity: 0.81 }),
    drops.length
  )
  spray.name = 'Брызги'
  spray.frustumCulled = false
  spray.instanceMatrix.setUsage(T.DynamicDrawUsage)
  jet.add(spray)
  const ripples = []
  for (const [x, d, , end, , width] of spouts) {
    for (let i = 0; i < 3; i++) {
      const ring = new T.Mesh(
        new T.RingGeometry(0.964, 1, 46),
        new T.MeshBasicMaterial({
          color: 0xe8f8d5,
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
        })
      )
      ring.rotation.x = -Math.PI / 2
      ring.position.set(x * end, 0.023, d * end)
      jet.add(ring)
      ripples.push({ ring, i, width })
    }
  }
  const pose = new T.Object3D()
  function pour(t) {
    for (const { ring, i, width } of ripples) {
      const u = (t * 0.64 + i / 3) % 1
      ring.scale.setScalar(width + 0.036 + u * 1.17)
      ring.material.opacity = 0.68 * (1 - u) ** 2
    }
    for (let j = 0; j < drops.length; j++) {
      const { splash, x, d, lip, end, h, width, duration, phase, angle, size, reach, speed } = drops[j]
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
