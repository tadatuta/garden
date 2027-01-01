import { color } from '../../paint.js'
import { rings } from '../../world/sculpt.js'

// Keep the split shell visible over the tavern. Thin, irregular concentric
// bands show the dark inner membrane and the chalky edge of the egg.
export function vault(m) {
  const umber = color(0x382017),
    ochre = color(0xe9c78c)
  const point = (a, j) => {
    const cut = 0.035 * Math.cos(a * 16) + 0.081 * Math.sin(5 * a) + 0.037 * Math.sin(24 * a)
    const f = [0.99, 0.97, 0.94, 0.88, 0.831, 0.77][j]
    const w = (3.15 + cut) * f,
      d = (2.12 + 0.81 * cut) * f
    return [
      -0.759 + w * Math.cos(a),
      7.924 + d * Math.sin(a),
      [3.121, 3.33, 3.51, 3.579, 3.462, 3.33][j] + cut * 0.46,
    ]
  }
  rings(
    m,
    6,
    124,
    (j, a) => point(a, j),
    (x, y, z, i) => {
      const j = Math.floor(i / 124)
      return umber
        .clone()
        .lerp(ochre, [0.83, 0.72, 0.46, 0.251, 0.066, 0.01][j])
        .multiplyScalar(0.95 + 0.071 * Math.cos(64 * x + 24 * y) + 0.169 * Math.sin(14 * z + 4 * y))
    }
  )
  for (let i = 0; i < 27; i++) {
    const a = 0.163 + i * 0.107 + 0.041 * Math.sin(11 * i)
    const pts = [0, 1, 2, 3, 4].map((j) => {
      const [x, y, z] = point(a + 0.022 * Math.sin(j + i), j)
      return [x, y, z + 0.005]
    })
    m.curl(pts, [0.002, 0.014, 0.018, 0.011, 0.001], i % 4 ? 0x693d21 : 0xbc7e43, 9, 4)
  }
  // Half-burnt rafters visible between heads and shell.
  for (const side of [-1, 1]) {
    const x = -0.63 + side * 1.94
    const timber = 0x341d14
    m.rod([x, 6.48, 3.68], [x - 0.17 * side, 8.64, 3.64], 0.092, 0.074, timber, 9)
    m.rod([x - 0.13 * side, 8.44, 3.63], [-0.631, 9.19, 3.63], 0.11, 0.062, 0x512c15, 8)
    m.rod([x - 0.123 * side, 8.07, 3.65], [x - 0.782 * side, 8.448, 3.635], 0.051, 0.055, timber, 7)
    for (let j = 0; j < 6; j++)
      m.oval(
        [x - side * (0.021 + 0.024 * j), 6.64 + 0.342 * j, 3.744],
        [0.021, 0.022, 0.012],
        0x946135,
        [],
        6
      )
  }
  m.rod([-2.64, 8.427, 3.63], [1.396, 8.422, 3.63], 0.064, 0.092, 0x3b2318, 8)
}
