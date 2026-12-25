import { globe, crown } from './world/carving.js'
import * as T from 'three'
import { Forms, radial } from './forms.js'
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
