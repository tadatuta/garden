import { Matrix4, Quaternion, Vector3, PlaneGeometry } from 'three'
import { color, TAU } from '../paint.js'
import { Model } from './art.js'
import { smallFlame } from './firelight.js'
import { terrainY } from './grove.js'
import { X, Z, base } from './map.js'
import { rings, sweep, placeParts } from './sculpt.js'
import { person } from './people.js'
import { expression, plant } from './acting.js'
import { blink, pivot, pulse } from './rig.js'

// Right wing, top half of tiles 110–111. NTR's “Body of Christ”
// describes the helmeted crowd, lantern and sword. The arrangement
// behind the open door and the grate are reconstructions.
const u = 1760,
  v = 414
const { sin, cos, abs } = Math
const at = (w, label) => new Model(w, u, v, label)
const spot = (x, z, r, w) => w.block(X(u) + x, Z(v) + z, r)
const pitch = (w, x, z) =>
  w.ground ? terrainY(w.ground, X(u) + x, Z(v) + z) : base(u + x / 0.08, v + z / 0.12)
const rubbed =
  (hex, angle = 0) =>
  (x, y, z) =>
    color(hex).multiplyScalar(
      0.936 +
        0.082 * sin(163 * x + 97 * z + angle * y) +
        0.053 * sin(118 * y - 18 * x + 13 * z) +
        0.095 * cos(7 * x + 9 * z - 1.34 * y)
    )
const horn = rubbed(0x837245, 17)
const silver = rubbed(0x938672, 12)
const iron = rubbed(0x464440, 32)
const dark = rubbed(0x27241d, 21)
const bark = rubbed(0x6b6356, 7)
const gilt = rubbed(0xb18d47, 35)
const coal = 0x241a12
const threshold = 1.033

