import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, mix } from '../../paint.js'
import { bind, blink, drift, pivot, pulse, random } from '../rig.js'
import { placeParts, tone } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const red = color(0xcf784b),
  sun = color(0xf0ad72),
  shade = color(0x84452f)
const chalk = color(0xf7edcf),
  flax = color(0xd8bb92)
const nose = 24,
  fringe = 25
const rise = 0.073,
  yaw = -0.273

// Leave the entire top of the croup and loin under the two riders intact.
function coat(g) {
  const { position: p, color: c } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const neck = ease(x, 0.492, 0.91) * ease(y, 1.377, 2.14)
    const crest = ease(x, 0.492, 0.663) * bell((x - 0.731) / 0.19) * ease(y, 1.698, 2.018)
    const throat = ease(x, 1.012, 1.222) * bell((y - 1.845) / 0.201)
    const tendon = bell((x - 0.951 - 0.38 * (y - 1.846)) / 0.077) * neck
    const shoulder = bell((x - 0.634 + 0.58 * (y - 1.25)) / 0.128) * bell((y - 1.26) / 0.31)
    const flank = bell((x + 0.411 + 0.31 * (y - 1.169)) / 0.133) * bell((y - 1.17) / 0.281)
    const thigh = bell((x + 0.787 - 0.249 * (y - 1.212)) / 0.21) * bell((y - 1.178) / 0.278)
    const belly = bell((x + 0.204) / 0.287) * bell((y - 0.897) / 0.171)
    const side = ease(Math.abs(z), 0.07, 0.285) * ease(y, 0.663, 0.966)
    const under = 1 - ease(y, 1.046, 1.348)
    const relief = 0.033 * shoulder + 0.024 * thigh - 0.026 * flank
    p.setXYZ(
      i,
      x - 0.041 * crest - 0.078 * throat,
      y + rise * neck + 0.06 * crest + 0.043 * belly * under,
      z * (1 - 0.132 * neck) + Math.sign(z) * side * (relief * under + 0.028 * tendon)
    )
    const sheen = Math.sin(31 * y + 11 * x + 2 * Math.sin(8 * z)) * Math.cos(27 * x - 9 * z)
    dye
      .fromBufferAttribute(c, i)
      .lerp(red, 0.694)
      .lerp(sun, 0.42 * side * (shoulder + thigh + tendon) + 0.37 * belly)
      .lerp(shade, 0.31 * flank + 0.24 * throat + 0.53 * (1 - ease(y, 0.194, 0.858)))
      .multiplyScalar(1 + 0.044 * sheen)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
}

function hair(m, beast) {
  const { position: p, joints: j } = m.shapes[0].attributes
  const poll = (i) => (j.getX(i) === 3 ? 255 - j.getZ(i) : j.getZ(i)) / 255
  // The pale crest falls down the visible side of the neck in short locks.
  for (let i = 0; i < 43; i++) {
    const u = i / 42,
      row = 12.94 + u * 4.04,
      k = 24 * Math.floor(row)
    const x = mix(p.getX(k), p.getX(k + 24), row % 1)
    const y = mix(p.getY(k), p.getY(k + 24), row % 1)
    const wave = Math.sin(u * 24.4)
    const side = i % 3 ? 1 : -1
    const width = side * (0.208 - 0.106 * u)
    const length = (side > 0 ? 0.312 : 0.175) + 0.036 * wave + 0.021 * Math.cos(i * 3.62)
    const lock = m.curl(
      [
        [x + 0.03, y - 0.049, 0],
        [x - 0.027, y + 0.04 + 0.017 * wave, 0.238 * width],
        [x - 0.017, y + 0.017, 0.723 * width],
        [x - 0.012, y - 0.24 * length, width],
        [x - 0.034 + 0.015 * wave, y - 0.72 * length, 1.16 * width],
        [x - 0.088 + 0.022 * wave, y - length, 1.25 * width],
      ],
      [0.012, 0.035, 0.039, 0.027, 0.016, 0.0004],
      tone(i % 4 ? 0xe8d5ad : 0xb88f6d, 0.976 + 0.118 * Math.sin(i * 4.8)),
      17,
      5
    )
    bind(lock, 2, 3, mix(poll(k), poll(k + 24), row % 1))
  }
  // A narrow split over the brow, with the longer pale strand on the near side.
  const start = m.shapes.length
  for (let i = -7; i <= 7; i++) {
    const f = i / 7,
      side = i < -2 ? -1 : 1
    const tip = 0.019 * Math.sin(i * 2.61)
    const lock = m.curl(
      [
        [-0.119, 0.089, 0.047 * f],
        [-0.049, 0.208 + tip, 0.066 * f],
        [0.066, 0.207 + tip, 0.075 * f],
        [0.151, 0.158 + tip, 0.061 * f + 0.054 * side],
        [0.202, 0.085 + tip, 0.047 * f + 0.096 * side],
        [0.237 + tip, 0.022 + tip - 0.042 * side, 0.028 * f + 0.147 * side],
      ],
      [0.012, 0.023, 0.024, 0.018, 0.009, 0.0003],
      tone(i % 4 ? 0xf5e8cc : 0xc8ac8a, 0.986 + 0.081 * Math.cos(i * 3.48)),
      16,
      5
    )
    bind(lock, 4, fringe, (x) => ease(x, 0.006, 0.214))
  }
  placeParts(m, start, [beast.reach, beast.eye, 0], [0, yaw, 0])
}

