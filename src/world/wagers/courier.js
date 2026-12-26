import { TAU, clamp, color } from '../../paint.js'
import { expression } from '../acting.js'
import { Model, ink, ivory } from '../art.js'
import { mount } from '../chorus.js'
import { digit } from '../extremities.js'
import { fitPads } from '../footing.js'
import { portrait } from '../portrait.js'
import { blink, palette, pulse } from '../rig.js'
import { placeParts, rings, sweep } from '../sculpt.js'

const skin = 0xe5bd92,
  madder = 0x973e37
const { sin, cos } = Math
const rose = (x, y, z) =>
  color(0xd67a6e)
    .lerp(color(0xffc2ad), clamp(0.24 + 0.53 * x + 0.16 * z))
    .multiplyScalar(0.68 + 0.12 * y + 0.054 * sin(48 * x + 6 * y - 29 * z) + 0.025 * cos(83 * y + 52 * z))

// The broad folds break up near the hem and gather under the raised arm.
function gown(m) {
  const outline = [
    [0.114, 0.478, 0.389, 0.046],
    [0.134, 0.52, 0.422, 0.048],
    [0.174, 0.515, 0.419, 0.048],
    [0.248, 0.498, 0.407, 0.045],
    [0.49, 0.456, 0.38, 0.032],
    [0.84, 0.429, 0.347, 0.021],
    [1.21, 0.395, 0.303, 0.01],
    [1.55, 0.364, 0.281, 0],
    [1.79, 0.323, 0.245, 0],
    [1.96, 0.306, 0.238, 0],
    [2.13, 0.322, 0.252, 0.009],
    [2.32, 0.372, 0.275, 0.021],
    [2.47, 0.427, 0.265, 0.049],
    [2.59, 0.464, 0.235, 0.066],
    [2.68, 0.451, 0.2, 0.073],
    [2.738, 0.383, 0.173, 0.08],
    [2.791, 0.218, 0.157, 0.084],
    [2.807, 0.136, 0.132, 0.087],
  ]
  const n = m.world.cpu ? 60 : 90
  const seam = (j, a) => {
    const [y, r, d, z] = outline[j]
    const s = sin(a),
      f = cos(a),
      gather = clamp((y - 1.64) * 1.25)
    const t = a - 0.19 * sin(1.74 * y + a) + 0.22 * gather * f
    const flute =
      (0.037 - 0.026 * gather) *
      (0.72 * sin(9 * t) + 0.48 * cos(15 * t + 0.71 * y) + 0.25 * sin(21 * t + y))
    return [
      s * (r + flute) - 0.048 * gather,
      y - 0.074 * s * gather + 0.11 * flute + 0.025 * sin(5 * a) * clamp(1 - y),
      z + f * (d + flute),
    ]
  }
  rings(m, outline.length, n, seam, (x, y, z, i) => (i < 2 * n ? color(madder) : rose(x, y, z)))
  for (const j of [1, 2, 17])
    m.curl(
      Array.from({ length: n + 1 }, (_, i) => seam(j, (i * TAU) / n)),
      [j === 17 ? 0.015 : 0.007],
      j === 1 ? madder : 0xffbb99,
      n,
      6
    )
  sweep(
    m,
    [
      [-0.048, 2.72, 0.078, 0.142],
      [-0.052, 2.799, 0.089, 0.125],
      [-0.047, 2.904, 0.109, 0.111],
      [-0.04, 3.038, 0.119, 0.115],
    ],
    skin,
    22
  )
  // Stagger the feet. The nearer shoe points further out from the hem.
  for (const side of [-1, 1]) {
    const first = m.shapes.length
    m.rod([0, 0.07, 0], [0, 0.51, 0], 0.086, 0.121, 0x533027, 15)
    sweep(
      m,
      [
        [0, 0.093, -0.127, 0.005],
        [0, 0.098, -0.085, 0.08, 0.092],
        [0, 0.104, 0, 0.098, 0.103],
        [0, 0.079, 0.096, 0.109, 0.079],
        [0, 0.058, 0.191, 0.104, 0.058],
        [0, 0.055, 0.317, 0.072, 0.055],
        [0, 0.077, 0.416, 0.025, 0.031],
        [0, 0.102, 0.45, 0.002, 0.002],
      ],
      0x552f21,
      16,
      [0, 1, 0]
    )
    placeParts(m, first, [side * 0.193, 0, 0.053 - side * 0.088], [0, 0.23 * side, 0])
  }
}

