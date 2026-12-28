import { cueSpeed } from '../events.js'
import { MathUtils, Matrix4 } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, mix } from '../../paint.js'
import { bind, drift, pivot, pulse, random } from '../rig.js'
import { placeParts } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const chalk = color(0xfff6df),
  silver = color(0xd4d5ca),
  slate = color(0x75828b),
  fawn = color(0xc3a588),
  smoke = color(0x454249)
const rise = 0.138,
  tuck = 0.071,
  yaw = -0.086
const nostrils = [24, 25],
  forelock = 26

// Pale centres in rings of blue-grey hair. Stagger the rows, bending
// them around the haunch and breaking up the rims on the two sides.
function dapples(dye, x, y, z, strength) {
  const v = 5.7 * y + 0.91 * x + 0.26 * Math.sin(7 * x - 4 * z)
  const row = Math.round(v)
  const u = 4.94 * x + 0.5 * row + 0.21 * Math.sin(13 * y + 7 * z)
  const seed = 23 * row + Math.round(u) + Math.sign(z) * 208
  const dx = u - Math.round(u) + 0.29 * (random(seed) - 0.5)
  const dy = v - row + 0.26 * (random(seed, 1) - 0.5)
  const r = Math.hypot(dx, dy) * (0.82 + 0.36 * random(seed, 2))
  const rim = bell((r - 0.385) / 0.142)
  const light = bell(r / 0.26)
  return dye.lerp(slate, strength * (0.16 + 0.46 * rim)).lerp(chalk, strength * light)
}

function coat(g) {
  const { position: p, color: c } = g.attributes
  const tint = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    // The seat and both inner thighs rest on the original back. Carry
    // the swell of the neck forward of the hands, up to a short poll.
    const free = Math.max(ease(Math.abs(x + 0.071), 0.46, 0.637), 1 - ease(y, 1.05, 1.36))
    const side = ease(Math.abs(z), 0.019, 0.254) * ease(y, 0.41, 0.892)
    const neck = ease(x, 0.394, 0.86) * ease(y, 1.41, 2.157)
    const crest = bell((x - 0.751) / 0.207) * ease(y, 1.647, 2.056) * ease(x, 0.404, 0.59)
    const throat = ease(x, 1.021, 1.248) * bell((y - 1.88) / 0.216)
    const cord = bell((x - 0.963 - 0.52 * (y - 1.88)) / 0.096) * neck
    const blade = bell((x - 0.619 + 0.425 * (y - 1.275)) / 0.148) * bell((y - 1.278) / 0.31)
    const elbow = bell((x - 0.439 + 0.28 * (y - 1.24)) / 0.097) * bell((y - 1.088) / 0.234)
    const thigh = bell((x + 0.799 - 0.247 * (y - 1.28)) / 0.208) * bell((y - 1.282) / 0.373)
    const flank = bell((x + 0.418 + 0.317 * (y - 1.22)) / 0.138) * bell((y - 1.224) / 0.273)
    const belly = bell((x + 0.178) / 0.407) * bell((y - 0.898) / 0.21)
    const muscle = 0.032 * thigh + 0.026 * blade - 0.021 * flank - 0.018 * elbow
    p.setXYZ(
      i,
      x - tuck * neck - 0.063 * crest - 0.053 * throat,
      y + rise * neck + 0.107 * crest + free * (0.067 * belly + 0.038 * thigh),
      z * (1 + 0.131 * crest - 0.154 * neck) + Math.sign(z) * side * (free * muscle + 0.022 * cord)
    )
    const dark = 1 - ease(y + 0.052 * Math.cos(9 * x + 11 * z), 0.201, 0.914)
    const grain = Math.sin(41 * x + 15 * y - 9 * z) * Math.cos(37 * y + 11 * z)
    tint
      .fromBufferAttribute(c, i)
      .lerp(silver, 0.72)
      .lerp(fawn, 0.39 * belly + 0.23 * throat + 0.29 * elbow)
      .lerp(slate, 0.32 * flank + 0.49 * dark)
      .lerp(smoke, 0.64 * dark ** 2)
      .lerp(chalk, 0.31 * (blade + thigh + cord) + 0.35 * crest)
    const field = side * clamp(0.27 + 0.96 * thigh + 0.46 * flank + 0.51 * blade - 0.21 * neck)
    dapples(tint, x, y, z, field).multiplyScalar(1.012 + 0.036 * grain)
    c.setXYZ(i, tint.r, tint.g, tint.b)
  }
  g.computeVertexNormals()
}

