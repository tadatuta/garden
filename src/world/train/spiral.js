import { cueSpeed } from '../events.js'
import { MathUtils, Matrix4 } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, mix, TAU } from '../../paint.js'
import { bind, drift, pivot, pulse, random } from '../rig.js'
import { placeParts, rings } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const rose = color(0xd39994),
  pearl = color(0xffecd8),
  grey = color(0x92888a),
  plum = color(0x694f50)
const shift = 0.054,
  rise = 0.057
const forelock = 24,
  nostril = 25

// A flush of madder above grey stockings and a broken white wash on
// the croup. Leave the back and the rider's seat at their original height.
function roan(g) {
  const { position: p, color: c } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const side = ease(Math.abs(z), 0.068, 0.281)
    const neck = ease(x, 0.49, 0.904) * ease(y, 1.34, 2.15)
    const nape = bell((x - 0.775) / 0.199) * ease(y, 1.74, 2.053)
    const throat = ease(x, 1.015, 1.224) * bell((y - 1.829) / 0.242)
    const haunch = bell((x + 0.768 - 0.29 * (y - 1.24)) / 0.215) * bell((y - 1.18) / 0.389)
    const tuck = bell((x + 0.304) / 0.26) * bell((y - 0.907) / 0.173)
    const elbow = bell((x - 0.469 + 0.22 * (y - 1.104)) / 0.087) * bell((y - 1.118) / 0.221)
    const blade = bell((x - 0.645 + 0.398 * (y - 1.303)) / 0.144) * bell((y - 1.27) / 0.32)
    const free = Math.max(ease(Math.abs(x + 0.11), 0.452, 0.624), 1 - ease(y, 1.06, 1.33))
    p.setXYZ(
      i,
      x + shift * neck - 0.095 * throat - 0.033 * nape,
      y + rise * neck + 0.072 * nape + 0.073 * tuck * free,
      z * (1 - 0.217 * neck) +
        Math.sign(z) * side * free * (0.026 * haunch + 0.019 * blade - 0.021 * elbow - 0.024 * tuck)
    )
    const fleck = Math.sin(32 * x - 6 * z + 1.72 * Math.sin(11 * y)) * Math.cos(41 * y + 18 * x - 13 * z)
    const cloud = ease(y + 0.062 * fleck, 1.241, 1.76) * bell((x + 0.697) / 0.458)
    const dapples = ease(fleck, 0.19, 0.889) * (haunch + 0.72 * blade)
    dye
      .fromBufferAttribute(c, i)
      .lerp(rose, 0.836)
      .lerp(grey, 0.82 * (1 - ease(y, 0.218, 0.924)) + 0.39 * throat + 0.286 * elbow)
      .lerp(pearl, 0.536 * cloud + 0.238 * dapples + 0.314 * tuck + 0.192 * nape)
      .multiplyScalar(0.968 + 0.042 * fleck + side * (0.09 * blade + 0.068 * haunch))
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
}

// Turn the centreline as well as the flutes. The raised milk-white edge
// catches the light just before a narrow blue-grey incision on each turn.
function horn(m) {
  const n = m.world.cpu ? 12 : 18,
    steps = m.world.cpu ? 108 : 162
  const silver = color(0xfaf9e8),
    shadow = color(0x697784)
  const turn = (t) => TAU * t * (5.68 + 2.58 * t)
  const g = rings(
    m,
    steps + 1,
    n,
    (j, a) => {
      const t = j / steps,
        u = 1 - t,
        theta = turn(t)
      const phase = a - theta
      const radius = 0.0006 + 0.057 * u ** 0.779
      const cut = (0.5 + 0.5 * Math.cos(phase)) ** 5
      const r = radius * (1 - 0.28 * cut + 0.125 * Math.sin(phase) + 0.178 * bell((t - 0.062) / 0.019))
      const v = r * Math.sin(a) + 0.013 * u * Math.sin(theta)
      return [
        0.089 + 0.896 * t + 0.736 * v,
        0.081 + 0.977 * t - 0.677 * v,
        r * Math.cos(a) + 0.013 * u * Math.cos(theta),
      ]
    },
    (x, y, z, i) => {
      const t = Math.floor(i / n) / steps
      const phase = (TAU * (i % n)) / n - turn(t)
      return silver
        .clone()
        .lerp(shadow, 0.791 * (0.5 + 0.5 * Math.cos(phase)) ** 3 + 0.163 * bell(t / 0.124))
    }
  )
  bind(g, 4)
}

function hair(i) {
  const base = color(i % 4 ? 0x968586 : 0x675b61)
  const light = color(i % 5 ? 0xf4e7d9 : 0xfff7df)
  return (x, y, z) =>
    base.clone().lerp(light, 0.546 + 0.229 * Math.sin(i * 2.43) + 0.152 * Math.cos(17 * y + 7 * z))
}

