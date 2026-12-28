import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { color, clamp, mix } from '../../paint.js'
import { bind, drift, pivot, pulse, random } from '../rig.js'
import { tone } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const flax = color(0xfff4d9),
  dunGrey = color(0xc2ae8b),
  sepia = color(0x76604b),
  soot = color(0x362e27)
const nostril = 24

// Narrow dorsal line and the two arms of the cross over the shoulder blades.
function hide(g) {
  const { position: p, color: c } = g.attributes
  const tint = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const side = ease(Math.abs(z), 0.03, 0.23)
    const blade = bell((x - 0.547 + 0.42 * (y - 1.38)) / 0.164) * bell((y - 1.38) / 0.27)
    const hollow = bell((x + 0.445 + 0.28 * (y - 1.24)) / 0.139) * bell((y - 1.24) / 0.265)
    const neck = ease(x, 0.34, 0.86) * ease(y, 1.4, 2.11)
    const stripe = bell(z / 0.046) * ease(y, 1.33, 1.62)
    const cross = bell((x - 0.374 - 0.21 * (1.77 - y) + 0.036 * z) / 0.066) * ease(y, 1.16, 1.72)
    const belly = bell(x / 0.553) * bell((y - 0.891) / 0.247)
    const bars = bell((y - 0.528) / 0.151) * (0.5 + 0.5 * Math.cos(53 * y + 11 * z - 7 * x))
    const fleck = Math.sin(38 * x - 12 * z + 2 * Math.cos(16 * y)) * Math.cos(32 * y + 7 * x)
    p.setXYZ(
      i,
      x,
      y + 0.022 * belly,
      z * (1 - 0.096 * neck) + Math.sign(z) * side * (0.024 * blade - 0.018 * hollow)
    )
    tint
      .fromBufferAttribute(c, i)
      .lerp(dunGrey, 0.31 + 0.28 * neck)
      .lerp(flax, 0.79 * belly + 0.26 * blade)
      .lerp(sepia, 0.35 * hollow + 0.34 * bars + 0.28 * (1 - ease(y, 0.26, 0.82)))
      .lerp(soot, Math.max(0.88 * stripe, 0.63 * cross))
      .multiplyScalar(1 + 0.055 * fleck)
    c.setXYZ(i, tint.r, tint.g, tint.b)
  }
  g.computeVertexNormals()
}

// Stiff salt-and-pepper bristles standing just above the crest. Interpolate
// the neck weights in bone order even where the two dominant joints swap.
function brush(m) {
  const { position: p, joints: j } = m.shapes[0].attributes
  const third = (k) => (j.getX(k) === 3 ? 255 - j.getZ(k) : j.getZ(k)) / 255
  for (let i = 0; i < 42; i++) {
    const t = i / 41,
      row = 12.25 + 4.73 * t,
      k = Math.floor(row) * 24
    const x = mix(p.getX(k), p.getX(k + 24), row % 1)
    const y = mix(p.getY(k), p.getY(k + 24), row % 1)
    const weight = mix(third(k), third(k + 24), row % 1)
    for (const d of [-1, 1]) {
      const z = d * (0.017 + 0.008 * Math.cos(1.54 * i))
      const length = 0.085 + 0.063 * Math.sin(Math.PI * t) + 0.021 * Math.cos(i * 4.32 + d)
      const g = m.curl(
        [
          [x + 0.036, y - 0.043, z],
          [x - 0.012, y + 0.018, z],
          [x - 0.61 * length, y + length * 0.57, z * 1.12],
          [x - 0.82 * length, y + length, z * 1.56],
        ],
        [0.014, 0.026, 0.019, 0.0008],
        tone(i % 6 ? 0x49392c : 0xa79374, 1 + 0.29 * Math.sin(3.58 * i + d)),
        9,
        5
      )
      bind(g, 2, 3, weight)
    }
  }
}