// A black, squat little passenger astride the striped vessel on his shoulder.
function passenger(m) {
  const first = m.shapes.length
  m.lathe(
    [0, 0, 0],
    [
      [0, -0.14],
      [0.047, -0.128],
      [0.078, -0.084],
      [0.087, -0.018],
      [0.074, 0.054],
      [0.049, 0.091],
      [0.046, 0.116],
      [0, 0.115],
    ],
    0xf3d896,
    24
  )
  for (const [r, y] of [
    [0.052, -0.121],
    [0.087, -0.033],
    [0.087, -0.018],
    [0.048, 0.102],
  ])
    m.ring([0, y, 0], r, 0.009, ink, undefined, 24)
  const tar = 0x201c18
  m.oval([0.01, 0.133, -0.01], [0.075, 0.064, 0.069], tar, [], 20)
  m.oval([-0.034, 0.172, 0.05], [0.063, 0.04, 0.062], tar, [0, -0.55, 0], 18)
  for (const d of [-1, 1]) {
    const x = d * 0.041 - 0.046
    m.oval([x, 0.196, 0.07 + d * 0.02], [0.019, 0.02, 0.019], 0x46322c, [], 12)
    m.oval([x - 0.007, 0.199, 0.083 + d * 0.02], [0.008, 0.008, 0.007], 0xd49d48, [], 10)
    m.curl(
      [
        [0.024 * d, 0.141, 0.02],
        [0.076 * d, 0.139, 0.055],
        [0.052 * d, 0.085, 0.071],
        [0.033 * d, 0.081, 0.084],
      ],
      [0.019, 0.013, 0.011, 0.003],
      tar,
      10,
      7
    )
    m.curl(
      [
        [0.012, 0.143, -0.033],
        [0.081 * d, 0.146, -0.032],
        [0.095 * d, 0.094, 0.026],
        [0.114 * d, 0.076, -0.021],
      ],
      [0.026, 0.028, 0.016, 0.002],
      tar,
      10,
      7
    )
  }
  placeParts(m, first, [0.305, 2.531, 0.291], [0.032, -0.217, -0.225])
}

// Model the folded edges and wax in the plane of the sheet. The large
// seal wraps over the edge so the press is visible from below as well.
function letter(m, high) {
  const start = m.shapes.length
  const x = high ? 0.484 : 0.183,
    y = high ? 0.32 : 0.155
  m.box([0, 0, 0], [2 * x, 2 * y, 0.014], ivory)
  m.box([0, -0.003, -0.011], [2 * x - 0.009, 2 * y - 0.006, 0.007], 0xe7cb9c)
  const cx = high ? x - 0.059 : 0.017,
    cy = high ? 0.031 : 0.08,
    r = high ? 0.077 : 0.05
  for (const side of [-1, 1]) {
    m.curl(
      [
        [side * x, y, 0.007],
        [side * x * 0.58, 0.44 * y, 0.009],
        [0, -0.18 * y, 0.009],
      ],
      [0.002, 0.004, 0.003],
      0xbda579,
      9,
      5
    )
    if (!high && side < 0) continue
    const z = side * 0.016
    m.oval([cx, cy, z], [r, r * 0.963, 0.017], 0xb93920, [], 22)
    m.ring([cx, cy, z + side * 0.012], r * 0.75, 0.005, 0xdd6139, [0, 0, 0], 24)
    for (const sign of [-1, 1])
      m.oval(
        [cx + 0.185 * r * sign, cy, z + side * 0.017],
        [r * 0.14, r * 0.43, 0.004],
        0x892c1e,
        [0, 0, 0.43 * sign],
        10
      )
  }
  if (high) placeParts(m, start, [-0.068, 3.466, 0.116], [-1.139, 0.054, 0.049])
  else placeParts(m, start, [-0.09, 2.251, 0.479], [-0.631, 0.157, -0.053])
}

