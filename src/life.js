import * as T from 'three'
import { Forms, radial } from './forms.js'
import { height, blade } from './land.js'
import { color, TAU } from './paint.js'

const black = 0x1d2122,
  white = 0xffedcc,
  amber = 0xf5b72c,
  red = 0xd53517

export function finch(world, x, z, s = 1, angle = -2.75) {
  const { scene, paint, animate, block } = world
  const bird = new T.Group(),
    body = new Forms(),
    face = new Forms()
  const feather = 0x74513d,
    feet = 0xb56a3d
  body.oval([0, 1.83, 0], [1.56, 1, 0.925], 0xf7d397, [0, 0, 0.33], 26)
  body.oval([-0.11, 2.16, 0], [1.54, 0.93, 0.92], 0xab7045, [0, 0, 0.32], 26)
  for (const side of [-1, 1]) {
    const h = side * 0.34
    body.rod([0.08, 0.39, h], [0.24, 1.62, h], 0.058, 0.14, feet, 8)
    body.rod([0.08, 0.43, h], [0.18, 0.08, h], 0.065, 0.045, feet, 8)
    for (const j of [-1, 0, 1]) {
      body.curl(
        [
          [0.16, 0.09, h],
          [0.41, 0.1, h + 0.097 * j],
          [0.62, 0.01, h + 0.2 * j],
        ],
        [0.052, 0.038, 0.013],
        feet,
        6
      )
    }
    body.oval([-0.32, 2.04, side * 0.716], [1.449, 0.616, 0.278], black, [0, 0, 0.37], 21)
    for (let j = 0; j < 8; j++) {
      const y = 1.48 + j * 0.119
      body.oval(
        [-0.91, y, side * (0.839 - 0.012 * j)],
        [1.17, 0.116, 0.081],
        j < 2 ? black : 0x333331,
        [0, 0, 0.313 + j * 0.033],
        10
      )
      body.oval(
        [-1.846, y - 0.325 - j * 0.022, side * (0.842 - 0.012 * j)],
        [0.127, 0.06, 0.082],
        white,
        [0, 0, 0.32],
        8
      )
    }
    body.oval([-0.733, 1.971, side * 0.953], [0.269, 0.51, 0.062], amber, [0, 0, -0.13])
    body.oval([0.054, 2.26, side * 0.931], [0.722, 0.394, 0.158], feather, [0, 0, 0.29])
    for (let j = 0; j < 5; j++) {
      body.oval(
        [-0.29 + j * 0.152, 2.094 + j * 0.03, side * 1.05],
        [0.154, 0.057, 0.053],
        0xd1a36a,
        [0, 0, 0.59],
        8
      )
      body.oval(
        [-1.92, 1.28, side * (j * 0.099)],
        [1.18, 0.066, 0.104],
        j === 4 ? white : black,
        [0, side * j * 0.035, 0.21],
        9
      )
    }
  }
  face.oval([0, 0, 0], [0.768, 0.747, 0.74], black, [], 26)
  face.oval([0.18, -0.048, 0], [0.662, 0.65, 0.763], white, [], 24)
  face.oval([0.49, 0.081, 0], [0.548, 0.545, 0.671], red, [], 22)
  for (const side of [-1, 1]) {
    face.oval([0.284, 0.135, side * 0.66], [0.32, 0.142, 0.099], black, [0, 0, 0.111])
    face.oval([0.266, 0.154, side * 0.759], [0.126, 0.128, 0.048], amber)
    face.oval([0.266, 0.154, side * 0.784], [0.107, 0.11, 0.053], 0x030303)
    face.oval([0.303, 0.197, side * 0.836], [0.032, 0.032, 0.013], white, [], 8)
  }
  face.rod([0.793, 0.078, 0], [1.693, -0.022, 0], 0.221, 0.01, 0xf0c791, 14)
  face.rod([0.83, -0.106, 0], [1.652, -0.035, 0], 0.143, 0.005, 0xb57c4d, 14)
  face.rod([1.473, 0.001, 0], [1.72, -0.03, 0], 0.062, 0.001, black)
  const head = face.mesh(paint)
  head.position.set(0.885, 2.865, 0)
  bird.add(body.mesh(paint), head)
  bird.position.set(x, height(x, z), z)
  bird.scale.setScalar(s)
  bird.rotation.y = angle
  scene.add(bird)
  block(x, z, s * 1.21)
  animate.push((t) => {
    head.rotation.y = 0.43 * Math.sin(t * 1.12) + 0.144 * Math.sin(3 * t)
    head.rotation.z = -0.15 - 0.28 * Math.sin(t * 0.67) ** 9 + 0.07 * Math.cos(2.82 * t)
    head.position.y = 2.86 + 0.038 * Math.sin(t * 3)
  })
}

