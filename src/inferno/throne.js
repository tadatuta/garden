import * as T from 'three'
import { Forms } from '../forms.js'
import { clamp, color, fb, TAU } from '../paint.js'
import { rings, sweep, placeParts } from '../world/sculpt.js'
import { X, Z, height } from '../world/map.js'

const { sin, cos, PI, exp } = Math
const gold = 0xd6a23e,
  straw = 0xffde8b,
  brown = 0x81552c,
  black = 0x1e191c,
  red = 0x8a3129,
  linen = 0xf2e6c5,
  iron = 0x343239,
  silver = 0xb3ac92,
  green = 0x71722e
const cx = X(1721),
  cz = Z(826)
const at = (x, y, z) => [cx + x, y, cz + z]
const sides = [-1, 1]
const vec = (p) => new T.Vector3(...p)
const stain =
  (tint, amount = 0.07) =>
  (x, y, z) =>
    color(tint).multiplyScalar(1 + amount * fb(19 * x + 14 * z, 5 * y) + 0.043 * sin(61 * y + 8 * x))
const darksteel = (x, y, z) =>
  color(iron).lerp(
    color(0xb6ac80),
    0.1 + 0.55 * exp(-18 * (x + 0.34 + 0.26 * y) ** 2) + 0.042 * fb(35 * x, 21 * y + 7 * z)
  )

// Forms are painted in display space. Use the same linear lighting as the SOMA skins.
function paint(m, name, opts = {}) {
  const o = m.mesh(
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, side: T.DoubleSide, ...opts })
  )
  const c = o.geometry.attributes.color
  const rgb = new T.Color()
  for (let i = 0; i < c.count; i++) {
    rgb.fromBufferAttribute(c, i).convertSRGBToLinear()
    c.setXYZ(i, rgb.r, rgb.g, rgb.b)
  }
  o.name = name
  return o
}
function put(root, o, p) {
  root.add(o)
  o.position.set(...p)
  return o
}
// Convert the fitted world pose to a joint socket, preserving its orientation.
function fasten(actor, bone, prop) {
  const anchor = new T.Group()
  actor.userData.attach(bone, anchor)
  anchor.attach(prop)
}
function textile(m, f, shade, rows = 22, cols = 21) {
  const g = new T.PlaneGeometry(1, 1, cols, rows)
  const a = g.attributes.position
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) a.setXYZ(j * (cols + 1) + i, ...f(i / cols, j / rows))
  g.computeVertexNormals()
  return m.ink(g, shade)
}

function seat({ w, root }) {
  const m = new Forms()
  const amber = stain(gold)
  for (const i of sides)
    for (const j of sides) {
      // The two outer posts are set back so the bent legs clear the rim.
      const x = i === -1 && j === 1 ? -1.04 : i * 1.61,
        z = j === -1 ? -1.98 : i === -1 ? 1.921 : 1.52
      const bottom = height(cx + x, cz + z) - 0.22
      const start = m.shapes.length
      m.box([x, (8.96 + bottom) / 2, z], [0.265, 8.96 - bottom, 0.26], amber)
      m.box([x - 0.109, (8.96 + bottom) / 2, z + 0.131], [0.027, 8.96 - bottom, 0.011], straw)
      for (const y of [1.96, 3.68, 6.03, 8.72]) {
        m.box([x, y, z], [0.28, 0.038, 0.28], brown)
        m.box([x, y + 0.036, z], [0.28, 0.026, 0.28], gold)
      }
      m.rod([x, 8.76, z], [x * 0.79, 8.76, z * 0.79], 0.18, 0.19, amber)
      m.lathe(
        [x, 8.91, z],
        [
          [0.01, -0.12],
          [0.22, -0.12],
          [0.245, -0.05],
          [0.245, 0.052],
          [0.19, 0.083],
          [0.01, 0.12],
        ],
        straw,
        26
      )
      // Splay the near upright gently below the palm so the rocking
      // pitcher can pass it without the handle cutting into the post.
      const lean = i === -1 && j === 1 ? 0.077 : 0
      if (lean) {
        const shear = new T.Matrix4().set(1, -lean, 0, 8.91 * lean, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)
        for (const shape of m.shapes.slice(start)) shape.applyMatrix4(shear)
      }
      w.block(cx + x + (8.91 - bottom) * lean, cz + z, 0.22)
    }
  const profile = [
    [1.65, 6.593],
    [1.77, 6.593],
    [1.79, 6.616],
    [1.8, 6.62],
    [1.8, 6.66],
    [1.8, 6.71],
    [1.82, 7.2],
    [1.86, 7.76],
    [1.92, 8.65],
    [2.04, 8.71],
    [2.066, 8.78],
    [2.066, 8.91],
    [2.022, 8.974],
    [1.79, 8.974],
    [1.757, 8.89],
    [1.7, 8.04],
    [1.59, 6.63],
    [1.65, 6.593],
  ]
  const n = w.cpu ? 72 : 120
  const recess = (a) => 0.364 * T.MathUtils.smoothstep(cos(a + 0.843), 0.895, 0.971)
  rings(
    m,
    profile.length,
    n,
    (j, a) => {
      const [r, h] = profile[j]
      const drop = T.MathUtils.smoothstep(cos(a + 1.17), 0.63, 0.87)
      // Shallow recess inside the gold rim, behind the left calf.
      const seatRadius = r - recess(a)
      return [
        sin(a) * seatRadius,
        h - 1.56 * drop * T.MathUtils.smoothstep(h, 6.75, 8.88),
        cos(a) * seatRadius,
      ]
    },
    (x, y, z, i) => {
      const k = Math.floor(i / n)
      if (k === 4 || k > 13) return color(k > 13 ? 0x673712 : 0x8a5a1a)
      return (k >= 10 ? color(straw) : amber(x, y, z)).multiplyScalar(0.87 - 0.23 * sin(2.8 * x + z))
    }
  )
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    const radius = 1.82 - recess(a)
    m.oval([sin(a) * radius, 6.72, cos(a) * radius], [0.032, 0.034, 0.032], brown, [], 7)
  }
  // A recessed annular seat supports the hips just inside the golden
  // barrel. Its open centre continues into the well below.
  const ledge = [
    [0.39, 7.587],
    [0.362, 7.619],
    [0.354, 7.679],
    [0.383, 7.704],
    [1.31, 7.704],
    [1.724, 7.67],
    [1.72, 7.586],
    [0.39, 7.587],
  ]
  rings(
    m,
    ledge.length,
    n,
    (j, a) => {
      const [radius, y] = ledge[j]
      const r = radius - recess(a) * T.MathUtils.smoothstep(radius, 1.25, 1.69)
      return [r * sin(a), y, r * cos(a)]
    },
    stain(0x976123)
  )
  // Lining flowing down the left side of the chair.
  const veil = (u, v) => {
    const edge = u - 0.5
    const ripple = 0.056 * sin(27 * u + 0.83 * sin(9 * v)) + 0.029 * sin(58 * u + 8 * v)
    const knee = T.MathUtils.smoothstep(v, 0.01, 0.21)
    const trail = T.MathUtils.smoothstep(v, 0.72, 1)
    return [
      -1.447 - 1.49 * knee - 1.474 * v - 0.868 * trail + 0.708 * edge + ripple,
      9.003 -
        6.32 * v +
        0.387 * sin(PI * T.MathUtils.smoothstep(v, 0, 0.185)) +
        0.064 * cos(u * 5) +
        0.288 * sin(4.8 * v) -
        0.069 * edge +
        0.837 * trail,
      0.651 + edge * (1.79 - 0.038 * v) + ripple + 1.01 * v - 0.411 * trail,
    ]
  }
  textile(m, veil, stain(0xf2c6a2), 42, 36)
  textile(
    m,
    (u, v) => {
      const [x, y, z] = veil(u, 1)
      const t = T.MathUtils.smoothstep(v, 0, 0.42)
      return [
        x - 0.611 * v - 1.401 * t - 0.11 * sin(11 * v + 19 * u) * T.MathUtils.smoothstep(v, 0, 0.14),
        y - 0.57 * v - 1.779 * v * v + 0.2 * sin(v * PI),
        z + 0.62 * v + 0.125 * v * cos(34 * u),
      ]
    },
    stain(0xf2c6a2),
    24,
    36
  )
  textile(
    m,
    (u, v) => {
      const [x, y, z] = veil(u, 0)
      return [x + v * 0.624, y + 0.016 * sin(v * PI), z - 0.139 * v]
    },
    stain(0xf2c6a2),
    9,
    36
  )
  for (const u of [0, 1])
    m.curl(
      Array.from({ length: 10 }, (_, i) => veil(u, i / 9)),
      [0.01, 0.026, 0.011],
      linen,
      33
    )
  put(root, paint(m, 'Золотой стульчак и льняная подкладка'), at(0, 0, 0))
}

