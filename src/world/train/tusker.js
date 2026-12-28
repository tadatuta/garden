import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, mix } from '../../paint.js'
import { bind, blink, drift, pivot, pulse, random } from '../rig.js'
import { rings, surfaceSampler } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (v) => Math.exp(-v * v)
const soot = color(0x201e1c),
  peat = color(0x393832),
  ash = color(0x888572),
  ochre = color(0xaf8556)
const nose = 24,
  pad = [1.678, 0.744, 0],
  hinge = [1.052, 0.857, 0],
  poll = [0.864, 1.032, 0]
const earRoot = (d) => [1.038, 1.196, 0.179 * d]

// The dark animal beneath two riders. A high, heavy shoulder, a full
// belly between short legs and a strip of grey over the hindquarters.
function hide(g) {
  const { position: p, color: c, joints: j } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const blade = bell((x - 0.594 + 0.42 * (y - 1.17)) / 0.224) * bell((y - 1.16) / 0.431)
    const hip = bell((x + 0.831 - 0.374 * (y - 1.16)) / 0.211) * bell((y - 1.182) / 0.352)
    const hollow = bell((x + 0.409 + 0.34 * (y - 1.12)) / 0.115) * bell((y - 1.115) / 0.281)
    const belly = bell((x + 0.213) / 0.381) * bell((y - 0.615) / 0.214)
    // The last few rings of the short neck double back on themselves.
    // Bury them in the jowl. Leave the two seats on the rigid barrel.
    const throat = j.getX(i) === 3 ? 1 - j.getZ(i) / 255 : j.getY(i) === 3 ? j.getZ(i) / 255 : 0
    const tuck = ease(throat, 0.009, 0.24)
    const crest = ease(x, 0.39, 0.69) * ease(y, 1.22, 1.51)
    const side = ease(Math.abs(z), 0.1, 0.32) * ease(y, 0.43, 0.83)
    const relief = (0.041 * blade + 0.034 * hip - 0.024 * hollow) * side * (1 - ease(y, 1.15, 1.356))
    p.setXYZ(
      i,
      mix(x, 0.857 + 0.084 * throat, tuck),
      mix(y - 0.086 * belly - crest * 0.151 * ease(x, 0.523, 0.872), 1.052, tuck * 0.86),
      (z + Math.sign(z) * relief) * (1 - 0.79 * tuck)
    )
    const streak = Math.cos(48 * y - 27 * x + 3 * Math.sin(12 * x + 9 * z))
    const ridge = ease(y, 1.215, 1.605) * bell(z / 0.212)
    dye
      .copy(peat)
      .lerp(ash, 0.28 * blade + 0.234 * hip + 0.14 * belly + 0.142 * ridge)
      .lerp(soot, 0.52 * (1 - ease(y, 0.08, 0.914)) + 0.42 * hollow)
      .multiplyScalar(1 + streak * 0.11 + 0.066 * Math.sin(89 * y + 51 * z))
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
}

// The mane rises just in front of the first rider. Coarser silver tips
// trail down the cheek. Each tuft inherits both weights of its root.
function bristles(m, skin, cheek = false) {
  const { position: p, normal: n, color: c, joints: j } = skin.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (cheek ? x < 0.894 || x > 1.26 || y > 0.936 : (x < 0.479 && y > 1.151) || y < 0.582 || x > 0.84)
      continue
    const up = n.getY(i),
      side = n.getZ(i)
    const crest = cheek ? 0 : ease(up, 0.213, 0.92) * ease(y, 1.18, 1.512)
    if (random(i, 43) > (m.world.cpu ? 0.52 : 1) * (cheek ? 0.222 : 0.135 + 0.865 * crest)) continue
    const length = (0.062 + 0.058 * crest) * (0.73 + random(i, 61) * 0.58)
    const dy = length * (0.51 * up + 0.369 * crest - 0.393 * (1 - crest))
    const dz = side * (0.02 + random(i, 63) * 0.023)
    const shine = random(i, 65)
    dye
      .fromBufferAttribute(c, i)
      .lerp(ash, (0.301 + 0.267 * crest) * shine ** 4)
      .multiplyScalar(0.74 + 0.47 * shine)
    const lock = m.curl(
      [
        [x - 0.01 * n.getX(i), y - 0.009 * up, z - 0.009 * side],
        [x - 0.31 * length, y + 0.56 * dy + 0.011 * up, z + 0.62 * dz],
        [x - 0.82 * length, y + dy, z + dz],
      ],
      [0.004, 0.006 + 0.005 * crest, 0.0002],
      () => dye,
      5,
      4
    )
    bind(lock, j.getX(i), j.getY(i), j.getZ(i) / 255)
    if (crest > 0.25) {
      const tuft = m.curl(
        [
          [x, y - 0.016, z - 0.015 * side],
          [x - 0.028, y + 0.024 * up, z + 0.44 * dz],
          [x - 0.127, y + 0.81 * dy, z + 0.016 * Math.sin(73 * i) + dz],
        ],
        [0.011, 0.016, 0.0002],
        0x2f2d25,
        6,
        5
      )
      bind(tuft, j.getX(i), j.getY(i), j.getZ(i) / 255)
    }
  }
}