function raised(m) {
  sweep(
    m,
    [
      [-0.324, 2.656, 0.065, 0.105],
      [-0.421, 2.636, 0.064, 0.145],
      [-0.526, 2.601, 0.087, 0.122],
      [-0.643, 2.569, 0.109, 0.101],
      [-0.725, 2.575, 0.127, 0.092],
      [-0.753, 2.641, 0.139, 0.097],
      [-0.74, 2.743, 0.145, 0.1],
      [-0.693, 2.903, 0.149, 0.082],
      [-0.627, 3.08, 0.155, 0.056],
      [-0.591, 3.198, 0.159, 0.049, 0.056],
      [-0.575, 3.241, 0.164, 0.041, 0.069],
      [-0.544, 3.302, 0.167, 0.041, 0.083],
      [-0.49, 3.345, 0.17, 0.036, 0.085],
      [-0.445, 3.365, 0.171, 0.016, 0.068],
    ],
    skin,
    20
  )
  sweep(
    m,
    [
      [-0.284, 2.645, 0.064, 0.125],
      [-0.372, 2.659, 0.068, 0.18],
      [-0.434, 2.647, 0.072, 0.167],
      [-0.461, 2.633, 0.074, 0.172],
      [-0.474, 2.63, 0.075, 0.143],
    ],
    rose,
    24
  )
  for (let j = 0; j < 4; j++) {
    const z = 0.111 + 0.039 * j,
      reach = [0.163, 0.177, 0.154, 0.128][j]
    digit(
      m,
      (t) => [
        -0.481 + reach * t,
        3.349 - 0.462 * (z - 0.17) * t + (0.073 - 0.005 * j) * sin(t * 2.02),
        z + 0.005 * t * j,
      ],
      0.023 - 0.001 * j,
      skin,
      [0.23, -1, 0]
    )
  }
  digit(
    m,
    (t) => [-0.568 - 0.023 * sin(3.6 * t), 3.282 + 0.191 * t, 0.139 - 0.029 * t],
    0.029,
    skin,
    [-1, 0, 0]
  )
  letter(m, true)
}

function offer(m) {
  // The open cuff hangs well below the elbow, showing the crimson lining.
  const rows = [
    [0.418, 1.061, 0.334, 0.016, 0.023],
    [0.417, 1.129, 0.339, 0.064, 0.081],
    [0.411, 1.331, 0.353, 0.096, 0.109],
    [0.389, 1.583, 0.368, 0.137, 0.148],
    [0.354, 1.831, 0.384, 0.174, 0.182],
    [0.346, 1.986, 0.389, 0.192, 0.207],
    [0.348, 2.094, 0.384, 0.204, 0.218],
    [0.373, 2.187, 0.352, 0.176, 0.196],
    [0.418, 2.238, 0.286, 0.129, 0.129],
    [0.429, 2.262, 0.26, 0.031, 0.038],
  ]
  rings(
    m,
    rows.length,
    44,
    (j, a) => {
      const [x, y, z, r, d] = rows[j],
        fold = 1 + 0.073 * cos(6 * a + 1.9 * y) + 0.027 * sin(12 * a - y)
      return [x + r * sin(a) * fold, y - 0.032 * cos(a), z + d * cos(a) * fold]
    },
    (x, y, z, i) => (i % 44 >= 35 && i % 44 <= 37 ? color(madder) : rose(x, y, z))
  )
  sweep(
    m,
    [
      [0.372, 2.08, 0.343, 0.091],
      [0.247, 2.059, 0.483, 0.072],
      [0.162, 2.064, 0.536, 0.054],
      [0.107, 2.07, 0.559, 0.069, 0.043],
      [0.034, 2.079, 0.573, 0.085, 0.042],
      [-0.016, 2.084, 0.579, 0.083, 0.035],
      [-0.045, 2.086, 0.581, 0.071, 0.021],
    ],
    skin,
    18,
    [0, -1, 0]
  )
  for (let j = 0; j < 4; j++) {
    const reach = [0.173, 0.187, 0.17, 0.135][j]
    digit(
      m,
      (t) => [
        -0.017 - reach * t,
        2.085 + 0.013 * sin(3.21 * t) + (j === 1 ? 0.022 : 0.048) * t * t,
        0.517 + j * 0.04 + 0.012 * sin(t * 2.43),
      ],
      0.023 - 0.001 * j,
      skin,
      [0, -1, 0]
    )
  }
  digit(
    m,
    (t) => [0.113 - 0.09 * t, 2.077 + 0.163 * t, 0.579 + 0.024 * sin(t * 2.9) - 0.094 * t * t],
    0.031,
    skin,
    [0, 0, 1]
  )
  letter(m, false)
}