// The painting shows an open door, a body in the doorway, a small
// helmet in the smoke above it and an arm through the top. A hollow
// drum and an internal grate give all three levels real supports.
function casework(w) {
  const m = at(w, 'Фонарь с открытой дверцей')
  const point = (a, y, r = 1.11) => [r * sin(a), y, r * cos(a)]
  const left = -0.956,
    right = 0.344
  // Uneven bank under the broad brass foot. The base stays horizontal.
  m.lathe(
    [0, 0, 0],
    [
      [0, -0.76],
      [0.874, -0.76],
      [0.913, -0.28],
      [1.134, -0.171],
      [1.176, -0.106],
      [1.18, -0.047],
      [1.132, -0.021],
      [1.128, 0],
      [0, 0],
    ],
    horn,
    72
  )
  for (const y of [-0.128, -0.04, 2.102, 2.167])
    m.ring([0, y, 0], 1.152, 0.031, y < 0 ? iron : horn, undefined, 70)
  const cap = m.lathe(
    [0, 2.05, 0],
    [
      [1.102, 0],
      [1.201, 0.023],
      [1.214, 0.088],
      [1.208, 0.129],
      [1.15, 0.151],
      [1.116, 0.258],
      [1.023, 0.431],
      [0.875, 0.601],
      [0.682, 0.717],
      [0.514, 0.753],
      [0.446, 0.77],
      [0.431, 0.795],
      [0.412, 0.74],
      [0.478, 0.711],
      [0.676, 0.664],
      [0.836, 0.556],
      [0.987, 0.4],
      [1.081, 0.194],
      [1.102, 0],
    ],
    horn,
    78
  )
  m.wash(cap, [1753.875, 359.75, 12, 5.6], 0.224)
  for (const [y, r] of [
    [2.082, 1.21],
    [2.174, 1.211],
    [2.808, 0.477],
  ]) {
    m.ring([0, y, 0], r, 0.011, silver, undefined, 80)
  }
  // Hammer marks and irregular scores run around the curved metal,
  // continuing underneath the handle and around the far side.
  for (let j = 0; j < 26; j++) {
    const a = (j * TAU) / 26 + 0.127 * cos(j)
    m.curl(
      [
        point(a, 2.202, 1.151),
        point(a + 0.014, 2.241, 1.144),
        point(a + 0.007, 2.305, 1.118),
        point(a + 0.021, 2.394, 1.071),
      ],
      [0.001, 0.006, 0.003, 0.001],
      j % 3 ? 0x695b38 : 0x9b875c,
      7,
      4
    )
  }
  const glass = (x, y, z) =>
    color(0x505048)
      .multiplyScalar(
        0.71 +
          0.28 * cos(7 * x + 4 * z + 0.71 * y) +
          0.128 * sin(73 * x + 53 * z + 2 * y) +
          0.034 * sin(144 * y)
      )
      .lerp(color(0xb5772b), 0.33 * Math.exp(-((x - 1.07) ** 2 * 81 + (y - 1.056) ** 2 * 33)))
  const step = (TAU + left - right) / 4
  for (let j = 0; j <= 4; j++) {
    const a = right + j * step
    const span = j === 0 || j === 4 ? 0.232 : 0.127
    m.box(point(a, 1.048), [span, 2.104, 0.099], horn, [0, a, 0])
    for (const h of [0.096, 1.977]) m.oval(point(a, h, 1.173), [0.027, 0.026, 0.016], gilt, [0, a, 0], 10)
    if (j === 4) continue
    const rows = [
      [1.072, 0.003],
      [1.112, 0.003],
      [1.112, 2.075],
      [1.072, 2.075],
    ]
    rings(
      m,
      19,
      rows.length,
      (k, theta) => {
        const [r, y] = rows[Math.round((theta * rows.length) / TAU)]
        return point(a + (k * step) / 18, y, r)
      },
      glass
    )
    for (let k = 1; k < 4; k++) {
      const angle = a + (k * step) / 4
      m.rod(
        point(angle, 0.008, 1.114),
        point(angle, 2.098, 1.114),
        0.006,
        0.007,
        k === 2 ? horn : silver,
        6
      )
    }
  }
  // Handle arches round the opening. The hand moves through the opening
  // without passing through the tangs or the curved strap.
  const loop = Array.from({ length: 25 }, (_, k) => {
    const theta = 0.087 + (2.98 * k) / 24
    return [0.109 + 0.14 * cos(theta), 2.733 + 0.754 * sin(theta), 0.638 * cos(theta)]
  })
  sweep(
    m,
    loop.map((p) => [...p, 0.035, 0.077]),
    dark,
    10,
    [1, 0, 0]
  )
  for (const i of [0, 24]) {
    const [x, y, z] = loop[i]
    m.oval([x, y - 0.073, z], [0.123, 0.057, 0.11], iron)
    m.rod([x, y - 0.087, z], [x, y + 0.027, z], 0.069, 0.046, gilt)
  }
  for (let i = -2; i <= 2; i++) m.box([0, 1.908, i * 0.17 - 0.087], [2.016, 0.064, 0.131], iron)
  for (const d of [-1, 1])
    m.rod([d * 0.966, 1.829, -0.452], [d * 0.966, 1.828, 0.439], 0.059, 0.054, dark)
  const [hx, , hz] = point(left, 0, 1.149)
  m.rod([hx, 0, hz], [hx, 2.114, hz], 0.047, 0.047, dark)
  for (const h of [0.164, 1.769]) m.rod([hx, h, hz], [hx, h + 0.168, hz], 0.071, 0.071, horn)
  // The panel has depth and a separate ring below the free edge.
  const start = m.shapes.length
  for (const x of [-1.346, -0.063]) m.box([x, 1.02, 0], [0.105, 2.039, 0.101], horn)
  for (const y of [0.079, 1.976]) m.box([-0.704, y, 0], [1.254, 0.141, 0.107], horn)
  m.box([-0.7, 1.02, 0], [1.256, 1.812, 0.047], 0x4e493b)
  for (const d of [-1, 1]) {
    for (let i = 0; i < 20; i++) {
      const x = -1.276 + 0.061 * i
      m.box([x, 1.025, 0.025 * d], [0.061, 1.823, 0.004], glass)
    }
    for (const y of [0.171, 1.851]) m.box([-0.697, y, 0.033 * d], [1.212, 0.044, 0.032], silver)
    for (let i = 0; i < 7; i++) {
      // Filaments of reflected fire in the bull's-eye panes.
      const x = -1.024 + 0.014 * i
      const h = 1.137 + 0.091 * cos(i * 3.297)
      m.curl(
        [
          [x, 0.951, d * 0.031],
          [x - 0.003, 1.036, d * 0.032],
          [x + 0.007 * sin(i), h, d * 0.031],
        ],
        [0.005, 0.007, 0.001],
        i % 2 ? gilt : horn,
        8,
        5
      )
    }
    m.oval([-1.021, 1.045, 0.044 * d], [0.032, 0.103, 0.024], gilt)
    m.oval([-1.021, 1.127, 0.064 * d], [0.022, 0.034, 0.015], gilt)
  }
  m.ring([-1.157, -0.127, 0], 0.147, 0.016, gilt, [0, 0, 0], 29)
  placeParts(m, start, [hx, 0.009, hz], [0, 0.263, 0])
  for (const x of [-0.353, -0.79, -1.186]) spot(hx + x * 0.966, hz - x * 0.26, 0.187, w)
  spot(0, 0, 1.159, w)
  // Hearth behind the men. A red glow is visible through the doorway,
  // but the flames are entirely behind the stance of the forward man.
  m.lathe(
    [-0.636, 0, -0.479],
    [
      [0, 0],
      [0.204, 0],
      [0.123, 0.106],
      [0.129, 0.908],
      [0.212, 0.989],
      [0.204, 1.034],
      [0, 1.037],
    ],
    dark,
    24
  )
  const f = at(w, 'Огонь внутри фонаря')
  for (let j = 0; j < 7; j++) {
    const x = -0.638 + 0.088 * sin(5 * j),
      z = -0.477 + 0.089 * cos(5 * j)
    f.luminous(
      f.curl(
        [
          [x, 1.03, z],
          [x + 0.023, 1.17, z],
          [x - 0.033, 1.28, z + 0.02],
          [x + 0.004, 1.478 + 0.108 * cos(4 * j), z],
        ],
        [0.065, 0.06, 0.039, 0.001],
        (x, y) => color(0xf48e37).lerp(color(0x982610), Math.min(1, (y - 1.03) * 2)),
        12,
        7
      )
    )
  }
  const fire = mount(f, m.place(1, 0, 0, threshold))
  fire.geometry.translate(0.638, -1.03, 0.477)
  fire.material = smallFlame(w, 0.54)
  fire.position.set(-0.638, 1.03, -0.477)
  w.animate.push((seconds) => {
    const t = w.motion === 'still' ? 0 : (seconds * TAU) / 31
    fire.scale.y = 0.937 + 0.131 * sin(t * 43) + 0.047 * sin(t * 105)
    fire.rotation.z = 0.071 * sin(t * 31) + 0.038 * sin(t * 17)
    fire.rotation.y = 0.267 * sin(t * 27)
  })
}