function kettle() {
  const m = new Forms()
  // Sections run from the nape to the lip, then return down the inside
  // of the throat. A continuous hollow lets the captive extend his arms
  // beyond the face without clipping the cheeks, palate or blue neck.
  const skull = [
    // depth, half breadth, underside, crown, roundness
    [-1.01, 0.003, 0.31, 0.32, 1],
    [-0.93, 0.37, 0.015, 0.67, 1],
    [-0.76, 0.59, -0.227, 0.87, 1],
    [-0.47, 0.79, -0.399, 1.02, 0.88],
    [-0.16, 0.868, -0.418, 1.08, 0.81],
    [0.18, 0.886, -0.418, 1.06, 0.78],
    [0.35, 0.862, -0.445, 1.008, 0.78],
    [0.6, 0.786, -0.512, 0.877, 0.71],
    [0.811, 0.68, -0.525, 0.682, 0.63],
    [0.97, 0.609, -0.446, 0.476, 0.59],
    [1.014, 0.57, -0.394, 0.329, 0.56],
    [0.981, 0.537, -0.377, 0.26, 0.51],
    [0.803, 0.515, -0.383, 0.253, 0.52],
    [0.603, 0.494, -0.367, 0.258, 0.47],
    [0.26, 0.486, -0.361, 0.212, 0.46],
    [-0.126, 0.478, -0.376, 0.131, 0.43],
    [-0.312, 0.395, -0.346, 0.013, 0.48],
    [-0.406, 0.223, -0.311, -0.077, 0.62],
    [-0.443, 0.006, -0.186, -0.178, 1],
  ]
  const curve = (v, k) => Math.sign(v) * Math.pow(Math.abs(v), k)
  const wheat = stain(0xdab878)
  // A skirt of short feathers covers the seam between SOMA's neck and
  // the skull without putting the neck inside the roof of the mouth.
  rings(
    m,
    6,
    88,
    (j, a) => {
      const t = j / 5
      const fray = t * t * (0.018 * sin(18 * a) + 0.012 * cos(22 * a))
      return [
        (0.462 + 0.227 * t) * sin(a) - 0.029,
        -0.335 - 0.239 * t + fray,
        -0.108 + (0.419 + 0.15 * t) * cos(a),
      ]
    },
    (x, y, z, i) =>
      color(0x375e7e).multiplyScalar(
        0.78 + 0.074 * (1 + sin((i * TAU) / 4)) + 0.06 * sin(81 * x + 12 * y)
      )
  )
  rings(
    m,
    skull.length,
    56,
    (i, a) => {
      const [z, r, bottom, top, k] = skull[i]
      return [r * curve(sin(a), k), (bottom + top + (top - bottom) * curve(cos(a), k)) * 0.5, z]
    },
    (x, y, z, i) => (i < 11 * 56 ? wheat(x, y, z) : color(0x391f16).multiplyScalar(0.74 + 0.22 * z))
  )
  // Cross sections in the head frame keep the thin cutting edges clear
  // even at the extremes of the swallow. The lower lip cradles the chest.
  function bill(rows, upper) {
    rings(
      m,
      rows.length,
      36,
      (i, a) => {
        const [z, w, inner, outer] = rows[i]
        const t = upper ? cos(a) : -cos(a)
        return [w * sin(a), inner + (outer - inner) * 0.5 * (1 + t), z]
      },
      (x, y, z) =>
        upper
          ? color(0xd7b16c).lerp(color(0xf4d495), 0.34 + 0.16 * sin(x * 30))
          : color(0x354651).lerp(color(0xb79d74), 0.379 + 1.16 * (y + 0.627))
    )
  }
  bill(
    [
      [0.459, 0.55, 0.253, 0.924],
      [0.749, 0.511, 0.238, 0.782],
      [0.989, 0.447, 0.257, 0.701],
      [1.19, 0.396, 0.286, 0.635],
      [1.419, 0.319, 0.278, 0.558],
      [1.596, 0.239, 0.242, 0.475],
      [1.731, 0.151, 0.193, 0.371],
      [1.806, 0.067, 0.168, 0.286],
      [1.834, 0.004, 0.166, 0.194],
    ],
    true
  )
  bill(
    [
      [0.48, 0.523, -0.372, -0.513],
      [0.77, 0.536, -0.393, -0.594],
      [0.974, 0.466, -0.361, -0.611],
      [1.132, 0.42, -0.284, -0.579],
      [1.245, 0.36, -0.272, -0.541],
      [1.412, 0.307, -0.303, -0.523],
      [1.543, 0.192, -0.341, -0.529],
      [1.638, 0.1, -0.438, -0.589],
      [1.672, 0.004, -0.624, -0.644],
    ],
    false
  )
  for (const side of sides) {
    m.oval([side * 0.747, 0.36, 0.477], [0.14, 0.35, 0.35], brown, [0.11, 0.26 * side, 0], 25)
    m.oval([side * 0.824, 0.365, 0.495], [0.157, 0.298, 0.308], 0x14151a, [0.11, 0.26 * side, 0], 26)
    m.oval([side * 0.977, 0.45, 0.467], [0.031, 0.041, 0.032], linen, [], 12)
    m.oval([side * 0.961, 0.386, 0.633], [0.018, 0.019, 0.017], linen, [], 8)
    // Fine, radially swept filaments around each eye.
    for (let i = 0; i < 58; i++) {
      const u = i / 57,
        a = -1.28 + u * 2.71
      const fray = 0.21 * sin(i * 11.147)
      const rise = sin(a),
        forward = cos(a)
      const strand = [
        [side * 0.846, 0.381 + 0.265 * rise, 0.491 + 0.257 * forward],
        [side * 0.85, 0.414 + 0.463 * rise, 0.549 + 0.413 * forward],
        [
          side * (0.825 - 0.16 * forward),
          0.467 + (0.668 + fray) * rise,
          0.613 + (0.721 + fray) * forward,
        ],
      ]
      m.curl(strand, [0.022, 0.019, 0.001], i % 5 === 0 ? linen : i % 3 === 0 ? 0xd4cbb2 : 0x706454, 8, 5)
    }
  }
  const start = m.shapes.length
  m.lathe(
    [0, 0, 0],
    [
      [0.02, 0.01],
      [1.055, 0.01],
      [1.119, 0.07],
      [1.14, 0.153],
      [1.115, 0.21],
      [1.08, 0.255],
      [1.063, 0.665],
      [1.017, 0.882],
      [0.893, 1.102],
      [0.718, 1.288],
      [0.467, 1.411],
      [0.2, 1.46],
      [0.01, 1.47],
    ],
    (x, y, z) => {
      // Diffuse window, with a broken gold reflection across its mullions.
      const a = x - 0.829,
        b = y - 0.84,
        c = z - 0.51
      const pool = exp(-6.4 * (a * a + b * b + c * c))
      const glint = exp(-47 * (a * a + b * b + c * c))
      const light = Math.abs(c + b * 0.279) < 0.017 || Math.abs(b - 0.62 * c) < 0.018
      return color(0x18181c)
        .lerp(color(0x908361), 0.87 * pool + 0.057 * fb(21 * y, 16 * z))
        .lerp(color(straw), glint * (light ? 0.097 : 1))
    },
    64
  )
  m.ring([0, 0.105, 0], 1.129, 0.036, 0x827858)
  m.ring([0, 0.25, 0], 1.093, 0.028, 0x1e2224)
  m.lathe(
    [0, 1.447, 0],
    [
      [0.22, -0.02],
      [0.202, 0.055],
      [0.082, 0.097],
      [0.092, 0.21],
      [0.18, 0.233],
      [0.121, 0.286],
      [0, 0.3],
    ],
    iron,
    27
  )
  for (const sign of sides) {
    m.ring([1.085 * sign, 0.236, 0], 0.126, 0.038, brown, [0, PI / 2, 0], 20)
    m.oval([1.09 * sign, 0.236, 0], [0.081, 0.084, 0.082], silver)
    m.rod([sign * 0.84, 0.67, 0.27], [sign * 1.33, 0.83, 0.39], 0.081, 0.059, iron)
  }
  placeParts(m, start, [0, 0.819, -0.609], [0.482, 0.07, -0.045])
  const bail = new Forms()
  bail.curl(
    Array.from({ length: 17 }, (_, j) => [
      1.165 * cos((j * PI) / 16),
      -1.41 * sin((j * PI) / 16),
      1.519 * sin((j * PI) / 16),
    ]),
    [0.044, 0.037, 0.039],
    iron,
    40,
    9
  )
  const head = paint(m, 'Князь · совиный глаз и чёрный котёл', { roughness: 0.49 })
  // The distant simplifier would bridge the mandibles and seal the
  // openings of the two pitchers. Preserve their hollow cross sections.
  head.geometry.userData.keepProfile = true
  const arc = put(head, paint(bail, 'Дужка котла'), [0, 0.936, -0.356])
  return { head, arc }
}
function pitcher() {
  const m = new Forms()
  const edge = 0xb8a142
  m.lathe(
    [0, 0, 0],
    [
      [0, -0.91],
      [0.23, -0.91],
      [0.275, -0.881],
      [0.29, -0.821],
      [0.375, -0.712],
      [0.407, -0.54],
      [0.39, -0.33],
      [0.372, -0.164],
      [0.368, -0.056],
      [0.348, 0.073],
      [0.32, 0.163],
      [0.351, 0.185],
      [0.354, 0.234],
      [0.291, 0.257],
      [0.276, 0.203],
      [0.317, 0.119],
      [0.362, 0.023],
      [0.365, -0.16],
      [0.354, -0.29],
      [0.355, -0.539],
      [0.292, -0.727],
      [0, -0.823],
    ],
    stain(green, 0.12),
    29
  )
  for (let j = 0; j < 7; j++) m.ring([0, -0.139 - 0.041 * j, 0], 0.374 + 0.0031 * j, 0.0086, edge)
  m.ring([0, 0.23, 0], 0.348, 0.016, edge)
  m.curl(
    [
      [0, 0.157, -0.299],
      [0, 0.132, -0.47],
      [0, -0.108, -0.57],
      [0, -0.41, -0.367],
    ],
    [0.062, 0.053, 0.061, 0.083],
    edge,
    20,
    8
  )
  return paint(m, 'Зелёный кувшин')
}
function raven() {
  const m = new Forms()
  m.oval([0, 0, 0], [0.08, 0.066, 0.147], black)
  m.oval([0, 0.041, 0.11], [0.063, 0.056, 0.062], black)
  m.rod([0, 0.026, 0.126], [0, 0.029, 0.255], 0.042, 0.002, iron)
  for (const s of sides) {
    m.oval([0.055 * s, 0.059, 0.125], [0.01, 0.01, 0.012], straw, [], 6)
    for (let j = 0; j < 6; j++) {
      const a = j / 5
      m.curl(
        [
          [s * 0.01, 0, 0.046 - a * 0.09],
          [s * 0.201, 0.124, 0.078 - a * 0.148],
          [s * (0.438 - 0.119 * a), 0.184 - a * 0.22, 0.096 - a * 0.34],
        ],
        [0.047, 0.033, 0.004],
        j % 2 ? black : 0x242529,
        8,
        5
      )
    }
  }
  return paint(m, 'Чёрная птица')
}
function ruler({ w, root, fig }) {
  const king = fig({
    name: 'Птицеголовый князь',
    xyz: at(0.12, 8.94, -0.21),
    pelvis: true,
    size: 9.58,
    customHead: true,
    skin: 0x4d8ec3,
    pose: 'sit',
    yaw: -67,
    lean: 14,
    twist: 16,
    look: [-22, -1, 0],
    motion: 0.29,
    block: false,
    legL: [91, 4, 92, 3, 45],
    legR: [94, 6, 93, 4, 45],
    armL: { target: at(-0.54, 9.475, 1.879), pole: at(1.97, 8.31, 2.177), curl: 0.109 },
    armR: { target: at(-2.757, 10.894, 0.982), pole: at(-1.16, 8.27, -0.43), curl: 0.27 },
  })
  const { head, arc } = kettle()
  king.userData.attach('Head', head)
  const pitchers = sides.map((s) => {
    const jug = pitcher()
    jug.geometry.userData.keepProfile = true
    const group = new T.Group()
    group.add(jug)
    jug.position.set(0.094 * s, -0.035, -0.016)
    jug.scale.set(1.486, 1.532, 1.511)
    jug.rotation.x = -1.014
    king.userData.attach(s === 1 ? 'LeftFoot' : 'RightFoot', group)
    return jug
  })
  const sash = new Forms()
  // Radii at 15° intervals along half the ribcage. The braid follows
  // the hollow at the spine, flaring out over both shoulder blades.
  const chest = [0.613, 0.646, 0.671, 0.69, 0.696, 0.704, 0.727, 0.751, 0.748, 0.708, 0.632, 0.559, 0.5]
  const band = (t, a) => {
    const k = (Math.acos(cos(a)) * 12) / PI
    const i = Math.min(11, Math.floor(k))
    const r = T.MathUtils.lerp(chest[i], chest[i + 1], k - i) + 0.065 + 0.036 * t
    return [r * sin(a), 0.184 + 0.069 * sin(a) + 0.193 * t, 0.048 + r * cos(a)]
  }
  rings(sash, 4, 48, (j, a) => band(j / 3, a), stain(0x742d25))
  for (let j = 0; j < 38; j++) {
    const a = (j * TAU) / 38
    const knot = band(0.5, a + 0.119)
    sash.rod(band(0, a), knot, 0.013, 0.043, linen, 6)
    sash.rod(band(1, a), knot, 0.014, 0.043, linen, 6)
  }
  const braid = paint(sash, 'Плетёная перевязь')
  braid.geometry.userData.keepProfile = true
  king.userData.attach('Chest', braid)
  const beak = king.userData.joint('Head').add(new T.Vector3(-0.755, -0.223, 0.203))
  const victim = fig({
    name: 'Узник в клюве',
    size: 3.69,
    xyz: at(-3.1, 12.26, 1.1),
    pelvis: true,
    pose: 'stand',
    yaw: 103,
    pitch: 76,
    hair: 'dark',
    skin: 0xead0a2,
    block: false,
    legL: [7, 2, 29, 5, 5],
    legR: [6, 4, 32, 0, 3],
    armL: [168, 1, 9, 12, 0.3],
    armR: [163, 1, 14, 24, 0.5],
    motion: 0.28,
  })
  victim.position.add(beak.clone().sub(victim.userData.joint('Head')))
  const base = victim.position.clone()
  const swallow = new T.Vector3(0.029, 0.004, -0.014)
  const flock = Array.from({ length: 5 }, () => put(root, raven(), base.toArray()))
  w.animate.push((t) => {
    const beat = sin(0.3927 * t)
    arc.rotation.x = 0.087 * sin(t * 2.1) * (0.6 + 0.4 * beat)
    pitchers.forEach((jug, i) => (jug.rotation.z = 0.035 * sin(t * 1.9 - i)))
    victim.position.copy(base).addScaledVector(swallow, beat)
    flock.forEach((bird, i) => {
      const f = (t / 10 + i / 5) % 1
      bird.position.set(
        base.x - 0.34 - 3.8 * f,
        base.y + 0.34 + 1.76 * f + 0.23 * sin(9 * f + i),
        base.z + 0.32 + 1.47 * f + 0.42 * sin(i)
      )
      bird.rotation.set(0.21 * sin(4 * t + i), -1.35 + 0.21 * sin(t + i), 0.48 * sin(7 * t + i))
      bird.scale.setScalar(Math.min(1, 10 * f, 10 - 10 * f))
    })
  })
}
// Two passages through the translucent blue bladder, separated by half a cycle.
function well({ w, root, fig }) {
  const floor = 0.962
  const pool = new Forms()
  pool.lathe(
    [0, floor, 0],
    [
      [0, -0.8],
      [1.95, -0.8],
      [1.89, -0.18],
      [1.83, -0.054],
      [1.81, -0.013],
      [1.76, 0.013],
      [1.72, 0],
      [1.69, -0.052],
      [0, -0.099],
    ],
    (x, y, z) =>
      color(y > floor - 0.04 ? 0x543020 : 0x211818).multiplyScalar(1 + 0.12 * fb(x * 11, z * 15)),
    72
  )
  for (let i = 0; i < 42; i++) {
    const a = i * 1.632,
      r = 0.26 + 1.26 * Math.abs(sin(i * 8))
    pool.oval(
      [r * sin(a), 0.888, r * cos(a)],
      [0.094, 0.011, 0.017],
      i % 4 === 0 ? 0x7c6140 : 0x46301e,
      [0, a, 0],
      8
    )
  }
  put(root, paint(pool, 'Колодец'), at(0, 0, 0))
  w.block(cx, cz, 1.78)
  const sac = new Forms()
  const drop = [
    [0.024, 2.98],
    [0.41, 3.06],
    [0.816, 3.29],
    [1.29, 3.79],
    [1.55, 4.48],
    [1.52, 5.08],
    [1.33, 5.61],
    [1.068, 6.13],
    [0.89, 6.61],
  ]
  const path = new T.CatmullRomCurve3(drop.map(([r, y]) => new T.Vector3(r, y, 0)))
  const rows = path.getPoints(w.cpu ? 16 : 34)
  rings(
    sac,
    rows.length,
    w.cpu ? 27 : 56,
    (i, a) => {
      const { x: r, y } = rows[i]
      const width = r * (1 + 0.019 * sin(a * 5 + 0.17 * i))
      return [width * sin(a), y, width * cos(a)]
    },
    (x, y, z) =>
      color(0x386893).lerp(
        color(0x96bbcb),
        0.74 * exp(-11 * (x + 0.68) ** 2 - 4 * (y - 4.32) ** 2) + 0.028 * fb(6 * x, 2 * y)
      )
  )
  const shell = put(
    root,
    paint(sac, 'Синяя оболочка', {
      transparent: true,
      opacity: 0.39,
      roughness: 0.31,
      depthWrite: false,
    }),
    at(0, 0, 0)
  )
  const drops = new Forms()
  for (let i = 0; i < 29; i++) {
    const a = i * 2.14
    drops.oval(
      [sin(a), 0.3 + 0.95 * Math.abs(sin(i * 1.6)), cos(a)],
      [0.043, 0.09, 0.04],
      i % 3 ? 0x986844 : 0xefd294,
      [],
      8
    )
  }
  const spray = put(root, paint(drops, 'Всплеск'), at(0, 0.91, 0))
  const wave = new Forms()
  for (const r of [0.72, 0.86, 1]) wave.ring([0, 0, 0], r, 0.012, 0xcca969)
  const ripple = put(root, paint(wave, 'Круги на воде'), at(0, 0.923, 0))
  const souls = [0, 1].map((i) =>
    fig({
      name: i ? 'Падающий головой вниз' : 'Падающий ногами вниз',
      xyz: at(0, 4.62, 0),
      pelvis: true,
      block: false,
      size: 3.06,
      pose: 'stand',
      skin: i ? 0xa19d87 : 0xc0ae86,
      hair: i ? 'auburn' : 'black',
      roll: i ? 172 : 7,
      lean: i ? 16 : 12,
      armL: [9, 14, 64, 37],
      armR: [33, 17, 92, 62],
      legL: [33, 7, 34, 3, 44],
      legR: [22, 1, 35, 7, 43],
    })
  )
  w.animate.push((t) => {
    const q = (t + 3) % 16
    shell.scale.set(1 + 0.019 * sin(2 * t), 1 + 0.0086 * sin(t * 3), 1 - 0.02 * sin(2 * t))
    for (const [i, g] of souls.entries()) {
      const d = (t + 3 + i * 16) % 32
      const falling = clamp((d - 10) / 2.65)
      const entry = clamp((d - 13) / 3)
      const leaving = d < 13
      g.position.y = leaving
        ? 4.02 - 0.073 * d - 5.03 * falling ** 2
        : 4.02 + 0.205 * (1 - entry) ** 2 + 0.073 * (32 - d)
      g.position.x = cx + 0.698 * cos((TAU * d) / 32)
      g.position.z = cz + 0.799 * sin((TAU * (d + 1)) / 32)
      g.rotation.y = (i ? -0.96 : 0.48) + 0.34 * sin(t * 0.392699 + i)
    }
    const splash = clamp((q - 11) / 1.42)
    spray.scale.set(0.3 + splash, sin(splash * PI), 0.3 + splash)
    spray.visible = splash > 0 && splash < 1
    const radius = clamp((q - 11) / 3.8)
    ripple.scale.setScalar(1.71 * radius)
    ripple.position.y = 0.931 - 0.065 * radius
    ripple.visible = radius > 0 && radius < 1
  })
  const coin = new Forms()
  coin.rod([0, 0, -0.014], [0, 0, 0.014], 0.075, 0.075, straw, 14)
  coin.ring([0, 0, 0.016], 0.052, 0.006, brown, [0, 0, 0], 13)
  const ducat = paint(coin, 'Дукат')
  const coins = Array.from({ length: 4 }, () => put(root, ducat.clone(), at(-1, 0, 0)))
  w.animate.push((t) => {
    for (let i = 0; i < coins.length; i++) {
      const f = (t * 0.72 + 0.25 * i) % 1
      const g = coins[i]
      g.position.set(cx - 1.28 + 0.41 * f, 0.87 + 1.03 * (1 - f * f), cz - 0.65 + 0.36 * f)
      g.rotation.set(0.19 * sin(12 * f), f * 9 + i, 0.13)
    }
  })
  fig({
    name: 'Алчность',
    at: [1691.6, 820.5],
    size: 3.33,
    pose: 'bent',
    yaw: 98,
    lean: 76,
    hair: 'bald',
    look: [-7, -10],
  })
  fig({
    name: 'Чревоугодие',
    portrait: 'cry',
    at: [1757.2, 832.8],
    size: 3.16,
    pose: 'crawl',
    yaw: -94,
    hair: 'dark',
    look: [-13, -22],
  })
  fig({
    name: 'Серый клобук',
    at: [1756, 816],
    size: 2.85,
    pose: 'crouch',
    yaw: -23,
    lean: 24,
    hat: 'hood',
    cloth: 0x695b48,
    skirt: 0x675e4e,
  })
}

