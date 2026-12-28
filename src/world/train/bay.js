import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { color } from '../../paint.js'
import { bind, pivot, pulse, random } from '../rig.js'
import { placeParts, tone } from '../sculpt.js'

const bell = (v) => Math.exp(-v * v)
const ease = MathUtils.smoothstep
const rise = 0.126
const nose = 24,
  fringe = 25

// A copper bay with black points. Bring the neck up from the brisket
// and turn the light across the diagonal of each shoulder.
function coat(g) {
  const { position: p, color: c } = g.attributes
  const red = color(0xa35530),
    bronze = color(0xd39855),
    black = color(0x342922)
  const tint = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const side = ease(Math.abs(z), 0.03, 0.27) * ease(y, 0.63, 0.98)
    const neck = ease(y, 1.38, 2.13) * ease(x, 0.33, 0.76)
    const blade = bell((x - 0.609 + 0.49 * (y - 1.33)) / 0.124) * bell((y - 1.32) / 0.348)
    const hip = bell((x + 0.794 - 0.23 * (y - 1.24)) / 0.205) * bell((y - 1.29) / 0.308)
    const fold = bell((x + 0.493 + 0.31 * (y - 1.29)) / 0.109) * bell((y - 1.2) / 0.29)
    const crest = bell((x - 0.432) / 0.12) * ease(y, 1.62, 1.79)
    const tendon = bell((x - 0.962 - 0.43 * (y - 1.88)) / 0.084) * neck
    const tuck = bell((x + 0.217) / 0.31) * bell((y - 0.907) / 0.191)
    p.setXYZ(
      i,
      x - 0.043 * neck - crest * (y - 1.76),
      y + rise * neck + 0.043 * tuck + 0.023 * hip + crest * (1.798 - y) * 0.72,
      z * (1 - 0.131 * neck) +
        Math.sign(z) * side * (0.024 * hip - 0.019 * fold + 0.017 * blade + 0.019 * tendon)
    )
    const dapple = Math.cos(32 * x + 7 * z + 2 * Math.sin(19 * y)) * Math.sin(36 * y + 13 * x)
    const stocking = 1 - ease(y + 0.064 * Math.sin(8 * x + 9 * z), 0.25, 0.94)
    tint
      .fromBufferAttribute(c, i)
      .lerp(red, 0.57)
      .lerp(bronze, 0.24 * side * (blade + hip + tendon) + 0.32 * tuck)
      .lerp(black, 0.89 * stocking + 0.18 * fold)
      .multiplyScalar(1 + 0.058 * dapple * side - 0.114 * neck)
    c.setXYZ(i, tint.r, tint.g, tint.b)
  }
  g.computeVertexNormals()
}

// Run the dark mane down one side. The roots follow the actual crest
// as the neck flexes under the rider.
function mane(m, beast) {
  const { position: p, joints: j } = m.shapes[0].attributes
  for (let i = 0; i < 42; i++) {
    const u = i / 41,
      row = 12.3 + 4.68 * u
    const k = Math.floor(row) * 24,
      root = Math.round(row) * 24
    const x = MathUtils.lerp(p.getX(k), p.getX(k + 24), row % 1)
    const y = MathUtils.lerp(p.getY(k), p.getY(k + 24), row % 1)
    const w = (0.337 - 0.171 * u) * (i % 5 ? 1 : -1)
    const curl = 0.043 * Math.sin(i * 2.69)
    const length = i % 5 ? 0.276 + curl : 0.149
    const lock = m.curl(
      [
        [x + 0.044, y - 0.047, 0],
        [x - 0.015, y + 0.041, w * 0.26],
        [x - 0.051, y + 0.023, w * 0.69],
        [x - 0.068, y - 0.061, w * 0.94],
        [x - 0.047 + curl, y - length * 0.7, w * 1.1],
        [x - 0.131 + curl, y - length, w * 1.16],
      ],
      [0.016, 0.038, 0.037, 0.026, 0.017, 0.0005],
      tone(i % 7 ? 0x302320 : 0x60422d, 1 + 0.19 * Math.cos(i * 4.91)),
      19,
      6
    )
    bind(lock, j.getX(root), j.getY(root), j.getZ(root) / 255)
  }
  // A parting above the star, with the longer curl falling to the left.
  const start = m.shapes.length
  for (let i = -9; i <= 9; i++) {
    const s = i / 9,
      d = i > 2 ? 1 : -1
    const f = 0.021 * Math.cos(i * 5.1)
    const lock = m.curl(
      [
        [-0.137, 0.092, 0.043 * s],
        [-0.054, 0.203 + f, 0.079 * s],
        [0.066, 0.217 + f, 0.093 * s],
        [0.147, 0.154 + f, 0.076 * d + 0.059 * s],
        [0.214 + f, 0.081, 0.107 * d + 0.04 * s],
        [0.23 + f, 0.029 + 0.041 * d, 0.138 * d + 0.012 * s],
      ],
      [0.012, 0.024, 0.025, 0.018, 0.011, 0.0004],
      tone(i % 6 ? 0x392922 : 0x715039, 1 + 0.25 * Math.sin(i * 1.94)),
      16,
      5
    )
    bind(lock, 4, fringe, (x) => ease(x, 0.024, 0.237))
  }
  placeParts(m, start, [beast.reach, beast.eye, 0], [0, -0.086, 0])
}