// Two broad toes meet below each pastern. The smaller dewclaws hang
// behind the heel, clear of the terrain probes on the weight-bearing rim.
function foot(m, hoof) {
  const { position: p, joints: j } = hoof.attributes
  const x = p.getX(0),
    z = p.getZ(0),
    bone = j.getX(0)
  const profile = [
    [0.001, 0.001, 0.001],
    [0, 0.102, 0.039],
    [0.016, 0.116, 0.042],
    [0.049, 0.106, 0.04],
    [0.099, 0.071, 0.035],
    [0.138, 0.056, 0.029],
  ]
  for (const d of [-1, 1]) {
    const toe = rings(
      m,
      profile.length,
      16,
      (i, a) => {
        const [y, l, w] = profile[i],
          u = Math.sin(a)
        return [
          x - y * 0.39 + l * u,
          y,
          z + d * (0.039 + 0.009 * u - y * 0.098) + w * Math.cos(a) * (1 - 0.34 * u),
        ]
      },
      (x, y, z) => color(0x191716).lerp(ash, 0.106 + 1.73 * y + 0.054 * Math.sin(97 * x + 121 * z))
    )
    bind(toe, bone)
    bind(
      m.curl(
        [
          [x - 0.078, 0.156, z + d * 0.022],
          [x - 0.119, 0.134, z + d * 0.041],
          [x - 0.136, 0.092, z + d * 0.052],
        ],
        [0.018, 0.023, 0.001],
        0x2b241f,
        8,
        6
      ),
      bone
    )
  }
}

// Rounded sections through the forehead, stop and long sloping bridge.
// The lower edge of the upper lip and the chin share a crease.
function profile(m, rows, dye, sculpt) {
  const steps = 4
  const stations = rows.flatMap((row, k) =>
    Array.from({ length: steps }, (_, i) => {
      const t = i / steps
      return row.map(
        (v, j) =>
          v +
          0.5 * ((rows[k - 1] ?? row)[j] - v) * (1 - t) ** 2 +
          0.5 * ((rows[k + 1] ?? row)[j] - v) * t * t
      )
    })
  )
  return rings(
    m,
    stations.length,
    m.world.cpu ? 30 : 48,
    (i, a) => {
      const [x, top, base, width] = stations[i]
      const y = mix(base, top, 0.5 + 0.5 * Math.cos(a)),
        z = width * Math.sin(a)
      return [x, y, sculpt ? sculpt(x, y, z) : z]
    },
    dye
  )
}

function eye(m, skin, d) {
  const x = 1.234,
    y = 1.024,
    z = skin(x, y, 0.228)
  const rot = [0, 0.33 * d, -0.16]
  const slot = d < 0 ? 8 : 9
  bind(m.oval([x, y, d * z], [0.056, 0.029, 0.024], 0x181613, rot, 18), slot)
  bind(m.oval([x + 0.012, y, d * (z + 0.016)], [0.026, 0.024, 0.011], 0x815221, rot, 16), slot)
  bind(m.oval([x + 0.015, y, d * (z + 0.024)], [0.019, 0.017, 0.008], 0x100e0d, rot, 14), slot)
  bind(m.oval([x + 0.02, y + 0.009, d * (z + 0.031)], [0.005, 0.005, 0.004], 0xfff5db, [], 8), slot)
  for (const h of [-1, 1]) {
    const line = Array.from({ length: 9 }, (_, i) => {
      const t = i / 8,
        u = x - 0.077 + 0.148 * t,
        v = y + 0.009 - 0.017 * t + h * 0.032 * Math.sin(t * Math.PI)
      return [u, v, d * (skin(u, v, z) + 0.006)]
    })
    bind(
      m.curl(
        line,
        [0.002, 0.009, h > 0 ? 0.014 : 0.008, 0.009, 0.001],
        h > 0 ? 0x29251f : 0x625342,
        16,
        6
      ),
      slot
    )
  }
}