function court({ w, root, fig }) {
  const m = new Forms()
  // A red curtain hangs from the back post and gathers beside the sleeper.
  const edge = (u, v) => {
    const fold = 0.21 * sin(8 * PI * u + 1.57 * v) + 0.142 * sin(15 * PI * u + 2.2 * v)
    return [
      1.53 + u * 1.61 + v * 3.21 + 0.42 * sin(v * PI),
      8.83 - 0.65 * u - 7.99 * v + 0.11 * cos(u * 15),
      -1.43 + v * 0.44 + 1.13 * pow(v) + fold,
    ]
  }
  function pow(t) {
    return t * t * t * t
  }
  textile(m, edge, stain(0x7b2b23, 0.16), 38, 47)
  for (const u of [0, 1])
    m.curl(
      Array.from({ length: 16 }, (_, i) => edge(u, i / 15)),
      [0.042, 0.027, 0.015],
      0xdd965e,
      33
    )
  m.rod([1.51, 8.898, -1.45], [3.161, 8.229, -1.45], 0.064, 0.064, brown)
  for (let i = 0; i < 9; i++) {
    const pin = edge(i / 8, 0)
    m.rod(pin, [1.51 + 0.2064 * i, 8.898 - 0.084 * i, -1.45], 0.034, 0.039, gold)
    m.oval(pin, [0.082, 0.11, 0.082], straw)
  }
  m.curl(
    [
      [3.161, 8.229, -1.45],
      [3.82, 8.813, -2.19],
      [5.43, 8.579, -4.21],
    ],
    [0.046, 0.041, 0.04],
    gold,
    18,
    7
  )
  m.oval([5.091, 1.761, 0.779], [0.836, 0.35, 0.945], stain(0x762524), [0.08, -0.087, 0], 24)
  for (let i = 0; i < 3; i++)
    m.oval([4.92, 1.28 + i * 0.24, -0.34], [1.03, 0.33, 0.86], stain(0x84382d), [0, 0.27 * i, 0.14], 18)
  put(root, paint(m, 'Красный полог'), at(0, 0, 0))
  // The courtiers stand on the ledge behind the brocade.
  const ledge = new Forms()
  ledge.box([3.24, 2.52, -3.13], [4.42, 4.81, 2.28], stain(0x462d21))
  for (let i = 0; i < 2; i++) ledge.box([2.84, 2.51 + i * 1.52, -3.28], [3.45, 0.13, 2.02], brown)
  // Carved rails and the recessed red backcloth behind the hoods.
  for (const y of [1.49, 4.641, 4.81]) {
    ledge.box([3.24, y, -3.13], [4.51, 0.081, 2.36], stain(brown))
    ledge.box([3.24, y + 0.046, -3.13], [4.52, 0.019, 2.37], gold)
  }
  for (let j = 0; j < 7; j++) {
    const x = 1.39 + j * 0.61
    ledge.box([x, 3.08, -1.978], [0.525, 2.911, 0.049], stain(0x552d25))
    for (const y of [1.809, 4.388]) ledge.oval([x, y, -1.941], [0.059, 0.057, 0.036], gold)
  }
  textile(
    ledge,
    (u, v) => [1.072 + 4.33 * u, 4.901 + v * (3.881 - 0.32 * u), -4.217 + 0.101 * sin(67 * u + v)],
    stain(0x672320),
    23,
    48
  )
  ledge.rod([1.066, 8.787, -4.21], [5.43, 8.579, -4.21], 0.067, 0.067, brown)
  for (let i = 0; i < 8; i++) {
    ledge.oval([1.079 + i * 0.616, 8.787 - i * 0.045, -4.21], [0.094, 0.11, 0.099], gold)
  }
  // Crescent suspended above the first hood.
  ledge.curl(
    [
      [1.94, 8.927, -3.21],
      [2.109, 8.621, -3.24],
      [2.447, 8.59, -3.26],
      [2.661, 8.921, -3.23],
    ],
    [0.011, 0.072, 0.064, 0.009],
    gold,
    20,
    8
  )
  put(root, paint(ledge, 'Скамья за пологом'), at(0, 0, 0))
  w.block(cx + 3, cz - 3.1, 1.32)
  for (let i = 0; i < 5; i++) {
    const x = [2.29, 3.52, 4.72, 2.92, 4.61][i]
    const z = [-3.44, -3.74, -3.78, -2.55, -2.48][i]
    fig({
      name: 'Соглядатай у полога ' + (i + 1),
      xyz: at(x, 4.924, z),
      size: 3.74 - i * 0.127,
      pose: i < 3 ? 'stand' : 'crouch',
      yaw: -31 + i * 5,
      look: [-5 - i * 4, 12 + i * 3, 4 * i - 10],
      hat: i === 1 ? 'crown' : 'hood',
      skin: i % 2 ? 0x9c7453 : 0xb69b76,
      cloth: i % 2 ? 0x67523a : 0xa59469,
      skirt: 0x5d4934,
      block: false,
    })
  }
  fig({
    name: 'Под пологом',
    at: [1786, 834, 0.033],
    size: 3.47,
    yaw: -39,
    pose: 'ground',
    hair: 'black',
    female: true,
    lean: -27,
    look: [7, 24, 21],
    armR: { target: at(5.076, 3.29, 0.154), pole: at(4.733, 2.41, 0.76), curl: 0.18 },
  })
  // A convex black mirror and reflected, foreshortened face.
  const glass = new Forms()
  const glassSurface = (x, y, z) =>
    color(0x12151b).lerp(
      color(0xebe1ce),
      0.69 * exp(-19 * (x + 0.362) ** 2 - 23 * (y - 0.432) ** 2) + 0.024 * fb(38 * x, 28 * y)
    )
  glass.oval([0, 0, 0], [0.589, 0.693, 0.252], glassSurface, [], 38)
  for (const [radius, thick, z, tone] of [
    [0.617, 0.061, 0, brown],
    [0.611, 0.052, 0.05, gold],
    [0.572, 0.014, 0.078, straw],
    [0.655, 0.021, 0.037, straw],
  ]) {
    glass.ring([0, 0, z], radius, thick, tone, [0, 0, 0], 60).scale(1, 1.168, 1)
  }
  for (let k = 0; k < 54; k++) {
    const a = (k * TAU) / 54
    glass.oval(
      [0.567 * sin(a), 0.659 * cos(a), 0.077],
      [0.032, 0.034, 0.018],
      k % 3 === 0 ? straw : gold,
      [0, 0, -a],
      7
    )
  }
  glass.oval([0.279, 0.204, 0.216], [0.022, 0.028, 0.022], straw, [], 9)
  glass.curl(
    [
      [0.361, -0.041, 0.195],
      [0.412, -0.078, 0.177],
      [0.497, -0.076, 0.124],
      [0.559, -0.054, 0.078],
    ],
    [0.003, 0.008, 0.013, 0.004],
    silver,
    15,
    5
  )
  const mirror = put(
    root,
    paint(glass, 'Выпуклое зеркало', { roughness: 0.22 }),
    at(-5.049, 2.292, 2.624)
  )
  mirror.rotation.y = 0.62
  const reflection = fig({
    name: 'Отражение в зеркале',
    portrait: 'vanity',
    xyz: at(-4.821, 2.026, 2.621),
    headOnly: true,
    size: 3.68,
    hair: 'gold',
    female: true,
    skin: 0x7a493a,
    yaw: 0,
    look: [8, 13, 6],
    motion: 0.33,
    block: false,
  })
  // A compressed SOMA portrait sits under the curved specular glaze.
  mirror.add(reflection)
  reflection.position.set(-0.092, -0.099, 0.247)
  reflection.scale.set(1.197, 1.112, 0.193)
  const glaze = new Forms()
  glaze.oval([0, 0, 0.018], [0.569, 0.657, 0.304], glassSurface, [], 35)
  const surface = paint(glaze, 'Блик на воронёном стекле', {
    transparent: true,
    opacity: 0.518,
    depthWrite: false,
    roughness: 0.183,
  })
  mirror.add(surface)
  const bearer = fig({
    name: 'Демон с зеркалом',
    at: [1655.7, 843.5],
    pose: 'bent',
    yaw: -142,
    lean: 112,
    size: 3.056,
    skin: 0x707729,
    demon: 'frog',
    look: [3, 8],
    legL: [15, 13, 22, 6, 3],
    legR: [21, 11, 28, 11, 6],
    armL: [112, 17, 20, 16],
    armR: [96, 12, 20, 15],
  })
  mirror.position.copy(bearer.userData.joint('Hips')).add(new T.Vector3(0.226, -0.152, 0.341))
  fasten(bearer, 'Hips', mirror)
  const seated = fig({
    name: 'Тщеславие',
    portrait: 'vanity',
    at: [1682, 851],
    size: 3.86,
    pose: 'ground',
    yaw: -64,
    lean: -14,
    twist: 22,
    hair: 'gold',
    female: true,
    look: [13, 21, 24],
    armR: { target: at(-3.798, 1.553, 3.069), pole: at(-3.573, 1.783, 2.773), curl: 0.05 },
    armL: [-17, 22, 8, 9, 0.042],
    legR: [87, 1, 11, 1, 34],
    legL: [88, 1, 10, 2, 34],
  })
  const toad = new Forms()
  toad.oval([0, 0.139, 0.283], [0.133, 0.109, 0.091], 0x28231f)
  for (const s of sides) {
    toad.oval([0.073 * s, 0.228, 0.314], [0.044, 0.043, 0.053], black)
    toad.oval([0.073 * s, 0.233, 0.366], [0.014, 0.011, 0.012], straw)
    for (const z of [-1, 1]) {
      toad.curl(
        [
          [s * 0.076, 0.132 + 0.044 * z, 0.314],
          [s * 0.141, 0.125 + z * 0.107, 0.291],
          [s * 0.167, 0.159 + 0.107 * z, 0.263],
        ],
        [0.029, 0.031, 0.012],
        black,
        9
      )
    }
  }
  for (let i = 0; i < 14; i++) {
    const a = 2.4 * i
    toad.oval(
      [0.089 * cos(a), 0.139 + 0.084 * sin(a), 0.346],
      [0.017, 0.015, 0.018],
      i % 2 === 0 ? 0x49382a : 0x735136,
      [],
      7
    )
  }
  seated.userData.attach('Chest', paint(toad, 'Жаба'))
  const watcher = fig({
    name: 'За спиной у зеркала',
    at: [1677, 841.5],
    size: 3.22,
    pose: 'kneel',
    demon: 'hound',
    skin: 0x242223,
    yaw: -19,
    lean: 17,
    armL: { target: at(-2.677, 1.632, 2.571), pole: at(-2.578, 2.053, 2.413), curl: 0.21 },
    armR: { target: at(-3.865, 1.661, 2.693), pole: at(-4.23, 1.843, 2.62), curl: 0.21 },
  })
  // Follow the two wrists independently through the breathing cycle.
  for (const left of [false, true]) {
    const bone = left ? 'LeftHand' : 'RightHand'
    const start = watcher.userData.joint(bone + 'Middle2')
    const palm = vec(left ? at(-3.117, 1.404, 3.483) : at(-3.361, 1.776, 3.322))
    const branch = new Forms()
    branch.curl(
      [
        start.toArray(),
        left ? at(-2.718, 1.633, 2.982) : at(-3.773, 1.77, 2.994),
        left ? at(-2.772, 1.46, 3.337) : at(-3.552, 1.791, 3.222),
        palm.toArray(),
      ],
      [0.079, 0.055, 0.041],
      black,
      11,
      8
    )
    for (let k = -1; k <= 2; k++) {
      const end = palm.clone().add(new T.Vector3(left ? -0.193 : 0.251, 0.103 * k - 0.055, 0.132))
      const mid = palm
        .clone()
        .lerp(end, 0.59)
        .add(new T.Vector3(0, -0.031, 0.037))
      branch.curl([palm.toArray(), mid.toArray(), end.toArray()], [0.026, 0.014, 0.002], black, 9, 6)
      if (k === 1)
        branch
          .curl([palm.toArray(), mid.toArray(), end.toArray()], [0.011, 0.009, 0.003], gold, 8, 4)
          .translate(0, 0.012, 0.011)
    }
    fasten(watcher, bone, put(root, paint(branch, 'Колючие пальцы'), [0, 0, 0]))
  }
  const pilgrim = fig({
    name: 'Под кувшином',
    at: [1770, 663],
    pose: 'bent',
    size: 3.6,
    hair: 'dark',
    lean: 39,
    yaw: 107,
    armL: [57, 10, 115, 20],
    armR: [63, 22, 96, 12],
  })
  const vessel = new Forms()
  vessel.oval([0, 0.355, -0.079], [0.294, 0.312, 0.335], stain(0xa27c37))
  vessel.rod([0, 0.53, -0.122], [0, 0.68, -0.148], 0.138, 0.161, gold)
  vessel.ring([0, 0.674, -0.149], 0.133, 0.019, black)
  vessel.curl(
    [
      [0, 0.612, -0.26],
      [0, 0.58, -0.45],
      [0, 0.257, -0.49],
      [0, -0.24, -0.76],
    ],
    [0.043, 0.038, 0.027, 0.018],
    gold
  )
  pilgrim.userData.attach('Head', paint(vessel, 'Охристый сосуд'))
}