// A smoky muzzle with a convex bridge, a broad cheek under the orbit
// and a little pink at the lower lip. Work in the skull's local frame
// so the same shaping reaches the nostril folds, lids and whiskers.
function face(g, joint, beast) {
  const { position: p, color: c, joints: j } = g.attributes
  const skull = joint === 4 && p.count > 1000
  const tint = color(0),
    rose = color(0xc28d81)
  g.translate(-beast.reach, -beast.eye, 0).rotateY(-yaw)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    tint.fromBufferAttribute(c, i)
    if (joint === 6 || joint === 7) {
      // One ear cups towards the bank. The other points along the track.
      const d = Math.sign(z),
        f = clamp((y - 0.081) / 0.268)
      const spread = Math.abs(z) - 0.132 - 0.092 * f
      const bowl = x + 0.096 + 0.11 * f + 0.044 * Math.sin(Math.PI * f)
      const turn = (d > 0 ? 0.52 : 0.14) * ease(f, 0, 0.42)
      p.setXYZ(
        i,
        -0.096 +
          (0.055 - 0.051 * d) * f -
          0.028 * Math.sin(Math.PI * f) +
          bowl * Math.cos(turn) -
          spread * Math.sin(turn),
        y + 0.026 * f - 0.013 * d * f,
        d * (0.132 + (0.055 + d * 0.033) * f + spread * Math.cos(turn) + bowl * Math.sin(turn))
      )
      tint.lerp(slate, 0.22).lerp(smoke, 0.88 * ease(f + 0.035 * Math.sin(z * 81), 0.65, 1))
    } else {
      const bridge = ease(x, 0.163, 0.624)
      const ridge = bell((x - 0.357) / 0.126) * ease(y + 0.54 * x, 0.012, 0.141)
      const cheek = bell((x - 0.007) / 0.143) * bell((y + 0.162) / 0.082)
      const pad = bell((x - 0.543) / 0.089) * bell((y + 0.27) / 0.091)
      p.setXYZ(
        i,
        x - 0.105 * bridge + 0.014 * ridge,
        y - 0.174 * bridge + 0.031 * ridge,
        z * (0.941 - 0.128 * bridge + 0.15 * pad + 0.084 * cheek)
      )
      if (joint === 4) {
        const flare = clamp(1.67 * pad) * ease(Math.abs(z), 0.034, 0.084)
        j.setXYZ(i, 4, nostrils[z < 0 ? 0 : 1], Math.round(255 * flare))
      }
      if (skull || joint === 5) {
        const socket = bell((x - 0.095) / 0.152) * bell((y + 0.008) / 0.084)
        const mask = ease(x - 0.245 * y + 0.012 * Math.sin(53 * z), 0.436, 0.652)
        const lip = bell((x - 0.61) / 0.058) * bell((y + 0.373) / 0.052)
        const fleck = Math.sin(121 * x + 41 * z) * Math.cos(138 * y + 57 * x)
        tint
          .lerp(silver, 0.58 * (1 - mask))
          .lerp(chalk, 0.44 * ridge + 0.18 * cheek)
          .lerp(slate, 0.61 * socket)
          .lerp(smoke, 0.55 * mask * (1 - pad))
          .lerp(rose, 0.69 * lip)
          .multiplyScalar(1 + 0.053 * fleck)
      } else if (joint === 4 && tint.r > 0.46) tint.lerp(slate, x > 0.411 ? 0.68 : 0.34)
    }
    c.setXYZ(i, tint.r, tint.g, tint.b)
  }
  g.computeVertexNormals()
  g.rotateY(yaw).translate(beast.reach - tuck, beast.eye + rise, 0)
}

