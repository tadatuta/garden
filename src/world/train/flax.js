import { cueSpeed } from '../events.js'
import { MathUtils, Matrix4 } from 'three'
import { cuts } from '../../foley.js'
import { color, clamp, mix } from '../../paint.js'
import { bind, drift, pivot, pulse, random } from '../rig.js'
import { placeParts } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (u) => Math.exp(-u * u)
const honey = color(0xd99842),
  butter = color(0xffdc8f),
  ivory = color(0xfff6da),
  chestnut = color(0x96522b),
  smoke = color(0x493936)
const nostril = 24,
  fringe = 25
const forward = 0.058,
  rise = 0.066

// Broad quarters, a hollow at the last rib and a long, fine throat.
// Keep the entire bearing surface under the rider in its original pose.
function hide(g) {
  const { position: p, color: c } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const free = Math.max(ease(Math.abs(x), 0.5, 0.7), 1 - ease(y, 1.02, 1.31))
    const side = ease(Math.abs(z), 0.04, 0.27) * ease(y, 0.56, 0.92)
    const arch = bell((x - 0.733) / 0.246) * ease(y, 1.64, 2)
    const throat = ease(x, 1.024, 1.211) * bell((y - 1.852) / 0.206)
    const neck = ease(y, 1.39, 2.13) * ease(x, 0.45, 0.86)
    const shoulder = bell((x - 0.622 + 0.51 * (y - 1.24)) / 0.147) * bell((y - 1.28) / 0.343)
    const quarter = bell((x + 0.804 - 0.24 * (y - 1.26)) / 0.195) * bell((y - 1.26) / 0.324)
    const rib = bell((x + 0.428 + 0.31 * (y - 1.24)) / 0.127) * bell((y - 1.18) / 0.268)
    const tuck = bell((x + 0.215) / 0.31) * bell((y - 0.912) / 0.203)
    const tendon = bell((x - 0.896 - 0.556 * (y - 1.86)) / 0.077) * neck
    const relief = 0.032 * quarter + 0.021 * shoulder - 0.018 * rib + 0.017 * tendon
    p.setXYZ(
      i,
      x + free * (forward * neck - 0.062 * throat),
      y + free * (rise * neck + 0.075 * arch + 0.057 * tuck + 0.022 * quarter),
      z + free * (Math.sign(z) * side * relief - 0.13 * neck * z)
    )
    const grain = Math.cos(28 * x + 11 * z + 2.1 * Math.sin(14 * y)) * Math.sin(31 * y - 13 * x)
    const fleck = ease(grain, 0.31, 0.96) * side * bell((y - 1.32) / 0.32)
    const knee = 1 - ease(y, 0.22, 0.792)
    const sock = 1 - ease(y + 0.039 * Math.cos(33 * x - 23 * z), 0.175, x < 0 ? 0.42 : 0.247)
    dye
      .fromBufferAttribute(c, i)
      .lerp(honey, 0.816)
      .lerp(chestnut, 0.24 * neck + 0.39 * rib + 0.52 * knee)
      .lerp(butter, clamp(0.75 * tuck + 0.36 * side * (quarter + shoulder + tendon) + 0.32 * fleck))
      .lerp(ivory, 0.83 * sock)
      .multiplyScalar(1 + 0.046 * grain - 0.16 * throat)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
}

// Keep the brightest hair at the crest, with ochre under the waves.
function silk(i, top, depth) {
  const base = color(i % 6 ? 0xc89b5c : 0x956539)
  const value = 0.953 + 0.092 * Math.sin(4.71 * i)
  return (x, y, z) =>
    base
      .clone()
      .lerp(ivory, 0.39 + 0.54 * ease(y, top - depth, top) + 0.056 * Math.sin(21 * x + 6 * y + 8 * z))
      .multiplyScalar(value)
}

