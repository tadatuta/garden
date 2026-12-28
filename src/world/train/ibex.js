import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { color, clamp, mix, TAU } from '../../paint.js'
import { bind, blink, drift, pivot, pulse } from '../rig.js'
import { rings } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const ash = color(0x958473),
  smoke = color(0x41352f),
  straw = color(0xe3d2ad),
  tawny = color(0xb08b63)
const beard = 24,
  scale = 0.88,
  yaw = -0.086,
  reachShift = 0.078

function fleece(g) {
  const { position: p, color: c } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const grain = Math.sin(39 * x - 18 * y + 3 * Math.cos(12 * z)) * Math.cos(28 * y + 5 * x)
    const side = ease(Math.abs(z), 0.039, 0.245)
    const neck = ease(x, 0.45, 0.79) * ease(y, 1.49, 2.086)
    const blade = bell((x - 0.55 + 0.405 * (y - 1.39)) / 0.152) * bell((y - 1.33) / 0.31)
    const tuck = bell((x + 0.33) / 0.304) * bell((y - 0.96) / 0.204)
    const brisket = bell((x - 1.069) / 0.238) * bell((y - 1.45) / 0.297)
    const flank = bell((x + 0.075) / 0.597) * bell((y - 1.092 + 0.092 * x + 0.019 * grain) / 0.071)
    const belly = bell(x / 0.576) * (1 - ease(y + 0.035 * grain, 0.911, 1.102))
    const bib = ease(x + 0.023 * grain, 0.936, 1.13) * ease(y, 1.28, 1.738)
    const stripe = bell(z / 0.063) * ease(y, 1.551, 1.716)
    const shin = (1 - ease(y, 0.35, 0.925)) * ease(Math.abs(z), 0.183, 0.289)
    p.setXYZ(
      i,
      x + reachShift * neck + 0.05 * brisket,
      y + 0.06 * tuck - 0.034 * brisket,
      z + Math.sign(z) * side * (0.023 * blade + 0.021 * neck - 0.014 * tuck)
    )
    dye
      .fromBufferAttribute(c, i)
      .lerp(ash, 0.76)
      .lerp(tawny, 0.6 * blade + 0.27 * brisket)
      .lerp(smoke, clamp(0.58 * neck + 0.65 * stripe + 0.61 * flank + 0.79 * shin))
      .lerp(straw, Math.max(0.88 * belly, 0.67 * bib, 0.44 * bell((y - 0.554) / 0.072)))
      .multiplyScalar(1 + 0.104 * grain)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
}

// The two leaves of the hoof part at the toe but meet below the pastern.
function split(m, g) {
  const x = g.attributes.position.getX(0),
    z = g.attributes.position.getZ(0)
  for (const d of [-1, 1]) {
    const toe = g.clone(),
      p = toe.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) - x,
        y = p.getY(i)
      const spread = ease(u, -0.074, 0.079) * (1 - ease(y, 0, 0.124))
      p.setXYZ(
        i,
        x + u * 1.12,
        y,
        z + d * (0.023 + 0.016 * spread) + (p.getZ(i) - z) * (0.57 - 0.196 * spread)
      )
    }
    toe.computeVertexNormals()
    m.shapes.push(toe)
  }
}

// A sickle with a flattened leading face. The growth knots thin out as
// they round the outer curve, leaving a smooth polished point.
function horn(m, d) {
  const n = m.world.cpu ? 10 : 16
  const rows = m.world.cpu ? 72 : 108
  const ridge = (t) =>
    bell((1 - Math.cos(TAU * (11 * t + 1.4 * t * t + 0.037 * d))) / 0.86) * (1 - ease(t, 0.62, 0.95))
  const g = rings(
    m,
    rows + 1,
    n,
    (i, a) => {
      const t = i / rows,
        theta = 2.17 * t - 0.143
      const front = Math.sin(a)
      const r = 0.099 * (1 - t) ** 0.675 + 0.0005
      const profile = r * (1 + 0.093 * Math.sin(3 * a) + ridge(t) * (0.099 + 0.147 * Math.max(0, front)))
      const offset = profile * front
      return [
        -0.012 + 0.517 * (Math.cos(theta) - 1) + Math.cos(theta) * offset,
        0.109 + (0.595 + 0.016 * d) * (Math.sin(theta) + 0.143) + Math.sin(theta) * offset,
        d * (0.109 + 0.355 * t + 0.049 * Math.sin(4 * t)) + 0.751 * profile * Math.cos(a),
      ]
    },
    (x, y, z, i) => {
      const t = Math.floor(i / n) / rows,
        a = (TAU * (i % n)) / n
      return color(0x352c26)
        .lerp(tawny, 0.49 + 0.094 * Math.cos(a * 4) - 0.38 * t)
        .lerp(straw, 0.32 * ridge(t) + 0.19 * ease(t, 0.87, 1))
    }
  )
  bind(g, 4)
}