function ear(m, d) {
  const slot = d < 0 ? 6 : 7
  const [x, y, z] = earRoot(d)
  const point = (u, a) => {
    const r = 0.54 * (1 - u) + 0.744 * Math.sin(Math.PI * u ** 0.93) + 0.008
    const lip = Math.sin(a),
      front = Math.cos(a)
    const bowl =
      front > 0 ? 0.015 + 0.062 * lip ** 2 - 0.037 * Math.sin(Math.PI * u) : 0.02 + 0.086 * front
    return [
      x - 0.067 * u + r * bowl - 0.062 * lip * r,
      y + (0.294 + 0.023 * d) * u + 0.044 * lip * r,
      z + d * (0.169 * u - 0.098 * lip * r),
    ]
  }
  const n = 24
  const fold = rings(
    m,
    19,
    n,
    (i, a) => point(i / 18, d * a),
    (x, y, z, i) => {
      const front = Math.cos(((i % n) * 2 * Math.PI) / n)
      return color(0x292722)
        .lerp(color(0x754e42), ease(front, 0.14, 1) * 0.741)
        .lerp(ash, 0.54 * bell(front / 0.32))
    }
  )
  bind(fold, slot)
  for (const side of [-1, 1]) {
    const rim = Array.from({ length: 11 }, (_, i) => point(i * 0.1, side * 1.25))
    bind(m.curl(rim, [0.006, 0.013, 0.011, 0.007, 0.001], 0x4f493b, 18, 6), slot)
  }
}

// The flat snout wrinkles at its rim. Form both nostrils as recesses in
// the same cartilage so the shadow and rim move together on each breath.
function snout(m) {
  const pit = (y, z) =>
    Math.hypot((Math.abs(z) - 0.053 - 0.18 * (y - pad[1])) / 0.021, (y - pad[1] - 0.003) / 0.039)
  const n = m.world.cpu ? 36 : 60
  const disk = rings(
    m,
    30,
    n,
    (i, a) => {
      const t = (Math.PI * i) / 29,
        r = Math.sin(t)
      const y = pad[1] + 0.092 * r * Math.cos(a),
        z = 0.125 * r * Math.sin(a)
      const hole = pit(y, z)
      const relief = i > 14 ? 0.009 * bell((hole - 1.42) / 0.37) - 0.036 * bell(hole / 0.92) : 0
      return [pad[0] - 0.054 * Math.cos(t) - 0.19 * (y - pad[1]) + relief, y, z]
    },
    (x, y, z) => {
      const hole = pit(y, z)
      return color(0x45362f)
        .lerp(ochre, 0.32 * bell((hole - 1.42) / 0.53))
        .lerp(soot, 0.43 * bell(z / 0.014))
        .multiplyScalar(0.221 + 0.79 * ease(hole, 0.69, 1.28))
    }
  )
  bind(disk, nose)
}

