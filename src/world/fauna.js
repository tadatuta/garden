import { animateModel, birdMotion } from './wildlife.js'
import { bind, assign } from './rig.js'
import { animal } from './animal.js'
export { animal }
import { Model, cream, ink, gold, brown, teal, blue, coral, ivory } from './art.js'
import { base } from './map.js'
import { rings, tone } from './sculpt.js'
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
  const body = m.shapes.length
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
  bind(m.shapes[body], 1)
  bind(m.shapes[body + 1], 1, 2, (x, y) => (y - 0.622) / (b - 0.622))
  assign(m, body + 2, 3)
  const gape = m.shapes.length
  const tip = [a + (long ? 0.73 : 0.385), b - (neck ? 0.27 : 0.082), 0]
  for (const sign of [-1, 1]) {
    m.curl(
      [
        [a + 0.105, b - 0.024, sign * 0.089],
        [a + 0.19, b - 0.043, sign * 0.071],
        [a + (tip[0] - a) * 0.72, b + (tip[1] - b) * 0.756, sign * 0.028],
        tip,
      ],
      [0.006, 0.009, 0.004, 0.001],
      ink,
      11,
      6
    )
    m.oval([a + 0.19, b + 0.006, sign * 0.059], [0.031, 0.012, 0.009], brown, [0, 0, -0.27], 11)
    for (let q = 0; q < 3; q++)
      m.curl(
        [
          [a - 0.013, b + 0.119, sign * 0.079],
          [a - 0.099, b + 0.15 + 0.009 * q, sign * 0.062],
          [a - 0.293, b + 0.141, sign * 0.056],
          [a - 0.424 + q * 0.049, b + 0.052, sign * 0.068],
        ],
        [0.031, 0.022, 0.013, 0.001],
        q ? wing : c,
        12,
        5
      )
  }
  assign(m, gape, 3)
  for (const j of [-1, 1]) {
    const start = m.shapes.length
    eye(m, a + 0.071, b + 0.039, j * 0.149, 0.034)
    assign(m, start, 6)
    m.oval([-0.103, 0.712, 0.208 * j], [0.519, 0.212, 0.114], wing, [0, 0, 0.155], 14)
    // Two overlapping rows of curved vanes with tapered tips and an
    // off-centre rachis. The feathers inherit the wing, including the tip.
    for (let row = 0; row < 2; row++)
      for (let k = 0; k < 8; k++) {
        const u = k / 7
        const spine = (t) => [
          0.224 - 0.11 * u - row * 0.257 - (0.48 - 0.196 * u) * t,
          0.853 - 0.232 * u - (0.056 + u * 0.064) * t + 0.043 * Math.sin(t * 3.14),
          j * (0.232 + 0.082 * Math.sin(u * 2.61 + 0.24) + 0.017 * t - 0.034 * row),
        ]
        const hue = kind === 'jay' && k > 4 ? teal : k % 4 ? wing : c
        rings(
          m,
          9,
          6,
          (r, a) => {
            const t = r / 8,
              [x, y, z] = spine(t),
              breadth = Math.sin(3.13 * t) ** 0.62
            return [
              x + 0.019 * Math.sin(a) * breadth,
              y + 0.045 * Math.sin(a) * breadth,
              z + 0.019 * Math.cos(a) * breadth,
            ]
          },
          tone(hue, 0.79 + 0.213 * Math.cos(12 * u) + 0.099 * row)
        )
        m.curl(
          [0.123, 0.46, 0.738, 0.959].map((t) => {
            const p = spine(t)
            p[2] += 0.019 * j
            return p
          }),
          [0.0021, 0.004, 0.001],
          tone(hue, 1.24),
          8,
          4
        )
      }
    assign(m, start + 2, j < 0 ? 4 : 5)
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
    bind(m.shapes.at(-1), 1)
  }
  animateModel(m, birdMotion, { beast: { reach: a, eye: b, kind: 'bird' } })
}
export function placeAnimal(w, u, v, s, yaw, kind, c) {
  const m = new Model(w, u, v, kind)
  animal(m, kind, c)
  const o = m.place(s, yaw, 0.66)
  o.material = w.coat
  o.actor.u = u
  o.actor.v = v
  o.actor.collider = w.blocks.length - 1
  if (u === 81 || u === 101 || u === 360 || u === 381) {
    o.actor.companion = true
    o.actor.delay = u === 81 || u === 360 ? 0 : -0.731
    o.actor.response = u === 81 || u === 360 ? -0.433 : 0.435
  }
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
