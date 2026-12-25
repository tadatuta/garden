import { animal } from './animal.js'
export { animal }
import { Model, cream, ink, gold, brown, teal, blue, coral, ivory } from './art.js'
import { base } from './map.js'
import { TAU } from '../paint.js'
export function eye(m, x, y, z, r = 0.07) {
  m.oval([x, y, z], [r, r, r * 0.85], ink, [], 10)
  m.oval(
    [x + 0.21 * r, y + 0.33 * r, z + Math.sign(z) * r * 0.72],
    [r * 0.18, r * 0.19, r * 0.15],
    ivory,
    [],
    6
  )
}
export function bird(m, c, wing = c, bill = gold, kind = 'heron') {
  const neck = kind === 'heron',
    long = kind === 'heron' || kind === 'crane'
  const a = long ? 0.68 : 0.53,
    b = neck ? 1.42 : 1
  m.oval([0, 0.668, 0], [0.61, 0.313, 0.277], c, [0, 0, 0.07], 17)
  m.curl(
    [
      [0.3, 0.63, 0],
      [0.52, 0.775, 0],
      [a - 0.064, b - 0.081, 0],
      [a, b, 0],
    ],
    [0.212, 0.142, 0.083, 0.142],
    c,
    12
  )
  m.oval([a, b, 0], [0.202, 0.175, 0.164], c, [], 14)
  m.rod(
    [a + 0.128, b - 0.013, 0],
    [a + (long ? 0.73 : 0.385), b - (neck ? 0.27 : 0.082), 0],
    0.082,
    0.002,
    bill
  )
  for (const j of [-1, 1]) {
    eye(m, a + 0.071, b + 0.039, j * 0.149, 0.034)
    m.oval([-0.103, 0.712, 0.208 * j], [0.519, 0.212, 0.114], wing, [0, 0, 0.155], 14)
    for (let k = 0; k < 6; k++) {
      m.oval(
        [-0.362 + k * 0.071, 0.765 - k * 0.036, (0.244 + 0.011 * k) * j],
        [0.299, 0.043, 0.039],
        k % 3 === 0 ? c : wing,
        [0, 0, 0.16 + 0.066 * k],
        9
      )
    }
    m.curl(
      [
        [0, 0.51, j * 0.106],
        [0.038, 0.28, j * 0.121],
        [-0.025, 0.043, j * 0.133],
      ],
      [0.047, 0.028, 0.017],
      bill,
      6,
      5
    )
    for (let k = -1; k <= 1; k++)
      m.rod([-0.025, 0.043, j * 0.133], [0.133, 0.018, j * 0.133 + k * 0.06], 0.018, 0.006, bill, 5)
    m.oval([-0.627, 0.66, 0.068 * j], [0.334, 0.041, 0.082], wing, [0, 0, -0.04], 9)
  }
}
export function placeAnimal(w, u, v, s, yaw, kind, c) {
  const m = new Model(w, u, v, kind)
  animal(m, kind, c)
  const o = m.place(s, yaw, 0.66)
  o.material = w.coat
  w.animate.push((t) => (o.scale.y = s * (1 + 0.008 * Math.sin(1.67 * t + u))))
  return o
}
export function flock(w, u, v, start = 7, n = 73, radius = 8, c = ink) {
  const r = w.r,
    m = new Model(w, u, v, 'Кружащая стая')
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU * 1.33,
      dist = radius * r(0.74, 1.12)
    const x = Math.cos(a) * dist,
      y = r(-0.52, 0.51) + 0.068 * i,
      z = Math.sin(a) * dist
    m.oval([x, y, z], [0.054, 0.05, 0.17], c, [0, -a, 0], 6)
    for (const sign of [-1, 1]) {
      const b = sign * Math.cos(a),
        d = sign * Math.sin(a)
      m.curl(
        [
          [x, y, z],
          [x + 0.16 * b, y + 0.144, z + 0.16 * d],
          [x + 0.36 * b, y + 0.18, z + 0.36 * d],
          [x + 0.48 * b, y + 0.063, z + 0.48 * d],
        ],
        [0.04, 0.049, 0.031, 0.001],
        c,
        6,
        4
      )
    }
  }
  const o = m.place(1, 0, 0, start)
  w.animate.push((t) => {
    o.rotation.y = -0.13 * t
    o.position.y = start + Math.sin(t * 0.42) * 0.53
  })
}