function face(m) {
  const orbit = (x, y) => bell((x - 1.234) / 0.091) * bell((y - 1.024) / 0.052)
  const brow = (x, y) => bell((x - 1.207) / 0.122) * bell((y - 1.091 + 0.28 * (x - 1.207)) / 0.042)
  const cheek = (x, y) => bell((x - 1.074) / 0.168) * bell((y - 0.898) / 0.132)
  const skull = profile(
    m,
    [
      [0.652, 1.155, 0.924, 0.097],
      [0.768, 1.355, 0.74, 0.276],
      [0.917, 1.37, 0.709, 0.322],
      [1.036, 1.349, 0.728, 0.32],
      [1.158, 1.294, 0.743, 0.284],
      [1.272, 1.215, 0.728, 0.239],
      [1.364, 1.099, 0.697, 0.194],
      [1.445, 0.948, 0.67, 0.153],
      [1.566, 0.859, 0.65, 0.122],
      [1.655, 0.828, 0.66, 0.11],
      [1.687, 0.78, 0.712, 0.069],
    ],
    (x, y, z) => {
      const furrow = bell((y - 0.947 + 0.512 * (x - 1.298)) / 0.025) * bell((x - 1.317) / 0.113)
      const bridge = bell(z / 0.082) * ease(y, 0.75, 1.18)
      return color(0x393731)
        .lerp(ash, 0.39 * brow(x, y) + 0.21 * cheek(x, y) + 0.21 * bridge)
        .lerp(soot, 0.81 * orbit(x, y) + 0.36 * furrow + 0.43 * ease(x, 1.359, 1.649))
        .multiplyScalar(1 + 0.071 * Math.cos(78 * y - 53 * x + 23 * z))
    },
    (x, y, z) =>
      z +
      Math.sign(z) *
        ease(Math.abs(z), 0.04, 0.201) *
        (0.024 * cheek(x, y) - 0.018 * orbit(x, y) + 0.017 * brow(x, y))
  )
  bind(skull, 3, 4, (x) => ease(x, 0.727, 0.994))
  bristles(m, skull, true)
  const skin = surfaceSampler(skull, 0.719, 1.134)
  const chin = profile(
    m,
    [
      [0.941, 0.949, 0.731, 0.161],
      [1.108, 0.88, 0.671, 0.214],
      [1.258, 0.805, 0.626, 0.19],
      [1.407, 0.722, 0.592, 0.135],
      [1.521, 0.69, 0.584, 0.099],
      [1.596, 0.682, 0.607, 0.073],
      [1.63, 0.67, 0.65, 0.025],
      [1.633, 0.667, 0.666, 0.001],
    ],
    (x, y) => color(0x474035).lerp(soot, ease(y + 0.42 * x, 1.187, 1.249))
  )
  bind(chin, 5)
  bind(m.oval([1.419, 0.688, 0], [0.161, 0.032, 0.074], 0x4c2925, [0, 0, -0.207], 16), 5)
  for (const d of [-1, 1]) {
    eye(m, skin, d)
    ear(m, d)
    const tusk = m.curl(
      [
        [1.363, 0.671, 0.111 * d],
        [1.415, 0.695, 0.161 * d],
        [1.428, 0.756, 0.194 * d],
        [1.399, 0.815, 0.212 * d],
        [1.363, 0.839 + 0.014 * d, 0.216 * d],
      ],
      [0.034, 0.028, 0.019, 0.01, 0.0004],
      (x, y) => color(0x9c7649).lerp(color(0xf2e5be), ease(y, 0.662, 0.815)),
      19,
      9
    )
    bind(tusk, 5)
    for (let i = 0; i < 10; i++) {
      const x = 1.462 + 0.016 * i,
        y = 0.734 + 0.032 * random(i, 81)
      const z = skin(x, y, 0.108)
      bind(
        m.curl(
          [
            [x, y, (z - 0.009) * d],
            [x + 0.013, y - 0.007, (z + 0.018) * d],
            [x + 0.026, y - 0.042, (z + 0.049 + 0.032 * random(i, 23)) * d],
          ],
          [0.003, 0.002, 0.0002],
          0x89785f,
          6,
          4
        ),
        4
      )
    }
  }
  snout(m)
}

function brush(m) {
  const tail = m.curl(
    [
      [-0.955, 1.239, 0],
      [-1.153, 1.196, 0],
      [-1.211, 1.031, 0.013],
      [-1.243, 0.822, 0.021],
      [-1.316, 0.69, 0.045],
    ],
    [0.044, 0.029, 0.021, 0.02, 0.012],
    0x312f29,
    25,
    8
  )
  bind(tail, 10, 11, (_, y) => 1 - ease(y, 0.882, 1.118))
  for (let i = 0; i < 13; i++) {
    const z = 0.04 * Math.cos(i * 2.39)
    const lock = m.curl(
      [
        [-1.234, 0.881, 0.02],
        [-1.289 + 0.024 * Math.sin(i), 0.733, z + 0.031],
        [-1.362, 0.581 + 0.069 * Math.sin(7 * i), z + 0.056],
      ],
      [0.005, 0.021, 0.001],
      i % 5 ? 0x25231e : 0x575041,
      9,
      5
    )
    bind(lock, 11)
  }
}

