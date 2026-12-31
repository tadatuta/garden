import { fitSkull } from './cast.js'
import { color, clamp } from '../paint.js'
import { rings, surfaceSampler } from './sculpt.js'

// Short, painted strokes on the curved cheek and brow. In this group the
// heads are only about a dozen pixels high on a 1580 px crop of the basin.
export function riverFace(m, skin, hair, turn = 0, seated = false) {
  const shadow = color(0x873f2e)
  const shade = (x, y, z) =>
    color(skin).lerp(
      shadow,
      clamp(
        0.09 +
          1.5 * Math.abs(x) -
          0.83 * z -
          0.86 * y +
          0.21 * Math.exp(-((y + 0.004) ** 2) * 4300) +
          0.12 * Math.exp(-((y + 0.039) ** 2) * 2300)
      )
    )
  // Horizontal sections keep the jaw under the ear even on the inverted pair.
  const rows = [
    [-0.125, 0.045, 0.002, 0.003],
    [-0.116, 0.039, 0.038, 0.045],
    [-0.094, 0.023, 0.06, 0.068],
    [-0.065, 0.006, 0.077, 0.085],
    [-0.038, 0.003, 0.088, 0.094],
    [-0.019, 0.003, 0.094, 0.095],
    [0, 0, 0.093, 0.094],
    [0.018, 0.001, 0.094, 0.098],
    [0.055, -0.002, 0.09, 0.097],
    [0.087, -0.009, 0.079, 0.087],
    [0.111, -0.012, 0.052, 0.061],
    [0.129, -0.014, 0.003, 0.004],
  ]
  const skull = rings(
    m,
    rows.length,
    m.world.cpu ? 16 : 24,
    (i, a) => {
      const [y, z, w, d] = rows[i]
      return [w * Math.sin(a), y, z + d * Math.cos(a)]
    },
    shade
  )
  fitSkull(skull, 0.125)
  const front = surfaceSampler(skull, -0.12, 0.105)
  const stroke = (points, r, c) =>
    m.curl(
      points.map(([x, y, b = 0]) => [x, y, front(x, y, 0.065) + b]),
      r,
      c,
      8,
      5
    )
  const line = 0x462720
  const glint = color(hair).lerp(color(0xda9e61), 0.27)
  m.oval([0, 0.042, -0.038], [0.1, 0.102, 0.101], hair, [0.13], 20)
  for (const d of [-1, 1]) {
    m.oval([0.09 * d, -0.026, -0.006], [0.014, 0.025, 0.017], shade, [0.15], 10)
    m.oval([0.101 * d, -0.025, -0.001], [0.004, 0.013, 0.01], 0xa5674a, [0.15], 9)
    m.curl(
      [
        [0.01, 0.12, 0.028],
        [d * 0.061, 0.099, 0.043],
        [d * 0.089, 0.066, 0.025],
        [d * 0.094, 0.006, 0.002],
        [d * 0.087, -0.043, -0.06],
      ],
      [0.018, 0.029, 0.023, 0.012, 0.018],
      hair,
      14,
      7
    )
    for (let k = 0; k < 3; k++)
      m.curl(
        [
          [0.005, 0.129 - 0.002 * k, 0.032],
          [d * 0.055, 0.118 - 0.012 * k, 0.044 + 0.009 * k],
          [d * 0.09, 0.076 - 0.01 * k, 0.025 + 0.006 * k],
          [d * 0.096, 0.024 - 0.011 * k, -0.017 + 0.012 * k],
        ],
        [0.002, 0.005, 0.004, 0.001],
        k === 1 ? hair : () => glint,
        11,
        5
      )
    const x = d * 0.037,
      y = -0.009
    m.oval([x, y, front(x, y)], [0.017, 0.0055, 0.004], 0xe2c9a2, [0, d * 0.41], 10)
    const ix = x + turn * 0.0035
    m.oval([ix, y, front(ix, y) + 0.0035], [0.0058, 0.0058, 0.003], line, [0, d * 0.41], 9)
    stroke(
      [
        [d * 0.018, -0.01],
        [d * 0.038, -0.003, 0.003],
        [d * 0.056, -0.008],
      ],
      [0.001, 0.0037, 0.001],
      line
    )
    stroke(
      [
        [d * 0.014, 0.011],
        [d * 0.036, 0.02],
        [d * 0.055, 0.019],
        [d * 0.071, 0.011],
      ],
      [0.002, 0.005, 0.004, 0.001],
      hair
    )
    m.oval([d * 0.011, -0.045, 0.1], [0.009, 0.006, 0.009], shade, [], 10)
    m.oval([d * 0.01, -0.048, 0.106], [0.0045, 0.0027, 0.003], 0x783824, [], 8)
  }
  m.curl(
    [
      [0, 0.018, 0.093],
      [0, -0.019, 0.1],
      [0, -0.04, 0.111],
      [0, -0.047, 0.102],
    ],
    [0.006, 0.01, 0.012, 0.008],
    shade,
    10,
    8
  )
  stroke(
    [
      [-0.026, -0.065],
      [-0.008, -0.063, 0.002],
      [0, -0.065, 0.003],
      [0.011, -0.064, 0.002],
      [0.025, -0.066],
    ],
    [0.001, 0.005, 0.004, 0.005, 0.001],
    0x9a4a32
  )
  stroke(
    [
      [-0.022, -0.067],
      [0, -0.072, 0.003],
      [0.022, -0.067],
    ],
    [0.001, 0.005, 0.001],
    0xc17b5a
  )
  stroke(
    [
      [-0.022, -0.066],
      [0, -0.067, 0.006],
      [0.022, -0.066],
    ],
    [0.001, seated ? 0.0035 : 0.0019, 0.001],
    line
  )
}
