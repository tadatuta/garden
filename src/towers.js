import { globe, crown } from './world/carving.js'
import * as T from 'three'
import { Forms, radial } from './forms.js'
import { blade, height } from './land.js'
import { TAU, color } from './paint.js'

const gold = 0xdca956,
  rose = 0xe58f79,
  light = 0xffcfb0,
  blue = 0x23678c,
  slate = 0x133d58,
  red = 0xbb4833,
  ebony = 0x191920
const origin = [0, 0, 0]
export function fountain(world) {
  const { paint, scene, block, r } = world
  const f = new Forms()
  f.oval(
    [0, 1.86, 0],
    [1.83, 1.81, 1.83],
    (x, y, z) => color(blue).multiplyScalar(0.74 + y * 0.069 + r(-0.052, 0.052)),
    [],
    52
  )
  globe(f, false)
  crown(f, false)
  f.ring([0, 1.55, 0], 3.79, 0.074, gold)
  f.ring([0, 1.44, 0], 3.79, 0.032, slate)

  for (let j = 0; j < 16; j++) {
    const a = r(0, TAU),
      points = []
    for (let k = 0; k < 13; k++) {
      const theta = a + r(-0.026, 0.026),
        v = -0.47 + k * 0.125
      points.push([
        3.775 * Math.sin(theta) * Math.cos(v),
        1.86 + 3.745 * Math.sin(v),
        3.775 * Math.cos(theta) * Math.cos(v),
      ])
    }
    f.curl(points, [0.004, 0.011, 0.003], slate, 30, 4)
  }
  f.lathe(
    origin,
    [
      [0, 5],
      [1.3, 5],
      [1.16, 5.38],
      [0.86, 6.12],
      [0.86, 9.43],
      [1.33, 9.91],
      [1.33, 10],
      [0, 10],
    ],
    slate
  )
  radial(14, (x, z, a, i) =>
    f.rod(
      [0.84 * x, 5.46, 0.84 * z],
      [0.84 * x, 9.63, 0.84 * z],
      0.148,
      0.148,
      i % 2 ? 0x498cb4 : blue,
      9
    )
  )
  for (const [y, d] of [
    [5.8, 1.16],
    [9.63, 1.1],
    [9.97, 1.33],
    [14.51, 0.891],
  ]) {
    f.ring([0, y, 0], d, 0.066, gold)
  }
  for (const side of [-1, 1]) {
    const p = (x, y, z = 0) => [x * side, y, z]
    f.curl(
      [p(1.34, 5.43), p(2.21, 4.96), p(3.18, 4.36), p(3.52, 3.46)],
      [0.39, 0.8, 0.42, 0.014],
      rose,
      27,
      16
    )
    f.curl(
      [p(2.49, 4.67), p(3.1, 5.97), p(2.57, 7.44), p(1.57, 8.65)],
      [0.71, 0.326, 0.195, 0.017],
      light,
      24,
      12
    )
    f.curl([p(3.13, 5.22), p(3.63, 5.77), p(3.92, 6.48)], [0.51, 0.146, 0.177], rose)
    f.oval(p(3.93, 6.5), [0.43, 0.43, 0.43], gold)
    f.ring(p(3.93, 6.5), 0.44, 0.036, ebony, [0, 0, 0])
    f.oval(p(4.19, 6.5), [0.29, 0.14, 0.14], slate)
    f.curl(
      [p(4.4, 6.5), p(4.83, 6.3), p(5.15, 4.96), p(5.38, 0)],
      [0.055, 0.065, 0.089, 0.113],
      0xb9e0e3,
      25,
      8
    )
    f.curl([p(0.06, 5.76, 1), p(1.04, 6.18, 0.81), p(1.76, 7.31, 0.42)], [0.31, 0.19, 0.01], 0xffe7b7)
    f.curl(
      [p(0.51, 10.08), p(1.55, 11.07), p(1.86, 12.68), p(1.37, 13.72)],
      [0.4, 0.29, 0.134, 0.02],
      rose,
      24,
      12
    )
    f.oval(p(1.37, 13.72), [0.135, 0.22, 0.135], gold)
    f.curl([p(0.72, 9.8), p(1.64, 9.74), p(2.07, 9.94)], [0.18, 0.105, 0.067], gold)
    f.oval(p(2.07, 10.42), [0.269, 0.49, 0.269], blue)
    f.rod(p(2.07, 10.5), p(2.07, 12.65), 0.286, 0.014, red)
    f.ring(p(2.07, 11.43), 0.24, 0.046, gold)
    f.oval(p(2.07, 12.75), [0.059, 0.13, 0.059], gold)
  }
  f.lathe(
    origin,
    [
      [0, 9.91],
      [0.53, 9.91],
      [1, 10.68],
      [0.856, 11.36],
      [0.45, 12.04],
      [0.37, 14.31],
      [0.94, 14.47],
      [0.94, 14.53],
      [0, 14.53],
    ],
    blue
  )
  f.oval([0, 10.91, 0], [0.84, 1.16, 1.07], rose)
  radial(9, (x, z, a) => {
    f.curl(
      [
        [0, 10, 0],
        [x, 10.81, z],
        [0.74 * x, 12, z * 0.74],
        [x * 0.71, 12.64, z * 0.71],
      ],
      [0.16, 0.145, 0.081, 0.023],
      red,
      18
    )
    f.oval([x * 0.71, 12.64, z * 0.71], [0.091, 0.17, 0.091], gold)
    f.rod([x * 0.51, 12, z * 0.51], [x * 0.52, 14.42, z * 0.52], 0.085, 0.084, slate)
  })
  f.oval([0, 14.94, 0], [0.57, 0.48, 0.57], 0x6898a2)
  f.lathe(
    origin,
    [
      [0.06, 15.26],
      [0.38, 15.89],
      [0.19, 16.5],
      [0, 18.56],
    ],
    red
  )
  f.ring([0, 16.97, 0], 0.7, 0.042, gold)
  f.oval([0, 18.6, 0], [0.096, 0.181, 0.096], gold)
  const mesh = f.mesh(paint)
  mesh.position.z = -9
  scene.add(mesh)
  block(0, -9, 3.71)
  for (const x of [-5.38, 5.38]) {
    for (let i = 0; i < 4; i++) {
      const ripple = new T.Mesh(
        new T.RingGeometry(0.95, 1, 36),
        new T.MeshBasicMaterial({ color: 0xfff4d6, transparent: true })
      )
      ripple.rotation.x = -Math.PI / 2
      ripple.position.set(x, 0.013, -9)
      scene.add(ripple)
      world.animate.push((t) => {
        const p = (t * 0.55 + i * 0.25) % 1
        ripple.scale.setScalar(0.092 + p * 1.58)
        ripple.material.opacity = 0.6 * (1 - p)
      })
    }
  }
}

