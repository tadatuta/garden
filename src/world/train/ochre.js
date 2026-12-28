import { cueSpeed } from '../events.js'
import { MathUtils, Matrix4 } from 'three'
import { clamp, color, mix } from '../../paint.js'
import { bind, drift, pivot, pulse, random } from '../rig.js'
import { placeParts, surfaceSampler, tone } from '../sculpt.js'

const bell = (a) => Math.exp(-a * a)
const ease = MathUtils.smoothstep
const clay = color(0xa45737),
  honey = color(0xe39d64),
  shadow = color(0x52291f),
  milk = color(0xffedcd),
  horn = color(0x46403a)
const drop = 0.097,
  nostril = 24,
  forelock = 25

// Both short white socks are seen from behind. The farther one ends
// a little higher up the cannon. The two forelegs disappear into shadow.
function stocking(x, y, z) {
  if (x > 0) return 0
  const edge = (z < 0 ? 0.337 : 0.309) + 0.018 * Math.sin(41 * z + 8 * x) + 0.012 * Math.cos(76 * x)
  return 1 - ease(y, edge - 0.042, edge + 0.01)
}

function hide(m) {
  const g = m.shapes[0]
  const { position: p, color: c, joints: j } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const w = Math.abs(z),
      d = Math.sign(z)
    const neck = ease(x, 0.46, 0.85) * ease(y, 1.52, 2.14)
    const rear = 1 - ease(x, -0.87, -0.52)
    const thigh = bell((x + 0.82 - 0.32 * (y - 1.16)) / 0.239) * bell((y - 1.158) / 0.384)
    const round = bell((y - 1.24) / 0.271) * bell((w - 0.217) / 0.167) * (1 - ease(x, -1.013, -0.676))
    const seam = bell(z / 0.075) * bell((y - 1.115) / 0.261) * rear
    const crease = bell((x + 0.439 + 0.44 * (y - 1.15)) / 0.095) * bell((y - 1.173) / 0.302)
    const hock = bell((y - 0.568) / 0.109) * rear
    const tendon = bell((w - 0.233) / 0.028) * bell((y - 0.475) / 0.19) * rear
    const shoulder = bell((x - 0.617 + 0.438 * (y - 1.292)) / 0.176) * bell((y - 1.321) / 0.334)
    // Confine the change in width to the lower thigh, below both seats.
    const low = 1 - ease(y, 1.112, 1.29)
    const free = 1 - ease(x, -1.054, -0.886)
    p.setXYZ(
      i,
      x + free * (0.036 * seam - 0.057 * round) - 0.024 * hock - 0.009 * tendon,
      y - drop * neck,
      z * (1 - 0.151 * neck) +
        d * low * ease(w, 0.097, 0.265) * (0.046 * thigh - 0.017 * crease + 0.019 * shoulder)
    )
    // A fine edge of light inside the nearer thigh, a broader golden
    // reflection on the far leg under the dock, and a dark outer flank.
    const band = bell((z - 0.104 + 0.145 * (y - 1.053)) / 0.039) * bell((y - 1.065) / 0.218) * rear
    const far = bell((z + 0.211) / 0.167) * bell((y - 0.97) / 0.244) * rear
    const gloss = bell((z + 0.033) / 0.307) * bell((y - 1.374) / 0.468) * rear
    const grain = Math.sin(57 * z + 10 * y + 5 * Math.sin(11 * x)) * Math.cos(43 * y + 12 * x)
    const points = (1 - ease(y, 0.34, 1.175)) * (x > 0 ? 0.84 : 0.31)
    const dim = 0.71 * ease(z, 0.067, 0.376) * rear + 0.41 * neck + 0.29 * shoulder + 0.51 * crease
    dye
      .copy(clay)
      .lerp(shadow, clamp(dim + points + 0.37 * seam))
      .lerp(honey, clamp(0.58 * gloss + 0.28 * thigh + 0.24 * hock + 0.32 * tendon))
      .lerp(milk, clamp(0.71 * far + 0.92 * band + 0.96 * stocking(x, y, z)))
      .multiplyScalar(1 + 0.095 * grain + 0.07 * (random(i, 9) - 0.5))
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  const n = g.attributes.normal
  // Broken strokes over the round of the haunch follow its slope.
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (
      (x < -1.056 && Math.abs(z) < 0.105) ||
      x > -0.819 ||
      y < 0.752 ||
      y > 1.612 ||
      n.getX(i) > -0.51 ||
      random(i, 4) > 0.56
    )
      continue
    const dy = 0.014 + 0.021 * random(i, 6),
      dz = -z * dy * 1.27
    const dx = -(dy * n.getY(i) + dz * n.getZ(i)) / n.getX(i)
    const hair = m.curl(
      [
        [x + dx + 0.006, y + dy, z + dz],
        [x - 0.001, y, z],
        [x - dx + 0.006, y - dy, z - dz],
      ],
      [0.0004, 0.0025, 0.0004],
      tone(i % 4 ? 0xde9959 : 0x8b472d, 0.81 + random(i, 1) * 0.26),
      4,
      4
    )
    bind(hair, j.getX(i), j.getY(i), j.getZ(i) / 255)
  }
}

