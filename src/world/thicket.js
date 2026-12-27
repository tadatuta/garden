import { Model } from './art.js'
import { fitPads } from './footing.js'
import { terrainY } from './grove.js'
import { X, Z } from './map.js'
import { pulse } from './rig.js'
import { color } from '../paint.js'

// A low hare in the reeds at (304,441), and a smaller silhouette
// above the sow. Their far limbs and the ear response are conjectural.
export function thicket(w) {
  climber(w)
  quarry(w)
  for (const [u, v, s, yaw, coat] of [
    [304, 441, 1.34, 3.41, 0x6c5b36],
    [368, 238, 0.79, 2.81, 0x3d352b],
  ]) {
    const m = new Model(w, u, v, v === 441 ? 'Заяц в осоке' : 'Заяц на склоне')
    const fur = (x, y, z) =>
      color(coat).lerp(
        color(0xbda875),
        0.19 +
          0.077 * Math.sin(67 * x + 12 * y) * Math.cos(153 * z) +
          0.27 * Math.exp(-((x - 0.114) ** 2) * 51) * Math.max(0, 1 - y)
      )
    m.oval([-0.135, 0.257, 0], [0.277, 0.272, 0.211], fur, [0, 0, -0.35], 21)
    m.oval([0.073, 0.325, 0], [0.178, 0.258, 0.142], fur, [0, 0, -0.51], 19)
    m.oval([-0.389, 0.202, 0], [0.084, 0.072, 0.085], 0xbab28a, [], 12)
    for (const d of [-1, 1]) {
      m.oval([-0.112, 0.174, d * 0.136], [0.207, 0.158, 0.095], fur, [0, 0, 0.28], 17)
      m.oval([-0.015, 0.037, 0.143 * d], [0.17, 0.038, 0.076], fur, [], 14)
      m.curl(
        [
          [0.112, 0.303, 0.084 * d],
          [0.148, 0.12, 0.091 * d],
          [0.166, 0.046, 0.093 * d],
          [0.253, 0.023, 0.094 * d],
        ],
        [0.061, 0.049, 0.036, 0.018],
        fur,
        14,
        8
      )
    }
    const root = m.place(s, yaw, 0.34, terrainY(w.ground, X(u), Z(v)))
    fitPads(w.ground, root, 0.06, 0.21, 0)
    const h = new Model(w, u, v, 'Мордочка · ' + m.name)
    h.oval([0.076, 0.019, 0], [0.176, 0.134, 0.128], fur, [0, 0, -0.17], 18)
    h.oval([0.184, -0.027, 0], [0.105, 0.067, 0.095], fur, [], 15)
    h.oval([0.279, -0.012, 0], [0.019, 0.017, 0.031], 0x231e18, [], 9)
    for (const d of [-1, 1]) {
      h.oval([0.134, 0.05, 0.112 * d], [0.033, 0.029, 0.016], 0x251e14, [], 12)
      h.oval([0.142, 0.057, 0.127 * d], [0.007, 0.007, 0.004], 0xf2ddaf, [], 8)
      for (let i = -2; i <= 2; i++)
        h.rod(
          [0.237, -0.022, d * 0.069],
          [0.252 + 0.03 * i, -0.043 + 0.016 * i, d * 0.164],
          0.0024,
          0.0004,
          0xb0a580,
          4
        )
    }
    const head = h.place()
    root.add(head)
    head.position.set(0.128, 0.485, 0)
    for (const d of [-1, 1]) {
      const e = new Model(w, u, v, 'Ухо · ' + m.name)
      e.oval([-0.146, 0.041, 0], [0.209, 0.048, 0.038], fur, [0, 0, -0.26], 15)
      e.oval([-0.157, 0.051, 0.026 * d], [0.171, 0.028, 0.013], 0x34291d, [0, 0, -0.26], 13)
      const ear = e.place()
      head.add(ear)
      ear.position.set(0.036, 0.108, d * 0.046)
      w.animate.push((t) => {
        const perk = pulse((t + u * 0.14 + d * 0.09) % 11.41, 1.2, 1.57, 2.04, 3.4)
        ear.rotation.z = -0.129 * d - 0.44 * perk
        ear.rotation.y = 0.167 * d + 0.053 * Math.sin(2.4 * t + d)
      })
    }
    let last = Infinity
    w.animate.push((t) => {
      const phase = (t + u * 0.14) % 11.41
      head.rotation.y = 0.138 * Math.sin(t * 1.7 + v)
      head.rotation.z =
        0.095 * pulse(phase, 1.39, 1.89, 2.37, 4.13) - 0.09 * pulse(phase, 6.5, 7.3, 8.2, 9.5)
      if (last < 1.41 && phase >= 1.41 && phase < 1.67) w.cue?.('bristle', head)
      last = phase
    })
    if (v === 441) {
      const reeds = new Model(w, u, v, 'Травы за ушами')
      for (let i = 0; i < 49; i++) {
        const a = i * 2.4,
          r = 0.14 + 0.23 * Math.sin(3.18 * i),
          x = 0.48 + r * Math.cos(a),
          z = -0.3 + r * Math.sin(a)
        const y = 0.58 + 0.26 * Math.sin(14.4 * i) + 0.24 * Math.cos(1.71 * i)
        reeds.curl(
          [
            [x, -0.11, z],
            [x, y * 0.38, z],
            [x + 0.1 * Math.cos(a), y * 0.83, z + 0.06 * Math.sin(a)],
            [x + 0.2 * Math.cos(a), y, z + 0.106 * Math.sin(a)],
          ],
          [0.011, 0.019, 0.012, 0.0004],
          i % 3 ? 0x636522 : 0x958c37,
          11,
          5
        )
      }
      reeds.place(s)
    }
  }
}