function wing(material, c) {
  const f = new Forms()
  f.curl(
    [
      [0, 0, 0],
      [0.41, 0.16, -0.11],
      [1, 0.26, -0.28],
      [1.39, 0.23, -0.73],
    ],
    [0.115, 0.191, 0.122, 0.006],
    c,
    8,
    5
  )
  const mesh = f.mesh(material)
  mesh.scale.y = 0.29
  return mesh
}
export function flock(world) {
  const { scene, r, paint, animate } = world
  const f = new Forms(),
    c = world.dark ? black : 0x303434
  f.oval([0, 0, 0], [0.125, 0.129, 0.51], c, [], 8)
  f.rod([0, 0.051, 0.42], [0, 0.041, 0.774], 0.088, 0.002, c, 5)
  const torso = f.mesh(paint),
    pinion = wing(paint, c)
  for (let j = 0; j < 36; j++) {
    const bird = new T.Group(),
      l = pinion.clone(),
      right = pinion.clone()
    l.scale.x = -1
    bird.add(torso.clone(), l, right)
    scene.add(bird)
    bird.scale.setScalar(r(0.18, 0.48))
    const radius = r(12, 18),
      h = r(11, 16),
      a = r(-0.81, 0.82) + (j % 2) * 3.141,
      phase = r(0, TAU)
    animate.push((t) => {
      const u = a + 0.162 * t
      bird.position.set(
        radius * Math.sin(u) - 5,
        h + 1.25 * Math.sin(phase + t * 0.65),
        radius * Math.cos(u) - 11
      )
      bird.rotation.y = u + Math.PI / 2
      bird.rotation.z = -0.21
      right.rotation.z = 0.75 * Math.sin(t * 6.94 + phase) * (0.51 + 0.49 * Math.cos(t * 1.25 + phase))
      l.rotation.z = -right.rotation.z
    })
  }
}