function mane(m, beast) {
  const { position: p, joints: j } = m.shapes[0].attributes
  const poll = (k) => (j.getX(k) === 3 ? 255 - j.getZ(k) : j.getZ(k)) / 255
  for (let i = 0; i < 45; i++) {
    const u = i / 44,
      row = 12.79 + 4.19 * u,
      k = 24 * Math.floor(row)
    const x = mix(p.getX(k), p.getX(k + 24), row % 1)
    const y = mix(p.getY(k), p.getY(k + 24), row % 1)
    const wave = Math.sin(25 * u + 0.3),
      wisp = 0.023 * Math.cos(i * 5.4)
    const d = i % 4 ? -1 : 1
    const w = d * (0.281 - 0.118 * u + wave * 0.014)
    const fall = (d < 0 ? 0.361 : 0.196) + 0.063 * wave + wisp
    const trail = 0.092 + 0.146 * u + wisp
    const strand = m.curl(
      [
        [x + 0.033, y - 0.049, 0],
        [x - 0.024, y + 0.07 + wisp, w * 0.32],
        [x - trail * 0.59, y + 0.054 + wisp, w * 0.71],
        [x - trail * 0.87, y - 0.23 * fall, w],
        [x - trail * 0.56, y - 0.57 * fall, w * 1.16],
        [x - trail * 0.79, y - 0.91 * fall, w * 1.26],
        [x - trail * 1.4, y - fall, w * 1.22],
      ],
      [0.016, 0.041, 0.044, 0.038, 0.032, 0.016, 0.0006],
      silk(i, y + 0.065, 0.456),
      19,
      6
    )
    bind(strand, 2, 3, mix(poll(k), poll(k + 24), row % 1))
  }

  // A ragged fringe. The centre breaks into two locks at the white star.
  const start = m.shapes.length
  for (let i = -12; i <= 12; i++) {
    const s = i / 12,
      d = i < 4 ? -1 : 1
    const knot = 0.024 * Math.cos(i * 1.79)
    const edge = 0.096 * s + 0.093 * d
    const reach = 0.291 - 0.087 * s * s + knot
    const strand = m.curl(
      [
        [-0.13, 0.091, 0.044 * s],
        [-0.05, 0.222 + knot, 0.081 * s],
        [0.073, 0.251 + knot, 0.119 * s + 0.019],
        [0.179, 0.201 + knot, 0.134 * s + 0.008],
        [reach - 0.027, 0.137 + knot - 0.039 * s * s, 0.73 * edge],
        [reach, 0.065 + knot - 0.079 * s * s, edge],
        [reach - 0.019 + 0.026 * d, 0.013 + knot - 0.084 * s * s, edge + 0.019 * d],
      ],
      [0.013, 0.032, 0.032, 0.025, 0.021, 0.012, 0.0004],
      silk(i, 0.227, 0.209),
      18,
      5
    )
    bind(strand, 4, fringe, (x) => ease(x, 0.047, 0.251))
  }
  placeParts(m, start, [beast.reach, beast.eye, 0], [0, -0.086, 0])
}

// Long cream hairs separate as the tail blows out to one side.
function tail(m) {
  for (let i = 0; i < 29; i++) {
    const a = 2.4 * i,
      r = Math.sqrt((i + 1) / 29)
    const u = r * Math.sin(a),
      v = r * Math.cos(a)
    const z = 0.125 * u
    const strand = m.curl(
      [
        [-0.912, 1.557, z * 0.41],
        [-1.134, 1.633 + 0.084 * v, z * 0.82],
        [-1.315 - 0.103 * v, 1.461 + 0.073 * v, z],
        [-1.37 - 0.098 * v, 1.193 + 0.054 * v, 0.042 + z * 1.22],
        [-1.434 - 0.127 * v, 0.89 + 0.11 * v, 0.164 + z * 1.38],
        [-1.614 - 0.144 * v, 0.667 + 0.146 * v, 0.284 + z * 1.53],
        [-1.838 - 0.126 * u, 0.562 + 0.141 * v + 0.104 * u, 0.303 + z * 1.69],
        [-1.991 - 0.087 * v - 0.091 * u, 0.607 + 0.192 * v + 0.134 * u, 0.419 + z * 1.42],
      ],
      [0.022, 0.047, 0.051, 0.047, 0.039, 0.028, 0.012, 0.0004],
      silk(i, 1.51 + 0.143 * v, 1.55),
      25,
      6
    )
    bind(strand, 10, 11, (x, y) => 1 - ease(y, 0.866, 1.562))
  }
}

function face(g, joint, beast) {
  const { position: p, color: c, joints: j } = g.attributes
  const skull = joint === 4 && p.count > 1000
  const { reach, eye } = beast
  const dye = color(0)
  g.translate(-reach, -eye, 0).rotateY(0.086)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    dye.fromBufferAttribute(c, i)
    if (joint === 6 || joint === 7) {
      const tip = ease(y, 0.08, 0.349)
      p.setXYZ(i, x + (z > 0 ? 0.083 : 0.152) * tip, y - 0.017 * tip, z * (1 - 0.09 * tip))
      dye.lerp(honey, 0.29).lerp(smoke, 0.87 * ease(tip, 0.61, 1))
    } else {
      const bridge = ease(x, 0.174, 0.571)
      const ridge = bell((x - 0.347) / 0.121) * ease(y + 0.59 * x, 0.031, 0.178)
      const cheek = bell((x - 0.006) / 0.144) * bell((y + 0.152) / 0.088)
      const pad = bell((x - 0.543) / 0.088) * bell((y + 0.27) / 0.092)
      p.setXYZ(
        i,
        x - 0.077 * bridge,
        y - 0.127 * bridge + 0.016 * ridge,
        z * (0.941 + 0.076 * cheek - 0.089 * bridge + 0.142 * pad)
      )
      if (joint === 4)
        j.setXYZ(i, 4, nostril, Math.round(255 * clamp(1.71 * pad * ease(Math.abs(z), 0.036, 0.094))))
      if (skull || joint === 5) {
        const orbit = bell((x - 0.098) / 0.118) * bell(y / 0.076)
        const nose = ease(x - 0.24 * y, 0.444, 0.636)
        // Offset diamond, wider on one brow and trailing to a narrow point.
        const dx = x - 0.273 + 0.012 * Math.sin(58 * z)
        const dz = z - 0.021 + 0.011 * Math.sin(39 * x)
        const edge = Math.abs(dx) / (dx > 0 ? 0.114 : 0.093) + Math.abs(dz) / 0.104
        const star = (1 - ease(edge, 0.72, 1.16)) * ease(y + 0.61 * x, 0.131, 0.187)
        dye
          .lerp(honey, 0.79 * (1 - nose))
          .lerp(butter, 0.41 * cheek + 0.22 * ridge)
          .lerp(chestnut, 0.67 * orbit)
          .lerp(smoke, 0.68 * nose)
          .lerp(ivory, star)
          .multiplyScalar(1 + 0.041 * Math.sin(79 * y + 16 * z) * Math.cos(47 * x) - 0.17 * pad)
      } else if (joint === 4 && x < 0.25) dye.lerp(honey, 0.42)
    }
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  g.rotateY(-0.086).translate(reach + forward, eye + rise, 0)
}