function shoe(g) {
  const { position: p, color: c } = g.attributes
  const hoof = p.getY(0) < 0.03,
    dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const pale = stocking(x, y, z)
    if (hoof) {
      const glint = bell((Math.abs(z) - 0.273) / 0.044) * ease(y, 0.012, 0.059)
      dye
        .copy(horn)
        .lerp(milk, pale * (0.113 + 2.59 * y + 0.31 * glint + 0.079 * Math.sin(93 * z + 54 * x)))
        .multiplyScalar(0.648 + 0.352 * ease(y, 0.002, 0.033))
    } else dye.copy(shadow).lerp(milk, pale * (0.77 + 0.142 * Math.cos(53 * z + 17 * x)))
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
}

// The short russet brush curls over the inner thigh. Its lower edge ends
// well above the hock, leaving the bright length of the leg visible.
function brush(m) {
  bind(m.oval([-1.039, 1.306, 0], [0.071, 0.13, 0.092], 0xb97245, [], 18), 1)
  for (let i = -8; i <= 8; i++) {
    const v = i / 8,
      wave = 0.011 * Math.sin(4.5 * i)
    const lock = m.curl(
      [
        [-0.998, 1.529, v * 0.047],
        [-1.128, 1.497 + wave, v * 0.084],
        [-1.157 + wave, 1.394, -0.031 + v * 0.093],
        [-1.142, 1.281 + wave, -0.077 + v * 0.093],
        [-1.084 + wave, 1.17 + v * 0.044, -0.153 + v * 0.039],
      ],
      [0.023, 0.049, 0.051, 0.034, 0.002],
      tone(i % 5 ? 0xba693b : 0xdf9454, 1 + 0.095 * Math.sin(i * 1.89)),
      14,
      6
    )
    bind(lock, 10, 11, (_, y) => 1 - ease(y, 1.183, 1.459))
  }
}

function mane(m, beast) {
  const { position: p, joints: j } = m.shapes[0].attributes
  const weight = (k) => (j.getX(k) === 3 ? 255 - j.getZ(k) : j.getZ(k)) / 255
  for (let i = 0; i < 47; i++) {
    const t = i / 46,
      row = 12.8 + 4.19 * t,
      k = Math.floor(row) * 24
    const x = mix(p.getX(k), p.getX(k + 24), row % 1),
      y = mix(p.getY(k), p.getY(k + 24), row % 1)
    const w = (i % 6 ? -1 : 1) * (0.293 - 0.138 * t)
    const f = 0.022 * Math.sin(1.31 * i)
    const lock = m.curl(
      [
        [x + 0.023, y - 0.047, 0],
        [x - 0.015, y + 0.041 + f, 0.25 * w],
        [x - 0.067, y + 0.022, 0.67 * w],
        [x - 0.073 + f, y - 0.074, 0.96 * w],
        [x - 0.111 + f, y - 0.138, 1.13 * w],
        [x - 0.096, y - 0.236 + f, 1.24 * w],
      ],
      [0.013, 0.032, 0.03, 0.023, 0.014, 0.0006],
      tone(i % 6 ? 0x6b3222 : 0xa36036, 0.95 + 0.172 * Math.sin(i * 4.66)),
      14,
      5
    )
    bind(lock, 2, 3, mix(weight(k), weight(k + 24), row % 1))
  }
  const start = m.shapes.length
  for (let i = -7; i <= 7; i++) {
    const v = i / 7,
      f = 0.021 * Math.sin(i * 2.14)
    const lock = m.curl(
      [
        [-0.118, 0.091, 0.053 * v],
        [-0.034, 0.194 + f, 0.068 * v],
        [0.084, 0.183 + f, 0.079 * v],
        [0.171, 0.129, 0.062 * v - 0.051],
        [0.244 + f, 0.027 + f, 0.059 * v - 0.085],
      ],
      [0.012, 0.022, 0.026, 0.015, 0.0003],
      tone(i % 4 ? 0x672f21 : 0xab5830, 1 + 0.16 * v),
      12,
      5
    )
    bind(lock, 4, forelock, (x) => ease(x, 0.013, 0.199))
  }
  placeParts(m, start, [beast.reach, beast.eye, 0], [0, -0.086, 0])
}

