import { cueSpeed } from '../events.js'
import { MathUtils, Matrix4 } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, mix } from '../../paint.js'
import { bind, drift, pivot, pulse, random } from '../rig.js'
import { placeParts } from '../sculpt.js'

const bell = (x) => Math.exp(-x * x)
const ease = MathUtils.smoothstep
const rise = 0.087
const nostril = 24,
  forelock = 25
const sorrelRed = color(0xc16b38),
  honey = color(0xefaf5d),
  flax = color(0xffedbf),
  umber = color(0x713d28)

// Two diagonal stockings. Carry the white all the way over the coronet.
function stocking(x, y, z) {
  if (x * z < 0) return 0
  const top = (x > 0 ? 0.341 : 0.468) + 0.041 * Math.sin(x * 27 + z * 32)
  return 1 - ease(y, top - 0.048, top)
}

function coat(g) {
  const { position: p, color: c } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    // Leave the saddle of the back alone. Bring the poll forward out of
    // a convex neck and draw a hollow under the jaw and behind the elbow.
    const neck = ease(x, 0.39, 0.86) * ease(y, 1.36, 2.15)
    const arch = bell((x - 0.738) / 0.197) * ease(y, 1.57, 2.02) * ease(x, 0.39, 0.59)
    const throat = ease(x, 1.019, 1.234) * bell((y - 1.891) / 0.237)
    const blade = bell((x - 0.613 + 0.48 * (y - 1.27)) / 0.148) * bell((y - 1.24) / 0.34)
    const girth = bell((x - 0.423 + 0.28 * (y - 1.24)) / 0.089) * bell((y - 1.106) / 0.207)
    const thigh = bell((x + 0.794 - 0.216 * (y - 1.19)) / 0.202) * bell((y - 1.251) / 0.334)
    const flank = bell((x + 0.43 + 0.41 * (y - 1.176)) / 0.139) * bell((y - 1.183) / 0.226)
    const tuck = bell((x + 0.227) / 0.286) * bell((y - 0.92) / 0.192)
    const side = ease(Math.abs(z), 0.036, 0.276) * ease(y, 0.62, 0.89)
    const free = Math.max(ease(Math.abs(x + 0.077), 0.46, 0.642), 1 - ease(y, 1.08, 1.33))
    const shape = 0.025 * blade - 0.012 * girth + 0.031 * thigh - 0.024 * flank
    p.setXYZ(
      i,
      x + 0.026 * neck - 0.063 * arch - 0.091 * throat,
      y + rise * neck + 0.087 * arch + free * (0.054 * tuck + 0.032 * thigh),
      z * (1 - 0.177 * neck) + Math.sign(z) * free * side * shape
    )
    const grain = Math.cos(33 * x - 13 * z + 3 * Math.sin(12 * y)) * Math.sin(37 * y + 9 * x)
    const dapples = ease(grain, 0.26, 0.93) * thigh
    dye
      .fromBufferAttribute(c, i)
      .lerp(sorrelRed, 0.62)
      .lerp(honey, 0.39 * side * (blade + thigh) + 0.51 * tuck + 0.174 * arch)
      .lerp(umber, 0.52 * (1 - ease(y, 0.227, 0.831)) + 0.31 * (flank + girth + throat))
      .lerp(flax, 0.92 * stocking(x, y, z) + 0.214 * dapples)
      .multiplyScalar(0.986 + 0.045 * grain + 0.045 * side)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
}

// The honey-coloured strands break into pale waves over the crest.
function hair(i, height) {
  const shade = 0.955 + 0.138 * Math.sin(i * 4.17)
  const base = color(i % 5 ? 0xc4813d : 0x9a552a)
  return (x, y) =>
    base
      .clone()
      .lerp(flax, 0.22 + 0.69 * ease(y, height - 0.302, height + 0.052))
      .multiplyScalar(shade)
}