function amberEye(m, d) {
  const joint = d < 0 ? 8 : 9
  const lens = (point, radii, dye) => bind(m.oval(point, radii, dye, [0, 0.19 * d, 0], 16), joint)
  lens([0.105, -0.002, 0.23 * d], [0.064, 0.039, 0.025], 0x231916)
  lens([0.117, -0.002, 0.244 * d], [0.046, 0.034, 0.015], (x, y) =>
    color(0x875024).lerp(straw, 0.52 * ease(-y, -0.017, 0.03) + 0.09 * Math.cos(x * 441))
  )
  // Broaden the ends of the pupil into a horizontal slot.
  const pupil = lens([0.12, 0, 0.253 * d], [0.036, 0.01, 0.009], 0x191513)
  const p = pupil.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    p.setY(i, Math.sign(y) * 0.01 * (Math.abs(y) * 100) ** 0.56)
  }
  pupil.computeVertexNormals()
  lens([0.136, 0.014, 0.256 * d], [0.007, 0.006, 0.005], 0xfff9e5)
}

function locks(m) {
  const count = m.world.cpu ? 15 : 27
  for (let i = 0; i < count; i++) {
    const f = (2 * i) / (count - 1) - 1,
      z = 0.078 * f
    const wave = Math.sin(3.81 * i),
      x = 0.32 + 0.049 * Math.cos(2.4 * i)
    const length = 0.421 - 0.172 * f * f + 0.049 * wave
    const path = Array.from({ length: 7 }, (_, j) => {
      const t = j / 6
      return [
        x + 0.032 * Math.sin(5 * t) - 0.097 * t * t + 0.019 * wave * t,
        -0.379 - length * t,
        z * (1.03 + 0.19 * Math.sin(4 * t)) + 0.024 * t * Math.sin(7 * t + 2 * f),
      ]
    })
    const g = m.curl(
      path,
      [0.014, 0.026, 0.022, 0.015, 0.007, 0.0005],
      (x, y) =>
        color(0x3a3029).lerp(i % 5 ? ash : straw, 0.19 + 0.306 * ease(-y, 0.394, 0.82) + 0.15 * wave),
      15,
      5
    )
    bind(g, 5, beard, (_, y) => ease(-y, 0.429, 0.705))
  }
}

