import * as T from 'three'
import { Forms } from '../forms.js'
import { sweep } from './sculpt.js'
import { pulse } from './rig.js'
import { color } from '../paint.js'

const cream = 0xd8d4b7,
  mane = 0x56574b,
  hoof = 0x77796c,
  ink = 0x262923

// The folds and spots share their coordinates across the chest, neck, and legs.
function hide(x, y, z) {
  const a = 4 * (x + 0.39 * z) + 0.23 * Math.cos(4 * y),
    b = y * 3.4 + 0.84 * z + 0.22 * Math.sin(7 * x)
  let near = 4,
    next = 4
  for (let i = Math.floor(a) - 1; i <= Math.floor(a) + 1; i++)
    for (let j = Math.floor(b) - 1; j <= Math.floor(b) + 1; j++) {
      const d =
        (a - i - 0.3 * Math.sin(i * 89 + j * 23)) ** 2 + (b - j - 0.351 * Math.cos(i * 43 - j * 27)) ** 2
      if (d < near) {
        next = near
        near = d
      } else if (d < next) next = d
    }
  const upper = T.MathUtils.smoothstep(y, 1.66, 2.55)
  const spot = T.MathUtils.smoothstep(next - near, 0.085, 0.36) * upper
  return color(cream).lerp(color(0x878b78), spot * (0.64 + 0.15 * Math.sin(a * 1.6 + b * 1.4)))
}

const foreleg = [
  [0.91, 3.18, 0.32],
  [0.92, 2.77, 0.32],
  [0.95, 2.25, 0.238],
  [0.93, 1.79, 0.151],
  [1.04, 1.45, 0.116],
  [1.079, 1.389, 0.135],
  [1.071, 1.288, 0.113],
  [1.014, 0.49, 0.078],
  [1.026, 0.236, 0.097],
  [1.073, 0.11, 0.076],
]
const hindleg = [
  [-0.82, 2.84, 0.388],
  [-0.91, 2.53, 0.36],
  [-0.8, 2.12, 0.266],
  [-0.79, 1.9, 0.175],
  [-1.2, 1.56, 0.138],
  [-1.29, 1.389, 0.132],
  [-1.24, 1.245, 0.116],
  [-1.16, 0.54, 0.08],
  [-1.026, 0.236, 0.097],
  [-1.073, 0.11, 0.076],
]

