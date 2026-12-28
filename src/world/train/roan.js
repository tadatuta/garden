import { cueSpeed } from '../events.js'
import { MathUtils, Matrix4 } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, mix } from '../../paint.js'
import { bind, drift, pivot, pulse, random } from '../rig.js'
import { placeParts, tone } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const wine = color(0x803a30),
  copper = color(0xbc7049),
  seal = color(0x362628),
  cream = color(0xf5e5c9),
  silver = color(0xdcc7b8),
  rose = color(0xcc907b)
const nostril = 24,
  fringe = 25
const rise = 0.048,
  forward = 0.077

// The dark points come up in an inverted V over the knees. Only the
// outside fore has white hair, ending in a jagged line above the fetlock.
function sock(x, y, z) {
  if (x < 0 || z < 0) return 0
  const edge = 0.327 + 0.037 * Math.sin(29 * x + 21 * z) + 0.015 * Math.cos(77 * z)
  return 1 - ease(y, edge - 0.04, edge)
}

function barrel(m) {
  const g = m.shapes[0]
  const { position: p, color: c, joints: j } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const side = ease(Math.abs(z), 0.08, 0.301)
    const blade = bell((x - 0.603 + 0.39 * (y - 1.28)) / 0.142) * bell((y - 1.31) / 0.373)
    const haunch = bell((x + 0.805 - 0.27 * (y - 1.24)) / 0.226) * bell((y - 1.22) / 0.338)
    const crease = bell((x + 0.477 + 0.36 * (y - 1.24)) / 0.117) * bell((y - 1.26) / 0.24)
    const neck = ease(x, 0.432, 0.89) * ease(y, 1.37, 2.093)
    const crest = bell((x - 0.744) / 0.181) * ease(y, 1.72, 2.011)
    const throat = ease(x, 1.035, 1.226) * bell((y - 1.921) / 0.21)
    const breast = bell((x - 0.978) / 0.113) * bell((y - 1.312) / 0.213)
    const tuck = bell((x + 0.234) / 0.282) * bell((y - 0.95) / 0.208)
    // Keep the entire upper surface behind the withers for the two seats.
    const free = Math.max(ease(x, 0.392, 0.592), 1 - ease(y, 1.162, 1.451))
    p.setXYZ(
      i,
      x + free * (forward * neck + 0.055 * breast - 0.063 * throat - 0.039 * crest),
      y + free * (rise * neck + 0.063 * crest + 0.048 * tuck),
      z +
        free *
          (Math.sign(z) * side * (0.034 * haunch + 0.021 * blade - 0.026 * crease) - 0.142 * z * neck)
    )
    const hair = Math.sin(49 * x + 17 * z + 4 * Math.cos(12 * y)) * Math.cos(61 * y - 12 * x)
    const knee = 1 - ease(y - 0.085 * Math.cos(21 * z + 5 * x), 0.486, 0.962)
    const frost =
      side *
      ease(y, 0.834, 1.228) *
      (1 - 0.87 * neck) *
      (0.153 + 0.25 * haunch + 0.136 * blade + 0.102 * hair)
    dye
      .copy(wine)
      .lerp(copper, 0.39 * blade + 0.31 * haunch + 0.52 * tuck + 0.21 * crest)
      .lerp(silver, frost)
      .lerp(seal, clamp(0.87 * knee + 0.42 * crease + 0.42 * throat))
      .lerp(cream, 0.94 * sock(x, y, z))
      .multiplyScalar(0.984 + 0.073 * hair + 0.068 * side)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  // A scattering of pale guard hairs following the nap down the flanks.
  // Sink both ends into the hide and inherit the skin at the root.
  const n = g.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (y < 0.946 || y > 1.652 || Math.abs(n.getZ(i)) < 0.756 || random(i, 87) > 0.485) continue
    const dx = 0.014 + 0.016 * random(i, 2),
      dy = dx * (0.37 + 0.51 * random(i, 3) + 0.58 * Math.abs(x))
    const dz = -(dx * n.getX(i) + dy * n.getY(i)) / n.getZ(i)
    const dot = m.curl(
      [
        [x + dx * 0.51, y + dy * 0.51, z + dz * 0.51 - Math.sign(z) * 0.004],
        [x, y, z + Math.sign(z) * 0.002],
        [x - dx, y - dy, z - dz - Math.sign(z) * 0.006],
      ],
      [0.001, 0.0037, 0.0004],
      tone(i % 4 ? 0xead4bf : 0x673729, 0.76 + 0.22 * random(i, 4)),
      4,
      4
    )
    bind(dot, j.getX(i), j.getY(i), j.getZ(i) / 255)
  }
}