function hound(cream) {
  const m = new Forms()
  const coat = stain(cream ? 0xe1c995 : 0x32292b, 0.13)
  // The ringmail wraps the shoulders and leaves both forelegs free.
  sweep(
    m,
    [
      [0, 0.93, -0.99, 0.024],
      [0, 0.94, -0.81, 0.29, 0.36],
      [0, 1.03, -0.55, 0.32, 0.38],
      [0, 0.99, -0.08, 0.27, 0.3],
      [0, 1.03, 0.35, 0.35, 0.41],
      [0, 0.95, 0.67, 0.33, 0.38],
      [0, 0.79, 0.83, 0.21, 0.18],
      [0, 0.61, 0.95, 0.17, 0.14],
    ],
    coat,
    20,
    [1, 0, 0]
  )
  for (const s of sides) {
    m.curl(
      [
        [s * 0.21, 1.02, 0.51],
        [s * 0.29, 0.68, 0.51],
        [s * 0.27, 0.24, 0.69],
        [s * 0.28, 0.071, 0.93],
      ],
      [0.16, 0.086, 0.047, 0.069],
      coat,
      15,
      9
    )
    m.curl(
      [
        [s * 0.17, 0.931, -0.63],
        [s * 0.27, 0.62, -0.49],
        [s * 0.31, 0.47, -0.836],
        [s * 0.34, 0.09, -0.89],
        [s * 0.31, 0.061, -0.72],
      ],
      [0.19, 0.133, 0.075, 0.052, 0.086],
      coat,
      16,
      8
    )
    for (const z of [0.96, -0.69])
      for (const j of [-1, 0, 1])
        m.oval([s * 0.286 + j * 0.046, 0.052, z], [0.039, 0.05, 0.096], coat, [], 7)
    m.curl(
      [
        [s * 0.13, 0.65, 0.86],
        [s * 0.22, 0.68, 0.77],
        [s * 0.29, 0.55, 0.773],
        [s * 0.278, 0.411, 0.816],
      ],
      [0.069, 0.099, 0.108, 0.014],
      coat,
      12,
      7
    )
    m.oval([s * 0.139, 0.56, 1.03], [0.036, 0.035, 0.037], black)
    m.oval([s * 0.155, 0.572, 1.057], [0.008, 0.008, 0.009], straw)
  }
  m.oval([0, 0.574, 0.941], [0.177, 0.19, 0.211], coat)
  m.oval([0, 0.433, 1.128], [0.09, 0.095, 0.247], coat, [0.65, 0, 0])
  m.oval([0, 0.302, 1.302], [0.073, 0.051, 0.056], black)
  m.curl(
    [
      [0, 1, -0.77],
      [0, 1.42, -1.24],
      [0, 1.31, -1.55],
      [0, 1.13, -1.52],
      [0.035, 1.14, -1.407],
    ],
    [0.113, 0.056, 0.051, 0.036, 0.002],
    coat,
    20,
    9
  )
  m.oval([0, 1.06, 0.289], [0.39, 0.467, 0.592], darksteel)
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.107
    for (let j = 0; j < 15; j++) {
      const b = (j - 7) * 0.234 + 0.092 * (i % 2)
      const r = Math.sqrt(1 - (a / 0.59) ** 2)
      m.ring(
        [r * 0.392 * sin(b), 1.06 + r * 0.471 * cos(b), 0.29 + a],
        0.049,
        0.009,
        (i + j) % 2 ? iron : silver,
        [1.23, 0, -b],
        9
      )
    }
  }
  m.rod([0, 1.47, 0.48], [0, 1.81, 0.49], 0.083, 0.001, silver)
  return paint(m, 'Гончая в кольчуге')
}
function chase({ w, root, fig }) {
  const fallen = fig({
    name: 'Растянутый на склоне',
    portrait: 'cry',
    at: [1664, 890],
    size: 3.55,
    yaw: -97,
    pose: 'lie',
    hair: 'auburn',
    look: [21, 8, 14],
    armR: [22, 9, 8],
    armL: [14, 14, 21],
  })
  const head = fallen.userData.joint('Head')
  for (const s of sides) {
    const x = head.x - 0.9,
      z = head.z + 1.542 * s
    const yaw = s > 0 ? PI - 0.28 : 0.28
    const dog = put(root, hound(s < 0), [x, height(x, z), z])
    dog.rotation.y = yaw
    w.block(x, z, 0.52)
    w.animate.push((t) => (dog.rotation.x = 0.035 * sin(2.1 * t + s) - 0.009))
  }
}