export function tusker(m, beast) {
  const skin = m.shapes[0]
  const hooves = m.shapes.filter(
    ({ attributes: { position: p, joints: j } }) => j.getX(0) >= 12 && p.getY(0) < 0.035
  )
  m.shapes = [skin]
  hide(skin)
  bristles(m, skin)
  for (const hoof of hooves) foot(m, hoof)
  face(m)
  brush(m)
  beast.reach = 1.234
  beast.eye = 1.024
  beast.voice = ['grunt', 12.7, 0.253, 16.75, 0.831, 'huff']
  beast.voiceCue = [beast.voice[3], 4.24]
  beast.voicePoint = pad
  beast.voiceJoint = nose
}

// Pitch changes the time between all four grunts. Every third turn is
// a quieter two-part huff, mostly through the flattened nasal disc.
export function react(a, t) {
  const { b, beast, id, phase } = a
  const {
    voice,
    voiceCue: [period, cue],
  } = beast
  const cycle = Math.floor(t / period)
  const s = ((t % period) - cue) * voice[4] * cueSpeed(id, cycle)
  const huff = cycle % 3 === 1
  const f = s * 20,
    k = Math.floor(f),
    env = cuts.grunt[2]
  const note = huff
    ? 0.51 * pulse(s, 0.13, 0.35, 0.409, 0.56) + pulse(s, 0.939, 1.065, 1.137, 1.501)
    : mix(env[k] ?? 0, env[k + 1] ?? 0, f - k)
  const gather = pulse(s, -0.82, -0.369, -0.209, 0.151)
  const call = pulse(s, -0.28, 0.238, huff ? 1.19 : 1.968, huff ? 2.11 : 2.94)
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const step = (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const gait = a.gaitWeight ?? 1
  const dip = pulse((t + phase) % 8.13, 1.29, 2.16, 2.981, 4.173) * (1 - call)
  const turn = drift(t, id, 48, 3.132)
  // Sweep the snout low across the track, pause for air and lift into
  // the call. Only the head nods. The gait still drives the shoulder.
  pivot(
    b[4],
    b[3],
    poll,
    0.096 * turn - 0.078 * call,
    0.18 * turn - 0.292 * call + 0.092 * dip * Math.sin(4 * t),
    0.035 * gait * Math.sin(2 * step - 0.927) -
      0.197 * dip -
      0.108 * gather +
      (huff ? -0.092 : 0.214) * call +
      0.053 * note
  )
  pivot(b[5], b[4], hinge, 0, 0, -0.008 * breath - (huff ? 0.038 : 0.131) * note - 0.024 * call)
  const flare = 0.025 * breath + 0.067 * gather + (huff ? 0.147 : 0.096) * note
  b[nose]
    .makeScale(1, 1 + flare, 1 + flare)
    .setPosition(0.031 * flare, -pad[1] * flare, 0)
    .premultiply(b[4])
  const shut = blink(t, id + 33)
  for (const d of [-1, 1]) {
    const flick = pulse((t + phase) % (3.94 + 0.43 * d), 0.29, 0.418, 0.507, 0.741)
    const swivel = drift(t, id, 53 + d, 1.861)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      earRoot(d),
      d * (0.313 * flick - 0.188 * gather + 0.119 * swivel),
      d * (-0.41 * flick + 0.236 * swivel - 0.128 * call),
      0.193 * flick - 0.064 * gather + 0.062 * note
    )
    b[d < 0 ? 8 : 9]
      .makeScale(1, 1 - 0.941 * shut, 1)
      .setPosition(0, beast.eye * 0.941 * shut, -d * 0.014 * shut)
      .premultiply(b[4])
  }
  const twitch = call * Math.sin(8.1 * t)
  pivot(
    b[11],
    b[10],
    [-1.21, 1.042, 0.013],
    0.21 * gait * Math.sin(step - 0.78) + 0.583 * twitch,
    0.113 * turn,
    -0.27 * call
  )
}