export function bay(m, beast) {
  coat(m.shapes[0])
  const { reach, eye } = beast
  const tint = color(0),
    red = color(0x994e2d),
    chalk = color(0xffeac1),
    black = color(0x272122)
  m.shapes = m.shapes.filter((g) => {
    const { position: p, color: c, joints: j } = g.attributes
    const joint = j.getX(0)
    if (joint === 2 && j.getY(0) === 4) return false
    if (joint === 10) {
      for (let i = 0; i < p.count; i++) {
        tint
          .fromBufferAttribute(c, i)
          .lerp(black, 0.64)
          .multiplyScalar(1 + 0.148 * Math.sin(69 * p.getZ(i) - 4 * p.getY(i)))
        c.setXYZ(i, tint.r, tint.g, tint.b)
      }
      return true
    }
    if (joint < 4 || joint > 9) return true
    const skull = joint === 4 && p.count > 1000
    g.translate(-reach, -eye, 0).rotateY(0.086)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      tint.fromBufferAttribute(c, i)
      if (joint === 6 || joint === 7) {
        const tip = ease(y, 0.092, 0.352)
        p.setXYZ(i, x + 0.119 * tip, y + 0.026 * tip, 0.91 * z)
        tint.lerp(black, 0.9 * ease(tip, 0.43, 1))
      } else {
        const bridge = ease(x, 0.168, 0.604)
        const arch = bell((x - 0.331) / 0.123) * ease(y + 0.55 * x, -0.02, 0.12)
        p.setXYZ(
          i,
          x * (1 - 0.095 * bridge),
          y - 0.113 * bridge + 0.022 * arch,
          z * (0.923 - 0.076 * bridge)
        )
        if (joint === 4) {
          // Blend the whole fold, its shadow and opening onto the same
          // breathing joint, fading back to the skull at the upper lip.
          const flare =
            bell((x - 0.54) / 0.089) * bell((y + 0.263) / 0.092) * ease(Math.abs(z), 0.035, 0.083)
          j.setXYZ(i, 4, nose, Math.round(255 * Math.min(1, 1.55 * flare)))
        }
        if (skull || joint === 5) {
          const line = z - 0.016 * Math.sin(18 * x) + 0.008
          const star = bell((x - 0.192) / 0.08) * bell(line / 0.059)
          const stripe = bell((x - 0.28) / 0.218) * bell(line / 0.017)
          const blaze = ease(y + x * 0.53, 0.036, 0.102) * Math.min(1, 1.35 * star + 0.61 * stripe)
          const cheek = bell((x - 0.028) / 0.13) * bell((y + 0.14) / 0.083)
          tint
            .lerp(red, (1 - bridge) * (0.38 + 0.54 * bell(z / 0.092)))
            .lerp(black, 0.48 * ease(x, 0.381, 0.584))
            .lerp(chalk, 0.923 * blaze + 0.088 * cheek)
        }
      }
      c.setXYZ(i, tint.r, tint.g, tint.b)
    }
    g.computeVertexNormals()
    g.rotateY(-0.086).translate(reach - 0.043, eye + rise, 0)
    return true
  })
  beast.reach -= 0.043
  beast.eye += rise
  mane(m, beast)
  beast.voice = ['huff', 10.7, 0.179, 14.8, 0.886, 'whinny']
  beast.voiceCue = [beast.voice[3], 6.73]
  beast.voicePoint = [beast.reach + 0.491, beast.eye - 0.372, 0.042]
  beast.voiceJoint = 4
}

export function react(a, t) {
  const { b, beast, id, phase } = a
  const {
    eye,
    reach,
    voicePoint,
    voice,
    voiceCue: [period, cue],
  } = beast
  const cycle = Math.floor(t / period)
  const s = ((t % period) - cue) * voice[4] * cueSpeed(id, cycle)
  const f = 20 * s,
    k = Math.floor(f),
    env = cuts.whinny[2]
  const neigh = cycle % 3 === 1
  const note = neigh ? MathUtils.lerp(env[k] ?? 0, env[k + 1] ?? 0, f - k) : 0
  const snort = neigh ? 0 : pulse(s, -0.11, 0.24, 0.73, 1.49)
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const flare = 0.035 * breath + 0.111 * snort + 0.089 * note
  const [x, y, z] = voicePoint
  b[nose]
    .makeScale(1 + flare, 1 + 1.65 * flare, 1 + flare)
    .setPosition(-x * flare, -y * 1.65 * flare, -z * flare)
    .premultiply(b[4])
  const bounce = Math.sin((a.rideTime ?? t) * a.pace * 2 + 2 * phase - 0.61) * (a.gaitWeight ?? 1)
  pivot(
    b[fringe],
    b[4],
    [reach, eye + 0.19, 0],
    0.058 * breath,
    0.068 * bounce,
    0.076 * bounce + 0.081 * snort
  )
  pivot(b[5], b[4], [reach + 0.08, eye - 0.17, 0], 0, 0, -0.131 * note - 0.018 * snort - 0.006 * breath)
  for (const d of [-1, 1]) {
    const listen = pulse(s + 0.12 * d, -0.72, -0.31, 0.66, 1.76)
    const flick = pulse((t + phase) % (4.68 + d * 0.5), 1.42, 1.571, 1.68, 1.975)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.089, eye + 0.091, d * 0.12],
      d * (0.28 * flick - 0.115 * listen),
      d * (0.398 * flick - 0.174 * listen),
      0.248 * flick - 0.079 * listen
    )
  }
}