function backdrop(w) {
  const m = at(w, 'Арбалет на голом дереве')
  const y = pitch(w, -3.65, -0.54)
  m.curl(
    [
      [-3.65, y - 0.234, -0.54],
      [-3.661, y + 0.65, -0.523],
      [-3.771, y + 1.81, -0.493],
      [-3.645, y + 2.44, -0.528],
      [-3.716, y + 3.231, -0.664],
      [-3.517, y + 4.43, -0.72],
      [-3.637, y + 4.847, -0.79],
    ],
    [0.197, 0.124, 0.091, 0.086, 0.044, 0.023, 0.002],
    bark,
    36,
    12
  )
  for (let j = 0; j < 7; j++) {
    const d = j % 2 ? -1 : 1
    const h = y + 2.389 + j * 0.268
    const x = -3.674 + (j > 4 ? 0.125 : 0),
      z = -0.559 - j * 0.023
    const tip = [x + d * (1.029 + 0.39 * sin(j)), h + 0.774 + 0.14 * j, z + 0.526 * cos(j)]
    m.curl(
      [
        [x, h, z],
        [x + d * 0.34, h + 0.292, z - 0.093],
        [tip[0] - d * 0.328, tip[1] - 0.173, tip[2]],
        tip,
      ],
      [0.059, 0.036, 0.014, 0.001],
      bark
    )
    m.curl(
      [
        [x + d * 0.34, h + 0.292, z - 0.093],
        [x + d * 0.612, h + 0.357, z - 0.44],
        [x + d * 0.998, h + 0.49, z - 0.577],
      ],
      [0.023, 0.016, 0.001],
      bark
    )
  }
  spot(-3.65, -0.54, 0.155, w)
  const start = m.shapes.length
  m.rod([0, -0.696, 0], [0, 0.059, 0], 0.031, 0.023, bark)
  m.rod([0, -0.162, 0.045], [0, 0.112, 0.037], 0.014, 0.005, silver)
  m.curl(
    [
      [-0.44, -0.108, 0],
      [-0.198, -0.016, 0],
      [0, 0, 0],
      [0.287, -0.035, 0],
      [0.44, -0.108, 0],
    ],
    [0.008, 0.026, 0.036, 0.025, 0.008],
    iron
  )
  m.rod([-0.441, -0.108, 0.024], [0.441, -0.108, 0.024], 0.005, 0.005, 0xaba386, 5)
  m.ring([0, 0.097, 0], 0.062, 0.012, silver, [0, 0, 0], 15)
  placeParts(m, start, [-4.302, y + 3.109, -0.415], [0.037, 0.097, -0.332])
  m.curl(
    [
      [-4.389, y + 3.361, -0.451],
      [-4.256, y + 3.214, -0.437],
      [-4.177, y + 3.394, -0.473],
    ],
    [0.009, 0.015, 0.01],
    dark
  )
  // Both stiles lean away from the faces. Their upper ends rest in a fork.
  const ladder = (a, d) => [-1.712 - 1.194 * a + 0.217 * d, 1.136 + 4.166 * a, -2.031 - 0.221 * a]
  for (const d of [-1, 1]) m.rod(ladder(-0.046, d), ladder(1, d), 0.024, 0.018, bark)
  for (let i = 0; i < 15; i++) m.rod(ladder(i * 0.063, -1), ladder(i * 0.063, 1), 0.019, 0.017, bark)
  m.curl(
    [
      [-3.673, y + 2.455, -0.544],
      [-3.191, 4.266, -1.246],
      [-2.861, 4.779, -2.23],
      [-2.328, 5.036, -2.641],
    ],
    [0.075, 0.052, 0.042, 0.002],
    bark
  )
  m.curl(
    [
      [-2.861, 4.779, -2.23],
      [-2.674, 4.999, -2.087],
      [-2.632, 5.253, -1.967],
    ],
    [0.037, 0.026, 0.003],
    bark
  )
  m.place(1, 0, 0, 0)
}

export function lanternCourt(w) {
  casework(w)
  backdrop(w)
  throng(w)
  assailant(w)
}

function mount(m, o, point = [0, 0, 0]) {
  const p = m.place(1, 0, 0, 0)
  o.add(p)
  p.position.set(...point)
  return p
}

// The helmets are open under the brow. The flared brim only continues
// below eye level at the back, protecting the neck.
function helm(w, o, style) {
  const m = at(w, 'Шлем · ' + o.name)
  const tint = (x, y, z) =>
    color(style === 2 ? 0x494845 : 0x6e6d65).multiplyScalar(
      0.72 +
        0.117 * sin(183 * x + 212 * z) +
        0.112 * cos(256 * y) +
        0.681 * Math.exp(-(((x + 0.049) * 33) ** 2 + ((z - 0.094) * 23) ** 2))
    )
  const shape = [
    [0.117, 0.027],
    [0.148, 0.026],
    [0.151, 0.034],
    [0.137, 0.039],
    [0.132, 0.087],
    [0.115, 0.131],
    [0.071, 0.159],
    [0.02, 0.172],
    [0.002, 0.173],
  ]
  const shell = (i, a) => {
    const [r, h] = shape[i]
    const nape = Math.max(0, 0.57 - cos(a)) * 0.076 * (1 - h / 0.174)
    return [r * sin(a), h - nape, 1.087 * r * cos(a) - 0.008]
  }
  rings(m, shape.length, w.cpu ? 24 : 44, shell, tint)
  for (let i = 0; i < 14; i++) m.oval(shell(3, (i * TAU) / 14), [0.006, 0.006, 0.006], silver, [], 6)
  if (style === 2) {
    m.oval([0, 0.171, 0], [0.021, 0.017, 0.02], horn)
    m.curl(
      [
        [0, 0.044, -0.144],
        [0, 0.159, -0.066],
        [0, 0.178, 0],
        [0, 0.125, 0.094],
        [0, 0.037, 0.142],
      ],
      [0.003, 0.008, 0.009, 0.006, 0.003],
      iron,
      18,
      6
    )
  }
  const p = mount(m, o)
  p.matrixAutoUpdate = false
  p.matrix.copy(o.actor.body.face.frame)
  return p
}

function mantle(w, o, beak) {
  const m = at(w, beak ? 'Птичий клюв под капюшоном' : 'Поднятый капюшон у лестницы')
  const wool = rubbed(0xbcb69d, 69)
  const profile = [
    [-0.169, 0.009],
    [-0.146, 0.061],
    [-0.079, 0.126],
    [0, 0.138],
    [0.093, 0.126],
    [0.143, 0.116],
    [0.153, 0.107],
    [0.132, 0.106],
    [0.047, 0.119],
  ]
  rings(
    m,
    profile.length,
    30,
    (i, a) => {
      const [z, r] = profile[i]
      const fold = r * (1 + 0.04 * cos(7 * a + 9 * z))
      return [fold * cos(a), 1.209 * fold * sin(a) + 0.011, z]
    },
    wool
  )
  if (beak) {
    m.oval([0, -0.013, 0.109], [0.101, 0.135, 0.056], dark)
    sweep(
      m,
      [
        [0, -0.007, 0.141, 0.049],
        [0, -0.023, 0.191, 0.051],
        [0, -0.053, 0.241, 0.029],
        [0, -0.096, 0.302, 0.002],
      ],
      rubbed(0xba622e),
      13,
      [1, 0, 0]
    )
    for (const d of [-1, 1]) m.oval([0.04 * d, 0.014, 0.159], [0.007, 0.006, 0.004], 0xffefaa, [], 8)
  }
  const p = mount(m, o)
  p.matrixAutoUpdate = false
  p.matrix.copy(o.actor.body.face.frame)
  return p
}

