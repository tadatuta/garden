import { cueSpeed } from '../events.js'
import { MathUtils, Matrix4 } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, mix, TAU } from '../../paint.js'
import { bind, drift, pivot, pulse, random } from '../rig.js'
import { placeParts, tone } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const russet = color(0xa34d2e),
  copper = color(0xd48548),
  flour = color(0xffedc8),
  umber = color(0x582f24),
  soot = color(0x33201d),
  amber = color(0xe99b39)
const forward = 0.077,
  rise = 0.042,
  nose = 24,
  mane = 25,
  fringe = 30

// A long, low crest, a strong front of the breast and a pronounced
// narrowing behind the last rib. Keep the seat and the soles fixed.
function coat(g) {
  const { position: p, color: c } = g.attributes
  const tint = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const neck = ease(x, 0.427, 0.918) * ease(y, 1.39, 2.162)
    const cord = bell((x - 0.938 - 0.64 * (y - 1.825)) / 0.082) * neck
    const chest = bell((x - 1.062) / 0.206) * bell((y - 1.304) / 0.238)
    const blade = bell((x - 0.629 + 0.496 * (y - 1.24)) / 0.152) * bell((y - 1.237) / 0.346)
    const thigh = bell((x + 0.813 - 0.274 * (y - 1.207)) / 0.192) * bell((y - 1.174) / 0.36)
    const fold = bell((x + 0.476 + 0.33 * (y - 1.21)) / 0.101) * bell((y - 1.203) / 0.233)
    const belly = bell((x + 0.11) / 0.354) * bell((y - 0.91) / 0.167)
    const free = Math.max(ease(Math.abs(x + 0.098), 0.48, 0.67), 1 - ease(y, 1.06, 1.31))
    const side = ease(Math.abs(z), 0.036, 0.266) * ease(y, 0.69, 0.98)
    p.setXYZ(
      i,
      x + forward * neck + 0.054 * chest,
      y + rise * neck + free * (0.048 * belly - 0.037 * chest),
      z * (1 - 0.121 * neck) +
        Math.sign(z) * side * free * (0.032 * thigh + 0.026 * blade + 0.029 * cord - 0.021 * fold)
    )
    const grain = Math.sin(27 * x + 16 * z + 3 * Math.sin(7 * y)) * Math.cos(37 * y - 11 * x)
    const points = 1 - ease(y + 0.037 * grain, 0.215, 0.854)
    tint
      .fromBufferAttribute(c, i)
      .lerp(russet, 0.76)
      .lerp(copper, 0.48 * side * (blade + thigh + cord) + 0.34 * chest)
      .lerp(umber, 0.83 * points + 0.32 * fold)
      .lerp(flour, 0.26 * belly)
      .multiplyScalar(1 + 0.063 * grain)
    c.setXYZ(i, tint.r, tint.g, tint.b)
  }
  g.computeVertexNormals()
}

// Tint the iris inside its dark limbus. The lower half catches a thin
// crescent of honey while the horizontal pupil and catchlight stay intact.
function face(g, joint, beast) {
  const { position: p, color: c, joints: j } = g.attributes
  const tint = color(0)
  const skull = joint === 4 && p.count > 1000
  const iris =
    (joint === 8 || joint === 9) &&
    Math.abs(c.getX(0) - 0x69 / 255) < 0.001 &&
    Math.abs(c.getY(0) - 0x44 / 255) < 0.001
  g.translate(-beast.reach, -beast.eye, 0).rotateY(0.086)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      d = Math.sign(z)
    tint.fromBufferAttribute(c, i)
    if (joint === 6 || joint === 7) {
      const tip = clamp((y - 0.081 + 0.24 * (Math.abs(z) - 0.132)) / 0.29)
      p.setXYZ(i, x + (0.114 + 0.047 * d) * tip, y + 0.018 * tip, z - 0.046 * d * tip)
      tint.lerp(russet, 0.21).lerp(soot, 0.91 * ease(tip, 0.64, 0.98))
    } else {
      const bridge = ease(x, 0.166, 0.593)
      const ridge = bell((x - 0.347) / 0.108) * ease(y + 0.6 * x, 0.013, 0.116)
      const cheek = bell((x - 0.012) / 0.127) * bell((y + 0.156) / 0.09)
      const dx = x - 0.543,
        dy = y + 0.27
      const pad = bell(dx / 0.106) * bell(dy / 0.097)
      const flare = pad * ease(Math.abs(z), 0.041, 0.098)
      p.setXYZ(
        i,
        x - 0.067 * bridge,
        y - 0.132 * bridge + 0.022 * ridge,
        z * (0.94 + 0.116 * cheek + 0.168 * pad - 0.078 * ridge)
      )
      if (joint === 4) j.setXYZ(i, 4, nose, Math.round(255 * clamp(1.57 * flare)))
      if (skull || joint === 5) {
        const grain = Math.cos(92 * x + 64 * z) * Math.sin(85 * y - 33 * z)
        const meal = ease(x - 0.217 * y + 0.017 * grain + 0.028 * Math.cos(39 * z), 0.406, 0.568)
        const lip = ease(-y - 0.19 * x, 0.259, 0.354) * bridge
        const cavity =
          bell((0.65 * dx - 0.76 * dy) / 0.061) *
          bell((0.76 * dx + 0.65 * dy) / 0.037) *
          ease(Math.abs(z), 0.034, 0.097)
        const orbit = bell((x - 0.111) / 0.108) * bell(y / 0.067)
        tint
          .lerp(russet, 0.69)
          .lerp(copper, 0.48 * cheek + 0.29 * ridge)
          .lerp(umber, 0.58 * orbit)
          .lerp(flour, 0.963 * meal)
          .lerp(soot, clamp(1.53 * cavity + 0.58 * lip))
          .multiplyScalar(1 + 0.064 * grain)
      } else if (iris) {
        const rim = ease(Math.hypot(x - 0.121, y - 0.001), 0.023, 0.033)
        tint.copy(amber).lerp(umber, 0.43 * rim + 0.52 * ease(y, -0.014, 0.019))
      } else if (joint === 4 && x > 0.441 && tint.r > 0.26) tint.lerp(flour, 0.44)
    }
    c.setXYZ(i, tint.r, tint.g, tint.b)
  }
  g.computeVertexNormals()
  g.rotateY(-0.086).translate(beast.reach + forward, beast.eye + rise, 0)
}