// The white is confined to the lips and the nostrils. Keep the dark
// crescent of each opening inside its pale raised rim.
function face(g, joint, beast) {
  const { position: p, color: c, joints: j } = g.attributes
  const dye = color(0),
    deep = color(0x52382b)
  const skull = joint === 4 && p.count > 1000
  const { reach, eye } = beast
  g.translate(-reach, -eye, 0).rotateY(0.086)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    dye.fromBufferAttribute(c, i)
    if (joint === 6 || joint === 7) {
      const tip = ease(y, 0.093, 0.345)
      p.setXYZ(i, x + tip * (z > 0 ? 0.021 : 0.119), y + 0.034 * tip, z * (0.92 - 0.056 * tip))
      dye.lerp(red, 0.19 + 0.44 * tip)
    } else {
      const bridge = ease(x, 0.146, 0.599)
      const arch = bell((x - 0.359) / 0.103) * ease(y + 0.57 * x, 0.031, 0.121)
      const cheek = bell((x - 0.042) / 0.131) * bell((y + 0.153) / 0.093)
      const pad = bell((x - 0.543) / 0.107) * bell((y + 0.27) / 0.097)
      p.setXYZ(
        i,
        x - 0.105 * bridge + 0.014 * arch,
        y - 0.157 * bridge + 0.021 * arch,
        z * (0.914 - 0.124 * bridge + 0.092 * pad + 0.086 * cheek)
      )
      if (joint === 4) {
        j.setXYZ(i, 4, nose, Math.round(255 * clamp(1.57 * pad) * ease(Math.abs(z), 0.022, 0.076)))
      }
      if (skull || joint === 5) {
        const line = x - 0.29 * (y + 0.296) + 0.016 * Math.sin(39 * z + 9 * y) + 0.009 * Math.cos(62 * y)
        const white = ease(line, 0.411, 0.482)
        const dx = x - 0.543,
          dy = y + 0.27
        const hollow = bell((0.65 * dx - 0.76 * dy) / 0.056) * bell((0.76 * dx + 0.65 * dy) / 0.031)
        const socket = bell((x - 0.113) / 0.102) * bell(y / 0.069) * ease(Math.abs(z), 0.116, 0.196)
        dye
          .lerp(red, 0.664)
          .lerp(sun, 0.236 * cheek + 0.18 * arch)
          .lerp(shade, 0.54 * socket)
          .lerp(chalk, 0.94 * white)
          .lerp(deep, clamp(1.44 * hollow) * ease(Math.abs(z), 0.051, 0.11))
          .multiplyScalar(1 - 0.156 * ease(-y, 0.323, 0.456) + 0.024 * Math.sin(84 * x + 43 * z))
      } else if (joint === 4 && x > 0.444 && dye.r > 0.37) {
        dye.lerp(flax, 0.744)
      }
    }
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  g.rotateY(yaw).translate(reach, eye + rise, 0)
}