// A common bank emerges from the slope under all the feet. Flat
// areas under each stance break up into irregular scree at their edges.
function bank(m) {
  const ledges = [...poses.slice(3, 17), [-5.334, 0.757, 1.059]]
  const hill = new PlaneGeometry(9.11, 6.17, 124, 85).rotateX(-Math.PI / 2).translate(-1.83, 0, -0.975)
  const p = hill.attributes.position
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j),
      z = p.getZ(j)
    let h = 0.111
    const rock = 0.036 * cos(x * 13 + z * 7) + 0.019 * sin(z * 19 - x * 3) + 0.012 * cos(21 * x + 29 * z)
    for (const [u, v, y] of ledges) {
      const r = Math.hypot(u - x, v - z)
      const t = Math.max(0, r - 0.361)
      const slope = Math.max(0, Math.min(1, t * 1.46))
      const broken = rock * Math.min(1, t * 9)
      h = Math.max(
        h,
        y - (1.713 - 0.137 * y) * slope * slope * (2 - slope) + broken - 0.036 * sin(14 * u + v) * slope
      )
      h = Math.max(h, Math.min(1.012, y - 0.091) - 1.79 * Math.max(0, r - 0.536) ** 2 + broken)
    }
    const edge = Math.min(4.555 - abs(x + 1.83), 3.085 - abs(z + 0.975))
    p.setY(j, Math.min(h, Math.max(0, edge * 4.1)))
  }
  hill.computeVertexNormals()
  m.ink(hill, (x, y, z) =>
    color(0x32271f).multiplyScalar(
      0.693 +
        0.188 * sin(32 * x + 11 * z) +
        0.211 * cos(8 * x - 13 * z) +
        0.107 * sin(7 * y + 43 * z) +
        0.173 * y
    )
  )
}

const poses = [
  // x, z, floor, heading, pose, profile, headgear, role
  [-0.369, 0.476, threshold, -0.037, 'bend', 4, 1, 'У дверцы'],
  [0.142, -0.27, threshold, -0.531, 'stand', 1, 2, 'За плечом'],
  [-0.013, -0.168, threshold + 1.94, -0.227, 'kneel', 4, 1, 'В отверстии купола'],
  [-4.153, 0.883, 1.069, -2.145, 'stand', 4, 1, 'Перед мечом'],
  [-3.108, -0.061, 1.194, -1.586, 'stand', 3, 0, 'За деревом'],
  [-3.972, -1.116, 1.37, 0.18, 'stand', 5, 2, 'У арбалета'],
  [-2.624, -0.91, 1.519, -0.35, 'stand', 4, 0, 'Над петлёй'],
  [-1.772, -1.333, 1.672, -0.91, 'stand', 1, 3, 'У лестницы'],
  [-2.492, -2.679, 1.779, -0.052, 'stand', 3, 2, 'Из тени'],
  [-1.659, -2.817, 1.891, -0.374, 'stand', 5, 1, 'Из-за перекладины'],
  [-0.884, -2.172, 1.76, -0.141, 'stand', 4, 2, 'Над крышей'],
  [-0.066, -2.411, 1.713, 0.265, 'stand', 3, 1, 'В дыму'],
  [0.819, -2.363, 1.913, 0.583, 'stand', 1, 2, 'Кривой багор'],
  [1.613, -2.735, 1.917, -0.087, 'stand', 3, 1, 'Зубцы пики'],
  [1.874, -1.863, 1.686, 0.439, 'stand', 4, 2, 'Копьё'],
  [1.827, -0.926, 1.321, -0.212, 'stand', 5, 4, 'Птица за стеклом'],
  [1.631, 0.481, 1.042, -0.871, 'kneel', 4, 1, 'По ту сторону дверцы'],
  [0.267, 0.212, threshold, -0.411, 'sit', 4, 2, 'У колен'],
]

function pike(m, x, z, y, i) {
  const dir = (i - 12) * 0.071
  const h = 3.19 + 0.43 * sin(7 * i)
  const t = (1.141 * 0.962 + 0.037) / (h + 0.037)
  x -= dir * t
  z += 0.165 * t
  const tip = [x + dir, y + h, z - 0.165]
  m.rod([x, y - 0.037, z], tip, 0.015, 0.009, dark, 8)
  if (i % 3 === 1) {
    for (let k = 0; k < 3; k++) {
      const [x, y, z] = tip
      const d = i === 13 ? -1 : 1
      m.curl(
        [
          [x, y - k * 0.172, z],
          [x + d * 0.096, y + 0.038 - k * 0.172, z],
          [x + d * 0.174, y - k * 0.172 - 0.019, z],
          [x + d * 0.196, y - k * 0.172 - 0.119, z],
        ],
        [0.013, 0.019, 0.01, 0.002],
        iron,
        12,
        7
      )
    }
  } else if (i % 3 === 2) {
    for (const d of [-1, 1])
      m.oval(
        [tip[0] + 0.055 * d, tip[1] - 0.013, tip[2]],
        [0.063, 0.047, 0.049],
        dark,
        [0, 0, -0.57 * d],
        10
      )
  } else m.rod(tip, [tip[0] + dir * 0.07, tip[1] + 0.317, tip[2]], 0.029, 0.001, silver, 7)
}

