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
export function animal(m, kind, c) {
  const pig = kind === 'boar',
    cat = kind === 'cat',
    dog = kind === 'dog' || cat
  const mane = kind === 'horse' || kind === 'unicorn' || kind === 'ass'
  const h = dog ? 0.77 : pig ? 1 : 1.29
  const face = dog ? h + 0.27 : pig ? h + 0.03 : h + 0.806
  const reach = dog ? 1.02 : pig ? 0.99 : 1.18
  m.oval([0.014, h, 0], [1.03, dog ? 0.38 : 0.54, 0.423], c, [0, 0, -0.06], 17)
  m.oval([-0.669, h + 0.021, 0], [0.508, dog ? 0.385 : 0.563, 0.465], c, [], 16)
  m.curl(
    [
      [0.52, h - 0.021, 0],
      [0.78, h + 0.23, 0],
      [reach - 0.207, face - 0.133, 0],
      [reach, face, 0],
    ],
    [0.493, 0.414, 0.258, 0.228],
    c,
    14,
    10
  )
  m.oval([reach, face, 0], [0.326, 0.287, 0.285], c, [0, 0, -0.51], 15)
  m.oval([reach + 0.294, face - 0.177, 0], [dog ? 0.244 : 0.355, 0.176, 0.201], c, [0, 0, -0.457], 14)
  m.oval(
    [reach + (dog ? 0.42 : 0.536), face - 0.278, 0],
    [0.113, 0.129, 0.176],
    pig ? 0x693923 : 0x745336,
    [],
    11
  )
  for (const j of [-1, 1]) {
    for (const k of [-1, 1]) {
      const stride = Math.sin(k * 1.54 + j * 1.46 + 1.61) * 0.27
      const x = k * 0.68,
        z = j * 0.248
      m.curl(
        [
          [x, h, z],
          [x - k * 0.111, h * 0.72, z * 1.22],
          [x + stride * 0.46, h * 0.423, z * 1.28],
          [x + stride * 0.81, 0.14, z * 1.32],
          [x + stride, 0.07, z * 1.33],
        ],
        [0.273, 0.213, 0.124, 0.073, 0.078],
        c,
        12,
        8
      )
      m.oval([x + stride + 0.04, 0.068, z * 1.33], [0.132, 0.083, 0.097], dog ? c : ink, [], 8)
    }
    eye(m, reach + 0.092, face + 0.04, 0.276 * j, 0.049)
    m.oval(
      [reach - 0.122, face + 0.272, j * 0.136],
      [0.069, kind === 'ass' ? 0.36 : 0.202, 0.076],
      c,
      [0.42 * j, 0.05, 0.32],
      9
    )
    if (kind === 'stag' || kind === 'goat') {
      for (let i = 0; i < (kind === 'stag' ? 4 : 1); i++) {
        m.curl(
          [
            [reach - 0.09, face + 0.158, j * 0.088],
            [reach - 0.23, face + 0.47, j * 0.23],
            [reach - 0.35 - i * 0.142, face + 0.71, j * 0.34],
            [reach - 0.34 - i * 0.17, face + 1.04 - i * 0.084, j * 0.38],
          ],
          [0.064, 0.052, 0.038, 0.004],
          kind === 'stag' ? brown : cream,
          11,
          6
        )
      }
    }
    if (pig)
      m.curl(
        [
          [1.42, face - 0.21, j * 0.17],
          [1.55, face - 0.126, j * 0.22],
          [1.64, face + 0.05, j * 0.22],
        ],
        [0.056, 0.041, 0.001],
        ivory,
        7
      )
  }
  if (kind === 'unicorn') m.rod([1.341, face + 0.177, 0], [2.21, face + 0.975, 0], 0.086, 0.002, cream)
  if (mane)
    for (let j = 0; j < 11; j++) {
      const a = j * 0.053
      m.curl(
        [
          [0.94 - a, face + 0.186 - a, 0],
          [0.857 - a, face + 0.078 - a, 0.124],
          [0.722 - a, face - 0.19 - a, 0.198],
        ],
        [0.038, 0.068, 0.009],
        j % 3 ? brown : gold,
        8,
        5
      )
    }
  m.curl(
    [
      [-0.93, h + 0.18, 0],
      [-1.34, h + (cat ? 0.64 : 0.21), 0],
      [-1.61, h + (cat ? 0.91 : -0.056), 0.08],
      [-1.824, h + (cat ? 0.64 : -0.43), 0.08],
      [-1.92, h + (cat ? 0.46 : -0.48), 0.13],
    ],
    [0.084, 0.074, 0.066, 0.054, 0.009],
    mane ? brown : c,
    14,
    6
  )
}
export function placeAnimal(w, u, v, s, yaw, kind, c) {
  const m = new Model(w, u, v, kind)
  animal(m, kind, c)
  const o = m.place(s, yaw, 0.66)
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