// Divide the forelock at the horn. The heavier lock sweeps across the
// near temple, turning up just short of the outer corner of the eye.
function fringe(m) {
  for (let i = -8; i <= 5; i++) {
    const d = i > 0 ? -1 : 1
    const f = Math.abs(i) / 8,
      w = 0.016 * Math.sin(3.7 * i)
    const strand = m.curl(
      [
        [-0.137, 0.084, 0.043 * f * d],
        [-0.048, 0.217 + w, 0.063 * f * d],
        [0.063, 0.238 + w, (0.068 + 0.064 * f) * d],
        [0.093 + 0.051 * f, 0.164 + w, (0.136 + 0.032 * f) * d],
        [0.049 + 0.072 * f, 0.114 + w, 0.207 * d],
        [-0.033 + 0.069 * f, 0.061 + w, 0.247 * d],
        [-0.091 + 0.052 * f, 0.096 + w, (0.245 + 0.02 * f) * d],
      ],
      [0.018, 0.026, 0.024, 0.023, 0.017, 0.01, 0.0004],
      hair(i),
      20,
      6
    )
    bind(strand, 4, forelock, (x, y, z) => ease(Math.abs(z), 0.116, 0.239))
  }
}

function mane(m) {
  const { position: p, joints: j } = m.shapes[0].attributes
  const poll = (k) => (j.getX(k) === 3 ? 255 - j.getZ(k) : j.getZ(k)) / 255
  for (let i = 0; i < 42; i++) {
    const u = i / 41,
      row = 13.15 + 3.91 * u,
      k = 24 * Math.floor(row)
    const x = mix(p.getX(k), p.getX(k + 24), row % 1),
      y = mix(p.getY(k), p.getY(k + 24), row % 1)
    const wave = Math.sin(21 * u),
      d = i % 3 ? -1 : 1
    const w = d * (0.268 - 0.138 * u + 0.016 * wave),
      l = (d < 0 ? 0.338 : 0.208) + 0.059 * wave
    const hairline = m.curl(
      [
        [x + 0.034, y - 0.038, 0],
        [x - 0.016, y + 0.061 + 0.019 * wave, 0.337 * w],
        [x - 0.105, y + 0.044, 0.69 * w],
        [x - 0.123, y - 0.295 * l, w],
        [x - 0.081, y - 0.763 * l, 1.13 * w],
        [x - 0.121, y - l, 1.18 * w],
        [x - 0.182 - 0.04 * wave, y - l + 0.019, 1.225 * w],
      ],
      [0.013, 0.039, 0.04, 0.035, 0.023, 0.012, 0.0005],
      hair(i),
      19,
      6
    )
    bind(hairline, 2, 3, mix(poll(k), poll(k + 24), row % 1))
  }
  for (let i = -10; i <= 10; i++) {
    const z = i * 0.009,
      wave = 0.063 * Math.sin(i * 2.32)
    const lock = m.curl(
      [
        [-0.924, 1.533, z * 0.62],
        [-1.154, 1.583 + wave, z],
        [-1.327 + wave, 1.394, z * 1.12],
        [-1.353 + wave, 1.054, z * 1.22 + 0.038],
        [-1.314 + wave, 0.761, z + 0.088],
        [-1.439 + wave, 0.466 + wave, z * 1.21 + 0.128],
        [-1.661 + wave, 0.391 + wave + 0.13 * Math.sin(i), z * 1.64 + 0.099],
      ],
      [0.019, 0.045, 0.041, 0.037, 0.03, 0.017, 0.0006],
      hair(i),
      23,
      6
    )
    bind(lock, 10, 11, (x, y) => 1 - ease(y, 0.884, 1.464))
  }
}

function face(g, joint, beast) {
  const { position: p, color: c, joints: j } = g.attributes
  const dye = color(0),
    iris = color(0x6299b6)
  const skull = joint === 4 && p.count > 1000
  const { reach, eye } = beast
  g.translate(-reach, -eye, 0).rotateY(0.086)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    dye.fromBufferAttribute(c, i)
    if (joint === 6 || joint === 7) {
      const t = clamp((y - 0.081) / 0.268)
      p.setXYZ(i, x + 0.157 * t, 0.073 + 1.265 * (y - 0.081), z * (0.864 + 0.114 * t))
      dye.lerp(rose, 0.321).lerp(plum, 0.874 * ease(t, 0.653, 0.971))
    } else {
      const bridge = ease(x, 0.172, 0.577),
        cheek = bell((x - 0.011) / 0.115) * bell((y + 0.143) / 0.091)
      const concave = bell((x - 0.341) / 0.107) * ease(y + 0.611 * x, 0.012, 0.116)
      const nose = bell((x - 0.543) / 0.088) * bell((y + 0.27) / 0.073)
      p.setXYZ(
        i,
        0.927 * x - 0.059 * bridge,
        0.918 * y - 0.122 * bridge - 0.026 * concave,
        z * (0.844 - 0.158 * bridge + 0.083 * cheek + 0.102 * nose)
      )
      if (joint === 4)
        j.setXYZ(i, 4, nostril, Math.round(255 * clamp(1.72 * nose * ease(Math.abs(z), 0.033, 0.091))))
      if (skull || joint === 5) {
        const stripe = bell((z + 0.019 * Math.sin(x * 14)) / (0.028 + 0.072 * bell((x - 0.214) / 0.072)))
        const lip = ease(x - 0.26 * y, 0.519, 0.692)
        dye
          .lerp(rose, 0.744 * (1 - lip))
          .lerp(plum, 0.389 * lip * (1 - nose))
          .lerp(pearl, 0.883 * stripe * ease(y + x * 0.58, 0.027, 0.111) + 0.231 * cheek)
      } else if (joint === 8 || joint === 9) {
        if (Math.abs(dye.r - 0x69 / 255) < 0.001 && Math.abs(dye.g - 0x44 / 255) < 0.001)
          dye.copy(iris).lerp(pearl, 0.48 * (1 - ease(y, -0.03, 0.002)))
        else if (dye.r > 0.8 && y > 0.032) dye.lerp(rose, 0.695)
      } else if (x < 0.22) dye.lerp(rose, 0.596)
    }
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  g.rotateY(-0.086).translate(reach + shift, eye + rise, 0)
}

