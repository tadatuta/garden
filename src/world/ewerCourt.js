import { modelTrunk, modelJoint } from './figurePlanes.js'
import { MathUtils, Vector3 } from 'three'
import { Model } from './art.js'
import { X, Z, base } from './map.js'
import { terrainY } from './grove.js'
import { color, fb, TAU } from '../paint.js'
import { sitter as studyHead } from './sitter.js'
import { hand, foot } from './extremities.js'
import { rings, sweep, placeParts } from './sculpt.js'
import { accents } from './chorus.js'
import { pulse } from './rig.js'

const u = 1765,
  v = 465
const { sin, cos } = Math
const bronze = 0x795036,
  ember = 0xc97531,
  black = 0x221e1a,
  linen = 0xcbbb95
const part = (w, name) => new Model(w, u, v, name)
function finish(m) {
  for (const g of m.shapes) g.deleteAttribute('joints')
  return m.place()
}
function glazed(m) {
  // Flared foot, narrow belly, two cup handles and a folded open lip.
  // Crumbs of light pick out the raised droplets on the brown slip.
  const path = [
    [0.003, 0.018],
    [0.797, 0.018],
    [0.853, 0.069],
    [0.836, 0.114],
    [0.711, 0.18],
    [0.658, 0.267],
    [0.685, 0.415],
    [0.805, 1.461],
    [0.916, 2.108],
    [0.918, 2.36],
    [0.898, 2.578],
    [0.81, 2.714],
    [0.632, 2.809],
    [0.614, 2.938],
    [0.675, 3.151],
    [0.716, 3.175],
    [0.748, 3.22],
    [0.735, 3.266],
    [0.686, 3.281],
    [0.638, 3.264],
    [0.584, 3.085],
    [0.528, 2.857],
    [0.648, 2.701],
    [0.757, 2.542],
    [0.806, 2.298],
    [0.736, 1.717],
    [0.574, 0.365],
    [0.391, 0.21],
    [0.005, 0.21],
  ]
  const surface = (x, y, z, i) => {
    const a = Math.atan2(x, z)
    const inner = i >= 19 * 88
    const highlights = Math.max(0, cos(3 * a - 2.06)) ** 8
    const band = Math.max(0, cos(a * 6 + 0.28 * y)) ** 2
    return color(y < 0.204 ? 0x45413b : bronze).multiplyScalar(
      (0.69 +
        0.13 * sin(y * 217 + 0.6 * sin(4 * a)) +
        0.12 * fb(x * 36, y * 52) +
        0.31 * highlights +
        0.24 * band) *
        (inner ? 0.31 : 1)
    )
  }
  rings(
    m,
    path.length,
    88,
    (j, a) => {
      const [r, h] = path[j],
        radius = r * (1 + 0.007 * cos(5 * a + h) + 0.0025 * sin(11 * a - h))
      return [radius * sin(a), h + 0.005 * sin(4 * a), radius * cos(a)]
    },
    surface
  )
  for (const [h, r] of [
    [0.135, 0.803],
    [0.174, 0.719],
    [2.755, 0.742],
    [2.813, 0.638],
    [3.216, 0.742],
  ]) {
    m.ring([0, h, 0], r, 0.013, 0x936447, undefined, 66)
  }
  for (let j = 0; j < 16; j++) {
    const h = 0.5 + 0.166 * j
    const k = path.findIndex((pair) => pair[1] > h)
    const top = path[k],
      bottom = path[k - 1]
    const radius = MathUtils.lerp(bottom[0], top[0], (h - bottom[1]) / (top[1] - bottom[1]))
    const count = j < 13 ? 29 : 22
    for (let i = 0; i < count; i++) {
      const a = (TAU * (i + 0.5 * (j % 2))) / count + 0.033 * cos(i * 43 + j * 7)
      const r = 0.025 + 0.008 * sin(7 * i - j)
      m.oval(
        [sin(a) * radius, h + 0.043 * sin(a * 7 + j), cos(a) * radius],
        [r, 0.038, r],
        0x382821,
        [],
        8
      )
      if (!m.world.cpu || j % 2)
        m.oval(
          [
            sin(a) * (radius + 0.013) - 0.007,
            h + 0.023 + 0.043 * sin(a * 7 + j),
            cos(a) * (radius + 0.013),
          ],
          [0.011, 0.012, 0.011],
          0xbe8c60,
          [],
          7
        )
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = (TAU * (i + 0.5)) / 8
    const start = m.shapes.length
    sweep(
      m,
      [
        [0, 2.755, 0.697, 0.102, 0.073],
        [0, 2.747, 0.826, 0.113, 0.083],
        [0, 2.628, 0.986, 0.129, 0.08],
        [0, 2.412, 1.002, 0.103, 0.068],
        [0, 2.296, 0.897, 0.097, 0.064],
      ],
      0x55331f,
      15,
      [1, 0, 0]
    )
    m.oval([0, 2.323, 0.922], [0.103, 0.142, 0.06], 0x6c3b29)
    placeParts(m, start, [0, 0, 0], [0, a, 0])
  }
}
// The ladder rests on the inside floor. At the narrowest neck both
// stiles and the ends of the rungs have to stay inside the ceramic.
const rung = (j, d = 0) => [
  -0.147 + (0.485 * j) / 16 + d * 0.189,
  0.21 + 0.251 * j,
  0.004 - (0.213 * j) / 16,
]
function ladder(m) {
  for (const d of [-1, 1]) {
    m.rod(rung(0, d), rung(16, d), 0.032, 0.023, 0x77634c, 10)
    for (let j = 1; j < 16; j++) {
      const [x, y, z] = rung(j, d)
      if (d < 0) m.rod([x - 0.033, y, z + 0.014], [x + 0.411, y, z + 0.014], 0.021, 0.018, 0xbca880, 10)
      m.oval([x, y, z + 0.03], [0.025, 0.018, 0.016], 0x40362b)
    }
  }
}

// The head rises with the shoulders. Hands press down on the tenth
// rung, heels bear on the sixth. Solve both segments in vessel space.
function climb(w, parent, body, skin) {
  const supports = part(w, 'Кисти и пятки на перекладинах')
  const limbs = []
  const along = new Vector3(0, 1, 0)
  function bone(label, len, r0, r1, bulge) {
    const m = part(w, label)
    sweep(
      m,
      [
        [0, -r0 * 0.69, 0, 0.004],
        [0, -r0 * 0.39, 0, r0 * 0.87],
        [0, 0, 0, r0],
        [0, len * 0.32, 0, bulge],
        [0, len * 0.62, 0, (bulge + r1) * 0.49],
        [0, len, 0, r1],
        [0, len + r1 * 0.48, 0, r1 * 0.78],
        [0, len + r1 * 0.71, 0, 0.003],
      ],
      skin,
      14,
      [1, 0, 0]
    )
    const o = finish(m)
    parent.add(o)
    const direction = new Vector3()
    return (a, b) => {
      o.position.copy(a)
      o.quaternion.setFromUnitVectors(along, direction.subVectors(b, a).normalize())
    }
  }
  for (const d of [-1, 1]) {
    const [x, y, z] = rung(6)
    const ankle = new Vector3(x + d * 0.102, y + 0.103, z + 0.016)
    foot(supports, ankle.toArray(), false, d, skin, false)
    const [a, b, c] = rung(10)
    const wrist = new Vector3(a + 0.107 * d, b + 0.056, c + 0.078)
    supports.oval([wrist.x, b + 0.045, c + 0.018], [0.047, 0.026, 0.071], skin)
    for (let i = -1.5; i <= 1.5; i++) {
      const u = wrist.x + i * 0.019
      supports.curl(
        [
          [u, b + 0.05, c + 0.023],
          [u, b + 0.034, c - 0.013],
          [u, b - 0.005, c - 0.019],
          [u, b - 0.022, c + 0.005],
        ],
        [0.012, 0.01, 0.009, 0.006],
        skin,
        9,
        7
      )
    }
    supports.oval([wrist.x - 0.04 * d, b + 0.016, c + 0.05], [0.014, 0.033, 0.017], skin, [
      0,
      0,
      -0.3 * d,
    ])
    for (const leg of [true, false]) {
      const start = leg ? new Vector3(0.09 * d, -0.754, 0) : new Vector3(0.168 * d, -0.231, 0)
      const end = leg ? ankle : wrist
      const hint = leg ? new Vector3(0.15 * d, 0, 1) : new Vector3(d, -0.53, 0.12)
      const length = leg ? 0.423 : 0.289
      const upper = leg
        ? bone('Бедро', length, 0.097, 0.065, 0.098)
        : bone('Плечо', length, 0.062, 0.045, 0.064)
      const lower = leg
        ? bone('Голень', length, 0.064, 0.035, 0.068)
        : bone('Предплечье', length, 0.046, 0.028, 0.054)
      const root = new Vector3(),
        axis = new Vector3(),
        joint = new Vector3()
      limbs.push(() => {
        root.copy(start).applyMatrix4(body.matrix)
        const half = axis.subVectors(end, root).length() * 0.5
        axis.normalize()
        joint.copy(hint).addScaledVector(axis, -axis.dot(hint)).normalize()
        joint
          .multiplyScalar(Math.sqrt(Math.max(0, length * length - half * half)))
          .add(root)
          .addScaledVector(axis, half)
        upper(root, joint)
        lower(joint, end)
      })
    }
  }
  const o = finish(supports)
  parent.add(o)
  o.position.set(0, 0, 0)
  return () => {
    body.updateMatrix()
    for (const solve of limbs) solve()
  }
}
function inside(w, parent) {
  const m = part(w, 'Лицо в горле кувшина')
  const skin = 0xb37b53
  studyHead(
    m,
    [0, 0, 0],
    1,
    [-0.24, -0.558, -0.13],
    { skin, wig: 0x311f18, length: 0.97 },
    { tension: 0.46, lean: 0.16, flush: 0.32 }
  )
  const bather = sweep(
    m,
    [
      [0, -0.821, 0, 0.041, 0.034],
      [0, -0.76, 0, 0.161, 0.107],
      [0, -0.68, 0.003, 0.152, 0.117],
      [0, -0.568, 0, 0.121, 0.102],
      [0, -0.473, -0.018, 0.137, 0.107],
      [0, -0.382, -0.012, 0.157, 0.117],
      [0.017, -0.22, -0.021, 0.216, 0.123],
      [0, -0.153, 0, 0.127, 0.092],
      [0, -0.071, 0, 0.067, 0.071],
    ],
    skin,
    18
  )
  modelTrunk(bather, 18, { hip: 1.6, chest: 5.6, reach: -0.13, strength: 1.03 })
  const o = finish(m)
  parent.add(o)
  o.position.set(-0.074, 3.116, 0.15)
  const lift = climb(w, parent, o, skin)
  const voice = accents(w, 'jarBreath', o, 16.8, [5.39], [0, -0.051, 0.081])
  const rise = (t) => {
    const phase = w.motion === 'still' ? 0 : t % 16.8,
      breath = pulse(phase, 2.39, 5.27, 5.56, 7.64)
    o.position.set(-0.074 + 0.049 * breath, 3.115 + 0.173 * breath, 0.15 - 0.079 * breath)
    o.rotation.x = -0.167 * breath
    o.rotation.y = -0.327 * pulse(phase, 4.43, 5.81, 6.33, 7.317)
    lift()
    voice(t)
  }
  rise(0)
  w.animate.push(rise)
}

function penitent(w, root) {
  const m = part(w, 'У подножия кувшина')
  const skin = 0xba8059
  const ox = -2.257,
    oz = 0.349
  const floor = (x, z) => terrainY(w.ground, X(u) + ox + x, Z(v) + oz + z) - base(u, v)
  const y = floor(0, 0)
  // The raised pelvis and forearms carry the weight. Both knees and
  // the entire length of each forearm rest on the sloping bank.
  const flush = (x, h, z) => color(skin).multiplyScalar(0.885 + 0.16 * z + 0.063 * fb(x * 22, h * 27))
  const rows = [
    [-0.515, 0.368, 0.062, 0.058],
    [-0.462, 0.397, 0.093, 0.081],
    [-0.385, 0.416, 0.135, 0.106],
    [-0.354, 0.422, 0.159, 0.118],
    [-0.276, 0.409, 0.17, 0.135],
    [-0.221, 0.398, 0.161, 0.134],
    [-0.147, 0.392, 0.134, 0.118],
    [-0.022, 0.421, 0.107, 0.093],
    [0.096, 0.457, 0.139, 0.106],
    [0.134, 0.461, 0.159, 0.123],
    [0.178, 0.463, 0.17, 0.133],
    [0.242, 0.463, 0.151, 0.123],
    [0.279, 0.462, 0.136, 0.11],
    [0.317, 0.46, 0.105, 0.083],
    [0.346, 0.446, 0.011, 0.014],
  ]
  const torso = sweep(
    m,
    rows.map(([x, h, r, d]) => [x, y + h, 0, r, d]),
    flush,
    24,
    [0, 1, 0]
  )
  // The torso runs from the neck towards raised hips. The patient's
  // sternum faces down. Continue the lower chest on the same section.
  modelTrunk(torso, 24, { hip: 10, chest: 4, front: Math.PI, reach: 0.083, strength: 1.32 })
  const { position: p, color: dye } = torso.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    const down = Math.max(0, -Math.cos((TAU * i) / 24))
    const offset = x + 0.289 - 0.12 * z
    const volume = Math.exp(-((offset / 0.098) ** 2) - ((Math.abs(z) - 0.075) / 0.061) ** 2)
    const turn = Math.exp(-(((offset - 0.058) / 0.047) ** 2) - ((Math.abs(z) - 0.08) / 0.065) ** 2)
    p.setY(i, p.getY(i) - 0.093 * volume * down)
    dye.setXYZ(
      i,
      dye.getX(i) * (1 - 0.084 * down * turn),
      dye.getY(i) * (1 - 0.19 * down * turn),
      dye.getZ(i) * (1 - 0.18 * down * turn)
    )
  }
  torso.computeVertexNormals()
  studyHead(
    m,
    [-0.574, y + 0.342, 0.012],
    2,
    [0.492, -1.099, -0.126],
    {
      skin,
      wig: 0x745033,
      length: 1.03,
    },
    { tension: 0.73, lean: -0.28, flush: 0.49 }
  )
  for (const d of [-1, 1]) {
    const z = d * 0.112
    const knee = [0.145 + 0.114 * d, floor(0.145 + 0.114 * d, z) + 0.066, z]
    const ankle = [knee[0] + 0.389, floor(knee[0] + 0.389, z) + 0.068, z * 1.19]
    const leg = sweep(
      m,
      [
        [0.199, y + 0.459, z * 0.69, 0.093],
        [0.182, y + 0.39, z * 0.793, 0.115],
        [0.158 + 0.064 * d, y + 0.238, z * 0.93, 0.098],
        [...knee, 0.068],
        [knee[0] + 0.088, floor(knee[0] + 0.088, z) + 0.083, z, 0.074],
        [ankle[0] - 0.123, ankle[1] + 0.012, z * 1.144, 0.049],
        [...ankle, 0.034],
        [ankle[0] + 0.057, ankle[1], ankle[2], 0.043],
        [ankle[0] + 0.16, floor(ankle[0] + 0.16, z) + 0.04, ankle[2] + 0.038 * d, 0.036],
        [ankle[0] + 0.212, floor(ankle[0] + 0.212, z) + 0.029, ankle[2] + 0.052 * d, 0.009],
      ],
      skin,
      17
    )
    modelJoint(leg, 17, 3, true)
    const elbow = [-0.362 + d * 0.047, floor(-0.362 + d * 0.047, z * 1.68) + 0.054, z * 1.68]
    const wrist = [elbow[0] - 0.274, floor(elbow[0] - 0.274, z * 1.48) + 0.042, z * 1.48]
    const arm = sweep(
      m,
      [
        [-0.279, y + 0.426, 0.101 * d, 0.052],
        [-0.31, y + 0.395, 0.152 * d, 0.078],
        [-0.329, y + 0.287, 0.169 * d, 0.063],
        [...elbow, 0.051],
        [elbow[0] - 0.074, elbow[1] + 0.002, elbow[2], 0.053],
        [wrist[0] + 0.062, wrist[1], wrist[2], 0.031],
        [...wrist, 0.026],
      ],
      flush,
      15
    )
    modelJoint(arm, 15, 3)
    m.oval([wrist[0] - 0.033, wrist[1] - 0.003, wrist[2]], [0.06, 0.024, 0.043], skin)
    for (let i = 0; i < 5; i++) {
      const z = wrist[2] + (i - 2) * 0.017
      const x = wrist[0] - 0.068
      m.rod(
        [x, wrist[1], z],
        [x - 0.069 + 0.009 * Math.abs(i - 2), floor(x - 0.062, z) + 0.017, z + (i - 2) * 0.003],
        0.011,
        0.007,
        skin,
        8
      )
    }
  }
  // A head scarf lies over the crown, leaving the cheek visible.
  m.oval([-0.588, y + 0.422, -0.016], [0.111, 0.081, 0.109], 0xcbab7e, [0.091, 0, -0.189], 25)
  for (const d of [-1, 1])
    m.curl(
      [
        [-0.56, y + 0.449, d * 0.063],
        [-0.498, y + 0.394, d * 0.079],
        [-0.435, y + 0.326, d * 0.071],
      ],
      [0.034, 0.028, 0.007],
      linen,
      10,
      8
    )
  const woman = finish(m)
  root.add(woman)
  woman.position.set(ox, 0, oz)
  const sigh = accents(w, 'bankBreath', woman, 16.8, [9.518], [-0.633, y + 0.265, 0.067])
  const rider = part(w, 'Всадник в белом у кувшина')
  const cloth = (x, y, z) =>
    color(linen).multiplyScalar(
      0.79 + 0.182 * sin(z * 61 + x * 10 + 0.7 * sin(y * 13)) + 0.121 * fb(x * 27, y * 39)
    )
  sweep(
    rider,
    [
      [0, 0.028, 0, 0.146, 0.1],
      [0.017, 0.063, 0, 0.159, 0.129],
      [0.037, 0.159, 0, 0.102, 0.096],
      [0.007, 0.318, 0, 0.142, 0.115],
      [-0.039, 0.417, 0, 0.167, 0.116],
      [-0.074, 0.453, 0, 0.077, 0.06],
    ],
    cloth,
    24,
    [1, 0, 0]
  )
  for (const d of [-1, 1]) {
    // the rider's legs wrap around the sitter's flanks
    sweep(
      rider,
      [
        [0, 0.086, 0.071 * d, 0.07],
        [-0.068, 0.031, 0.165 * d, 0.089],
        [-0.18, -0.109, 0.223 * d, 0.071],
        [-0.166, -0.161, 0.219 * d, 0.051],
        [0.02, -0.22, 0.22 * d, 0.046],
        [0.109, -0.229, 0.21 * d, 0.033],
      ],
      cloth,
      14
    )
    rider.oval([0.122, -0.228, 0.21 * d], [0.07, 0.035, 0.042], black)
    sweep(
      rider,
      [
        [-0.031, 0.397, 0.101 * d, 0.043],
        [-0.062, 0.371, 0.155 * d, 0.073],
        [-0.169, 0.207, 0.154 * d, 0.051],
        [-0.318, 0.162, 0.114 * d, 0.039],
        [-0.386, 0.104, 0.082 * d, 0.026],
      ],
      cloth,
      14
    )
    hand(rider, [-0.318, 0.162, 0.114 * d], [-0.386, 0.104, 0.082 * d], d, 0x735038, true, 0.63)
    rider.curl(
      [
        [-0.183, 0.038, 0.127 * d],
        [-0.046, 0.017, 0.197 * d],
        [0.163, 0.033, 0.132 * d],
        [0.187, 0.077, 0.031 * d],
      ],
      [0.008, 0.014, 0.012, 0.006],
      0x53331c,
      14,
      8
    )
  }
  sweep(
    rider,
    [
      [-0.072, 0.388, 0, 0.061],
      [-0.069, 0.461, 0, 0.078],
      [-0.113, 0.543, 0, 0.112],
      [-0.176, 0.558, 0, 0.103],
      [-0.218, 0.512, 0, 0.073],
      [-0.336, 0.489, 0, 0.009],
    ],
    0x2c2920,
    18
  )
  rider.oval([-0.119, 0.617, 0], [0.183, 0.039, 0.144], 0x201b17, [-0.043, 0, 0.047])
  rider.oval([-0.11, 0.653, 0], [0.117, 0.063, 0.109], black)
  for (const d of [-1, 1]) rider.oval([-0.201, 0.553, 0.082 * d], [0.011, 0.009, 0.007], ember)
  const demon = finish(rider)
  root.add(demon)
  demon.position.set(ox - 0.017, y + 0.511, oz)
  w.animate.push((t) => {
    const phase = w.motion === 'still' ? 0 : t % 16.8
    demon.rotation.z = 0.071 * pulse(phase, 6.9, 9.51, 9.78, 11.913)
    demon.position.y = y + 0.511 + 0.007 * pulse(phase, 7.2, 8.817, 9.327, 10.251)
    sigh(t)
  })
}
export function ewerCourt(w) {
  const m = part(w, 'Кувшин под вторым ножом')
  glazed(m)
  ladder(m)
  const root = finish(m)
  w.block(root.position.x, root.position.z, 1.087)
  // Level the heavy foot ring on a small spreading bed of earth.
  const earth = part(w, 'Опора кувшина')
  rings(
    earth,
    3,
    49,
    (i, a) => {
      const r = [1.053, 0.797, 0.001][i]
      const x = r * sin(a),
        z = r * cos(a)
      const ground = terrainY(w.ground, root.position.x + x, root.position.z + z) - root.position.y
      return [x, i === 0 ? ground - 0.036 : 0.041, z]
    },
    0x36271c
  )
  earth.place()
  inside(w, root)
  penitent(w, root)
  for (const x of [-2.89, -2.35, -1.81]) w.block(root.position.x + x, root.position.z + 0.35, 0.347)
  return root
}
