import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, fb, mix, TAU } from '../../paint.js'
import { bind, drift, pivot, pulse, random } from '../rig.js'
import { placeParts, rings, tone } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const grey = color(0x737d83),
  silver = color(0xb9bdb4),
  chalk = color(0xf5e6c7),
  charcoal = color(0x292a2e)
const nose = 24,
  brows = 25

// A round, low belly and a blunt shoulder rising to a narrow poll.
// Retain the exact saddle and the volume under the rider's thighs.
function coat(g, bib) {
  const { position: p, color: c } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const side = ease(Math.abs(z), 0.06, 0.24)
    const throat = ease(x, 0.64, 1.07) * ease(y, 1.36, 2)
    const breast = bell((x - 1) / 0.23) * bell((y - 1.29) / 0.32)
    const blade = bell((x - 0.643 + 0.46 * (y - 1.3)) / 0.153) * bell((y - 1.28) / 0.322)
    const thigh = bell((x + 0.788 - 0.243 * (y - 1.28)) / 0.196) * bell((y - 1.3) / 0.282)
    const low = bell((x - 0.051) / 0.514) * bell((y - 0.846) / 0.211)
    const flank = bell((x + 0.437 + 0.339 * (y - 1.206)) / 0.146) * bell((y - 1.206) / 0.21)
    const dust = fb(8 * x, 11 * y, 9 * z)
    const boot = 1 - ease(y + 0.043 * dust, 0.217, 0.67)
    const spine = bell(z / 0.058) * ease(y, 1.44, 1.669)
    const shoulder = bell((x - 0.45 + 0.129 * (y - 1.615)) / 0.093) * ease(y, 1.152, 1.758)
    const rib = ease(1.488 - y, 0, 0.278) * side
    p.setXYZ(
      i,
      x + 0.036 * breast * ease(x, 0.48, 0.72) + 0.047 * throat,
      y - 0.059 * low * ease(1.34 - y, 0, 0.22),
      z * (1 - 0.113 * throat) + Math.sign(z) * rib * (0.032 * thigh + 0.026 * blade - 0.022 * flank)
    )
    dye
      .fromBufferAttribute(c, i)
      .lerp(grey, 0.863)
      .lerp(silver, clamp(0.364 * (thigh + blade) + 0.167 * side + 0.273 * throat))
      .lerp(charcoal, Math.max(0.826 * spine, 0.562 * shoulder, 0.787 * boot, 0.382 * flank))
      .lerp(
        chalk,
        bib
          ? 0.473 + 0.159 * dust
          : Math.max(0.839 * low, 0.529 * breast, 0.55 * bell((y - 0.723) / 0.152))
      )
      .multiplyScalar(1 + 0.152 * dust)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
}

// Model the cartilage as a rolled cup. One ear opens towards the file,
// the other listens ahead. The tips lean apart above the same narrow roots.
function ear(m, d) {
  const start = m.shapes.length
  const shell = (f, angle) => {
    const a = Math.cos(angle),
      b = -Math.sin(angle) * d
    const spread = Math.sin(Math.PI * f)
    const r = 0.036 * (1 - f) + 0.103 * spread ** 0.684 + 0.0005
    const u = r * (0.37 * a + (a > 0 ? 0.47 * b * b - 0.38 * a * spread : 0))
    const v = r * b
    const turn = (d > 0 ? 0.953 : 0.38) * ease(f, 0.02, 0.568)
    return [
      -0.095 + (0.132 * d - 0.012) * f - 0.049 * spread + u * Math.cos(turn) - v * Math.sin(turn),
      0.057 + (0.786 - 0.038 * d) * f - 0.225 * v,
      d * (0.119 + (0.197 + 0.044 * d) * f + u * Math.sin(turn) + v * Math.cos(turn)),
    ]
  }
  const lining = color(0xab6860)
  rings(
    m,
    34,
    32,
    (i, t) => shell(i / 33, t),
    (x, y, z, i) => {
      const f = Math.floor(i / 32) / 33,
        a = Math.cos((TAU * (i % 32)) / 32)
      const spots = fb(x * 18, y * 16, z * 24)
      const cap = ease(f + 0.116 * spots, 0.758, 0.976)
      return grey
        .clone()
        .lerp(lining, ease(a, 0.05, 0.83))
        .lerp(chalk, Math.max(0.83 * bell(a / 0.332), 0.814 * ease(spots, 0.187, 0.59)))
        .lerp(
          charcoal,
          Math.max(0.94 * cap, 0.858 * ease(-spots, 0.134, 0.475), ease(a, 0.21, 0.98) * (1 - f) * 0.77)
        )
    }
  )
  for (const side of [-1, 1]) {
    const rim = Array.from({ length: 16 }, (_, i) => shell(i / 15, side * 1.241))
    m.curl(
      rim,
      [0.006, 0.013, 0.011, 0.007, 0.0005],
      (x, y, z) =>
        silver
          .clone()
          .lerp(charcoal, clamp(0.35 + 0.74 * fb(17 * x, 26 * y, 19 * z) + ease(y, 0.56, 0.81))),
      25,
      6
    )
    for (let j = 0; j < 11; j++) {
      const f = 0.115 + j * 0.052
      const stroke = [
        shell(f, side * 1.24),
        shell(f + 0.037, side * 0.959),
        shell(f + 0.106, side * 0.646),
      ]
      stroke[1][0] += 0.019
      stroke[2][0] += 0.037
      m.curl(stroke, [0.003, 0.007, 0.0003], tone(0xe8d7b7, 0.81 + 0.147 * Math.sin(j * 8.1)), 6, 4)
    }
  }
  for (const g of m.shapes.slice(start)) bind(g, d < 0 ? 6 : 7)
}