export function spiral(m, beast) {
  roan(m.shapes[0])
  m.shapes = m.shapes.filter((g) => {
    const { joints: j, position: p, color: c } = g.attributes
    const joint = j.getX(0)
    if ((joint === 2 && j.getY(0) === 4) || joint === 10) return false
    if (joint === 4) {
      g.computeBoundingBox()
      if (g.boundingBox.max.y > beast.eye + 0.5) return false
    }
    if (joint >= 4 && joint <= 9) face(g, joint, beast)
    if (joint >= 12 && p.getY(0) > 0.04) {
      const dye = color(0)
      for (let i = 0; i < p.count; i++) {
        dye.fromBufferAttribute(c, i).lerp(grey, 0.74)
        c.setXYZ(i, dye.r, dye.g, dye.b)
      }
    }
    return true
  })
  beast.eye += rise
  beast.reach += shift
  const start = m.shapes.length
  horn(m)
  fringe(m)
  placeParts(m, start, [beast.reach, beast.eye, 0], [0, -0.086, 0])
  mane(m)
  beast.voice = ['huff', 10.6, 0.155, 16.9, 1.082, 'whinny']
  beast.voiceCue = [beast.voice[3], 7.86]
  beast.voicePoint = [beast.reach + 0.445, beast.eye - 0.367, 0.039]
  beast.voiceJoint = 4
}

const turn = new Matrix4(),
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
  const call = cycle % 3 === 1,
    env = cuts.whinny[2],
    i = Math.floor(s * 20)
  const note = call ? mix(env[i] ?? 0, env[i + 1] ?? 0, s * 20 - i) : 0
  const puff = call ? 0 : pulse(s, -0.069, 0.19, 0.48, 1.36)
  const breathe = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const gather = pulse(s, -0.83, -0.43, -0.22, 0.211)
  const lift = call ? pulse(s, -0.246, 0.339, 0.891, 2.189) : 0
  if (gather || puff || lift || note) {
    pivot(
      turn,
      b[4],
      [reach - 0.129, eye - 0.041, 0],
      -0.066 * puff,
      0.086 * gather - 0.081 * lift,
      0.161 * lift + 0.026 * note + 0.061 * gather - 0.126 * puff
    )
    turn.multiply(inverse.copy(b[4]).invert())
    for (const j of [4, 8, 9]) b[j].premultiply(turn)
  }
  const [x, y, z] = beast.voicePoint
  const flare = 0.026 * breathe + 0.062 * gather + 0.109 * puff + 0.092 * note
  b[nostril]
    .makeScale(1 + flare, 1 + 1.49 * flare, 1 + flare)
    .setPosition(-x * flare, -y * 1.49 * flare, -z * flare)
    .premultiply(b[4])
  pivot(b[5], b[4], [reach + 0.083, eye - 0.156, 0], 0, 0, -0.146 * note - 0.013 * puff - 0.007 * breathe)
  const step = (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const bounce = Math.sin(2 * step - 0.619) * (a.gaitWeight ?? 1)
  const flutter = 0.099 * puff * Math.sin(14 * s)
  pivot(
    b[forelock],
    b[4],
    [reach + 0.064, eye + 0.206, 0],
    0.081 * bounce + flutter,
    0.082 * lift + 0.054 * bounce,
    0.121 * bounce - 0.14 * puff + flutter
  )
  for (const d of [-1, 1]) {
    const listen = drift(t, id, 19 + d, 1.876)
    const flick = pulse((t + phase) % (4.5 + 0.52 * d), 0.76, 0.9, 1.03, 1.34)
    const prick = pulse(s + 0.088 * d, -0.861, -0.42, 0.55, 1.92)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.097, eye + 0.081, 0.116 * d],
      d * (0.092 * listen + 0.298 * flick),
      d * (0.311 * listen - 0.185 * prick),
      0.263 * flick - 0.136 * prick + 0.113 * listen
    )
  }
}
