import { Vector3 } from 'three'
import { color, clamp } from '../paint.js'
import { Model, ivory } from './art.js'
import { rings } from './sculpt.js'
import { terrainY } from './grove.js'

// Atlas 230–232. The pale flank is almost parallel to the grass. Keep the
// bend from the pointed mouth through the lateral line to the forked tail.
export function lawnFish(w) {
  const m = new Model(w, 844, 906, 'Рыба на траве')
  // Longitudinal station, height of spine, half-height, half-depth.
  const spine = [
    [-3.26, -0.26, 0.018, 0.014],
    [-3.13, -0.24, 0.138, 0.154],
    [-2.92, -0.194, 0.215, 0.212],
    [-2.71, -0.084, 0.38, 0.249],
    [-2.46, 0.008, 0.492, 0.297],
    [-2.03, 0.039, 0.605, 0.342],
    [-1.69, 0.032, 0.638, 0.359],
    [-1.27, -0.003, 0.699, 0.375],
    [-0.81, 0.002, 0.747, 0.378],
    [-0.28, 0.023, 0.733, 0.369],
    [0.28, 0.061, 0.647, 0.327],
    [0.97, 0.105, 0.465, 0.237],
    [1.45, 0.148, 0.327, 0.165],
    [1.85, 0.184, 0.223, 0.116],
    [2.22, 0.204, 0.145, 0.086],
    [2.56, 0.188, 0.11, 0.056],
    [2.68, 0.189, 0.004, 0.002],
  ]
  const pearl = color(0xe7deba),
    olive = color(0x8d784e),
    silver = color(0xb1a582)
  const rows = w.cpu ? 33 : 65
  function station(t) {
    const i = Math.min(spine.length - 2, Math.floor(t))
    return spine[i].map((x, k) => x + (t - i) * (spine[i + 1][k] - x))
  }
  const sample = (t, a, d = 0) => {
    const [x, y, h, r] = station(t)
    return [x, y + (h + d) * Math.cos(a), (r + d) * Math.sin(a)]
  }
  const skin = rings(
    m,
    rows,
    w.cpu ? 18 : 36,
    (j, a) => sample((16 * j) / (rows - 1), a),
    (x, y, z) =>
      pearl
        .clone()
        .lerp(
          olive,
          clamp(0.42 + 0.66 * y + 0.05 * Math.cos(13 * x - 19 * z) + 0.036 * Math.cos(34 * y + 21 * x))
        )
  )
  m.wash(skin, [777, 948, 135, 31], 0.51)
  for (const side of [-1, 1]) {
    const glass = 0x293633
    for (const [depth, rad, dye] of [
      [0.291, 0.196, 0x967846],
      [0.332, 0.167, 0xd4bb74],
      [0.361, 0.131, glass],
      [0.389, 0.086, 0x132121],
    ])
      m.oval([-2.56, 0.097, side * depth], [rad, rad * 1.08, rad * 0.34], dye, [], 16)
    m.oval([-2.62, 0.148, side * 0.422], [0.026, 0.02, 0.013], ivory, [], 9)
    const line = Array.from({ length: 23 }, (_, j) =>
      sample(5 + j * 0.418, side * (0.98 + 0.022 * j), 0.004)
    )
    m.curl(
      line,
      line.map((_, j) => 0.011 - 0.00027 * j),
      0x756745,
      28,
      6
    )
    const gill = Array.from({ length: 11 }, (_, j) =>
      sample(5.33 + 0.54 * Math.sin(j * 0.32), side * (0.34 + 0.202 * j), 0.003)
    )
    m.curl(
      gill,
      gill.map((_, j) => 0.005 + 0.015 * Math.sin(0.31 * j)),
      0x967e5a,
      18,
      6
    )
    for (let j = 0; j < 7; j++) {
      const a = side * (1.32 + j * 0.167)
      for (let i = 0; i < 15; i++) {
        const t = 6.08 + 0.442 * i + 0.19 * (j % 2)
        const path = Array.from({ length: 6 }, (_, k) =>
          sample(t + 0.21 * Math.sin(k * 0.628), a + side * (k - 2.5) * 0.036, 0.007)
        )
        m.curl(
          path,
          [0.001, 0.005, 0.007, 0.007, 0.005, 0.001],
          silver.clone().lerp(pearl, 0.28 + 0.17 * Math.cos(5 * i + 7 * j)),
          5,
          4
        )
      }
    }
    for (let i = 0; i < 6; i++) {
      const y = -0.11 + i * 0.038
      m.curl(
        [
          [-1.89, y, 0.321 * side],
          [-1.55, y - 0.126, 0.416 * side],
          [-1.04 - i * 0.06, y - 0.282, 0.346 * side],
        ],
        [0.017, 0.049, 0.004],
        i % 2 ? 0xb39858 : 0xc4ad73,
        9,
        6
      )
    }
  }
  m.curl(
    [
      [-3.17, -0.251, -0.116],
      [-3.27, -0.257, 0],
      [-3.17, -0.251, 0.116],
      [-2.95, -0.269, 0.197],
    ],
    [0.014, 0.031, 0.021, 0.005],
    0x735539,
    16,
    7
  )
  // The central rays of the tail end sooner than the tips of both lobes.
  for (let i = -8; i <= 8; i++) {
    const u = i / 8
    m.curl(
      [
        [1.88, 0.187 + 0.093 * u, 0],
        [2.46, 0.18 + 0.289 * u, 0],
        [2.91 + 0.35 * u * u, 0.15 + 0.439 * u, -0.04 * u],
      ],
      [0.027, 0.052, 0.009],
      i % 2 ? 0x665236 : 0x826f4f,
      10,
      6
    )
  }
  const fish = m.place(1, 0.093, 0, 0)
  fish.rotation.order = 'YXZ'
  fish.rotation.x = -1.24
  const vertex = new Vector3(),
    p = fish.geometry.attributes.position
  let dy = Infinity
  fish.updateMatrixWorld()
  for (let i = 0; i < p.count; i++) {
    vertex.fromBufferAttribute(p, i).applyMatrix4(fish.matrixWorld)
    const { x, y, z } = vertex
    dy = Math.min(dy, y - (w.ground ? terrainY(w.ground, x, z) : w.height(x, z)))
  }
  fish.position.y = 0.003 - dy
  fish.updateMatrixWorld()
  for (const t of [-2.14, -1.07, 0, 1.07, 2.14]) {
    const { x, z } = fish.localToWorld(vertex.set(t, 0, 0))
    w.block(x, z, 0.59)
  }
  return fish
}
