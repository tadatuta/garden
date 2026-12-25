import * as T from 'three'
import { Forms, radial } from './forms.js'
import { height, blade } from './land.js'
import { TAU } from './paint.js'

// Local +X is the bill direction. A swan follows a closed ellipse, facing its tangent.
export function swans(world) {
  const { scene, animate, paint } = world,
    body = new Forms(),
    neck = new Forms()
  const white = 0xfff2cb,
    cream = 0xe3d8b8
  body.oval([0, 0.27, 0], [1.047, 0.452, 0.506], white, [0, 0, -0.125], 19)
  for (const i of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      body.oval(
        [-0.15 - j * 0.043, 0.385 + j * 0.059, (0.38 - j * 0.039) * i],
        [0.84, 0.151, 0.131],
        j % 2 ? white : cream,
        [0, 0, -0.24 - 0.036 * j],
        11
      )
    }
  }
  neck.curl(
    [
      [0, 0, 0],
      [0.145, 0.456, 0],
      [0.043, 1.027, 0],
      [0.121, 1.371, 0],
      [0.283, 1.41, 0],
    ],
    [0.263, 0.151, 0.121, 0.132, 0.172],
    white,
    17,
    9
  )
  neck.oval([0.364, 1.43, 0], [0.26, 0.191, 0.161], white)
  neck.rod([0.52, 1.41, 0], [0.898, 1.287, 0], 0.094, 0.02, 0xe35d16)
  for (const i of [-1, 1]) neck.oval([0.464, 1.47, 0.144 * i], [0.048, 0.047, 0.019], 0x2e271e, [], 8)
  const bodyMesh = body.mesh(paint),
    neckMesh = neck.mesh(paint)
  const wake = new T.Mesh(
    new T.RingGeometry(0.962, 1, 42),
    new T.MeshBasicMaterial({ transparent: true, color: 0xffebb3, depthWrite: false, side: T.DoubleSide })
  )
  for (let j = 0; j < 3; j++) {
    const bird = new T.Group(),
      head = neckMesh.clone()
    head.position.set(0.68, 0.329, 0)
    bird.add(bodyMesh.clone(), head)
    bird.scale.setScalar(j === 0 ? 0.74 : 0.51)
    scene.add(bird)
    const rings = []
    for (let i = 0; i < 3; i++) {
      const ring = wake.clone()
      ring.material = wake.material.clone()
      ring.rotation.x = -Math.PI / 2
      rings.push(ring)
      scene.add(ring)
    }
    animate.push((t) => {
      const a = t * 0.082 - j * 0.205 - 0.655,
        dx = 11.38 - 0.55 * j,
        dz = 9.16 - 0.28 * j
      bird.position.set(dx * Math.sin(a), Math.sin(t * 2 + j) * 0.029, -8 + dz * Math.cos(a))
      bird.rotation.y = Math.atan2(dz * Math.sin(a), dx * Math.cos(a))
      head.rotation.y = 0.44 * Math.sin(t * 1.14 + j)
      head.rotation.z = -1.247 * Math.max(0, Math.cos(t * 0.627 + j)) ** 8
      rings.forEach((ring, i) => {
        const h = (t * 0.468 + i / 3) % 1,
          theta = a - 0.056 - 0.176 * h
        ring.position.set(dx * Math.sin(theta), 0.021, -8 + dz * Math.cos(theta))
        ring.scale.setScalar(0.381 + h * 0.724)
        ring.material.opacity = 0.42 * (1 - h)
      })
    })
  }
}

// The membrane is transparent face-on and iridescent at grazing angles.
function bubble(world, x, y, z, s) {
  const material = new T.ShaderMaterial({
    vertexShader: `varying vec3 n,v;
      void main(){vec4 p=modelMatrix*vec4(position,1.);
        n=normal;v=cameraPosition-p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 n,v;
      void main(){
        vec3 view=normalize(v),axis=normalize(n);
        float fresnel=1.-abs(dot(view,axis));
        float glint=pow(max(dot(reflect(-view,axis),normalize(vec3(.42,.65,.7))),0.),84.);
        float streak=pow(max(0.,1.-abs(length(axis.xy-vec2(.0,.1))-.84)),94.);
        vec3 tint=.73+.22*sin(vec3(2.,3.2,6.)+fresnel*12.);
        gl_FragColor=vec4(tint+glint+streak,.034+.628*fresnel*fresnel+glint+streak*.36);
      }`,
    transparent: true,
    depthWrite: false,
  })
  const mesh = new T.Mesh(new T.SphereGeometry(s, 32, 24), material)
  mesh.position.set(x, y, z)
  world.after.push(() => world.scene.add(mesh))
  return mesh
}
export function orchard(world) {
  const { r, scene, paint, block } = world
  const f = new Forms(),
    x = -10,
    z = -21.4,
    y = height(x, z)
  f.oval([x, y + 1.022, z], [2.04, 1.79, 2.061], 0xbd554b, [], 24)
  f.ring([x, y + 2.47, z], 1.42, 0.082, 0xeac48c)
  radial(9, (dx, dz, a) => {
    blade(f, x, y + 2.06, z, a, 0.207, 0.49, 2.61, 0x7d9838)
    f.curl(
      [
        [x + dx * 1.3, y + 2.43, z + dz * 1.3],
        [x + dx * 2, y + 2.46, z + dz * 2],
        [x + dx * 2.7, y + 3.16, z + dz * 2.7],
      ],
      [0.12, 0.036, 0.016],
      0xefbd7c
    )
  })
  block(x, z, 1.96)
  bubble(world, x, y + 4.31, z, 2.53)
  for (let i = 0; i < 17; i++) {
    const a = r(0, TAU),
      d = r(2.74, 5.72),
      h = r(0.76, 4.4),
      s = r(0.122, 0.533)
    const orb = bubble(world, x + d * Math.sin(a), y + h, z + d * Math.cos(a), s)
    world.animate.push((t) => {
      orb.position.y = y + h + 0.65 * Math.sin(a + t * 0.72)
    })
  }
  for (const [x, z, s] of [
    [8, -25, 1.14],
    [12, -24, 0.77],
    [-9, 22, 1.31],
  ]) {
    const y = height(x, z)
    for (let j = 0; j < 6; j++) {
      const a = (j - 2.5) * 0.483,
        d = Math.cos(a) * s
      radial(Math.round(1 + (7 * d) / s), (dx, dz, phi) => {
        const u = phi + j * 0.334
        f.oval(
          [x + d * Math.sin(u), y + 1.14 * s + 1.21 * s * Math.sin(a), z + d * Math.cos(u)],
          [s * 0.436, s * 0.478, s * 0.444],
          r() > 0.4 ? 0x253d64 : 0x3d5583,
          [],
          12
        )
      })
    }
    f.curl(
      [
        [x, y + 2.48 * s, z],
        [x + 0.26, y + 3.49 * s, z + 0.28],
        [x + 1, y + 4.15 * s, z],
      ],
      [0.147, 0.091, 0.016],
      0x493a19
    )
    radial(7, (dx, dz, a) => blade(f, x, y + 2.36 * s, z, a, 0.23, 0.361, 1.73 * s, 0x707e2a))
    block(x, z, 1.36 * s)
  }
  scene.add(f.mesh(paint))
}