export function giraffe(world, x, z, s) {
  const f = new Forms()
  f.oval([0.02, 2.76, 0], [1.45, 0.79, 0.572], hide, [0, 0, 0.29], 108)

  const neck = [
    [0.94, 2.93, 0.551, 0.498],
    [1.16, 3.45, 0.475, 0.377],
    [1.19, 3.98, 0.341, 0.31],
    [1.09, 4.46, 0.311, 0.276],
    [0.91, 4.97, 0.303, 0.257],
    [0.78, 5.52, 0.26, 0.241],
    [0.79, 5.98, 0.22, 0.213],
    [0.906, 6.37, 0.18, 0.17],
  ]
  const path = new T.CatmullRomCurve3(neck.map(([u, h]) => new T.Vector3(u, h, 0)))
  const section = (t) => {
    const k = t * (neck.length - 1),
      j = Math.min(neck.length - 2, Math.floor(k)),
      { x, y } = path.getPoint(t)
    return [
      x,
      y,
      0,
      T.MathUtils.lerp(neck[j][2], neck[j + 1][2], k - j),
      T.MathUtils.lerp(neck[j][3], neck[j + 1][3], k - j),
    ]
  }
  const rows = world.cpu ? 42 : 100
  sweep(
    f,
    Array.from({ length: rows }, (_, i) => section(i / (rows - 1))),
    hide,
    world.cpu ? 24 : 60
  )
  for (let n = 0; n < 33; n++) {
    const t = 0.16 + 0.82 * (n / 32),
      [u, h, , width] = section(t)
    f.curl(
      [
        [u - width + 0.058, h, 0],
        [u - width - 0.027, h - 0.032, 0],
        [u - width - 0.068, h - 0.127, 0.026 * Math.sin(n)],
      ],
      [0.06, 0.048, 0.004],
      n % 2 ? mane : 0x626257,
      9,
      6
    )
  }

  for (const side of [-1, 1]) {
    const z = 0.402 * side
    for (const [leg, foot] of [
      [foreleg, 1.083],
      [hindleg, -1.083],
    ]) {
      sweep(
        f,
        leg.map(([u, h, r], i) => [u, h, z * (i === 0 ? 0.66 : i === 1 ? 0.85 : 1), r, r * 0.87]),
        hide,
        18
      )
      f.oval(
        [foot, 0.068, z],
        [0.159, 0.108, 0.128],
        (u, h, v) => {
          const cleft =
            (1 - T.MathUtils.smoothstep(Math.abs(v - z), 0.006, 0.022)) *
            T.MathUtils.smoothstep(u - foot, 0.025, 0.115)
          return color(hoof).lerp(color(ink), cleft * 0.65)
        },
        [],
        20
      )
    }
  }
  f.curl(
    [
      [-1.29, 2.77, 0],
      [-1.49, 2.38, 0],
      [-1.73, 2.03, 0.06],
      [-1.83, 1.76, 0.12],
    ],
    [0.059, 0.048, 0.034, 0.018],
    mane
  )
  for (const side of [-1, 0, 1]) {
    f.curl(
      [
        [-1.81, 1.85, 0.09],
        [-1.94, 1.67, 0.102 + 0.051 * side],
        [-2.08, 1.63 + 0.054 * side, 0.127 + 0.057 * side],
      ],
      [0.041, 0.028, 0.003],
      mane
    )
  }

  const group = new T.Group(),
    skull = new Forms(),
    eyes = []
  skull.oval([0.235, 0.159, 0], [0.404, 0.325, 0.273], cream, [0, 0, -0.22], 32)
  sweep(
    skull,
    [
      [0.3, 0.21, 0, 0.263, 0.25],
      [0.49, 0.133, 0, 0.201, 0.228],
      [0.63, 0.008, 0, 0.146, 0.174],
      [0.76, -0.104, 0, 0.122, 0.148],
      [0.92, -0.115, 0, 0.091, 0.128],
      [1.008, -0.144, 0, 0.047, 0.073],
      [1.031, -0.145, 0, 0, 0],
    ],
    (u, h) =>
      color(cream).lerp(
        color(0xa7a58b),
        T.MathUtils.smoothstep(u, 0.49, 1) * (0.85 - 0.33 * T.MathUtils.smoothstep(h, -0.14, -0.06))
      ),
    30
  )
  for (const side of [-1, 1]) {
    skull.curl(
      [
        [0.18, 0.33, side * 0.136],
        [0.16, 0.51, side * 0.159],
        [0.111, 0.781, side * 0.187],
        [0.095, 0.929, side * 0.19],
      ],
      [0.092, 0.058, 0.022, 0.003],
      cream,
      24,
      14
    )
    sweep(
      skull,
      [
        [0.05, 0.24, side * 0.16, 0.065, 0.048],
        [-0.02, 0.35, side * 0.269, 0.105, 0.057],
        [-0.139, 0.47, side * 0.36, 0.081, 0.034],
        [-0.243, 0.54, side * 0.424, 0.009, 0.007],
      ],
      (u, h, v) =>
        color(cream).lerp(color(0x8b8f81), T.MathUtils.smoothstep(Math.abs(v), 0.22, 0.38) * 0.53),
      15
    )
    skull.oval([0.893, -0.079, side * 0.119], [0.035, 0.015, 0.012], ink, [0, side * 0.31, -0.36], 15)
    skull.curl(
      [
        [0.691, -0.177, side * 0.114],
        [0.824, -0.176, side * 0.124],
        [0.978, -0.174, side * 0.068],
      ],
      [0.004, 0.007, 0.004],
      0x77776a,
      17,
      6
    )
    skull.oval([0.304, 0.187, side * 0.236], [0.088, 0.077, 0.048], 0xa2a08a, [], 22)
    const pupil = new Forms()
    pupil.oval([0, 0, 0], [0.058, 0.057, 0.021], ink, [], 18)
    pupil.oval([0.012, 0.018, side * 0.018], [0.013, 0.013, 0.008], 0xe0dcba, [], 10)
    const eye = pupil.mesh(world.paint)
    eye.position.set(0.306, 0.186, side * 0.271)
    eyes.push(eye)
  }
  const head = skull.mesh(world.paint)
  head.position.set(0.846, 6.18, 0)
  head.add(...eyes)
  group.position.set(x, 0, z)
  group.scale.setScalar(s)
  group.rotation.y = 2.52
  group.add(f.mesh(world.paint), head)
  world.scene.add(group)
  world.block(x, z, 1.15 * s)

  const look = (t) => 0.24 * pulse(t, 1.2, 2.15, 3.36, 4.52) - 0.27 * pulse(t, 12.91, 14.48, 16.58, 18.91)
  world.animate.push((t) => {
    const phase = t % 21
    head.rotation.y = look(phase)
    head.rotation.z =
      0.037 * pulse(phase, 1.65, 2.44, 3.27, 4.26) - 0.063 * pulse(phase, 5.3, 7.4, 9.7, 11.7)
    const lead = look((phase + 0.28) % 21) - head.rotation.y
    eyes[0].position.x = 0.306 - lead * 0.44
    eyes[1].position.x = 0.306 + lead * 0.44
  })
}