// The short mane breaks into fans of stiff hair along the crest.
function mane(m) {
  const { position: p, joints: j } = m.shapes[0].attributes
  const weight = (k) => (j.getX(k) === 3 ? 255 - j.getZ(k) : j.getZ(k)) / 255
  for (let n = 0; n < 54; n++) {
    const t = n / 53,
      row = 12.66 + 4.27 * t,
      k = 24 * Math.floor(row)
    const x = mix(p.getX(k), p.getX(k + 24), row % 1)
    const y = mix(p.getY(k), p.getY(k + 24), row % 1)
    const fan = (n % 6) / 5,
      z = 0.037 * Math.sin(n * 2.38)
    const h = 0.078 + 0.051 * Math.sin(fan * Math.PI) + 0.06 * t
    const lock = m.curl(
      [
        [x + 0.041, y - 0.059, z * 0.43],
        [x - 0.013, y + 0.027, z * 0.76],
        [x - 0.063, y + h * 0.61, z],
        [x - 0.131 + 0.069 * fan, y + h, z * 1.44],
      ],
      [0.019, 0.037, 0.026, 0.001],
      tone(n % 7 ? 0x302f30 : 0x948e82, 1 + 0.23 * Math.sin(n * 4.25)),
      9,
      5
    )
    bind(lock, 2, 3, mix(weight(k), weight(k + 24), row % 1))
  }
}

// A thin curved dock and a thick dark brush with turned-out ends.
function tail(m) {
  const start = m.shapes.length
  m.curl(
    [
      [-0.934, 1.55, 0],
      [-1.152, 1.585, 0],
      [-1.274, 1.39, -0.017],
      [-1.307, 1.059, -0.068],
      [-1.388, 0.844, -0.094],
    ],
    [0.062, 0.076, 0.047, 0.034, 0.019],
    (x, y) => charcoal.clone().lerp(grey, ease(y, 0.85, 1.34)),
    20,
    9
  )
  for (let i = 0; i < 23; i++) {
    const u = Math.cos(i * 2.399),
      v = Math.sin(i * 2.399)
    const s = 0.069 * Math.sin(4.058 * i)
    m.curl(
      [
        [-1.302, 1.088, -0.063],
        [-1.361 + 0.037 * u, 0.896, -0.093 + 0.036 * v],
        [-1.48 + 0.078 * u, 0.727, -0.11 + 0.073 * v],
        [-1.534 + 0.072 * u, 0.532 + s, -0.118 + 0.08 * v],
        [-1.505 + 0.108 * u, 0.403 + s + 0.074 * u, -0.14 + 0.107 * v],
      ],
      [0.008, 0.025, 0.036, 0.023, 0.0007],
      tone(i % 6 ? 0x29282a : 0x656264, 1 + 0.26 * u),
      16,
      5
    )
  }
  for (const g of m.shapes.slice(start)) bind(g, 10, 11, (x, y) => 1 - ease(y, 0.917, 1.42))
}