function pigHead() {
  const m = new Forms(),
    hide = stain(0xd3a05c, 0.12)
  // Modelled in head coordinates. The pale wimple is visible below the black veil.
  m.oval([0, 0.075, 0.064], [0.306, 0.318, 0.346], hide, [], 25)
  sweep(
    m,
    [
      [0, 0.121, 0.207, 0.23, 0.216],
      [0, 0.035, 0.35, 0.188, 0.136],
      [0, 0.028, 0.494, 0.125, 0.082],
      [0, 0.035, 0.664, 0.079, 0.115],
      [0, 0.062, 0.704, 0.074, 0.108],
    ],
    hide,
    22,
    [1, 0, 0]
  )
  m.oval([0, 0.067, 0.709], [0.116, 0.093, 0.032], 0xc09558, [-0.215, 0, 0])
  for (const s of sides) {
    m.oval([0.051 * s, 0.084, 0.738], [0.016, 0.026, 0.009], brown)
    m.oval([0.183 * s, 0.136, 0.339], [0.054, 0.016, 0.029], black, [0, s * 0.71, s * 0.19])
    m.oval([0.182 * s, 0.139, 0.368], [0.007, 0.006, 0.005], linen)
    m.curl(
      [
        [s * 0.137, -0.041, 0.352],
        [s * 0.143, -0.072, 0.376],
        [s * 0.094, -0.029, 0.65],
      ],
      [0.012, 0.01, 0.005],
      brown
    )
  }
  for (const side of sides) {
    m.curl(
      [
        [side * 0.226, 0.172, 0.284],
        [side * 0.186, 0.193, 0.342],
        [side * 0.139, 0.169, 0.374],
      ],
      [0.006, 0.014, 0.002],
      brown,
      9,
      6
    )
    for (let j = 0; j < 8; j++) {
      const u = j / 7
      m.curl(
        [
          [side * (0.157 + u * 0.041), 0.132, 0.349],
          [side * (0.166 + 0.042 * u), 0.128, 0.371],
          [side * (0.184 + u * 0.054), 0.107, 0.372],
        ],
        [0.006, 0.004, 0.001],
        brown,
        6,
        4
      )
    }
  }
  // Single continuous drapery with side lappets.
  for (const [outside, dy, dz, shade] of [
    [false, 0.014, 0.06, linen],
    [true, 0.037, 0, black],
  ]) {
    const surface = (u, v) => {
      const a = (0.33 + 1.34 * u) * PI
      const fold = 0.032 * sin(u * 53 + v * 3) * v
      const r = 0.309 + dy + 0.378 * v + fold
      return [
        sin(a) * r,
        0.39 + dy - v * (outside ? 1.162 : 1.473) + 0.039 * sin(27 * u) * v,
        0.071 + dz + r * cos(a) - 0.367 * v,
      ]
    }
    textile(m, surface, stain(shade, 0.035), 16, 32)
  }
  m.oval([0, 0.35, 0.058], [0.339, 0.118, 0.334], black, [0.11, 0, 0], 29)
  m.curl(
    [
      [-0.257, -0.47, 0.254],
      [-0.308, 0.166, 0.217],
      [-0.243, 0.326, 0.266],
      [0, 0.324, 0.362],
      [0.247, 0.325, 0.266],
      [0.31, 0.166, 0.219],
      [0.299, -0.52, 0.222],
    ],
    [0.039, 0.062, 0.061, 0.062, 0.053, 0.041, 0.046],
    linen,
    29,
    8
  )
  return paint(m, 'Свинья в апостольнике')
}
function letter(width, length, seals = 1, curved = false) {
  const m = new Forms()
  const page = (u, v) => [
    width * (u - 0.5),
    -length * (v - 0.1) + 0.035 * sin(6 * u),
    curved ? 0.409 * sin(v * 2.78) - 0.109 * cos(u * PI + 0.69) : 0.023 * cos(u * TAU),
  ]
  textile(m, page, stain(linen), 17, 24)
  if (curved) {
    for (let row = 0; row < 11; row++)
      for (let j = 0; j < 14; j++) {
        if (sin(j * 5.27 + row) < -0.61) continue
        const u = 0.073 + j * 0.058
        const points = [u, u + 0.017, u + 0.039, u + 0.062].map((x, i) => {
          const [a, b, c] = page(0.13 + 0.059 * row + 0.012 * cos(j * 11 + row * 7 + i * 3), x)
          return [a, b, c + 0.009]
        })
        m.curl(points, [0.003, 0.007, 0.005, 0.004], 0x5d4539, 5, 4)
      }
  }
  for (let i = 0; i < seals; i++) {
    const a = vec(curved ? page(0.964, 0.134 + i * 0.237) : page(0.765, 0.29)),
      b = a.clone().add(curved ? new T.Vector3(0.163, -0.089, 0.08) : new T.Vector3(0, 0.017, 0.016))
    m.rod(a.toArray(), b.toArray(), 0.008, 0.006, gold)
    m.rod(
      b.toArray(),
      b
        .clone()
        .add(new T.Vector3(0, 0, 0.036))
        .toArray(),
      0.066,
      0.065,
      red,
      18
    )
    m.ring(
      b
        .clone()
        .add(new T.Vector3(0, 0, 0.038))
        .toArray(),
      0.048,
      0.008,
      0xc35636,
      [0, 0, 0],
      21
    )
  }
  return paint(m, 'Грамота и сургуч')
}