// Follow the weight of each root on the neck. The free ends trail in
// five overlapping waves, longest at the poll and short at the withers.
function stream(m, beast) {
  const { position: p, joints: j } = m.shapes[0].attributes
  const third = (k) => (j.getX(k) === 3 ? 255 - j.getZ(k) : j.getZ(k)) / 255
  beast.locks = []
  for (let i = 0; i < 55; i++) {
    const u = i / 54,
      row = 12.82 + 4.14 * u,
      k = Math.floor(row) * 24
    const x = mix(p.getX(k), p.getX(k + 24), row % 1)
    const y = mix(p.getY(k), p.getY(k + 24), row % 1)
    const w = mix(third(k), third(k + 24), row % 1)
    const wave = Math.sin(23 * u + 0.63),
      f = Math.sin(3.27 * i)
    const length = 0.174 + 0.327 * u + 0.051 * wave + 0.026 * f
    const width = (i % 4 ? 1 : -1) * (0.192 + 0.046 * wave + 0.043 * f)
    const lift = 0.077 * wave + 0.03 * f
    const lock = m.curl(
      [
        [x + 0.034, y - 0.041, 0],
        [x - 0.016, y + 0.052, 0.22 * width],
        [x - 0.32 * length, y + 0.081 + lift * 0.59, 0.61 * width],
        [x - 0.58 * length, y + lift, 0.99 * width],
        [x - 0.82 * length, y - 0.019 + lift, 1.14 * width],
        [x - length, y + 0.067 + lift, 1.24 * width],
      ],
      [0.016, 0.036, 0.038, 0.031, 0.016, 0.0006],
      tone(i % 6 ? 0x592b20 : 0xb36938, 1 + 0.3 * f),
      17,
      6
    )
    if (i % 11 === 5) beast.locks.push({ root: [x, y, 0], w })
    bind(lock, 2, 3, w)
    const { position: v, joints: b } = lock.attributes
    for (let n = 0; n < v.count; n++) {
      const loose = ease((x - v.getX(n)) / length, 0.012, 0.92)
      if (loose > 0) b.setXYZ(n, w < 0.5 ? 2 : 3, mane + Math.floor(i / 11), Math.round(255 * loose))
    }
  }
  const start = m.shapes.length
  for (let i = -7; i <= 7; i++) {
    const s = i / 7,
      f = 0.021 * Math.cos(i * 2.91)
    const lock = m.curl(
      [
        [-0.136, 0.105, 0.041 * s],
        [-0.069, 0.211 + f, 0.058 * s],
        [0.051, 0.232 + f, 0.077 * s],
        [0.152, 0.166 + f, 0.084 * s - 0.041],
        [0.209 + f, 0.084, 0.063 * s - 0.099],
        [0.189 + f, 0.047 + 0.024 * s, 0.047 * s - 0.154],
      ],
      [0.016, 0.027, 0.024, 0.017, 0.009, 0.0004],
      tone(i % 5 ? 0x54271d : 0x9c542d, 1 + 6 * f),
      15,
      5
    )
    bind(lock, 4, fringe, (x) => ease(x, 0.009, 0.185))
  }
  placeParts(m, start, [beast.reach, beast.eye, 0], [0, -0.086, 0])
}