// Charcoal undercoat, a silver streak down the outside of each wave
// and pale ends that catch the light as the hair rolls over.
function hair(i, root, length) {
  const base = color(i % 5 ? 0x656264 : 0x35343a)
  const light = i % 4 ? silver : chalk
  const amount = 0.72 + 0.16 * Math.cos(3.74 * i)
  return (x, y, z) => {
    const bleach = ease(root - y, -0.081, length)
    const streak = Math.sin(27 * y + 51 * z + x * 14)
    return base.clone().lerp(light, amount * (0.22 + 0.78 * bleach) + 0.091 * streak)
  }
}

function mane(m, beast) {
  const { position: p, joints: j } = m.shapes[0].attributes
  const poll = (k) => (j.getX(k) === 3 ? 255 - j.getZ(k) : j.getZ(k)) / 255
  for (let i = 0; i < 46; i++) {
    const u = i / 45,
      row = 12.85 + 4.1 * u,
      k = Math.floor(row) * 24
    const x = mix(p.getX(k), p.getX(k + 24), row % 1)
    const y = mix(p.getY(k), p.getY(k + 24), row % 1)
    const d = i % 4 ? -1 : 1
    const wave = Math.sin(20 * u + 0.27)
    const w = d * (0.266 - 0.119 * u + 0.011 * wave)
    const fall = (0.159 + 0.214 * u + 0.05 * wave) * (d < 0 ? 1 : 0.65)
    const trail = 0.047 + 0.166 * u + 0.028 * Math.cos(i * 2.6)
    const lock = m.curl(
      [
        [x + 0.039, y - 0.052, 0],
        [x - 0.008, y + 0.072 + 0.017 * wave, 0.25 * w],
        [x - trail * 0.46, y + 0.048, 0.62 * w],
        [x - trail * 0.68, y - fall * 0.24, 0.98 * w],
        [x - trail * 0.44, y - fall * 0.64, 1.14 * w],
        [x - trail * 0.7, y - fall, 1.25 * w],
        [x - trail, y - fall * 0.96, 1.29 * w],
      ],
      [0.017, 0.034, 0.037, 0.031, 0.023, 0.012, 0.0006],
      hair(i, y, fall),
      20,
      6
    )
    bind(lock, 2, 3, mix(poll(k), poll(k + 24), row % 1))
  }
  const start = m.shapes.length
  for (let i = -7; i <= 7; i++) {
    const u = i / 7,
      f = 0.023 * Math.sin(i * 3.69)
    const curl = m.curl(
      [
        [-0.118, 0.093, 0.04 * u],
        [-0.051, 0.209 + f, 0.052 * u],
        [0.053, 0.227 + f, 0.078 * u],
        [0.176, 0.159 + f, 0.067 * u + 0.056],
        [0.218, 0.057, 0.039 * u + 0.126],
        [0.202 + f, -0.012 + 0.036 * u, 0.024 * u + 0.196],
      ],
      [0.013, 0.024, 0.026, 0.02, 0.014, 0.0004],
      hair(i, 0.207, 0.215),
      16,
      6
    )
    bind(curl, 4, forelock, (x) => ease(x, 0.036, 0.218))
  }
  placeParts(m, start, [beast.reach, beast.eye, 0], [0, yaw, 0])
}

function tail(m) {
  for (let i = 0; i < 32; i++) {
    const a = i * 2.399,
      r = Math.sqrt(i / 31)
    const x = 0.105 * r * Math.cos(a),
      z = 0.127 * r * Math.sin(a)
    const f = 0.059 * Math.sin(i * 4.11)
    const strand = m.curl(
      [
        [-0.96, 1.571, 0.54 * z],
        [-1.154, 1.631 + 0.76 * x, 0.84 * z],
        [-1.302 + x, 1.432 + 0.52 * x, z],
        [-1.335 + x, 1.147, 1.13 * z - 0.035],
        [-1.288 + x, 0.882, 1.24 * z + 0.028],
        [-1.392 + x, 0.594 + f, 1.28 * z + 0.086],
        [-1.439 + x + f, 0.402 + f, 1.14 * z + 0.19],
        [-1.516 + x + f, 0.348 + f + x * 0.43, 0.91 * z + 0.234],
      ],
      [0.021, 0.048, 0.044, 0.037, 0.033, 0.028, 0.013, 0.0004],
      hair(i, 1.58, 1.06 + f),
      26,
      6
    )
    bind(strand, 10, 11, (x, y) => 1 - ease(y, 0.95, 1.394))
  }
}

