import { Model } from '../art.js'
import { rings, sweep } from '../sculpt.js'
import { color } from '../../paint.js'

export default function (w) {
  const m = new Model(w, 1551, 524, 'Дупло и перевязь на правом стволе')
  // Build the splintered lip out from the existing trunk. The darkness
  // inside the break is a painted recess, leaving the core intact.
  const rim = [
    [0, 0.88, 0x211714],
    [0.43, 0.89, 0x342419],
    [0.67, 0.93, 0x5c4731],
    [0.71, 1.05, 0x806441],
    [0.75, 1.14, 0xd4b785],
    [0.82, 1.16, 0xffebc3],
    [0.91, 1.12, 0xe0c798],
    [1, 1.02, 0xd1bb93],
    [1.15, 0.62, 0xb29b78],
    [0.88, 0.33, 0x947b5e],
  ]
  const edge = (j, a) => {
    const [s, z] = rim[j]
    const x = 0.55 * s * (Math.cos(a) + 0.049 * Math.sin(5 * a))
    const y = 2.16 - 0.81 * s * (Math.sin(a) + 0.15 * Math.cos(a * 7) + 0.053 * Math.sin(a * 17))
    return [3.55 + x - 0.19 * (y - 2.16), y, z - 0.79 * x * x + 0.045 * s * Math.cos(13 * a)]
  }
  const hollow = rings(m, rim.length, 72, edge, (x, y, z, k) =>
    color(rim[Math.floor(k / 72)][2]).multiplyScalar(0.94 + 0.086 * Math.sin(65 * x + 8 * y))
  )
  m.wash(hollow, [1608, 484, 18, 26], 0.33)
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4,
      [x, y, z] = edge(5, a)
    const h = -Math.sin(a) * (0.26 + 0.19 * Math.sin(i * 7))
    m.curl(
      [
        [x, y, z],
        [x - 0.22 * h, y + h, z - 0.079],
        [x - 0.31 * h, y + 1.81 * h, z - 0.33],
      ],
      [0.021, 0.032, 0.002],
      i % 2 ? 0xffeac1 : 0xaf946f,
      8,
      5
    )
  }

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