export function meal(m, beast) {
  coat(m.shapes[0])
  const tint = color(0)
  m.shapes = m.shapes.filter((g) => {
    const { position: p, color: c, joints: j } = g.attributes
    const joint = j.getX(0)
    if (joint === 2 && j.getY(0) === 4) return false
    if (joint >= 4 && joint <= 9) face(g, joint, beast)
    if (joint === 10) {
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i)
        const breeze = 1 - ease(y, 0.41, 1.43)
        p.setXYZ(i, x - 0.226 * breeze, y + 0.136 * breeze, z + 0.082 * breeze)
        tint.fromBufferAttribute(c, i).lerp(copper, breeze * (0.23 + 0.14 * Math.sin(z * 83 - 11 * y)))
        c.setXYZ(i, tint.r, tint.g, tint.b)
      }
      g.computeVertexNormals()
    }
    return true
  })
  beast.reach += forward
  beast.eye += rise
  stream(m, beast)
  beast.voice = ['huff', 11.3, 0.172, 17.3, 1.076, 'whinny']
  beast.voiceCue = [beast.voice[3], 4.47]
  beast.voicePoint = [beast.reach + 0.477, beast.eye - 0.397, 0.041]
  beast.voiceJoint = 4
}

const neck = new Matrix4(),
  turn = new Matrix4(),
  inverse = new Matrix4()
export function react(a, t) {
  const { b, beast, id, phase } = a
  const {
    reach,
    eye,
    voice,
    voiceCue: [period, cue],
  } = beast
  const cycle = Math.floor(t / period)
  const s = ((t % period) - cue) * voice[4] * cueSpeed(id, cycle)
  const neigh = cycle % 3 === 1
  const f = 20 * s,
    k = Math.floor(f),
    env = cuts.whinny[2]
  const note = neigh ? mix(env[k] ?? 0, env[k + 1] ?? 0, f - k) : 0
  const blow = neigh ? 0 : 0.56 * pulse(s, 0.134, 0.34, 0.408, 0.609) + pulse(s, 0.898, 1.082, 1.17, 1.52)
  const lift = neigh ? pulse(s, -0.344, 0.348, 0.8, 2.289) : 0
  const listen = pulse(s, -0.78, -0.163, 0.389, 1.894)
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const step = (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const gait = a.gaitWeight ?? 1
  const nod = gait * Math.sin(2 * step - 0.27)
  // A high, quick left foreleg and a lower answering stride on the right.
  // Preserve the terrain probes and every planted phase of the trot.
  for (const { i, hind, d } of beast.feet) {
    if (hind) continue
    const u = (step / TAU + (d < 0 ? 0.5 : 0) + 8) % 1
    const high = pulse(u, 0.53, 0.734, 0.77, 1) * gait * (d < 0 ? 0.078 : 0.039)
    b[i + 1].elements[12] += 0.54 * high
    b[i + 1].elements[13] += 0.64 * high
    b[i + 2].elements[13] += high
  }
  pivot(
    turn,
    b[4],
    [reach - 0.139, eye - 0.068, 0],
    0.042 * nod,
    0.104 * listen,
    0.056 * nod + 0.181 * lift - 0.12 * blow
  )
  turn.multiply(inverse.copy(b[4]).invert())
  for (const j of [4, 8, 9]) b[j].premultiply(turn)
  pivot(b[5], b[4], [reach + 0.096, eye - 0.173, 0], 0, 0, -0.159 * note - 0.031 * blow - 0.008 * breath)
  const [x, y, z] = beast.voicePoint
  const flare = 0.029 * breath + 0.092 * note + 0.137 * blow + 0.043 * listen
  b[nose]
    .makeScale(1 + flare, 1 + 1.44 * flare, 1 + flare)
    .setPosition(-x * flare, -y * 1.44 * flare, -z * flare)
    .premultiply(b[4])
  for (const d of [-1, 1]) {
    const flick = pulse((t + phase) % (4.38 + 0.47 * d), 1.21, 1.35, 1.51, 1.806)
    const ear = drift(t, id, 29 + d, 1.913)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.095, eye + 0.104, 0.127 * d],
      d * (0.33 * flick + 0.112 * ear - 0.142 * listen),
      d * (0.358 * ear - 0.507 * flick),
      0.283 * flick - 0.093 * listen + 0.069 * nod
    )
  }
  pivot(b[fringe], b[4], [reach, eye + 0.195, 0], 0.078 * nod, 0.126 * nod, 0.128 * lift - 0.182 * nod)
  for (let i = 0; i < beast.locks.length; i++) {
    const { root, w } = beast.locks[i]
    for (let j = 0; j < 16; j++) neck.elements[j] = mix(b[2].elements[j], b[3].elements[j], w)
    const gust =
      0.167 * gait * Math.sin(step * 2 + i * 0.79) + 0.081 * Math.sin(3.67 * t + phase + 0.62 * i)
    pivot(b[mane + i], neck, root, 0.43 * gust, 0.74 * gust, gust - 0.086 * lift)
  }
}