export function flax(m, beast) {
  hide(m.shapes[0])
  const dye = color(0)
  m.shapes = m.shapes.filter((g) => {
    const { position: p, color: c, joints: j } = g.attributes
    const joint = j.getX(0)
    if (joint === 10 || (joint === 2 && j.getY(0) === 4)) return false
    if (joint >= 4 && joint <= 9) face(g, joint, beast)
    if (joint >= 12) {
      const horn = p.getY(0) < 0.04
      for (let i = 0; i < p.count; i++) {
        dye.fromBufferAttribute(c, i).lerp(horn ? chestnut : ivory, horn ? 0.16 : 0.81)
        c.setXYZ(i, dye.r, dye.g, dye.b)
      }
    }
    return true
  })
  beast.eye += rise
  beast.reach += forward
  mane(m, beast)
  tail(m)
  beast.voice = ['whinny', 11.4, 0.154, 18.9, 1.063, 'huff']
  beast.voiceCue = [beast.voice[3], 4.32]
  beast.voicePoint = [beast.reach + 0.465, beast.eye - 0.394, 0.04]
  beast.voiceJoint = 4
}

const shake = new Matrix4(),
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
  const f = 20 * s,
    k = Math.floor(f),
    env = cuts.whinny[2]
  const huff = cycle % 3 === 1
  const note = huff ? 0 : mix(env[k] ?? 0, env[k + 1] ?? 0, f - k)
  const blow = huff ? pulse(s, 0.031, 0.317, 0.461, 0.653) + pulse(s, 0.82, 1.087, 1.164, 1.513) : 0
  const lift = huff ? 0 : pulse(s, -0.271, 0.362, 0.791, 2.186)
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const stride = (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const bounce = Math.sin(2 * stride - 0.73) * (a.gaitWeight ?? (a.pace ? 1 : 0))
  // A quick side-to-side shake on the release. Carry the blink with it.
  const roll = Math.sin(14 * s) * pulse(s, 0.951, 1.217, 1.55, 2.051)
  if (lift || roll || blow) {
    pivot(
      shake,
      b[4],
      [reach - 0.118, eye - 0.047, 0],
      0.116 * roll,
      0.091 * roll - 0.116 * lift,
      0.159 * lift - 0.087 * blow
    )
    shake.multiply(inverse.copy(b[4]).invert())
    for (const j of [4, 8, 9]) b[j].premultiply(shake)
  }
  const flare = 0.038 * breath + 0.089 * note + 0.136 * blow + 0.054 * lift
  const [x, y, z] = beast.voicePoint
  b[nostril]
    .makeScale(1 + flare, 1 + 1.36 * flare, 1 + flare)
    .setPosition(-x * flare, -y * 1.36 * flare, -z * flare)
    .premultiply(b[4])
  pivot(
    b[5],
    b[4],
    [reach + 0.088, eye - 0.172, 0],
    0,
    0,
    -0.136 * note - 0.028 * lift - 0.016 * blow - 0.007 * breath
  )
  pivot(
    b[fringe],
    b[4],
    [reach, eye + 0.194, 0],
    -0.148 * roll,
    0.061 * bounce - 0.158 * roll,
    0.099 * bounce + 0.129 * lift
  )
  for (const d of [-1, 1]) {
    const swivel = drift(t, id, 49 + d, 1.72, 0.218)
    const listen = pulse(s + 0.148 * d, -0.769, -0.208, 0.623, 1.704)
    const flick = pulse((t + phase) % (3.87 + d * 0.492), 1.232, 1.351, 1.52, 1.824)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.094, eye + 0.11, d * 0.124],
      d * (0.314 * flick - 0.118 * listen),
      d * (0.342 * swivel - 0.173 * listen + 0.28 * flick),
      0.268 * flick + 0.138 * swivel - 0.12 * listen
    )
  }
}