// Fit a raised or planted hand to a fixed destination. Both bones retain
// their rest lengths. The fingers have their own hinge at the knuckles.
const q = new Quaternion(),
  v1 = new Vector3(),
  v2 = new Vector3()
// A raised arm starts folded across the chest. Share its twist between
// shoulder and forearm so the elbow rings cannot counter-rotate by 180°.
// Rotation around the bone itself keeps both planted ends fixed.
const roll = new Matrix4()
function turn(bone, start, end, angle) {
  v1.fromArray(start)
  v2.fromArray(end).sub(v1).normalize()
  roll.makeRotationAxis(v2, angle)
  v2.copy(v1).applyMatrix4(roll)
  roll.setPosition(v1.sub(v2))
  bone.multiply(roll)
}
function reach(a, arm, wrist, axis, pole, upper = 0, lower = 0) {
  const { id, shoulder, elbow, knuckle, finger } = arm
  const b = a.b
  v1.fromArray(knuckle).sub(v2.fromArray(arm.wrist)).normalize()
  q.setFromUnitVectors(v1, v2.fromArray(axis).normalize())
  const target = b[id + 2].makeRotationFromQuaternion(q)
  target.setPosition(v1.fromArray(wrist).sub(v2.fromArray(arm.wrist).applyQuaternion(q)))
  plant(b, id, shoulder, elbow, arm.wrist, b[2], target, pole)
  if (upper) turn(b[id], shoulder, elbow, upper)
  if (lower) turn(b[id + 1], elbow, arm.wrist, lower)
  b[finger].copy(target)
}

// A single pale sleeve, the only one clearly visible above the door.
// The shoulder folds, elbow and cuff travel with the corresponding bones.
function linen(w, o) {
  const { shoulder, elbow, wrist } = o.actor.body.arms.find((arm) => arm.d < 0)
  const cloth = (x, y, z) =>
    color(0xaca891).multiplyScalar(
      0.93 +
        0.11 * sin(88 * x - 73 * z + 11 * y) +
        0.082 * sin(217 * y + 7 * x) +
        0.139 * cos(41 * y - 17 * z)
    )
  const front = at(w, 'Полотняный ворот')
  const collar = [
    [1.109, 0.146, 0.139],
    [1.169, 0.156, 0.142],
    [1.227, 0.167, 0.141],
    [1.353, 0.206, 0.143],
    [1.417, 0.19, 0.123],
    [1.469, 0.115, 0.102],
    [1.535, 0.097, 0.089],
  ]
  rings(
    front,
    collar.length,
    40,
    (i, a) => {
      const [y, r, d] = collar[i]
      const pleat = 1 + 0.053 * sin(6 * a + 8 * y)
      return [r * pleat * sin(a), y - 0.036 * cos(a * 3 + i * 0.37), 0.011 + pleat * d * cos(a)]
    },
    cloth
  )
  const joint = (a, b, t, r) => [...a.map((x, i) => x * (1 - t) + b[i] * t), r]
  const upper = at(w, 'Рукав у плеча')
  sweep(
    upper,
    [
      joint(shoulder, elbow, -0.201, 0.052),
      joint(shoulder, elbow, -0.067, 0.102),
      joint(shoulder, elbow, 0.211, 0.107),
      joint(shoulder, elbow, 0.638, 0.093),
      joint(shoulder, elbow, 0.953, 0.084),
      joint(shoulder, elbow, 1.169, 0.071),
    ],
    cloth,
    23
  )
  const lower = at(w, 'Обшлаг')
  sweep(
    lower,
    [
      joint(elbow, wrist, -0.21, 0.069),
      joint(elbow, wrist, -0.03, 0.086),
      joint(elbow, wrist, 0.153, 0.079),
      joint(elbow, wrist, 0.68, 0.062),
      joint(elbow, wrist, 0.84, 0.051),
      joint(elbow, wrist, 0.921, 0.049),
      joint(elbow, wrist, 0.919, 0.033),
    ],
    cloth,
    22
  )
  return [
    [front, 2],
    [upper, 13],
    [lower, 14],
  ].map(([m, i]) => {
    const p = mount(m, o)
    p.matrixAutoUpdate = false
    p.matrix = o.actor.b[i]
    return p
  })
}

// Turn a resting hand so that the palm lies tangent to the shaft.
// Both phalanges curl towards it from the far side of the knuckles.
// Keep these bind frames local to the soldier so no shared skin changes.
function grip(arm) {
  const { wrist, knuckle, d } = arm
  const forward = new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  const palm = new Vector3(-d, 0, 0.18)
  palm
    .addScaledVector(forward, -palm.dot(forward))
    .normalize()
    .applyAxisAngle(forward, -0.07 * d)
  const axis = new Vector3().crossVectors(palm, forward)
  const from = new Matrix4()
    .makeBasis(palm, forward, axis)
    .setPosition(...wrist)
    .invert()
  const to = new Matrix4().makeBasis(new Vector3(-d, 0, 0), new Vector3(0, 0, 1), new Vector3(0, d, 0))
  const bend = new Matrix4().makeRotationAxis(axis, -0.61)
  const k = new Vector3(...knuckle)
  bend.setPosition(k.clone().sub(k.clone().applyMatrix4(bend)))
  return { from: to.multiply(from), bend }
}

