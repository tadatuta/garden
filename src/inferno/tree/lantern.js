import { color, TAU } from '../../paint.js'
import { Model } from '../../world/art.js'
import { smallFlame } from '../../world/firelight.js'
import { terrainY } from '../../world/grove.js'
import { X, Z, base } from '../../world/map.js'
import { rings, sweep, placeParts } from '../../world/sculpt.js'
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
}

function mount(m, o, point = [0, 0, 0]) {
  const p = m.place(1, 0, 0, 0)
  o.add(p)
  p.position.set(...point)
  return p
}