export function copper(m, beast) {
  coat(m.shapes[0])
  m.shapes = m.shapes.filter((g) => {
    const { position: p, joints: j, color: c } = g.attributes
    const joint = j.getX(0)
    if (joint === 2 && j.getY(0) === 4) return false
    if (joint >= 4 && joint <= 9) face(g, joint, beast)
    if (joint === 10) {
      const dye = color(0)
      for (let i = 0; i < p.count; i++) {
        const light = 0.073 * Math.cos(69 * p.getZ(i) - 5 * p.getY(i))
        dye.fromBufferAttribute(c, i).lerp(flax, 0.51 + light + 0.24 * ease(p.getY(i), 0.42, 1.53))
        c.setXYZ(i, dye.r, dye.g, dye.b)
      }
    }
    return true
  })
  beast.eye += rise
  hair(m, beast)
  beast.voice = ['huff', 11.8, 0.163, 19.3, 1.114, 'whinny']
  beast.voiceCue = [beast.voice[3], 6.12]
  beast.voicePoint = [beast.reach + 0.426, beast.eye - 0.42, 0.119]
  beast.voiceJoint = 4
}

export function react(a, t) {
  const { b, beast, id, phase } = a
  const {
    reach,
    eye,
    voice,
    voiceCue: [period, at],
  } = beast
  const cycle = Math.floor(t / period)
  const s = ((t % period) - at) * voice[4] * cueSpeed(id, cycle)
  const neigh = cycle % 3 === 1
  const f = 20 * s,
    k = Math.floor(f),
    env = cuts.whinny[2]
  const note = neigh ? mix(env[k] ?? 0, env[k + 1] ?? 0, f - k) : 0
  const intake = pulse(s, -0.714, -0.26, -0.094, 0.144)
  const puff = neigh ? 0 : pulse(s, -0.057, 0.198, 0.604, 1.418)
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const flare = 0.033 * breath + 0.064 * intake + 0.139 * puff + 0.102 * note
  const [x, y, z] = beast.voicePoint
  b[nose]
    .makeScale(1 + flare, 1 + 1.32 * flare, 1 + flare)
    .setPosition(-x * flare, -y * 1.32 * flare, -z * flare)
    .premultiply(b[4])
  pivot(
    b[5],
    b[4],
    [reach + 0.084, eye - 0.161, 0.024],
    0.041 * note,
    0,
    -0.155 * note - 0.016 * puff - 0.007 * breath
  )
  const stride = (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const swing = Math.sin(2 * stride - 1.17) * (a.gaitWeight ?? 1)
  pivot(
    b[fringe],
    b[4],
    [reach, eye + 0.172, 0],
    0.071 * swing,
    0.085 * intake,
    0.112 * swing - 0.069 * puff
  )
  const close = Math.max(blink(t, id + 33), 0.65 * pulse(s, 0.014, 0.121, 0.169, 0.486) * puff)
  for (const d of [-1, 1]) {
    const listening = pulse(s + 0.16 * d, -0.885, -0.334, 0.786, 1.921)
    const twitch = pulse((t + phase) % (4.325 + 0.65 * d), 0.976, 1.113, 1.228, 1.46)
    const turn = drift(t, id, 19 + d, 1.914)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.09 - 0.033 * d, eye + 0.098, d * 0.117 - 0.026],
      d * (0.243 * twitch - 0.114 * listening),
      d * (0.287 * turn + 0.32 * twitch),
      0.264 * twitch - 0.17 * listening + 0.096 * turn
    )
    b[d < 0 ? 8 : 9]
      .makeScale(1, 1 - 0.946 * close, 1)
      .setPosition(0, (eye - 0.003) * 0.946 * close, -d * 0.011 * close)
      .premultiply(b[4])
  }
}