// A thin pale dock ending in a dark switch. Follow the two swish pivots.
function switchTail(m) {
  const base = m.shapes.length
  m.curl(
    [
      [-0.907, 1.53, 0],
      [-1.117, 1.535, 0],
      [-1.239, 1.341, 0],
      [-1.26, 1.063, 0.02],
      [-1.312, 0.719, 0.071],
    ],
    [0.052, 0.076, 0.052, 0.035, 0.011],
    (x, y) => color(0x4a392a).lerp(dunGrey, ease(y, 0.817, 1.26)),
    22,
    9
  )
  for (let i = 0; i < 19; i++) {
    const x = 0.057 * Math.cos(i * 2.4),
      z = 0.061 * Math.sin(i * 2.4)
    m.curl(
      [
        [-1.263, 1.041, 0.025],
        [-1.294 + x * 0.5, 0.825, 0.051 + z * 0.5],
        [-1.354 + x, 0.633, 0.088 + z],
        [-1.378 + x, 0.469 + z, 0.099 + z],
        [-1.454 + x, 0.325 + x + 0.6 * z, 0.173 + z * 0.61],
      ],
      [0.006, 0.018, 0.028, 0.017, 0.0005],
      tone(i % 5 ? 0x41342a : 0x836949, 1 + 0.19 * Math.cos(4.7 * i)),
      15,
      5
    )
  }
  for (const g of m.shapes.slice(base)) bind(g, 10, 11, (x, y) => ease(1.29 - y, -0.1, 0.41))
}