export function airFish(world, phase, size = 1) {
  const { scene, animate, paint } = world
  const f = new Forms(),
    body = new T.Group()
  f.oval([0, 0, 0], [2.16, 0.81, 0.681], (x, y) => color(y > 0 ? 0x588197 : 0xd2b38c), [], 24)
  f.oval([1.26, 0, 0], [0.75, 0.656, 0.601], 0x89abb3)
  for (let j = 0; j < 8; j++) {
    for (let k = 0; k < 5; k++) {
      const x = 0.638 - j * 0.262,
        y = 0.48 - k * 0.225,
        z = Math.sqrt(Math.max(0.02, 1 - (x / 2.16) ** 2 - (y / 0.81) ** 2)) * 0.68
      for (const sign of [-1, 1])
        f.oval(
          [x, y, sign * z],
          [0.163, 0.144, 0.042],
          (j + k) % 2 ? 0x86a595 : 0x729387,
          [0, 0, 0.31],
          7
        )
    }
  }
  for (const sign of [-1, 1]) {
    f.oval([1.52, 0.175, sign * 0.519], [0.179, 0.178, 0.065], amber)
    f.oval([1.56, 0.16, sign * 0.559], [0.118, 0.118, 0.05], black)
    f.oval([-0.19, -0.48, sign * 0.608], [0.62, 0.236, 0.085], red, [0, sign * 0.38, 0.68])
    f.oval([-2.13, sign * 0.384, 0], [0.946, 0.298, 0.07], 0xe27945, [0, 0, -sign * 0.64])
    f.curl(
      [
        [0.85, 0.66, 0],
        [0.88, 1.4, 0.36 * sign],
        [0.13, 1.922, 0.409 * sign],
        [-0.51, 1.78, 0.3 * sign],
      ],
      [0.111, 0.06, 0.04, 0.011],
      0xffb332
    )
    f.oval([-0.52, 1.596, 0.3 * sign], [0.168, 0.213, 0.169], red)
  }
  f.oval([2.032, -0.08, 0], [0.18, 0.063, 0.2], 0x874431)
  const l = wing(paint, white),
    right = wing(paint, white)
  l.position.y = right.position.y = 0.5
  l.scale.x = -1
  body.add(f.mesh(paint), l, right)
  body.scale.setScalar(size)
  scene.add(body)
  animate.push((t) => {
    const a = t * 0.122 + phase
    body.position.set(Math.sin(a) * 18, 7.4 + Math.sin(a * 4) * 1.48, -8 - Math.cos(a) * 13)
    body.rotation.y = -a
    body.rotation.z = 0.097 * Math.sin(4 * a)
    right.rotation.set(0.1, Math.PI / 2, 0.89 + 0.54 * Math.sin(t * 4))
    l.rotation.set(0.1, Math.PI / 2, -right.rotation.z)
  })
}

export function lilies(world) {
  const { scene, r, paint } = world
  const f = new Forms()
  for (let j = 0; j < 21; j++) {
    const x = (j % 2 ? 1 : -1) * r(1.78, 4.06),
      z = r(14.1, 18.4),
      y = height(x, z) - 0.12,
      h = r(0.53, 1.54)
    const c = j % 3 === 0 ? 0xe16857 : 0xe7bf75
    radial(6, (_, __, a) => blade(f, x, y, z, a, h * r(0.21, 0.81), 0.118, 0.53, 0x748339))
    f.curl(
      [
        [x, y, z],
        [x + 0.02, y + h * 0.66, z],
        [x + 0.163, y + h, z],
      ],
      [0.024, 0.018, 0.012],
      0x6e8434,
      6,
      4,
      0.016
    )
    radial(6, (dx, dz, a, i) => {
      blade(f, x + 0.163, y + h, z, a, 0.105 + 0.06 * (i % 2), 0.075, 0.214, c, 0.106)
      f.oval([x + 0.163 + dx * 0.063, y + h + 0.116, z + dz * 0.063], [0.017, 0.094, 0.017], amber, [], 5)
    })
  }
  scene.add(f.mesh(paint))
}
export function pollen(world) {
  const { scene, r, animate, dark } = world
  const g = new T.BufferGeometry(),
    points = []
  for (let i = 0; i < 1260; i++) points.push(r(-34, 34), r(0, 13), r(-34, 34))
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { t: world.uniforms.t, night: { value: +dark } },
    vertexShader: `uniform float t,night;varying float v;
      void main(){vec3 p=position;
        p.x+=sin(t*.61+p.z);p.z+=.6*cos(t*.42+p.y);
        p.y=mod(p.y+t*(.065+.813*night),13.)+.27*cos(t+p.z);
        vec4 point=modelViewMatrix*vec4(p,1.);
        v=.19+.79*pow(sin(p.x*5.+t)*.5+.5,2.);
        gl_PointSize=clamp((40.+22.*night)/(-point.z),1.,12.);
        gl_Position=projectionMatrix*point;}`,
    fragmentShader: `uniform float night;varying float v;
      void main(){float d=distance(gl_PointCoord,vec2(.5));
        gl_FragColor=vec4(1.,.72-.39*night,.31-.25*night,v*(1.-smoothstep(.0,.5,d)));}`,
  })
  scene.add(new T.Points(g, m))
}