function throng(w) {
  const m = at(w, 'Земля за фонарём')
  bank(m)
  const stage = { ...w, cast: [], forms: [], additionalActors: 0, poses: new Map(w.poses), block() {} }
  const actors = []
  for (const [i, [x, z, floor, yaw, pose, k, style, label]] of poses.entries()) {
    if (i >= 3 && i < 17) {
      spot(x, z, 0.39, w)
    }
    const o = person(stage, u + x / 0.08, v + z / 0.12, 0.962, yaw, pose, k, floor, 0, 0, false, true)
    o.scale.setScalar(0.962)
    o.name = 'У фонаря · ' + label
    const a = o.actor
    const cap = style ? (style >= 3 ? mantle(w, o, style === 4) : helm(w, o, style)) : null
    const { face } = a.body
    const hat = cap?.matrix.clone()
    let weapon
    if (i >= 10 && i <= 14) {
      const side = i % 2 ? 1 : -1
      weapon = [side * 0.295, 1.141, 0.205]
      const px = x + 0.962 * (weapon[0] * cos(yaw) + weapon[2] * sin(yaw))
      const pz = z + 0.962 * (weapon[2] * cos(yaw) - weapon[0] * sin(yaw))
      pike(m, px, pz, floor, i)
      weapon = {
        ...grip(a.body.arms.find((arm) => arm.d === side)),
        side,
        wrist: [weapon[0] + side * 0.052, weapon[1], weapon[2] - 0.07],
      }
    }
    actors.push({ a, i, cap, hat, face, weapon, cloth: i === 7 ? linen(w, o) : null })
  }
  m.place(1, 0, 0, 0)
  const turn = new Vector3()
  let prev = 0
  function cycle(seconds, eye) {
    const still = w.motion === 'still'
    const t = still ? 0 : seconds % 31
    for (const { a, i, cap, hat, face, weapon, cloth } of actors) {
      const { b, body, o } = a
      const at = 1.633 + ((i * 11) % 18) * 1.602
      const lift = pulse(t, at - 1.141, at, at + 0.17, at + 1.72)
      const air = sin(t * 1.216 + i * 7.4) * pulse(t, 0, 0.61, 29.95, 31)
      const look = lift * (i % 2 ? 1 : -1)
      b[31].elements[7] = air * 0.55 + 0.33 * lift
      if (i === 3) {
        // Give way at the knees, keeping both soles on the bank and
        // the sword in the flank even at the height of the recoil.
        b[1].makeTranslation(0, -0.079 - 0.016 * lift, 0.009)
        for (const { thigh, hip, knee, ankle, d } of body.legs) {
          plant(b, thigh, hip, knee, ankle, b[1], b[thigh + 2], [d * 0.234, 0, 1])
        }
      }
      const lean =
        i === 3 ? 0.268 : i === 16 ? 0.138 : i === 6 ? -0.099 : i === 8 ? 0.071 : i === 15 ? 0.118 : 0
      pivot(
        b[2],
        b[1],
        [body.hips, body.pelvis, 0],
        lean - 0.011 * lift,
        0.017 * look + (i === 3 ? 0.175 : 0),
        0.003 * air,
        0,
        0.0037 * air,
        0
      )
      pivot(
        b[3],
        b[2],
        body.neck ?? face.origin,
        (i === 0
          ? -0.35
          : i === 2
            ? -0.077
            : i === 3
              ? 0.141
              : i === 7
                ? -0.393
                : i === 17
                  ? 0.307
                  : i >= 4 && i <= 12
                    ? -0.19 - 0.222 * cos(i)
                    : 0.04) -
          0.119 * lift,
        (i === 2
          ? -0.731
          : i === 7
            ? -0.594
            : i === 0
              ? -0.273
              : i === 3
                ? -0.161
                : i >= 4 && i < 15
                  ? -0.116 + 0.365 * sin(i)
                  : 0) -
          face.angles[1] +
          0.199 * look,
        0.034 * air
      )
      const notice =
        eye && (i === 0 || i === 16) && eye.distanceToSquared(o.position) < 14
          ? pulse(t, at - 0.38, at + 0.01, at + 0.44, at + 0.94) * Math.tanh(eye.x - o.position.x)
          : 0
      expression(
        b,
        face,
        blink(t, i + 9.37) * pulse(t, 0, 0.1, 30.82, 31),
        0.56 * look + 0.276 * notice,
        -0.23 + 0.594 * lift,
        0.6 * lift - 0.198,
        -0.416,
        0.052 + 0.49 * lift,
        0.093 + 0.081 * lift
      )
      if (cap) {
        cap.matrix.multiplyMatrices(b[3], hat)
        cap.matrixWorldNeedsUpdate = true
      }
      for (const arm of body.arms) {
        const { id, d, elbow, shoulder, finger } = arm
        if (weapon && d === weapon.side) {
          const target = b[id + 2].makeTranslation(...weapon.wrist).multiply(weapon.from)
          plant(b, id, shoulder, elbow, arm.wrist, b[2], target, [d * 0.94, -1, -0.91])
          b[finger].multiplyMatrices(target, weapon.bend)
        } else if (i === 2 && d < 0) {
          reach(a, arm, [-0.625, 1.309, 0.126], [-0.76, 0.5, 0.127], [0, -0.08, 1], 1, -0.6)
        } else if (i === 7 && d < 0) {
          reach(a, arm, [-0.396, 1.896, 0.153], [-0.082, 0.973, 0.135], [-1, 0.32, 0.1], 0.8, -1.6)
        } else if (i === 4 && d < 0) {
          reach(a, arm, [-0.319, 1.388, 0.457], [-0.435, 0.416, 0.856], [-0.85, -0.741, -0.35])
        } else if (i === 5 && d > 0) {
          reach(a, arm, [0.176, 1.598, 0.321], [-0.236, 0.341, -0.61], [1, 0.27, 0.41], -0.4, 2.6)
        } else if (i === 0 && d < 0) {
          reach(a, arm, [-0.231, 0.689, 0.764], [-0.087, -0.923, 0.296], [-0.96, 0, -0.236])
        } else if (i === 16 && d < 0) {
          reach(a, arm, [-0.171, 0.824, 0.339], [-0.161, 0.751, 0.599], [-0.99, -0.92, 0])
        } else if (i === 3) {
          reach(
            a,
            arm,
            [d * 0.151, 1.359 - 0.044 * d, 0.409],
            d < 0 ? [-0.164, 0.649, 0.887] : [0.198, 0.913, 0.195],
            [d * 0.768, -0.547, 0.162],
            d < 0 ? 0.4 : 0,
            d < 0 ? -2 : 1.4
          )
        } else {
          pivot(b[id], b[2], shoulder, -0.063 * lift, 0, (a.pose === 'stand' ? 0.158 : 0.037) * d)
          // The seated man's helm is just in front of this guard. Keep
          // the raised knuckles close to the cuff on his answering beat.
          const flexion = i === 1 && d > 0 ? 0.05 : 0.129
          pivot(b[id + 1], b[id], elbow, -flexion * lift, 0, 0)
          b[id + 2].copy(b[id + 1])
          b[finger].copy(b[id + 2])
        }
      }
      if (cloth) for (const part of cloth) part.matrixWorldNeedsUpdate = true
      if (
        !still &&
        w.pitSound &&
        seconds > prev &&
        seconds - prev <= 0.45 &&
        t >= at &&
        t - at < seconds - prev
      ) {
        turn.fromArray(face.origin).applyMatrix4(b[3])
        o.localToWorld(turn)
        w.pitSound(
          turn.x,
          turn.z,
          i === 7 ? 'linen' : weapon ? 'buckle' : i === 0 ? 'caughtBreath' : i % 4 ? 'shortGasp' : 'rub',
          turn.y
        )
      }
    }
    prev = seconds
  }
  cycle(0)
  w.animate.push(cycle)
}