function face(g, joint, beast) {
  const { position: p, color: c, joints: j } = g.attributes
  const skull = joint === 4 && p.count > 1000
  const dye = color(0)
  g.translate(-beast.reach, -beast.eye, 0).rotateY(0.086)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const bridge = ease(x, 0.173, 0.581)
    const cheek = bell((x - 0.016) / 0.121) * bell((y + 0.166) / 0.09)
    const brow = bell((x - 0.089) / 0.107) * bell((y - 0.088 + 3.07 * (x - 0.093) ** 2) / 0.037)
    const dx = x - 0.543,
      dy = y + 0.27
    const pad = bell(dx / 0.103) * bell(dy / 0.09)
    const side = ease(Math.abs(z), 0.041, 0.123)
    p.setXYZ(
      i,
      x - 0.082 * bridge + (joint === 5 ? 0.034 * bridge : 0),
      y - 0.168 * bridge,
      z * (1 + 0.067 * cheek + 0.144 * pad - 0.056 * bridge)
    )
    dye.fromBufferAttribute(c, i)
    if (joint === 4) {
      if (x > 0.296) j.setXYZ(i, 4, nose, Math.round(255 * clamp(1.57 * side * pad)))
      else j.setXYZ(i, 4, brows, Math.round(255 * clamp(1.44 * brow * side)))
    }
    if (skull || joint === 5) {
      const grain = fb(x * 39, y * 33, z * 37)
      const muzzle = ease(x - 0.31 * y + 0.025 * grain, 0.466, 0.604)
      const opening = bell((0.65 * dx - 0.76 * dy) / 0.059) * bell((0.76 * dx + 0.65 * dy) / 0.036)
      const orbit = bell((x - 0.116) / 0.134) * bell(y / 0.085)
      dye
        .lerp(grey, 0.868)
        .lerp(charcoal, 0.66 * orbit)
        .lerp(silver, 0.37 * cheek)
        .lerp(chalk, Math.max(clamp(1.239 * brow * side), 0.914 * muzzle))
        .lerp(charcoal, Math.max(clamp(1.717 * opening * side), 0.47 * ease(-y, 0.38, 0.447)))
        .multiplyScalar(1 + 0.116 * grain)
    } else if (joint === 4 && x < 0.21 && y > 0.034) dye.lerp(chalk, 0.95)
    else if (joint === 4 && x < 0.29) dye.lerp(grey, 0.58)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  g.rotateY(-0.086).translate(beast.reach + 0.047, beast.eye, 0)
}

export function slate(m, beast) {
  m.shapes = m.shapes.filter((g) => {
    const j = g.attributes.joints,
      joint = j.getX(0)
    if (joint === 6 || joint === 7 || joint === 10 || (joint === 2 && j.getY(0) === 4)) return false
    if (joint === 1 || joint === 2) coat(g, joint === 2)
    else if (joint >= 4 && joint <= 9) face(g, joint, beast)
    return true
  })
  beast.reach += 0.047
  const { reach, eye } = beast
  const start = m.shapes.length
  for (const d of [-1, 1]) ear(m, d)
  bind(m.oval([0.419, -0.508, 0], [0.116, 0.036, 0.084], 0x532c29, [0, 0, -0.47], 16), 5)
  placeParts(m, start, [reach, eye, 0], [0, -0.086, 0])
  mane(m)
  tail(m)
  beast.voice = ['huff', 11.6, 0.186, 17.3, 1.127, 'bellow']
  beast.voiceCue = [beast.voice[3], 4.21]
  beast.voicePoint = [reach + 0.462, eye - 0.435, 0.04]
  beast.voiceJoint = 4
}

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
  const bray = cycle % 3 === 1
  const k = Math.floor(s * 20),
    env = cuts.bellow[2]
  const note = bray
    ? mix(env[k] ?? 0, env[k + 1] ?? 0, s * 20 - k)
    : 0.53 * pulse(s, 0.108, 0.344, 0.408, 0.591) + pulse(s, 0.86, 1.069, 1.172, 1.528)
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  const intake = pulse(s, -0.688, -0.202, 0.062, 0.46)
  const flare = 0.035 * breath + 0.104 * intake + 0.121 * note
  const [x, y, z] = beast.voicePoint
  b[nose]
    .makeScale(1 + flare, 1 + flare, 1 + 0.718 * flare)
    .setPosition(-x * flare, -y * flare, -z * 0.718 * flare)
    .premultiply(b[4])
  pivot(
    b[5],
    b[4],
    [reach + 0.092, eye - 0.184, 0],
    0,
    0,
    -0.008 * breath - (bray ? 0.147 : 0.039) * note
  )
  pivot(
    b[brows],
    b[4],
    [reach + 0.178, eye + 0.056, 0],
    0,
    0,
    -0.075 * intake,
    0,
    0.014 * intake + 0.009 * note
  )
  const step = (a.rideTime ?? t) * (a.pace ?? 0) + phase
  for (const d of [-1, 1]) {
    const listen = drift(t, id, 37 + d, 2.54 + 0.19 * d, 0.328)
    const prick = pulse(s + 0.128 * d, -0.817, -0.36, 0.327, 1.41)
    const flick = pulse((t + phase) % (4.72 + 0.38 * d), 1.041, 1.16, 1.245, 1.623)
    const bounce = 0.044 * Math.sin(2 * step + 0.347 * d) * (a.gaitWeight ?? 1)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [reach - 0.095 - 0.01 * d, eye + 0.07, 0.113 * d],
      d * (0.113 * listen + 0.354 * flick - 0.175 * prick + 0.087 * note),
      d * (0.432 * listen + 0.276 * prick - 0.478 * flick),
      0.132 * listen + 0.212 * flick + 0.092 * note + bounce
    )
  }
}