export function pearl(m, beast) {
  coat(m.shapes[0])
  const tint = color(0)
  m.shapes = m.shapes.filter((g) => {
    const { position: p, color: c, joints: j } = g.attributes
    const joint = j.getX(0)
    if ((joint === 2 && j.getY(0) === 4) || joint === 10) return false
    if (joint >= 4 && joint <= 9) face(g, joint, beast)
    if (joint >= 12 && p.getY(0) > 0.04) {
      for (let i = 0; i < p.count; i++) {
        tint.fromBufferAttribute(c, i).lerp(smoke, 0.69)
        c.setXYZ(i, tint.r, tint.g, tint.b)
      }
    }
    return true
  })
  beast.reach -= tuck
  beast.eye += rise
  mane(m, beast)
  tail(m)
  beast.voice = ['whinny', 12.4, 0.181, 18.7, 0.836, 'huff']
  beast.voiceCue = [beast.voice[3], 2.96]
  beast.voicePoint = [beast.reach + 0.449, beast.eye - 0.43, 0.039]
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
    voicePoint,
    voiceCue: [period, cue],
  } = beast
  const cycle = Math.floor(t / period)
  const s = ((t % period) - cue) * voice[4] * cueSpeed(id, cycle)
  const huff = cycle % 3 === 1
  const f = 20 * s,
    i = Math.floor(f),
    env = cuts.whinny[2]
  const note = huff ? 0 : mix(env[i] ?? 0, env[i + 1] ?? 0, f - i)
  const draw = pulse(s, -0.72, -0.29, -0.152, 0.19)
  const puff = huff ? pulse(s, -0.048, 0.247, 0.715, 1.53) : 0
  const lift = huff ? 0 : pulse(s, -0.17, 0.428, 0.791, 2.34)
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const step = (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const bounce = Math.sin(2 * step - 0.61) * (a.gaitWeight ?? 1)
  // Reach up through the top of the neck on the sustained call. Carry
  // both blinking eyes with the head and leave the withers undisturbed.
  if (draw || lift || note || puff) {
    pivot(
      turn,
      b[3],
      [reach - 0.196, eye - 0.344, 0],
      -0.042 * lift,
      0.128 * lift - 0.072 * puff,
      0.112 * lift + 0.039 * note - 0.065 * draw - 0.095 * puff
    )
    turn.multiply(inverse.copy(b[3]).invert())
    for (const j of [3, 4, 8, 9]) b[j].premultiply(turn)
  }
  pivot(b[5], b[4], [reach + 0.084, eye - 0.173, 0], 0, 0, -0.144 * note - 0.012 * lift - 0.008 * breath)
  pivot(
    b[forelock],
    b[4],
    [reach, eye + 0.19, 0],
    0.071 * bounce,
    0.097 * bounce,
    0.143 * lift - 0.074 * bounce
  )
  const [x, y, z] = voicePoint
  for (const d of [-1, 1]) {
    const flare = 0.028 * breath + 0.073 * draw + 0.104 * note + 0.148 * puff
    const u = x - 0.011 * d,
      v = z + 0.132 * d
    b[nostrils[d < 0 ? 0 : 1]]
      .makeScale(1 + flare, 1 + 1.56 * flare, 1 + flare)
      .setPosition(-u * flare, -y * 1.56 * flare, (0.106 * d - v) * flare)
      .premultiply(b[4])
    // The near ear turns back just before the other, then both prick.
    const listen = drift(t, id, 31 + d, 2.061, 0.287)
    const flick = pulse((t + phase) % (4.78 + 0.58 * d), 1.53, 1.656, 1.793, 2.11)
    const back = pulse(s + 0.106 * d, -1.423, -1.09, -0.851, -0.259)
    const prick = pulse(s + 0.086 * d, -0.581, -0.139, 0.778, 2.127)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.097 - 0.011 * d, eye + 0.104, 0.132 * d],
      d * (0.126 * listen + 0.291 * flick + 0.193 * back - 0.094 * prick),
      d * (0.27 * listen - 0.521 * flick - 0.879 * back + 0.174 * prick),
      0.129 * listen + 0.298 * flick + 0.323 * back - 0.164 * prick
    )
  }
}