function mane(m, beast) {
  const { position: p, joints: j } = m.shapes[0].attributes
  const poll = (k) => (j.getX(k) === 3 ? 255 - j.getZ(k) : j.getZ(k)) / 255
  for (let i = 0; i < 51; i++) {
    const u = i / 50,
      row = 12.94 + u * 4.04,
      k = Math.floor(row) * 24
    const x = mix(p.getX(k), p.getX(k + 24), row % 1)
    const y = mix(p.getY(k), p.getY(k + 24), row % 1)
    const wave = Math.sin(23 * u + 0.4)
    const d = i % 3 ? 1 : -1
    const width = d * (0.274 - 0.117 * u + 0.014 * wave)
    const length = (d > 0 ? 0.407 : 0.275) + 0.057 * wave + 0.021 * Math.cos(i * 3.31)
    const trail = 0.105 + 0.117 * u
    const lock = m.curl(
      [
        [x + 0.041, y - 0.042, 0],
        [x - 0.018, y + 0.065 + 0.021 * wave, 0.26 * width],
        [x - 0.408 * trail, y + 0.024, 0.72 * width],
        [x - 0.642 * trail, y - 0.273 * length, 0.947 * width],
        [x - 0.287 * trail, y - 0.56 * length, 1.104 * width],
        [x - 0.464 * trail, y - 0.86 * length, 1.217 * width],
        [x - trail + 0.023 * wave, y - length, 1.178 * width],
      ],
      [0.019, 0.038, 0.046, 0.039, 0.028, 0.016, 0.001],
      hair(i, y),
      21,
      6
    )
    bind(lock, 2, 3, mix(poll(k), poll(k + 24), row % 1))
  }
  // A single curl spills between the ears and bends back above the eye.
  const start = m.shapes.length
  for (let i = -8; i <= 8; i++) {
    const t = i / 8,
      f = 0.025 * Math.sin(i * 4.42)
    const lock = m.curl(
      [
        [-0.123, 0.098, 0.033 * t],
        [-0.012, 0.215 + f, 0.046 * t],
        [0.121, 0.218 + f, 0.063 * t - 0.023],
        [0.207, 0.139, 0.064 * t - 0.061],
        [0.239, 0.024 + f, 0.046 * t - 0.113],
        [0.235 + f, -0.037 + 0.026 * t, 0.022 * t - 0.159],
      ],
      [0.011, 0.025, 0.027, 0.019, 0.013, 0.0004],
      hair(i, 0.188),
      17,
      5
    )
    bind(lock, 4, forelock, (x) => ease(x, 0.021, 0.208))
  }
  placeParts(m, start, [beast.reach, beast.eye, 0], [0, -0.086, 0])
}

// Lift the dock into an arch, then let the long flaxen ends turn out.
function plume(m) {
  for (let i = 0; i < 28; i++) {
    const t = i / 27 - 0.5
    const z = 0.221 * t,
      f = 0.069 * Math.cos(i * 2.43)
    const strand = m.curl(
      [
        [-0.91, 1.577, z * 0.51],
        [-1.153, 1.694 + f, z * 0.83],
        [-1.364 + f, 1.573 + f, z],
        [-1.398 + f, 1.267, 1.12 * z],
        [-1.293 + f, 0.958, 1.25 * z - 0.061],
        [-1.363 + f, 0.696 + f, 1.46 * z - 0.098],
        [-1.544 + f, 0.522 + 0.23 * t + f, 1.16 * z - 0.223],
      ],
      [0.025, 0.045, 0.043, 0.039, 0.034, 0.019, 0.0007],
      hair(i, 1.368 + f),
      25,
      6
    )
    bind(strand, 10, 11, (x, y) => 1 - ease(y, 0.952, 1.502))
  }
}

// A dished bridge and a crooked blaze widening again on the rose muzzle.
function face(g, joint, beast) {
  const { position: p, color: c, joints: j } = g.attributes
  const dye = color(0),
    rose = color(0xc08770)
  const skull = joint === 4 && p.count > 1000
  const { reach, eye } = beast
  g.translate(-reach, -eye, 0).rotateY(0.086)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    dye.fromBufferAttribute(c, i)
    if (joint === 6 || joint === 7) {
      const tip = clamp((y - 0.081) / 0.268)
      p.setXYZ(i, x + (z > 0 ? 0.176 : 0.063) * tip, y + 0.029 * tip, z * (0.987 - 0.044 * tip))
      dye.lerp(umber, 0.74 * ease(tip, 0.69, 0.99))
    } else {
      const bridge = ease(x, 0.146, 0.572)
      const cheek = bell((x - 0.009) / 0.135) * bell((y + 0.144) / 0.086)
      const dish = bell((x - 0.37) / 0.108) * ease(y + x * 0.56, 0.005, 0.121)
      const pad = bell((x - 0.543) / 0.094) * bell((y + 0.27) / 0.085)
      p.setXYZ(
        i,
        x - 0.131 * bridge - 0.016 * dish,
        y - 0.157 * bridge - 0.024 * dish,
        z * (0.933 - 0.169 * bridge + 0.132 * pad + 0.093 * cheek)
      )
      if (joint === 4) {
        const flare = pad * ease(Math.abs(z), 0.036, 0.091)
        j.setXYZ(i, 4, nostril, Math.round(255 * clamp(1.51 * flare)))
      }
      if (skull || joint === 5) {
        const line = z + 0.027 * Math.sin(11 * x) + 0.007 * Math.sin(45 * x)
        const width = 0.106 - 0.068 * bell((x - 0.388) / 0.154)
        const blaze = (1 - ease(Math.abs(line), 0.62 * width, width)) * ease(y + x * 0.58, 0.012, 0.081)
        const muzzle = ease(x - 0.236 * y, 0.546, 0.719)
        dye
          .lerp(sorrelRed, 0.51 * (1 - bridge))
          .lerp(honey, 0.32 * cheek)
          .lerp(rose, 0.82 * muzzle * (1 - pad))
          .lerp(flax, 0.964 * blaze * ease(x, 0.079, 0.175))
      } else if (joint === 4 && x < 0.249) dye.lerp(sorrelRed, 0.433)
    }
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  g.rotateY(-0.086).translate(reach + 0.026, eye + rise, 0)
}