// A short wind-combed mane with a copper edge. Roots follow the true
// curve of the neck, including the change of dominant joint at the poll.
function mane(m, beast) {
  const { position: p, joints: j } = m.shapes[0].attributes
  const weight = (k) => (j.getX(k) === 3 ? 255 - j.getZ(k) : j.getZ(k)) / 255
  for (let i = 0; i < 57; i++) {
    const t = i / 56,
      row = 12.52 + 4.46 * t,
      k = Math.floor(row) * 24
    const x = mix(p.getX(k), p.getX(k + 24), row % 1),
      y = mix(p.getY(k), p.getY(k + 24), row % 1)
    const d = i % 4 === 1 ? -1 : 1
    const fall = (d > 0 ? 0.126 : 0.069) + 0.027 * Math.sin(i * 2.311)
    const w = d * (0.154 - 0.052 * t + 0.014 * Math.sin(i * 3.531))
    const lock = m.curl(
      [
        [x + 0.021, y - 0.054, 0],
        [x - 0.026, y + 0.025, w * 0.14],
        [x - 0.072, y + 0.042 + 0.02 * Math.sin(i * 0.822), w * 0.57],
        [x - 0.073 - fall * 0.37, y + 0.023, w * 0.87],
        [x - 0.062 - fall * 0.71, y - fall * 0.57, w * 1.08],
      ],
      [0.011, 0.022, 0.019, 0.012, 0.0004],
      tone(i % 7 ? 0x342226 : 0x91543c, 0.91 + 0.19 * Math.sin(i * 3.26)),
      11,
      5
    )
    bind(lock, 2, 3, mix(weight(k), weight(k + 24), row % 1))
  }
  const start = m.shapes.length
  for (let i = -7; i <= 7; i++) {
    const v = i / 7,
      s = 0.016 * Math.cos(i * 1.76)
    const lock = m.curl(
      [
        [-0.126, 0.112, v * 0.038],
        [-0.033, 0.199 + s, v * 0.062],
        [0.081, 0.203 + s, v * 0.074 + 0.012],
        [0.171, 0.145 + s, v * 0.058 + 0.062],
        [0.194 + s, 0.063 + 0.037 * v, v * 0.042 + 0.117],
      ],
      [0.009, 0.022, 0.019, 0.013, 0.0005],
      tone(i % 5 ? 0x3b2220 : 0x81523f, 1 + 0.14 * v),
      12,
      5
    )
    bind(lock, 4, fringe, (x) => ease(x, 0.011, 0.185))
  }
  placeParts(m, start, [beast.reach, beast.eye, 0], [0, -0.086, 0])
}

const freckles = [
  [0.449, -0.279, 0.014],
  [0.478, -0.313, 0.018],
  [0.521, -0.348, 0.013],
  [0.491, -0.363, 0.009],
  [0.568, -0.347, 0.017],
  [0.584, -0.316, 0.009],
  [0.598, -0.372, 0.01],
  [0.439, -0.337, 0.011],
  [0.616, -0.335, 0.012],
]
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
      const tip = ease(y, 0.086, 0.349)
      p.setXYZ(i, x + (z > 0 ? 0.096 : 0.143) * tip, y - 0.012 * tip, z * (1 - 0.178 * tip))
      dye.lerp(wine, 0.37).lerp(seal, ease(tip, 0.58, 1))
    } else {
      const bridge = ease(x, 0.172, 0.57)
      const cheek = bell((x - 0.032) / 0.143) * bell((y + 0.151) / 0.105)
      const pad = bell((x - 0.545) / 0.112) * bell((y + 0.274) / 0.098)
      const arch = bell((x - 0.342) / 0.113) * ease(y + 0.56 * x, 0.022, 0.117)
      p.setXYZ(
        i,
        x - 0.077 * bridge,
        y - 0.132 * bridge + 0.021 * arch,
        z * (0.925 - 0.048 * bridge + 0.103 * cheek + 0.106 * pad)
      )
      if (joint === 4)
        j.setXYZ(i, 4, nostril, Math.round(255 * clamp(1.49 * pad * ease(Math.abs(z), 0.039, 0.088))))
      if (skull || joint === 5) {
        const muzzle = ease(x - 0.38 * y + 0.014 * Math.cos(31 * z + 43 * x), 0.499, 0.668)
        const dx = x - 0.543,
          dy = y + 0.27
        const opening = bell((0.65 * dx - 0.76 * dy) / 0.062) * bell((0.76 * dx + 0.65 * dy) / 0.038)
        let spots = 0
        if (skull && x > 0.38 && y < -0.21) {
          for (const [a, b, r] of freckles) {
            const offset = z > 0 ? 0 : 0.011 * Math.sin(51 * a)
            spots = Math.max(spots, bell((x - a + offset) / r) * bell((y - b - offset) / r))
          }
        }
        dye
          .lerp(wine, 0.67 * (1 - bridge))
          .lerp(copper, 0.31 * cheek)
          .lerp(rose, 0.87 * muzzle)
          .lerp(seal, clamp(1.37 * opening + 1.6 * spots) * ease(Math.abs(z), 0.016, 0.066))
      }
    }
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  g.rotateY(-0.086).translate(beast.reach + forward, beast.eye + rise, 0)
}

