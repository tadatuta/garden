import * as T from 'three'
import { Forms } from '../forms.js'
import { rings, surfaceSampler, sweep } from './sculpt.js'
import { pulse } from './rig.js'
import { color, fb } from '../paint.js'

const { smoothstep: ease } = T.MathUtils
const cream = 0xdcdcc8,
  mane = 0x43463d,
  hoof = 0x77796c,
  ink = 0x252823,
  chalk = color(cream),
  grey = color(0x9ba594),
  shadow = color(0x6f786b),
  patch = color(0x7e8878),
  sand = color(0xc4ba9d)
const bell = (x, y = 0) => Math.exp(-x * x - y * y)

// The rounded grey-olive spots are open across the throat and upper
// forelegs, and crowded in the cooler half of the neck beside the mane.
function hide(x, y, z) {
  const neck = ease(y, 3.35, 3.89),
    spine = 1.17 - 0.39 * ease(y, 3.96, 5.49) + 0.115 * ease(y, 5.88, 6.37),
    angle = Math.atan2(z, x - spine),
    a = T.MathUtils.lerp(3.08 * x + 1.27 * z, 1.28 * angle + 2.1, neck) + 0.18 * Math.cos(2.8 * y + z),
    b = 3.62 * y + 0.63 * z + 0.22 * Math.sin(4.7 * x - z)
  let near = 4,
    next = 4,
    tone = 0
  for (let i = Math.floor(a) - 1; i <= Math.floor(a) + 1; i++)
    for (let j = Math.floor(b) - 1; j <= Math.floor(b) + 1; j++) {
      const d =
        (a - i - 0.32 * Math.sin(i * 89 + j * 23)) ** 2 + (b - j - 0.31 * Math.cos(i * 43 - j * 27)) ** 2
      if (d < near) {
        next = near
        near = d
        tone = Math.sin(i * 12.25 + j * 38.3)
      } else if (d < next) next = d
    }
  const throat = ease(y, 3.18, 3.64) * ease(x, 0.92, 1.39),
    dapples =
      ease(next - near, 0.08, 0.28) * (1 - ease(near, 0.102 + 0.035 * tone, 0.249 + 0.055 * tone)),
    spots =
      dapples *
      ease(y, 1.75, 2.86) *
      (1 - 0.82 * throat) *
      (1 - 0.82 * ease(y, 6.09, 6.38)) *
      (1 - 0.78 * neck * ease(Math.abs(angle), 2.9, Math.PI)),
    wash = fb(2.8 * x + z, 0.94 * y - z)
  return chalk
    .clone()
    .lerp(grey, 0.13 + 0.37 * (1 - ease(y, 2.1, 3.49)) + 0.13 * (1 - ease(x, 0.58, 1.06)))
    .lerp(sand, 0.1 + 0.14 * throat)
    .lerp(patch, spots * (0.69 + 0.18 * tone))
    .multiplyScalar(1 + 0.044 * wash)
}