// Just below the spring's shoulder a dark animal braces against the
// narrow trunk. Keep hands and raised foot in the tree's frame.
function climber(w) {
  const m = new Model(w, 257, 343, 'Зверь на стволе')
  const dark = 0x241f1a,
    mid = 0x45372a
  const trunk = (y) => [-0.28 - 0.038 * y, y, 0]
  m.curl(
    [trunk(-0.31), trunk(1.4), trunk(3.4), [-0.6, 4.44, 0]],
    [0.142, 0.105, 0.084, 0.023],
    0x50442c,
    19,
    10
  )
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      d = 0.57 + 0.23 * Math.sin(i),
      y = 3.37 + 0.159 * i
    const p = [-0.47 + d * Math.cos(a), y, d * Math.sin(a)]
    m.rod(trunk(2.51 + 0.144 * i), p, 0.047, 0.01, 0x4c4327, 7)
    m.oval(
      p,
      [0.61, 0.74, 0.48],
      (x, y, z) =>
        color(0x374526).lerp(
          color(0x959340),
          0.32 + 0.14 * Math.sin(31 * x + 67 * y + 19 * z) + 0.26 * z
        ),
      [0, a, 0.29],
      15
    )
  }
  m.oval([0.103, 0.911, 0], [0.253, 0.481, 0.209], mid, [0, 0, -0.218], 20)
  m.oval([0.08, 0.632, 0], [0.224, 0.261, 0.234], dark, [], 18)
  m.curl(
    [
      [0.163, 0.71, 0.116],
      [0.051, 0.374, 0.12],
      [0.003, 0.072, 0.157],
      [-0.134, 0.044, 0.15],
    ],
    [0.139, 0.103, 0.068, 0.046],
    dark,
    16,
    10
  )
  m.curl(
    [
      [0.062, 0.569, -0.133],
      [-0.207, 0.762, -0.162],
      [-0.192, 0.454, -0.144],
      [-0.305, 0.44, -0.06],
    ],
    [0.152, 0.114, 0.067, 0.05],
    mid,
    18,
    9
  )
  for (const d of [-1, 1]) {
    const y = 1.134 + d * 0.108
    m.curl(
      [
        [0.116, 1.198, d * 0.125],
        [-0.033, 1.012, d * 0.196],
        [-0.265, y, d * 0.111],
        [-0.355, y, d * 0.104],
      ],
      [0.108, 0.078, 0.048, 0.042],
      dark,
      14,
      9
    )
    for (let k = -1; k <= 1; k++)
      m.curl(
        [
          [-0.312, y + k * 0.023, 0.108 * d],
          [-0.392, y + k * 0.026, 0.085 * d],
          [-0.443, y + k * 0.024, 0.027 * d],
        ],
        [0.017, 0.014, 0.004],
        mid,
        7,
        6
      )
  }
  const tree = m.place(1, 0, 0.59, terrainY(w.ground, X(m.u), Z(m.v)))
  fitPads(w.ground, tree, 0.089, 0.29, 0, 0.22)
  const face = new Model(w, m.u, m.v, 'Медвежий профиль')
  face.oval([0.038, 0.081, 0], [0.202, 0.198, 0.18], dark, [], 21)
  face.oval([0.182, 0.031, 0], [0.147, 0.076, 0.097], mid, [0, 0, 0.27], 15)
  face.oval([0.311, 0.071, 0], [0.032, 0.031, 0.067], 0x171311, [], 11)
  for (const d of [-1, 1]) {
    face.oval([-0.026, 0.237, 0.114 * d], [0.062, 0.071, 0.037], mid, [], 14)
    face.oval([0.147, 0.117, 0.139 * d], [0.023, 0.02, 0.017], 0x0e0e0c, [], 9)
    face.oval([0.156, 0.124, 0.152 * d], [0.006, 0.006, 0.005], 0xe6c791, [], 7)
  }
  const head = face.place()
  tree.add(head)
  head.position.set(0.123, 1.293, 0)
  let last = 0
  w.animate.push((t) => {
    const s = t % 16.3
    head.rotation.y = 0.26 * Math.sin(1.13 * t)
    head.rotation.z = 0.14 * pulse(s, 3.5, 4.2, 5.1, 6.54) + 0.026 * Math.sin(t * 1.58)
    if (last < 4.24 && s >= 4.24 && s < 4.5) w.cue?.('snuffle', head)
    last = s
  })
}

