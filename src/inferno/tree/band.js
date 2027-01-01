import { Model } from '../../world/art.js'
import { rings, sweep } from '../../world/sculpt.js'
import { color, mix, TAU } from '../../paint.js'

export default function (w) {
  const m = new Model(w, 1551, 524, 'Дупло и перевязь на правом стволе')
  // Trace the torn opening in tile 126, from the right edge clockwise.
  const outline = [
    [404, 394],
    [405, 438],
    [398, 487],
    [391, 507],
    [382, 485],
    [355, 420],
    [346, 427],
    [333, 449],
    [325, 454],
    [312, 444],
    [297, 415],
    [296, 389],
    [309, 361],
    [325, 345],
    [337, 352],
    [350, 363],
    [368, 370],
    [379, 379],
    [395, 373],
    [405, 370],
    [406, 383],
  ]
  // Dark wood sits behind the rolled lip. The outer rows sink into the trunk.
  const rim = [
    [0, 0.85, 0x221a15],
    [0.48, 0.87, 0x34271b],
    [0.74, 0.91, 0x53402c],
    [0.9, 1.01, 0x6d563d],
    [0.98, 1.12, 0x9e8762],
    [1.04, 1.14, 0xcdbd9b],
    [1.15, 1.07, 0xc6b998],
    [1.25, 0.87, 0xbeb08f],
    [1.29, 0.36, 0xb3a280],
  ]
  const sides = outline.length * (w.cpu ? 2 : 3)
  const woodGrain = (x, y) => 0.62 * Math.sin(96 * x + 4 * y) + 0.38 * Math.sin(154 * x - 3 * y)
  const hollow = rings(
    m,
    rim.length,
    sides,
    (j, a) => {
      const [s, z] = rim[j]
      const k = (a * outline.length) / TAU,
        i = Math.floor(k),
        segment = k - i
      const [u, v] = outline[i],
        [nextU, nextV] = outline[(i + 1) % outline.length]
      const x = (mix(u, nextU, segment) - 351) * 0.0098 * s,
        y = (397 - mix(v, nextV, segment)) * 0.0091 * s
      return [3.55 + x, 2.16 + y, z - 0.66 * x * x + 0.029 * s * woodGrain(x, y)]
    },
    (x, y, z, k) => {
      const row = Math.floor(k / sides)
      const shaded = Math.max(0, x - 3.53) * (row < 6 ? 0.41 : 0.15)
      const grain = 0.09 * woodGrain(x - 3.55, y - 2.16)
      return color(rim[row][2]).multiplyScalar(1 - shaded + grain)
    }
  )
  m.wash(hollow, [1609.5, 489, 19, 27], 0.24)

  const linen = (x, y, z) =>
    color(0xbdbda6).multiplyScalar(
      0.94 + 0.074 * Math.sin(y * 51 + x * 3) + 0.044 * Math.cos(x * 31 + z * 11)
    )
  // Uneven overlapping turns tighten and narrow towards the side knot.
  for (const side of [-1, 1]) {
    const cloth = rings(
      m,
      17,
      54,
      (i, a) => {
        const fold = Math.max(Math.abs(i - 8) - 6, 0)
        const f =
            Math.sign(i - 8) * Math.min(Math.abs(i - 8) / 12, 0.5) - Math.sign(i - 8) * 0.017 * fold,
          stress = Math.sin(a - 0.35)
        const r = 0.925 + side * 0.017 + 0.014 * Math.cos(i * 1.73 + a * 2) - 0.069 * fold ** 2
        return [
          3.43 + r * Math.sin(a),
          4.31 + f * (0.33 - 0.095 * stress) + side * (0.04 - 0.076 * stress) + 0.033 * Math.cos(3 * a),
          r * Math.cos(a),
        ]
      },
      linen
    )
    m.wash(cloth, [1608, 459, 19, 5], 0.31)
  }
  const knot = [4.305, 4.31, 0.353]
  for (const d of [-1, 1]) {
    m.curl(
      [
        knot,
        [4.51, 4.34 + d * 0.19, 0.37],
        [4.69, 4.39 + d * 0.178, 0.41],
        [4.62, 4.33 + d * 0.08, 0.47],
        knot,
      ],
      [0.074, 0.049, 0.068, 0.041, 0.067],
      linen,
      25,
      9
    )
  }
  m.oval(knot, [0.156, 0.153, 0.164], linen, [0, 0, -0.47])
  m.oval([3.45, 4.039, 0.869], [0.14, 0.175, 0.059], 0x877560)
  m.curl(
    [
      [3.47, 3.98, 0.897],
      [3.45, 3.9, 0.881],
      [3.48, 3.77, 0.867],
      [3.467, 3.68, 0.856],
    ],
    [0.039, 0.024, 0.012, 0.003],
    0x983d26,
    14,
    7
  )
  const trunk = m.place(0.95, 0, 0, 0)
  trunk.userData.foley = { profile: ['creak', 11, 0.14, 20, 0.71], point: [3.55, 2.16, 0.91] }

  // Two frayed ends share a fixed pivot at the binding.
  const tails = new Model(w, 1551, 524, 'Концы полотняного узла')
  for (const d of [-1, 1]) {
    const length = 0.98 + d * 0.21
    const strip = Array.from({ length: 23 }, (_, i) => {
      const u = i / 22
      return [
        u * (0.21 + d * 0.165) + 0.043 * Math.sin(7 * u),
        -length * u,
        0.117 * Math.sin(u * 4) + 0.12 * u,
        0.078 + 0.021 * Math.cos(7 * u),
        0.021,
      ]
    })
    sweep(tails, strip, linen, 12)
    const [x, y, z] = strip.at(-1)
    for (let j = -3; j <= 3; j++) {
      const dx = j * 0.023
      tails.rod(
        [x + dx, y + 0.012, z],
        [x + dx * 1.1 + 0.01, y - 0.045 - 0.029 * Math.sin(4 * j), z - 0.016],
        0.009,
        0.002,
        linen,
        5
      )
    }
  }
  const ends = tails.place(1, 0, 0, 0)
  trunk.add(ends)
  ends.position.set(...knot)
  w.animate.push((t) => {
    const gust = 0.58 + 0.42 * Math.sin(0.78 * t)
    ends.rotation.z = 0.099 + 0.087 * gust * Math.sin(2.94 * t)
    ends.rotation.x = -0.054 + 0.078 * gust * Math.sin(3.17 * t + 0.78)
  })
}
