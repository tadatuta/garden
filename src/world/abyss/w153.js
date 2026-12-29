import { clamp, color, fb } from '../../paint.js'

const flax = color(0xc5ae7b)
const hemp = color(0x786547)
const edge = (x, y, z) => {
  const thread = fb(23 * x + 8 * z, 9 * y - 7 * z)
  return hemp.clone().lerp(flax, clamp(0.51 + 0.15 * y + 0.27 * thread))
}
const metal = (x, y, z) =>
  color(0x765437).lerp(flax, clamp(0.27 + 0.23 * y + 0.19 * fb(28 * x, 15 * y + 22 * z)))

export default {
  modelling: { tension: 0.46, lean: 0.39, flush: 0.74 },
  name: 'Гранатовый глаз',
  shade: 0xb5a17b,
  wig: 0x33291e,
  skin: 0x8d6145,
  length: 0.26,
  beard: true,
  profile: 4,
  voice: ['sigh', 7.4, 0.077, 32, 0.69, 'silk'],
  at: 9,
  lip: 0.41,
  shock: 0.54,
  glance: [-0.94, 0.46],
  ornament(m) {
    // The pale roll follows the opening and sinks into the tucked fabric below the jaw.
    const hem = Array.from({ length: 21 }, (_, i) => {
      const a = -2.14 + (4.28 * i) / 20
      const s = Math.sin(a),
        c = Math.cos(a)
      return [
        1.31 * s * (1 + 0.036 * Math.sin(8 * a)),
        0.19 + c * 1.31 * (c < 0 ? 1.55 : 1.17),
        1.079 - 0.33 * s ** 2 - 0.42 * Math.max(0, -c),
      ]
    })
    m.curl(hem, [0.002, 0.021, 0.035, 0.031, 0.027, 0.018, 0.002], edge, 38, 7)

    // Keep the almond clasp nearly flush with the exposed temple.
    for (const side of [-1, 1]) {
      m.curl(
        [
          [1.21, 0.44, 0.749],
          [1.245 + side * 0.069, 0.32, 0.75],
          [1.25 + side * 0.09, 0.23, 0.75],
          [1.269 + side * 0.063, 0.14, 0.75],
          [1.29, 0.02, 0.736],
        ],
        [0.009, 0.016, 0.019, 0.016, 0.009],
        metal,
        15,
        6
      )
    }
    m.oval(
      [1.255, 0.23, 0.755],
      [0.069, 0.109, 0.042],
      (x, y, z) =>
        color(0x381917).lerp(color(0x8e5140), clamp(0.31 + 0.92 * y + 0.17 * fb(31 * x, 19 * z))),
      [0, 0, 0.18],
      14
    )
    m.oval([1.24, 0.276, 0.791], [0.01, 0.016, 0.005], 0xb08763, [0, 0, 0.18], 8)
  },
}