// The sword is deliberately continuous through the helmeted man's flank
// in the panel. The outstretched sword arm and the buckler arm are distinct.
// Everything including the boss and the membrane can be seen from behind.
function assailant(w) {
  const m = at(w, 'Плавники и щит')
  const hide = rubbed(0x624632, 23)
  const pale = rubbed(0xa48556, 12)
  const x = -5.334,
    z = 0.757,
    y = 1.059

  spot(x, z, 0.444, w)
  const start = m.shapes.length
  sweep(
    m,
    [
      [0, 0.58, 0, 0.019, 0.049],
      [-0.087, 0.691, 0, 0.144, 0.142],
      [-0.114, 0.809, 0, 0.147, 0.14],
      [-0.128, 0.99, 0, 0.156, 0.16],
      [-0.081, 1.183, 0, 0.222, 0.199],
      [0.013, 1.331, 0, 0.179, 0.182],
      [0.049, 1.439, 0, 0.131, 0.117],
      [0.076, 1.593, 0, 0.107, 0.102],
    ],
    hide,
    18
  )
  for (const d of [-1, 1]) {
    sweep(
      m,
      [
        [-0.071, 0.767, d * 0.117, 0.135],
        [-0.006, 0.636, d * 0.138, 0.14],
        [0.071, 0.559, d * 0.144, 0.113],
        [0.107, 0.473, d * 0.148, 0.083],
        [0.082, 0.415, d * 0.163, 0.069],
        [0.021 - d * 0.039, 0.276, d * 0.179, 0.064],
        [-0.016 - d * 0.073, 0.12, d * 0.199, 0.044],
        [-0.061 - d * 0.087, 0.059, d * 0.201, 0.043],
      ],
      d > 0 ? pale : hide,
      13
    )
    for (let i = -1; i <= 1; i++) {
      const t = d * 0.198 + i * 0.062
      m.curl(
        [
          [-0.061 - d * 0.087, 0.061, d * 0.201],
          [0.012 - d * 0.079, 0.043, t],
          [0.11 - d * 0.067, 0.021, t + 0.014 * i],
          [0.137 - d * 0.061, 0.003, t + 0.025 * i],
        ],
        [0.029, 0.041, 0.018, 0.003],
        dark,
        12,
        6
      )
    }
    // The pale claw on the viewer's side holds the sword, low under
    // the buckler. The far arm hooks through its carrying loop.
    const h = d > 0 ? [-0.035, 0.862, 0.635] : [0.313, 1.098, 0.136]
    const path =
      d > 0
        ? [
            [-0.054, 1.283, 0.144],
            [-0.183, 1.198, 0.24],
            [-0.228, 1.079, 0.343],
            [-0.13, 0.955, 0.513],
            h,
          ]
        : [
            [0.041, 1.231, -0.139],
            [0.157, 1.122, -0.257],
            [0.299, 1.089, -0.249],
            [0.303, 1.097, -0.019],
            h,
          ]
    m.curl(path, [0.074, 0.059, 0.064, 0.048, 0.034], d > 0 ? pale : hide, 18, 10)
    m.oval(h, [0.071, 0.063, 0.051], d > 0 ? pale : hide)
    for (let i = 0; i < 4; i++) {
      const [a, b, c] = h
      const dx = i * 0.025 - 0.039
      m.curl(
        [
          [a + dx, b - 0.02, c + 0.017],
          [a + dx, b + 0.033, c + 0.052],
          [a + dx, b + 0.056, c + 0.011],
          [a + dx, b + 0.029, c - 0.022],
        ],
        [0.016, 0.014, 0.01, 0.002],
        d > 0 ? pale : hide,
        10,
        6
      )
    }
  }
  for (let i = 0; i < 4; i++) {
    m.curl(
      [
        [-0.23, 1.042 + i * 0.067, 0.104],
        [-0.187, 1.118 + i * 0.046, 0.193],
        [-0.055, 1.156 + i * 0.038, 0.184],
        [0.031, 1.21 + i * 0.04, 0.099],
      ],
      [0.009, 0.021, 0.02, 0.002],
      i % 2 ? 0xa18261 : 0xc6b493,
      18,
      6
    )
  }
  m.rod([0.215, 1.093, 0.161], [0.401, 1.093, 0.161], 0.022, 0.022, iron)
  for (const a of [0.214, 0.399]) m.rod([a, 1.092, 0.157], [a, 1.092, 0.272], 0.016, 0.018, iron)
  const shield = m.shapes.length
  m.lathe(
    [0, 0, 0],
    [
      [0, 0.139],
      [0.05, 0.125],
      [0.144, 0.086],
      [0.261, 0.039],
      [0.309, 0.023],
      [0.316, 0.019],
      [0.315, 0.047],
      [0.264, 0.073],
      [0.151, 0.115],
      [0.047, 0.154],
      [0, 0.16],
    ],
    iron,
    32
  )
  m.ring([0, 0.042, 0], 0.313, 0.012, silver, undefined, 32)
  m.oval([0, 0.149, 0], [0.044, 0.047, 0.044], silver)
  for (let i = 0; i < 12; i++)
    m.oval(
      [0.294 * sin((i * TAU) / 12), 0.051, 0.294 * cos((i * TAU) / 12)],
      [0.009, 0.01, 0.009],
      gilt,
      [],
      7
    )
  placeParts(m, shield, [0.358, 1.173, 0.124], [1.23, 0.077, -0.47])
  // The angular central ridge catches a single coherent highlight.
  const sword = m.shapes.length
  sweep(
    m,
    [
      [0.152, 0, 0, 0.05, 0.015],
      [0.193, 0, 0, 0.045, 0.013],
      [1.201, 0, 0, 0.036, 0.009],
      [1.615, 0, 0, 0.002, 0.001],
    ],
    silver,
    4
  )
  m.rod([0.132, -0.149, 0], [0.132, 0.147, 0], 0.015, 0.016, horn)
  m.rod([-0.169, 0, 0], [0.151, 0, 0], 0.026, 0.023, dark)
  m.oval([-0.169, 0, 0], [0.044, 0.048, 0.043], silver)
  placeParts(m, sword, [-0.035, 0.862, 0.635], [0, 0.394, 0.21])
  placeParts(m, start, [x, y, z], [0, 0, 0])
  const o = m.place(1, 0, 0, 0)

  const h = at(w, 'Ушастая рыба с мечом')
  sweep(
    h,
    [
      [-0.179, 0.092, 0, 0.007, 0.017],
      [-0.132, 0.082, 0, 0.123, 0.138],
      [0.016, 0.097, 0, 0.166, 0.153],
      [0.15, 0.108, 0, 0.123, 0.112],
      [0.258, 0.151, 0, 0.091, 0.077],
      [0.307, 0.164, 0, 0.041, 0.048],
      [0.29, 0.169, 0, 0.004, 0.009],
    ],
    hide,
    17
  )
  for (const d of [-1, 1]) {
    h.oval([0.093, 0.149, d * 0.126], [0.071, 0.058, 0.036], 0x372119, [], 14)
    h.oval([0.11, 0.155, d * 0.154], [0.033, 0.032, 0.018], 0x171511, [], 12)
    h.oval([0.118, 0.165, d * 0.172], [0.006, 0.006, 0.003], 0xfddfa3, [], 8)
    h.oval([0.26, 0.187, d * 0.057], [0.021, 0.012, 0.008], coal, [], 11)
    for (let i = 0; i < 4; i++)
      h.rod(
        [0.142 + i * 0.039, 0.081, d * 0.057],
        [0.157 + i * 0.039, 0.036, d * 0.067],
        0.011,
        0.001,
        0xedd9ac
      )
  }
  const head = mount(h, o, [x + 0.046, y + 1.407, z])
  const j = at(w, 'Нижняя челюсть рыбы')
  sweep(
    j,
    [
      [0.043, 0.022, 0, 0.069, 0.077],
      [0.131, -0.018, 0, 0.039, 0.094],
      [0.267, 0.02, 0, 0.018, 0.053],
      [0.283, 0.035, 0, 0.002, 0.001],
    ],
    pale,
    14
  )
  const jaw = mount(j, head)
  const fins = []
  for (const d of [-1, 1]) {
    const f = at(w, 'Парусный плавник')
    function tip(t) {
      return [
        -0.375 - 0.041 * sin(t * 3.41) + 0.103 * cos(t * 3.79),
        -0.136 + 0.627 * t * t,
        -0.023 * d + 0.204 * d * t,
      ]
    }
    const fan = (u, t, r = 0) => {
      const [x, y, z] = tip(t)
      return [
        u * x,
        -0.037 + u * (y + 0.037) + 0.076 * sin(3.142 * u) * (t - 0.27),
        u * z + d * (r + 0.023 * sin(u * 3.1416)),
      ]
    }
    const n = 32,
      rows = 17
    rings(
      f,
      rows,
      n,
      (i, a) => fan(0.014 + i * (0.984 / (rows - 1)), 0.5 + 0.5 * cos(a), 0.013 * sin(a)),
      (x, y, z) =>
        color(0xccbea8).lerp(color(0x583426), Math.exp(-((x + 0.068) ** 2 * 31 + (y - 0.091) ** 2 * 46)))
    )
    for (let k = 0; k <= 8; k++) {
      const t = k / 8
      f.curl(
        [fan(0.009, t), fan(0.48, t, 0.014), fan(0.966, t, 0.009), fan(1.076, t, 0.011)],
        [0.009, 0.007, 0.004, 0.001],
        k > 4 ? gilt : iron,
        13,
        6
      )
    }
    const tail = tip(1)
    f.curl(
      [tail, [tail[0] - 0.061, 0.581, tail[2]], [tail[0] - 0.049, 0.66, tail[2] + 0.017]],
      [0.008, 0.006, 0.002],
      gilt
    )
    fins.push(mount(f, head, [0, 0.126, d * 0.106]))
  }
  let previous
  const p = new Vector3()
  w.animate.push((time) => {
    const t = w.motion === 'still' ? 0 : time % 31
    const tense = pulse(t, 6.36, 7.5, 7.86, 9.41)
    head.rotation.y = 0.111 * tense
    head.rotation.z = 0.099 * tense
    jaw.rotation.z = -0.121 - 0.251 * tense
    for (const [i, fin] of fins.entries())
      fin.rotation.y = (i ? 1 : -1) * (0.087 * tense + 0.05 * sin(((t * TAU) / 31) * 7))
    if (
      w.motion !== 'still' &&
      w.pitSound &&
      time > previous &&
      time - previous < 0.45 &&
      t >= 7.56 &&
      t - 7.56 < time - previous
    ) {
      jaw.localToWorld(p.set(0.183, 0, 0))
      w.pitSound(p.x, p.z, 'caughtBreath', p.y)
    }
    previous = time
  })
}