// The pale body lying under the tawny predator is foreshortened on
// the panel. Roll the folded legs out towards the spectator.
function quarry(w) {
  const m = new Model(w, 294, 280, 'Добыча на склоне')
  const tawny = 0x997446
  m.oval([0, 0.12, 0], [0.52, 0.144, 0.159], tawny, [], 20)
  m.oval([0.018, 0.183, 0.084], [0.378, 0.091, 0.087], 0xc3ab76, [0, 0, 0.06], 17)
  m.oval([-0.49, 0.088, 0.063], [0.171, 0.074, 0.093], 0x664930, [0, 0, -0.23], 13)
  for (const d of [-1, 1]) {
    m.curl(
      [
        [0.36, 0.114, 0.069 * d],
        [0.51, 0.219, 0.15 * d],
        [0.625, 0.185, 0.239 * d],
        [0.773, 0.046, 0.268 * d],
      ],
      [0.081, 0.044, 0.032, 0.017],
      tawny,
      14,
      8
    )
    m.curl(
      [
        [-0.251, 0.137, 0.067 * d],
        [-0.426, 0.119, 0.194 * d],
        [-0.536, 0.079, 0.22 * d],
        [-0.671, 0.036, 0.205 * d],
      ],
      [0.057, 0.037, 0.028, 0.016],
      tawny,
      12,
      8
    )
    m.oval([-0.49, 0.128, 0.12 * d], [0.048, 0.025, 0.069], tawny, [0, 0.71 * d], 10)
  }
  const prey = m.place(1, 0.24, 0, terrainY(w.ground, X(m.u), Z(m.v)))
  fitPads(w.ground, prey, 0.08, 0.29, -0.02)
}