// The head is hidden behind the rider. Keep the warm coat down to a
// soft grey-brown muzzle with a rolled lip and an amber eye.
function face(g, joint, beast) {
  const { position: p, color: c, joints: j } = g.attributes
  const dye = color(0),
    skull = joint === 4 && p.count > 1000
  g.translate(-beast.reach, -beast.eye, 0).rotateY(0.086)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    dye.fromBufferAttribute(c, i)
    if (joint === 6 || joint === 7) {
      const tip = ease(y, 0.089, 0.349)
      p.setXYZ(i, x + (z < 0 ? 0.092 : 0.159) * tip, y - 0.046 * tip, z * (1 - 0.132 * tip))
      dye.lerp(clay, 0.211).lerp(shadow, 0.88 * ease(tip, 0.61, 1))
    } else {
      const bridge = ease(x, 0.165, 0.581)
      const arch = bell((x - 0.325) / 0.106) * ease(y + 0.55 * x, 0.011, 0.106)
      const cheek = bell((x + 0.012) / 0.13) * bell((y + 0.143) / 0.117)
      const fold = bell((x - 0.54) / 0.091) * bell((y + 0.262) / 0.092) * ease(Math.abs(z), 0.026, 0.093)
      const lip = bell((y + 0.221 + 0.341 * x) / 0.032) * ease(x, 0.355, 0.495)
      const orbit = bell((x - 0.103) / 0.109) * bell(y / 0.076)
      p.setXYZ(
        i,
        x - 0.076 * bridge + 0.008 * lip,
        y - 0.142 * bridge + 0.017 * arch - 0.011 * orbit * (x - 0.106) * 7,
        z * (0.88 + 0.076 * cheek + 0.122 * fold + 0.044 * lip)
      )
      if (joint === 4) j.setXYZ(i, 4, nostril, Math.round(255 * clamp(1.74 * fold)))
      if (skull || joint === 5) {
        const nose = ease(x - 0.29 * y + 0.012 * Math.sin(z * 73 + x * 33), 0.454, 0.631)
        const dx = x - 0.543,
          dy = y + 0.27
        const hole = bell((0.65 * dx - 0.76 * dy) / 0.061) * bell((0.76 * dx + 0.65 * dy) / 0.036)
        dye
          .lerp(clay, 0.54)
          .lerp(honey, 0.37 * cheek + 0.56 * arch)
          .lerp(shadow, 0.51 * orbit)
          .lerp(horn, 0.74 * nose)
          .lerp(honey, 0.26 * lip)
          .multiplyScalar(1 - 0.85 * hole)
      } else if (joint === 8 || joint === 9) {
        if (dye.r > 0.34 && dye.r < 0.48) dye.lerp(honey, 0.24)
      }
    }
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  g.rotateY(-0.086).translate(beast.reach, beast.eye - drop, 0)
}

function lips(m, beast) {
  const skull = m.shapes.find(
    (g) => g.attributes.joints.getX(0) === 4 && g.attributes.position.count > 1000
  )
  const local = skull.clone().translate(-beast.reach, -beast.eye, 0).rotateY(0.086)
  const skin = surfaceSampler(local, -0.46, -0.29)
  const first = m.shapes.length
  for (const d of [-1, 1]) {
    const edge = [
      [0.331, -0.319],
      [0.391, -0.348],
      [0.465, -0.376],
      [0.532, -0.397],
      [0.583, -0.402],
      [0.616, -0.397],
    ]
    for (const offset of [0, 0.012]) {
      const part = m.curl(
        edge.map(([x, y]) => [x, y + offset, d * skin(x, y + offset, 0.043)]),
        offset ? [0.001, 0.006, 0.008, 0.009, 0.007, 0.001] : [0.002, 0.006, 0.006, 0.005, 0.004, 0.001],
        offset ? 0x915d40 : 0x32221d,
        17,
        5
      )
      bind(part, 4)
    }
  }
  placeParts(m, first, [beast.reach, beast.eye, 0], [0, -0.086, 0])
}