function likeness(m) {
  portrait(m, [0.004, 0.171, 0.027], 5, [0.212, -0.593, 0.063], {
    skin,
    wig: 0x35221a,
    size: 0.269,
    length: 0.96,
  })
  // Long nose, pinched cheeks, raised inner eyebrows and a drooping mouth.
  const bell = (x, w) => Math.exp(-((x / w) ** 2))
  for (const g of m.shapes) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i) - 0.171,
        z = p.getZ(i) - 0.027
      const u = Math.abs(0.829 * x + 0.559 * z),
        front = clamp((0.829 * z - 0.559 * x - 0.05) * 9)
      const bridge = front * 0.034 * bell(u, 0.029) * bell(y + 0.093, 0.033)
      const brow = front * 0.019 * bell(u - 0.034, 0.041) * bell(y - 0.023, 0.021)
      const lips = front * 0.012 * bell(u - 0.069, 0.029) * bell(y + 0.164, 0.031)
      p.setXYZ(i, x - 0.56 * bridge, y + 0.171 + brow - lips - 0.28 * bridge, z + 0.027 + 0.829 * bridge)
    }
    g.computeVertexNormals()
  }
}

export function courier(w) {
  const part = (name) => new Model(w, 1753, 938, name)
  const robe = part('Гонец в розовом')
  gown(robe)
  sweep(
    robe,
    [
      [0.212, 2.605, 0.073, 0.099],
      [0.315, 2.572, 0.095, 0.171],
      [0.394, 2.461, 0.128, 0.168],
      [0.436, 2.311, 0.159, 0.151],
      [0.477, 2.139, 0.202, 0.157],
      [0.469, 2.046, 0.227, 0.157],
      [0.399, 2.041, 0.323, 0.152],
    ],
    rose,
    24
  )
  passenger(robe)
  const body = robe.place(1, -0.48)
  if (w.ground) fitPads(w.ground, body, 0.18, 0.66, 0)
  w.block(body.position.x, body.position.z, 0.51)
  const limb = (name, build, pivot) => {
    const m = part(name)
    build(m)
    for (const g of m.shapes) g.translate(...pivot.map((v) => -v))
    return mount(m, body, pivot)
  }
  const arm = limb('Письмо над головой', raised, [-0.372, 2.658, 0.068])
  const sleeve = limb('Письмо в ладони', offer, [0.465, 2.073, 0.223])
  const h = part('Лицо гонца')
  likeness(h)
  const head = mount(h, body, [-0.046, 2.893, 0.097])
  head.material = w.flesh
  const b = palette()
  head.onBeforeRender = (_r, _s, _c, _g, material) => {
    if (!material.defines?.ARTICULATED) return
    material.uniforms.bones.value = b
    material.uniformsNeedUpdate = true
  }
  const move = (time) => {
    const t = time % 21,
      air = sin((5 * TAU * t) / 21)
    const start = pulse(t, 2.59, 2.97, 3.33, 4.71)
    const read = pulse(t, 6.31, 7.88, 10.76, 12.42)
    const insist = pulse(t, 13.06, 14.44, 16.81, 19.53)
    head.rotation.set(
      0.013 * air + 0.211 * read - 0.052 * start,
      0.326 * read - 0.074 * insist,
      0.061 * start - 0.038 * insist,
      'YXZ'
    )
    arm.rotation.z = -0.012 * air - 0.096 * start - 0.045 * insist
    sleeve.rotation.set(
      -0.043 * insist,
      0.097 * insist - 0.068 * read,
      -0.018 * air - 0.137 * insist - 0.081 * read
    )
    body.scale.y = 1 + 0.003 * air + 0.004 * start
    expression(
      b,
      h.faces[0],
      Math.max(blink(t, 938) * pulse(t, 0, 0.4, 20.5, 21), pulse(t, 2.581, 2.668, 2.711, 2.88)),
      -0.31 + 0.797 * read,
      -0.22 - 0.49 * read + 0.28 * start,
      0.371 + 0.389 * start - 0.218 * read,
      -0.51,
      0.297 + 0.556 * start + 0.159 * insist
    )
  }
  move(0)
  w.animate.push(move)
  return body
}