function ear(f, side) {
  const root = new T.Vector3(0.025, 0.31, side * 0.153),
    tip = new T.Vector3(-0.19, 0.598, side * 0.451),
    across = new T.Vector3(0.69, 0.7, 0.08 * side).normalize(),
    forward = new T.Vector3(0.68, -0.46, 0.44 * side).normalize(),
    station = new T.Vector3()
  rings(
    f,
    12,
    20,
    (j, a) => {
      const t = j / 11,
        envelope = Math.sin(Math.PI * t),
        width = 0.013 + 0.083 * envelope * (1 - 0.44 * t),
        fold = envelope * (-0.012 + 0.041 * Math.abs(Math.sin(a)) ** 2 + 0.025 * Math.cos(a))
      return station
        .copy(root)
        .lerp(tip, t)
        .addScaledVector(across, side * Math.sin(a) * width)
        .addScaledVector(forward, fold)
        .toArray()
    },
    (x, y, z, i) => {
      const a = ((i % 20) * Math.PI) / 10
      return chalk
        .clone()
        .lerp(shadow, (0.08 + 0.48 * ease(Math.cos(a), 0.25, 0.95)) * (1 - ease(y, 0.51, 0.597)))
    }
  )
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
  [-0.82, 2.84, 0.192],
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
    [0.95, 2.91, 0.53, 0.49],
    [1.105, 3.44, 0.417, 0.386],
    [1.174, 3.96, 0.335, 0.313],
    [1.081, 4.46, 0.291, 0.274],
    [0.913, 4.97, 0.264, 0.245],
    [0.782, 5.49, 0.235, 0.219],
    [0.783, 5.96, 0.21, 0.198],
    [0.895, 6.37, 0.179, 0.164],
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
  const crest = (t) => {
    const [u, h, , radius] = section(t)
    const tangent = path.getTangent(t)
    return [u - 0.97 * radius * tangent.y, h + 0.97 * radius * tangent.x]
  }
  sweep(
    f,
    Array.from({ length: 31 }, (_, i) => {
      const t = 0.145 + 0.845 * (i / 30),
        [u, h] = crest(t),
        r = 0.05 * ease(t, 0.145, 0.36) * (1 - 0.66 * ease(t, 0.91, 0.99))
      return [u - 0.012, h, 0, r, 0.82 * r]
    }),
    (u, h, z) => color(mane).lerp(shadow, 0.16 + 0.13 * Math.sin(27 * h + z * 39)),
    12
  )
  for (let n = 0; n < (world.cpu ? 20 : 29); n++) {
    const t = 0.205 + 0.775 * (n / (world.cpu ? 19 : 28)),
      [u, h] = crest(t),
      trail = 0.067 + 0.024 * Math.sin(n * 2.14),
      side = Math.sin(n * 3.6)
    f.curl(
      [
        [u, h, 0.02 * side],
        [u - 0.046, h - 0.038, 0.035 * side],
        [u - 0.066, h - trail, 0.023 * side],
      ],
      [0.018, 0.013, 0.002],
      n % 3 ? mane : 0x5a5b4b,
      8,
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
  // One continuous profile from the poll to the blunt upper lip.
  // The jaw narrows under the cheek before widening again at the nostrils.
  const face = sweep(
    skull,
    [
      [-0.17, 0.292, 0, 0, 0],
      [-0.103, 0.28, 0, 0.167, 0.143],
      [0.04, 0.29, 0, 0.232, 0.213],
      [0.23, 0.255, 0, 0.232, 0.259],
      [0.389, 0.183, 0, 0.216, 0.233],
      [0.524, 0.081, 0, 0.167, 0.181],
      [0.642, -0.021, 0, 0.133, 0.141],
      [0.747, -0.094, 0, 0.11, 0.114],
      [0.866, -0.127, 0, 0.101, 0.124],
      [0.949, -0.153, 0, 0.081, 0.102],
      [1.004, -0.159, 0, 0.048, 0.063],
      [1.027, -0.158, 0, 0, 0],
    ],
    (x, y, z) => {
      const angle = bell((x - 0.335) / 0.17, (y - 0.226) / 0.08) * ease(Math.abs(z), 0.12, 0.22)
      const tip = ease(x, 0.69, 0.98)
      return chalk
        .clone()
        .lerp(grey, 0.15 + 0.26 * angle + 0.12 * (1 - ease(y, -0.13, 0.05)))
        .lerp(sand, 0.35 * tip)
        .lerp(shadow, (1 - ease(y, -0.21, -0.11)) * tip * 0.32)
    },
    world.cpu ? 24 : 44
  )
  const skinAt = surfaceSampler(face, -0.23, 0.43)
  for (const side of [-1, 1]) {
    skull.curl(
      [
        [0.12, 0.431, 0.119 * side],
        [0.121, 0.553, 0.148 * side],
        [0.1, 0.747, 0.167 * side],
        [0.083, 0.929, 0.184 * side],
      ],
      [0.063, 0.047, 0.023, 0.004],
      (x, y) => chalk.clone().lerp(grey, 0.28 * ease(y, 0.47, 0.89) + 0.23 * ease(y, 0.84, 0.94)),
      21,
      11
    )
    ear(skull, side)
    const point = (x, y, lift = 0) => [x, y, side * (skinAt(x, y, 0.075) + lift)]
    const breathing = point(0.882, -0.106, 0.002)
    skull.oval(breathing, [0.039, 0.021, 0.011], 0x929381, [0, side * 0.37, -0.46], 17)
    skull.oval(point(0.888, -0.108, 0.009), [0.028, 0.013, 0.006], 0x494f42, [0, side * 0.37, -0.46], 16)
    skull.curl(
      [
        point(0.72, -0.169, 0.001),
        point(0.816, -0.192, 0.002),
        point(0.927, -0.211, 0.001),
        point(0.993, -0.188, 0.001),
      ],
      [0.002, 0.008, 0.007, 0.003],
      0x797465,
      17,
      5
    )
    const eyeAt = point(0.321, 0.239, -0.004)
    skull.oval(eyeAt, [0.072, 0.048, 0.014], 0x9c9f8e, [0, 0, -0.34], 22)
    skull.curl(
      [
        point(0.249, 0.25, 0.013),
        point(0.295, 0.282, 0.018),
        point(0.357, 0.259, 0.018),
        point(0.384, 0.221, 0.009),
      ],
      [0.005, 0.013, 0.011, 0.003],
      cream,
      18,
      7
    )
    const pupil = new Forms()
    pupil.oval([0, 0, 0], [0.049, 0.038, 0.018], 0x363b31, [0, 0, -0.29], 22)
    pupil.oval([0.004, 0.001, 0.014 * side], [0.031, 0.025, 0.006], ink, [0, 0, -0.29], 16)
    pupil.oval([0.015, 0.015, 0.019 * side], [0.008, 0.006, 0.003], 0xe4dfc6, [], 10)
    const eye = pupil.mesh(world.paint)
    eye.position.fromArray(eyeAt)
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
    eyes[0].position.x = 0.321 - lead * 0.13
    eyes[1].position.x = 0.321 + lead * 0.13
  })
}