// A small armoured animal with a hinged visor, inkwell, quills and severed trophy.
function scribe({ w, root }, x, z) {
  const m = new Forms()
  const leather = 0x4a3020
  for (const s of sides) {
    m.curl(
      [
        [s * 0.27, 0.776, -0.19],
        [s * 0.44, 0.467, -0.04],
        [s * 0.514, 0.205, -0.274],
        [s * 0.61, 0.063, -0.099],
      ],
      [0.204, 0.145, 0.098, 0.073],
      stain(leather),
      14,
      9
    )
    for (let i = -1; i <= 1; i++)
      m.rod([s * 0.598, 0.073, -0.127], [s * 0.619 + 0.103 * i, 0.036, 0.147], 0.043, 0.008, black)
    m.oval([s * 0.329, 0.681, -0.199], [0.211, 0.311, 0.29], stain(0xb18964))
  }
  m.oval([0, 0.719, -0.267], [0.493, 0.491, 0.48], darksteel)
  m.curl(
    [
      [0, 0.723, -0.61],
      [0, 0.563, -1.08],
      [-0.071, 0.172, -1.56],
      [-0.121, 0.101, -1.924],
    ],
    [0.211, 0.182, 0.105, 0.054],
    stain(0x213a47),
    19,
    11
  )
  for (let i = 0; i < 24; i++) {
    const u = i / 24
    m.oval(
      [0.11 * sin(i * 4.37), 0.835 - 0.674 * u, 0.654 * -1 - 1.17 * u],
      [0.022, 0.028, 0.021],
      silver,
      [],
      6
    )
  }
  m.rod([-0.12, 0.093, -1.85], [-0.136, 0.101, -2.02], 0.071, 0.273, gold, 21)
  m.rod([-0.136, 0.101, -2.02], [-0.147, 0.105, -2.04], 0.242, 0.235, black, 21)
  m.ring([-0.136, 0.105, -2.057], 0.268, 0.028, straw, [0, 0, 0], 24)
  // Split visor. Each bar disappears into the rolled edge of the opening.
  const start = m.shapes.length
  const stations = [
    [-0.71, 0.025],
    [-0.59, 0.343],
    [-0.472, 0.509],
    [-0.26, 0.618],
    [0, 0.639],
    [0.082, 0.641],
    [0.173, 0.633],
    [0.23, 0.603],
    [0.273, 0.547],
    [0.258, 0.506],
    [0.117, 0.486],
  ]
  rings(
    m,
    stations.length,
    55,
    (j, a) => [stations[j][1] * sin(a), stations[j][1] * cos(a), stations[j][0]],
    darksteel
  )
  m.oval([0, 0, 0.129], [0.51, 0.516, 0.036], black)
  for (let i = -3; i <= 3; i++) {
    const a = 0.128 * i,
      r = Math.sqrt(0.261 - a * a)
    m.curl(
      [
        [a, -r, 0.214],
        [a, 0.04, 0.242 + r * 0.23],
        [a, r, 0.239],
      ],
      [0.025, 0.021, 0.028],
      silver,
      9
    )
  }
  for (const s of sides) {
    m.rod([s * 0.601, 0, 0], [s * 0.679, 0, 0], 0.224, 0.174, iron, 18)
    m.oval([s * 0.68, 0, 0], [0.033, 0.069, 0.059], silver)
    m.curl(
      [
        [s * 0.243, 0.186, 0.271],
        [s * 0.241, 0.209, 0.521],
        [s * 0.297, 0.659, 1.24],
        [s * 0.63, 0.81, 1.476],
      ],
      [0.02, 0.019, 0.012, 0.002],
      straw,
      22,
      6
    )
  }
  m.rod([0, 0.018, 0.222], [0, 0.064, 1.592], 0.081, 0.002, black)
  placeParts(m, start, [0, 1.368, 0.14], [-0.43, 0, 0])
  m.curl(
    [
      [0, 0.82, -0.392],
      [0, 1.949, -0.714],
      [0.033, 2.31, -1.028],
      [0.076, 2.119, -1.424],
    ],
    [0.124, 0.069, 0.043, 0.011],
    iron,
    21
  )
  for (let i = 0; i < 7; i++) {
    const u = i / 7
    m.rod(
      [0, 1.494 + u * 0.752, -0.526 - 0.516 * u],
      [0.114, 1.55 + u * 0.832, -0.651 - 0.542 * u],
      0.04,
      0.003,
      silver
    )
  }
  // The only exposed human fragment on the hook, with the original five small toes.
  m.curl(
    [
      [0.061, 2.081, -1.394],
      [0.079, 1.777, -1.412],
      [0.066, 1.52, -1.434],
      [0.068, 1.476, -1.674],
    ],
    [0.104, 0.073, 0.128, 0.111],
    stain(0xe3cfa6),
    11,
    9
  )
  for (let k = -2; k <= 2; k++)
    m.oval([0.065 + k * 0.045, 1.476, -1.701 - 0.013 * k], [0.023, 0.051, 0.089], linen, [], 8)
  m.rod([0.061, 2.066, -1.375], [0.061, 2.154, -1.37], 0.094, 0.077, red)
  m.rod([-0.582, 0.611, -0.17], [-1.411, 0.81, -0.78], 0.018, 0.015, straw)
  for (const s of sides)
    m.rod([-1.41, 0.816, -0.784], [-1.109, 0.784 + s * 0.057, -0.626], 0.051, 0.012, linen)
  const body = put(root, paint(m, 'Чернильник в шлеме'), [x, height(x, z), z])
  body.rotation.y = 1.618
  w.block(x, z, 0.62)
  const well = new Forms()
  well.rod([0, 0.05, 0], [0, -0.398, 0], 0.008, 0.009, black)
  well.lathe(
    [0, -0.567, 0],
    [
      [0, 0],
      [0.091, 0.008],
      [0.117, 0.07],
      [0.068, 0.156],
      [0.048, 0.171],
      [0.082, 0.218],
      [0.043, 0.214],
      [0.047, 0.15],
    ],
    darksteel,
    19
  )
  well.curl(
    [
      [0.018, -0.273, 0],
      [0.234, -0.382, 0.024],
      [0.152, -0.517, 0],
    ],
    [0.009, 0.009, 0.009],
    black
  )
  const pot = put(body, paint(well, 'Чернильница'), [0, 1.985, 1.218])
  w.animate.push((t) => (pot.rotation.x = 0.155 * sin(1.81 * t)))
}