export function ibex(m, beast) {
  const { reach, eye } = beast
  const hooves = [],
    dye = color(0)
  m.shapes = m.shapes.filter((g) => {
    const { position: p, color: c, joints: j } = g.attributes
    const joint = j.getX(0)
    if (joint === 1 || joint === 2) fleece(g)
    if (joint >= 12 && p.getY(0) < 0.03) {
      hooves.push(g)
      return false
    }
    if (joint === 10) {
      g.translate(0.961, -1.529, 0).rotateZ(-1.28).translate(-0.961, 1.529, 0)
      for (let i = 0; i < p.count; i++) {
        dye.copy(straw).lerp(smoke, ease(-p.getX(i), 0.967, 1.082))
        c.setXYZ(i, dye.r, dye.g, dye.b)
      }
    }
    if (joint < 4 || joint > 9) return true
    if (joint >= 8 && g.type !== 'TubeGeometry') return false
    g.translate(-reach, -eye, 0)
      .rotateY(-yaw)
      .scale(1 / scale, 1 / scale, 1 / scale)
    if (joint === 4) {
      g.computeBoundingBox()
      if (g.boundingBox.max.y > 0.371 || g.boundingBox.min.y < -0.488) return false
    }
    const skull = joint === 4 && p.count > 1000
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      dye.fromBufferAttribute(c, i)
      if (joint === 6 || joint === 7) {
        const tip = ease(Math.abs(z), 0.133, 0.513)
        p.setXYZ(i, x - 0.082 * tip, y - 0.114 * tip, z * (1 - 0.126 * tip))
        dye.lerp(ash, 0.25).lerp(smoke, 0.69 * tip ** 3)
      } else {
        const nose = ease(x, 0.197, 0.555)
        const bridge = bell((x - 0.307) / 0.114) * ease(y + 0.57 * x, -0.031, 0.165)
        p.setXYZ(i, x - 0.061 * nose, y - 0.052 * nose + 0.028 * bridge, z * (1 - 0.224 * nose))
        if (skull || joint === 5) {
          const stripe = bell((y + 0.69 * x - 0.047) / 0.048) * ease(Math.abs(z), 0.04, 0.163)
          const blaze = bell((z + 0.009 * Math.sin(x * 53)) / 0.054) * ease(y + 0.52 * x, -0.01, 0.132)
          const mask = ease(x - 0.23 * y, 0.462, 0.594)
          dye
            .lerp(ash, 0.69)
            .lerp(smoke, clamp(0.94 * stripe + 0.46 * bridge))
            .lerp(straw, Math.max(0.83 * blaze, 0.85 * mask, joint === 5 ? 0.47 : 0))
            .lerp(smoke, 0.83 * ease(x, 0.486, 0.592) * ease(y, -0.411, -0.301))
        }
      }
      c.setXYZ(i, dye.r, dye.g, dye.b)
    }
    g.computeVertexNormals()
    return true
  })
  for (const g of hooves) split(m, g)
  for (const d of [-1, 1]) {
    horn(m, d)
    amberEye(m, d)
  }
  bind(m.oval([0.381, -0.406, 0], [0.123, 0.037, 0.079], 0x592e26, [0, 0, -0.38], 17), 5)
  locks(m)
  beast.reach += reachShift
  for (const g of m.shapes) {
    const j = g.attributes.joints.getX(0)
    if (j >= 4 && j <= 9) g.scale(scale, scale, scale).rotateY(yaw).translate(beast.reach, eye, 0)
  }
  const local = (x, y, z = 0) => [
    beast.reach + scale * (x * Math.cos(yaw) + z * Math.sin(yaw)),
    eye + scale * y,
    scale * (z * Math.cos(yaw) - x * Math.sin(yaw)),
  ]
  beast.hinge = local(0.074, -0.179)
  beast.chin = local(0.32, -0.414)
  beast.ears = [-1, 1].map((d) => local(-0.096, 0.081, d * 0.132))
  beast.voice = ['bellow', 11.9, 0.151, 17.81, 1.61, 'huff']
  beast.voiceCue = [beast.voice[3], 5.78]
  beast.voiceJoint = 4
  beast.voicePoint = local(0.495, -0.399)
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
  const huff = cycle % 3 === 1
  const samples = cuts[voice[0]][2],
    f = 20 * s,
    k = Math.floor(f)
  const note = huff
    ? 0.48 * pulse(s, 0.14, 0.31, 0.409, 0.558) + pulse(s, 0.9, 1.071, 1.143, 1.497)
    : mix(samples[k] ?? 0, samples[k + 1] ?? 0, f - k)
  const lift = huff ? -0.47 * note : pulse(s, -0.26, 0.624, 1.51, 2.38)
  const perk = pulse(s, -0.83, -0.118, 1.809, 2.84)
  const stride = (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const gait = a.gaitWeight ?? 1
  const roll = 0.143 * drift(t, id, 27, 2.67)
  const toss = 0.049 * gait * Math.sin(stride * 2 + 1.1)
  const chew = pulse((t + phase) % 8.31, 1.1, 1.59, 3.27, 3.9) * (1 - perk)
  pivot(
    b[4],
    b[3],
    [reach - 0.119, eye - 0.051, 0],
    roll,
    0.213 * drift(t, id, 23, 2.18) - 0.247 * perk,
    toss + 0.27 * lift
  )
  pivot(
    b[5],
    b[4],
    beast.hinge,
    0,
    0,
    -(huff ? 0.046 : 0.211) * note - 0.036 * chew * (1 + Math.cos(t * 8.6)),
    0,
    0,
    0.016 * chew * Math.sin(t * 8.6)
  )
  pivot(
    b[beard],
    b[5],
    beast.chin,
    -roll + 0.093 * gait * Math.sin(stride),
    0,
    -0.244 * lift + 0.124 * note + 0.143 * gait * Math.sin(2 * stride - 0.84)
  )
  const shut = Math.max(blink(t, id + 33), 0.269 * note)
  for (const d of [-1, 1]) {
    const flick = pulse((t + phase) % (3.93 + 0.413 * d), 0.291, 0.426, 0.493, 0.77)
    const swivel = drift(t, id, 19 + d, 1.38)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      beast.ears[d < 0 ? 0 : 1],
      d * (0.423 * flick - 0.278 * perk),
      d * (0.26 * swivel + 0.481 * perk),
      0.163 * flick
    )
    b[d < 0 ? 8 : 9]
      .makeScale(1, 1 - 0.935 * shut, 1)
      .setPosition(0, eye * 0.935 * shut, -d * 0.011 * shut)
      .premultiply(b[4])
  }
}