export function roseHouse(world, x, z, s = 1, azure = false) {
  const { scene, paint, block } = world
  const f = new Forms(),
    body = azure ? blue : rose,
    trim = azure ? 0x73a0b8 : light
  f.oval([0, 3.81, 0], [4.08, 3.62, 3.69], body, [], 30)
  radial(7, (dx, dz, a, i) => {
    const pt = (d, h) => [d * dx, h, d * dz]
    f.curl(
      [pt(3.66, -0.78), pt(3.15, 2.8), pt(3.24, 5.21), pt(4.13, 6.52), pt(5.64, 7.74)],
      [1.17, 0.81, 1.14, 0.42, 0.017],
      i % 2 ? trim : body,
      20,
      12
    )
    f.oval(pt(4.17, 4.99), [0.24, 0.43, 0.15], slate, [0, a, 0])
    f.oval(pt(4.18, 5.03), [0.12, 0.26, 0.152], gold, [0, a, 0])
    f.oval(pt(3.37, 1.13), [0.88, 1.86, 0.51], ebony, [0, a + 0.44, 0])
    f.curl(
      [pt(0.98, 6.1), pt(2.01, 8.18), pt(1.36, 10.26), pt(1, 11.43)],
      [0.82, 0.62, 0.41, 0.22],
      trim,
      24,
      10
    )
    const h = 12.03 + (i % 3)
    f.curl(
      [pt(1.7, 8.51), pt(2.41, 10.43), pt(2.57, h), pt(3.01, h + 0.93)],
      [0.4, 0.14, 0.071, 0.013],
      body
    )
    f.oval(pt(3, h + 0.92), [0.14, 0.22, 0.14], gold)
  })
  f.ring([0, 3.77, 0], 4.23, 0.152, trim)
  f.ring([0, 4, 0], 4.24, 0.061, gold)
  f.ring([0, 7.19, 0], 2.57, 0.115, body)
  f.oval([0, 11.36, 0], [1.27, 1.43, 1.27], body, [], 24)
  f.rod([0, 12, 0], [0, 16.6, 0], 0.37, 0.011, red)
  f.ring([0, 13.91, 0], 0.75, 0.1, gold, [0, 0, 0])
  f.curl(
    [
      [0, 11, 0],
      [1.69, 14, 0],
      [3.51, 14.98, 0.35],
      [4.71, 13, 0.85],
    ],
    [0.19, 0.11, 0.045, 0.018],
    gold
  )
  f.oval([4.71, 12.78, 0.85], [0.31, 0.31, 0.31], red)
  f.ring([0, 11.57, 0], 1.26, 0.088, trim)
  const mesh = f.mesh(paint)
  mesh.position.set(x, height(x, z) - 0.1, z)
  mesh.scale.setScalar(s)
  scene.add(mesh)
  block(x, z, s * 4.2)
}

export function berry(world, x, z, s) {
  const { paint, block, r, scene } = world
  const f = new Forms()
  const skin = new T.SphereGeometry(1, 40, 32)
  const p = skin.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      d = 1 + 0.31 * y
    p.setXYZ(i, p.getX(i) * d, y * 1.24, p.getZ(i) * d)
  }
  skin.computeVertexNormals()
  f.ink(skin, (x, y, z) => color(0xad1b17).lerp(color(0xff7d42), 0.38 + y * 0.19 + r(-0.11, 0.081)))
  for (let j = 0; j < 12; j++) {
    const v = (j - 5.5) * 0.231,
      d = Math.cos(v) * (1 + 0.31 * Math.sin(v))
    radial(~~(d * 21), (dx, dz, a) => {
      const u = a + j * 0.45
      const o = [Math.sin(u) * d, Math.sin(v) * 1.24, Math.cos(u) * d]
      f.oval(o, [0.041, 0.079, 0.032], 0xffcc6a, [0.24 - v, u, 0.19], 7)
    })
  }
  radial(10, (dx, dz, a) => blade(f, 0, 1.26, 0, a, r(-0.35, 0.44), 0.19, r(0.85, 1.24), 0x678334))
  f.curl(
    [
      [0, 1.1, 0],
      [0.06, 1.58, 0.02],
      [-0.32, 1.81, 0.11],
    ],
    [0.089, 0.06, 0.018],
    0x546523
  )
  const mesh = f.mesh(paint)
  mesh.rotation.z = 0.49
  mesh.rotation.y = r(0, TAU)
  mesh.position.set(x, height(x, z) + s * 0.94, z)
  mesh.scale.setScalar(s)
  scene.add(mesh)
  block(x, z, s * 1.06)
}