export function dun(m, beast) {
  hide(m.shapes[0])
  const { reach, eye } = beast
  const tint = color(0)
  m.shapes = m.shapes.filter((g) => {
    const { position: p, color: c, joints: j } = g.attributes
    const joint = j.getX(0)
    if ((joint === 2 && j.getY(0) === 4) || joint === 10) return false
    if (joint < 4 || joint > 9) return true
    const ear = joint === 6 || joint === 7
    const skull = joint === 4 && p.count > 1000
    g.translate(-reach, -eye, 0).rotateY(0.086)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        d = Math.sign(z)
      tint.fromBufferAttribute(c, i)
      if (ear) {
        // Twist the whole shell, including its rim and inner down, so one
        // ear faces forward and the other opens out towards the procession.
        const f = clamp((y - 0.081) / 0.566)
        const u = x + 0.096 + 0.11 * f + 0.044 * Math.sin(Math.PI * f)
        const v = (Math.abs(z) - 0.132 - 0.092 * f) * 1.14
        const turn = (d > 0 ? 0.64 : 0.31) * ease(f, 0, 0.4)
        p.setXYZ(
          i,
          -0.096 +
            (0.046 + 0.061 * d) * f -
            0.073 * Math.sin(Math.PI * f) +
            u * Math.cos(turn) -
            v * Math.sin(turn),
          y + 0.043 * f - 0.028 * d * f - 0.054 * f ** 6,
          d * (0.132 + 0.154 * f + u * Math.sin(turn) + v * Math.cos(turn))
        )
        tint
          .lerp(sepia, 0.23 + 0.11 * Math.sin(y * 47 + z * 18))
          .lerp(soot, 0.93 * ease(f + 0.032 * Math.cos(67 * z), 0.69, 0.954))
      } else {
        // Carve the bridge, broaden the nostril pad and tuck the chin
        // under it. All of the folds and whiskers share the same warp.
        const bridge = ease(x, 0.17, 0.592)
        const pad = bell((x - 0.548) / 0.096) * bell((y + 0.311) / 0.11)
        const cheek = bell((x - 0.014) / 0.124) * bell((y + 0.158) / 0.077)
        const ridge = bell((x - 0.337) / 0.142) * ease(y + 0.58 * x, 0.01, 0.145)
        const lip = ease(x, 0.335, 0.58) * ease(-y, 0.37, 0.44)
        p.setXYZ(
          i,
          x - 0.052 * bridge + 0.016 * lip + (joint === 5 ? 0.034 * bridge : 0),
          y - 0.095 * bridge + 0.019 * ridge + (joint === 5 ? 0.009 : 0.024) * lip,
          z * (0.946 + 0.169 * pad + 0.069 * cheek - 0.056 * ridge)
        )
        const dx = x - 0.543,
          dy = y + 0.27
        const opening = bell((0.65 * dx - 0.76 * dy) / 0.061) * bell((0.76 * dx + 0.65 * dy) / 0.035)
        if (joint === 4) {
          const flare = pad * ease(Math.abs(z), 0.033, 0.097)
          j.setXYZ(i, 4, nostril, Math.round(255 * clamp(1.78 * flare)))
        }
        if (skull || joint === 5) {
          const orbit = bell((x - 0.092) / 0.129) * bell(y / 0.087)
          const mask = ease(x - 0.28 * y + 0.012 * Math.cos(z * 56), 0.409, 0.59)
          const grain = Math.cos(88 * x + 17 * z) * Math.sin(92 * y + 33 * x)
          tint
            .lerp(dunGrey, 0.52)
            .lerp(sepia, 0.37 * ridge + 0.15 * cheek)
            .lerp(flax, Math.max(0.95 * orbit, 0.96 * mask))
            .lerp(sepia, 0.42 * lip)
            .lerp(soot, clamp(1.36 * opening) * ease(Math.abs(z), 0.03, 0.077))
            .multiplyScalar(1 + 0.047 * grain)
        } else if (x > 0.447 && tint.r > 0.47) tint.lerp(sepia, 0.61)
        else if (x < 0.22 && tint.r > 0.91 && tint.b < 0.91) tint.lerp(dunGrey, 0.75)
      }
      c.setXYZ(i, tint.r, tint.g, tint.b)
    }
    g.computeVertexNormals()
    g.rotateY(-0.086).translate(reach, eye, 0)
    return true
  })
  // A dark inner lip is only exposed as the jaw drops on the long call.
  const lip = m.oval(
    [reach + 0.492, eye - 0.433, 0.042],
    [0.082, 0.036, 0.074],
    0x572f29,
    [0, -0.086, -0.25],
    16
  )
  bind(lip, 5)
  brush(m)
  switchTail(m)
  beast.voice = ['bellow', 11.8, 0.183, 16.4, 1.363, 'huff']
  beast.voiceCue = [beast.voice[3], 9.19]
  beast.voicePoint = [reach + 0.503, eye - 0.362, 0.043]
  beast.voiceJoint = 4
}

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
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const env = cuts.bellow[2],
    k = Math.floor(20 * s)
  const huff = cycle % 3 === 1
  const call = huff ? 0 : mix(env[k] ?? 0, env[k + 1] ?? 0, 20 * s - k)
  const draw = pulse(s, -0.44, -0.027, 0.27, 0.63)
  const flare =
    0.026 * breath + 0.081 * draw + 0.089 * call + (huff ? 0.142 * pulse(s, 0, 0.29, 0.68, 1.46) : 0)
  const [x, y, z] = voicePoint
  b[nostril]
    .makeScale(1 + flare, 1 + flare, 1 + 0.7 * flare)
    .setPosition(-x * flare, -y * flare, -0.7 * z * flare)
    .premultiply(b[4])
  pivot(b[5], b[4], [reach + 0.112, eye - 0.183, 0], 0, 0, -0.168 * call - 0.026 * draw - 0.009 * breath)
  for (const d of [-1, 1]) {
    const listen = drift(t, id, 34 + d, 1.83, 0.24)
    const twitch = pulse((t + phase) % (4.34 + 0.72 * d), 1.24, 1.398, 1.486, 1.811)
    const prick = pulse(s + 0.127 * d, -0.72, -0.254, 0.713, 1.93)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.098 - 0.012 * d, eye + 0.11, 0.131 * d],
      d * (0.108 * listen + 0.339 * twitch - 0.112 * prick),
      d * (0.42 * listen + 0.23 * prick - 0.54 * twitch),
      0.152 * listen + 0.314 * twitch - 0.132 * prick
    )
  }
}