export function sorrel(m, beast) {
  coat(m.shapes[0])
  const dye = color(0)
  m.shapes = m.shapes.filter((g) => {
    const { position: p, color: c, joints: j } = g.attributes
    const joint = j.getX(0)
    if ((joint === 2 && j.getY(0) === 4) || joint === 10) return false
    if (joint >= 4 && joint <= 9) face(g, joint, beast)
    if (joint >= 12 && p.getY(0) > 0.04) {
      for (let i = 0; i < p.count; i++) {
        const pale = stocking(p.getX(i), p.getY(i), p.getZ(i))
        dye
          .fromBufferAttribute(c, i)
          .lerp(umber, 0.39)
          .lerp(flax, pale * 0.83)
        c.setXYZ(i, dye.r, dye.g, dye.b)
      }
    }
    return true
  })
  beast.reach += 0.026
  beast.eye += rise
  mane(m, beast)
  plume(m)
  beast.voice = ['whinny', 11.6, 0.168, 18.2, 1.232, 'huff']
  beast.voiceCue = [beast.voice[3], 11.32]
  beast.voicePoint = [beast.reach + 0.412, beast.eye - 0.425, 0.036]
  beast.voiceJoint = 4
}

const toss = new Matrix4(),
  inverse = new Matrix4()

export function react(a, t) {
  const { b, beast, id, phase } = a
  const {
    reach,
    eye,
    voicePoint,
    voice,
    voiceCue: [period, cue],
  } = beast
  const cycle = Math.floor(t / period)
  const s = ((t % period) - cue) * voice[4] * cueSpeed(id, cycle)
  const f = 20 * s,
    i = Math.floor(f),
    env = cuts.whinny[2]
  const huff = cycle % 3 === 1
  const note = huff ? 0 : mix(env[i] ?? 0, env[i + 1] ?? 0, f - i)
  const puff = huff ? pulse(s, -0.09, 0.233, 0.67, 1.52) : 0
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const lift = huff ? 0 : pulse(s, -0.28, 0.357, 0.94, 2.191)
  const draw = pulse(s, -0.86, -0.423, -0.281, 0.061)
  // Gather the chin, then toss the head on the first sustained note.
  // Carry the existing blink and gaze through the same turn at the poll.
  if (lift || draw || puff || note) {
    pivot(
      toss,
      b[4],
      [reach - 0.119, eye - 0.041, 0],
      0.062 * lift,
      -0.073 * lift,
      0.173 * lift - 0.083 * draw - 0.108 * puff + 0.024 * note
    )
    toss.multiply(inverse.copy(b[4]).invert())
    for (const j of [4, 8, 9]) b[j].premultiply(toss)
  }
  const [x, y, z] = voicePoint
  const flare = 0.027 * breath + 0.075 * draw + 0.123 * puff + 0.091 * note
  b[nostril]
    .makeScale(1 + flare, 1 + 1.39 * flare, 1 + flare)
    .setPosition(-x * flare, -y * 1.39 * flare, -z * flare)
    .premultiply(b[4])
  pivot(b[5], b[4], [reach + 0.092, eye - 0.164, 0], 0, 0, -0.158 * note - 0.008 * breath)
  const step = (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const sway = Math.sin(2 * step - 0.92) * (a.gaitWeight ?? 1)
  pivot(
    b[forelock],
    b[4],
    [reach, eye + 0.19, 0],
    0.061 * sway,
    0.082 * sway,
    0.134 * lift - 0.074 * sway
  )
  for (const d of [-1, 1]) {
    const flick = pulse((t + phase) % (4.61 + 0.46 * d), 1.717, 1.834, 1.976, 2.238)
    const prick = pulse(s + 0.119 * d, -0.846, -0.44, 0.712, 1.972)
    const turn = drift(t, id, 21 + d, 2.143)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.101, eye + 0.103, 0.124 * d],
      d * (0.106 * turn + 0.32 * flick - 0.088 * prick),
      d * (0.298 * turn + 0.42 * flick - 0.137 * prick),
      0.291 * flick + 0.127 * turn - 0.173 * prick
    )
  }
}