export function ochre(m, beast) {
  m.shapes = m.shapes.filter((g) => {
    const j = g.attributes.joints,
      joint = j.getX(0)
    return joint !== 10 && !(joint === 2 && j.getY(0) === 4)
  })
  lips(m, beast)
  for (const g of m.shapes) {
    const joint = g.attributes.joints.getX(0)
    if (joint >= 4 && joint <= 9) face(g, joint, beast)
    if (joint >= 12) shoe(g)
  }
  hide(m)
  brush(m)
  beast.eye -= drop
  mane(m, beast)
  beast.voice = ['huff', 9.4, 0.128, 28.6, 0.975]
  beast.voiceCue = [28.6, 8.43]
  beast.voicePoint = [beast.reach + 0.466, beast.eye - 0.402, 0.04]
  beast.voiceJoint = 4
}

const turn = new Matrix4(),
  inverse = new Matrix4()
export function react(a, t) {
  const { b, id, phase, beast } = a
  const {
    eye,
    reach,
    voice,
    voicePoint,
    voiceCue: [period, cue],
  } = beast
  const u = t % period
  const s = (u - cue) * voice[4] * cueSpeed(id, Math.floor(t / period))
  // The white horse on the inside calls at 6.32. The near ear turns
  // first, then the poll. Let the jaw relax on the second gust.
  const listen = pulse(u, 6.43, 6.68, 7.86, 8.72)
  const look = pulse(u, 6.76, 7.32, 8.21, 9.81)
  const draw = pulse(s, -0.54, -0.236, -0.041, 0.258)
  const blow =
    0.48 * pulse(s, 0.115, 0.337, 0.415, 0.62) +
    pulse(s, 0.798, 1.062, 1.161, 1.47) +
    0.24 * pulse(s, 1.29, 1.44, 1.526, 1.63)
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const step = (a.rideTime ?? t) * a.pace + phase
  const beat = Math.sin(2 * step - 0.594) * (a.gaitWeight ?? 1)
  pivot(
    turn,
    b[4],
    [reach - 0.116, eye - 0.038, 0],
    0.047 * look,
    0.206 * look,
    0.043 * draw - 0.091 * blow - 0.038 * look
  )
  turn.multiply(inverse.copy(b[4]).invert())
  for (const k of [4, 8, 9]) b[k].premultiply(turn)
  const [x, y, z] = voicePoint
  const flare = 0.028 * breath + 0.072 * draw + 0.139 * blow
  b[nostril]
    .makeScale(1 + flare, 1 + 1.47 * flare, 1 + 0.72 * flare)
    .setPosition(-x * flare, -y * 1.47 * flare, -z * 0.72 * flare)
    .premultiply(b[4])
  pivot(b[5], b[4], [reach + 0.086, eye - 0.172, 0], 0, 0, -0.007 * breath - 0.027 * blow)
  pivot(
    b[forelock],
    b[4],
    [reach, eye + 0.17, 0],
    0.053 * beat,
    0.093 * look,
    0.089 * beat + 0.088 * blow
  )
  for (const d of [-1, 1]) {
    const flick = pulse((t + phase) % (4.71 + d * 0.73), 1.32, 1.481, 1.562, 1.817)
    const tilt = drift(t, id, 17 + d, 2.11)
    const hear = d < 0 ? listen : 0.29 * look
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.102, eye + 0.116, d * 0.125],
      d * (0.21 * flick + 0.26 * hear),
      -d * (0.46 * hear + 0.25 * tilt),
      0.251 * flick + 0.141 * tilt + 0.213 * hear - 0.123 * draw
    )
  }
  pivot(b[10], b[1], [-1.009, 1.513, 0], 0.027 * beat, 0.082 * listen, 0.033 * blow)
  pivot(b[11], b[10], [-1.161, 1.34, -0.067], 0.117 * beat, 0.109 * look, 0.059 * beat + 0.126 * blow)
}