function pact({ w, root, fig }) {
  const a = X(1718),
    b = Z(964)

  const debtor = fig({
    name: 'Должник',
    portrait: 'debtor',
    at: [1718, 964],
    size: 4.82,
    pose: 'ground',
    hair: 'dark',
    skin: 0xdec094,
    yaw: -42,
    lean: -6,
    tilt: 17,
    twist: 14,
    look: [27, 16, 14],
    motion: 0.46,
    legR: [84, 8, 12, 2, 26],
    legL: [115, 11, 88, 4, 18],
    armL: { target: at(0.366, 1.567, 16.22), pole: at(0.033, 2.227, 16.013), curl: 0.21 },
    armR: { target: at(-0.067, 2.986, 16.889), pole: at(-0.867, 2.181, 18.88), curl: 0.059 },
  })

  const sow = fig({
    name: 'Искусительница в белом плате',
    at: [1733.8, 961.4],
    size: 3.631,
    pose: 'kneel',
    skin: 0xc9995f,
    customHead: true,
    lean: 39,
    yaw: -83,
    twist: -6,
    motion: 0.45,
    look: [9, -38, 1],
    armL: { target: at(-0.093, 2.731, 17.206), pole: at(0.372, 2.228, 17.286), curl: 0.81 },
    armR: [29, 32, 48, -9, 0.44],
    legL: [21, 13, 111, 12, 39],
    legR: [21, 17, 112, 19, 40],
  })
  const animal = pigHead()
  sow.userData.attach('Head', animal)
  // The habit opens on a rounded, bristled ochre body.
  const hide = new Forms()
  const tawny = (x, y, z) =>
    color(0xb78043).lerp(color(0xffdf96), 0.42 + 0.38 * sin(2.72 * z) - 0.055 * fb(39 * x, 23 * y))
  hide.oval([0, -0.029, 0.029], [0.49, 0.69, 0.54], tawny, [-0.348, 0, 0], 26)
  for (let j = 0; j < 38; j++) {
    const a = j * 2.52
    hide.curl(
      [
        [0.458 * sin(a), -0.133, 0.449 * cos(a)],
        [0.496 * sin(a), -0.242, 0.466 * cos(a)],
        [0.476 * sin(a), -0.337, 0.48 * cos(a)],
      ],
      [0.006, 0.004, 0.001],
      brown,
      7,
      4
    )
  }
  sow.userData.attach('Hips', paint(hide, 'Охристая щетина'))
  for (const side of ['Left', 'Right']) {
    const haunch = new Forms()
    haunch.oval([0, -0.31, 0.053], [0.289, 0.511, 0.327], tawny, [0.04, 0, 0], 22)
    sow.userData.attach(side + 'Leg', paint(haunch, 'Окорок'))
  }
  // Split the nib and taper the two barbs of the goose feather.
  const pen = new Forms()
  pen.rod([-1.37, -0.648, 0.192], [0.331, 0.201, -0.094], 0.005, 0.015, linen, 8)
  pen.rod([-1.369, -0.647, 0.192], [-1.447, -0.693, 0.197], 0.009, 0.002, black, 7)
  for (const side of sides) {
    pen.curl(
      [
        [0.117, 0.07, -0.033],
        [0.215, 0.152 + side * 0.023, -0.061],
        [0.33, 0.244 + side * 0.034, -0.093],
        [0.481, 0.379, -0.109],
      ],
      [0.012, 0.026, 0.03, 0.001],
      straw,
      11,
      6
    )
  }
  const quill = put(
    root,
    paint(pen, 'Перо'),
    sow.userData
      .joint('LeftHandMiddle2')
      .add(new T.Vector3(-0.007, -0.027, -0.01))
      .toArray()
  )
  fasten(sow, 'LeftHand', quill)
  // Dark split nail tips at the pinch of the nib.
  const trotter = new Forms()
  for (const digit of ['Middle', 'Index']) {
    const tip = sow.userData.joint('LeftHand' + digit + 'End')
    const knuckle = sow.userData.joint('LeftHand' + digit + '3')
    const end = tip.clone().addScaledVector(tip.clone().sub(knuckle), 0.135)
    trotter.rod(knuckle.toArray(), end.toArray(), 0.031, 0.014, brown, 7)
  }
  fasten(sow, 'LeftHand', put(root, paint(trotter, 'Копытце с пером'), [0, 0, 0]))
  const initial = quill.rotation.z
  w.animate.push((t) => (quill.rotation.z = initial + 0.037 * sin(2.37 * t)))
  const thigh = debtor.userData.joint('LeftLeg').lerp(debtor.userData.joint('LeftShin'), 0.68)
  const paper = put(
    root,
    letter(0.698, 0.997, 2, true),
    thigh.add(new T.Vector3(0.198, 0.323, 0.328)).toArray()
  )
  paper.rotation.set(-0.241, -0.147, 0.109)
  fasten(debtor, 'LeftLeg', paper)
  const attendant = fig({
    name: 'Посланник с письмами',
    portrait: 'letter',
    at: [1745, 950],
    size: 4.32,
    pose: 'stand',
    hair: 'dark',
    cloth: 0xcf7263,
    skirt: 0xbb5349,
    yaw: -33,
    look: [-28, 12],
    motion: 0.49,
    armL: [17, 14, 88, 54, 0.42],
    armR: [77, 27, 112, 23, 0.17],
  })
  const head = attendant.userData.joint('Head')
  const tray = put(root, letter(1.47, 1.134), head.add(new T.Vector3(-0.173, 0.343, 0.41)).toArray())
  tray.rotation.set(-1.403, -0.09, 0.089)
  const hand = attendant.userData.joint('LeftHand')
  const note = put(root, letter(0.447, 0.303), hand.add(new T.Vector3(-0.19, 0.082, 0.048)).toArray())
  note.rotation.set(-1.123, 0.26, 0.264)
  fasten(attendant, 'LeftHand', note)
  fasten(attendant, 'Head', tray)
  const bee = new Forms()
  bee.oval([0, 0, 0], [0.104, 0.204, 0.101], black)
  for (let i = 0; i < 3; i++) bee.ring([0, -0.083 + i * 0.071, 0], 0.098, 0.018, gold)
  for (const sign of sides) {
    bee.oval([sign * 0.089, 0.119, -0.019], [0.08, 0.142, 0.029], iron, [0, 0, -0.69 * sign])
    bee.curl(
      [
        [sign * 0.051, 0.173, 0],
        [sign * 0.083, 0.227, 0.073],
        [sign * 0.136, 0.2, 0.121],
      ],
      [0.011, 0.009, 0.004],
      black,
      8,
      5
    )
  }
  fasten(
    attendant,
    'LeftArm',
    put(
      root,
      paint(bee, 'Шмель на плече'),
      attendant.userData
        .joint('LeftArm')
        .add(new T.Vector3(-0.131, 0.12, 0.198))
        .toArray()
    )
  )
  const hem = new Forms()
  rings(
    hem,
    25,
    53,
    (j, a) => {
      const v = j / 24
      const f = 0.096 * sin(13 * a + 0.456 * cos(j / 4)) + 0.052 * sin(7 * a)
      return [
        (0.943 - v * 0.414 + f) * sin(a),
        0.017 + v * 2.729 + 0.099 * (1 - v) * sin(3 * a),
        (0.794 - v * 0.286 + f) * cos(a),
      ]
    },
    stain(0xbe6556, 0.117)
  )
  // Long, open sleeve with a turned-back cuff, suspended from the forearm.
  const sleeve = new Forms()
  textile(
    sleeve,
    (u, v) => {
      const a = TAU * u
      const fold = 0.041 * sin(7 * a + 2 * v) + 0.02 * cos(11 * a)
      return [
        (0.206 + 0.053 * v + fold) * sin(a) + 0.291 * v,
        0.172 - 1.921 * v + 0.075 * sin(3 * a),
        (0.245 + fold) * cos(a) - 0.119 * v,
      ]
    },
    (x, y, z) =>
      color(y > 0.065 ? 0xe09080 : 0xc0574e).multiplyScalar(0.92 + 0.105 * sin(27 * x + 2 * y)),
    20,
    42
  )
  fasten(
    attendant,
    'LeftForeArm',
    put(root, paint(sleeve, 'Складки рукава'), attendant.userData.joint('LeftForeArm').toArray())
  )
  const garment = put(root, paint(hem, 'Розовая риза'), [X(1745), height(X(1745), Z(950)), Z(950)])
  garment.rotation.y = -0.62
  scribe({ w, root }, a - 3.272, b + 0.952)
}

export function throne(ctx) {
  seat(ctx)
  ruler(ctx)
  well(ctx)
  court(ctx)
  chase(ctx)
  pact(ctx)
  ctx.view('throne', 'Птицеголовый князь', at(-2.19, 8.76, 13.52), at(-0.742, 7.23, 0))
  ctx.view('bill', 'Котёл и пленник', at(-2.93, 12.425, 5.868), at(-2.074, 11.593, 0.46))
  ctx.view('pit', 'У края ямы', at(-0.7, 2.49, 6.83), at(-0.25, 3.26, 0))
  ctx.view('mirror', 'Зеркало тщеславия', at(-3.938, 2.539, 5.549), at(-4.082, 1.901, 2.965))
  ctx.view('pact', 'Сделка и грамота', [X(1698), 4.412, Z(1014)], [X(1714), 3.07, Z(965)])
}