export function roan(m, beast) {
  const dye = color(0)
  m.shapes = m.shapes.filter((g) => {
    const { position: p, color: c, joints: j } = g.attributes
    const joint = j.getX(0)
    if (joint === 2 && j.getY(0) === 4) return false
    if (joint >= 4 && joint <= 9) face(g, joint, beast)
    if (joint === 10 || joint >= 12) {
      const hoof = p.getY(0) < 0.03
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i)
        dye.fromBufferAttribute(c, i)
        if (joint === 10) {
          const sweep = 1 - ease(y, 0.526, 1.465)
          p.setXYZ(i, x + 0.134 * sweep, y - 0.057 * sweep, z - 0.26 * sweep)
          dye.lerp(seal, 0.59).lerp(copper, sweep * (0.146 + 0.126 * Math.sin(95 * z + 9 * y)))
        } else if (hoof)
          dye.lerp(silver, sock(x, y, z) * (0.246 + 2.63 * y + 0.095 * Math.sin(165 * x + 59 * z)))
        else dye.lerp(seal, 0.83).lerp(cream, 0.92 * sock(x, y, z))
        c.setXYZ(i, dye.r, dye.g, dye.b)
      }
      if (joint === 10) g.computeVertexNormals()
    }
    return true
  })
  barrel(m)
  beast.reach += forward
  beast.eye += rise
  mane(m, beast)
  beast.voice = ['huff', 11.3, 0.174, 17.9, 0.927, 'whinny']
  beast.voiceCue = [beast.voice[3], 5.13]
  beast.voicePoint = [beast.reach + 0.464, beast.eye - 0.401, 0.04]
  beast.voiceJoint = 4
}

const nod = new Matrix4(),
  inverse = new Matrix4()
export function react(a, t) {
  const { b, beast, id, phase } = a
  const {
    reach,
    eye,
    voice,
    voicePoint,
    voiceCue: [period, cue],
  } = beast
  const cycle = Math.floor(t / period)
  const s = ((t % period) - cue) * voice[4] * cueSpeed(id, cycle)
  const whinny = cycle % 3 === 1
  const f = s * 20,
    k = Math.floor(f),
    env = cuts.whinny[2]
  const call = whinny ? mix(env[k] ?? 0, env[k + 1] ?? 0, f - k) : 0
  const puff = whinny ? 0 : pulse(s, 0, 0.231, 0.712, 1.483)
  const draw = pulse(s, -0.64, -0.182, -0.042, 0.237)
  const step = (a.rideTime ?? t) * a.pace + phase,
    gait = a.gaitWeight ?? 1
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  // The diagonal pair lands on each half turn. The hind foot loads
  // 38 ms later in hoofbeats(). Flex the pastern above each fixed sole.
  for (const { i, hind, d } of beast.feet) {
    const angle = (step + (hind === d > 0 ? Math.PI : 0)) % (2 * Math.PI)
    const contact = pulse(angle / a.pace - (hind ? 0.038 : 0), 0, 0.077, 0.104, 0.293) * gait
    b[i + 1].elements[13] -= 0.026 * contact
    b[i + 1].elements[12] -= 0.017 * contact
  }
  const beat = gait * Math.sin(2 * step - 0.806)
  const listen = pulse(s, -0.933, -0.391, 0.688, 1.906)
  const raise = whinny ? pulse(s, -0.326, 0.29, 0.953, 2.23) : 0
  pivot(
    nod,
    b[4],
    [reach - 0.128, eye - 0.031, 0],
    0.038 * puff,
    0.083 * listen,
    0.051 * draw - 0.116 * puff + 0.131 * raise + 0.018 * beat
  )
  nod.multiply(inverse.copy(b[4]).invert())
  for (const j of [4, 8, 9]) b[j].premultiply(nod)
  const [x, y, z] = voicePoint
  const flare = 0.026 * breath + 0.057 * draw + 0.101 * call + 0.131 * puff
  b[nostril]
    .makeScale(1 + flare, 1 + 1.48 * flare, 1 + flare)
    .setPosition(-x * flare, -y * 1.48 * flare, -z * flare)
    .premultiply(b[4])
  pivot(b[5], b[4], [reach + 0.088, eye - 0.17, 0], 0, 0, -0.132 * call - 0.022 * puff - 0.008 * breath)
  pivot(b[fringe], b[4], [reach, eye + 0.18, 0], 0.054 * beat, 0.08 * listen, 0.123 * beat + 0.096 * puff)
  for (const d of [-1, 1]) {
    const flick = pulse((t + phase) % (4.982 + 0.742 * d), 1.153, 1.31, 1.429, 1.762)
    const tilt = drift(t, id, 34 + d, 2.174)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.096, eye + 0.104, 0.127 * d],
      d * (0.362 * flick - 0.119 * listen),
      d * (0.284 * tilt - 0.491 * flick),
      0.171 * tilt + 0.316 * flick - 0.199 * listen
    )
  }
}
