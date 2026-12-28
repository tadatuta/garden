import { cueSpeed } from '../events.js'
import { MathUtils, Matrix4, Vector3 } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, mix, TAU } from '../../paint.js'
import { bind, blink, drift, pivot, pulse } from '../rig.js'
import { rings } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const milk = color(0xfff5d7),
  cream = color(0xeee1c1),
  oat = color(0xb99870),
  ash = color(0x806956),
  kohl = color(0x362923)
const chin = 24,
  nose = 25
const forward = 0.121,
  rise = 0.053

// The pale back stays level under the rider. Draw out the throat, narrow
// the crest and deepen the chest between the two pointed shoulders.
function coat(g) {
  const { position: p, color: c } = g.attributes,
    tint = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const side = ease(Math.abs(z), 0.039, 0.26)
    const neck = ease(x, 0.439, 0.841) * ease(y, 1.37, 2.123)
    const breast = bell((x - 1.114) / 0.167) * bell((y - 1.339) / 0.311)
    const blade = bell((x - 0.591 + 0.422 * (y - 1.314)) / 0.172) * bell((y - 1.323) / 0.318)
    const flank = bell((x + 0.432 + 0.32 * (y - 1.312)) / 0.112) * bell((y - 1.254) / 0.273)
    const tuck = bell((x + 0.301) / 0.317) * bell((y - 0.937) / 0.194)
    const free = 1 - ease(y, 1.105, 1.29)
    const grain = Math.sin(37 * y + 18 * x + Math.cos(24 * z)) * Math.cos(26 * x - 13 * y)
    const sock = 1 - ease(y + 0.035 * grain, 0.202, 0.44)
    const stripe = bell(z / 0.074) * ease(y, 1.53, 1.743)
    p.setXYZ(
      i,
      x + forward * neck + 0.039 * breast * ease(x, 0.52, 0.841),
      y + rise * neck + 0.057 * free * tuck - 0.053 * breast * ease(x, 0.52, 0.841),
      z * (1 - 0.127 * neck) +
        Math.sign(z) * side * (0.021 * blade * ease(x, 0.451, 0.594) - 0.022 * flank * free)
    )
    tint
      .fromBufferAttribute(c, i)
      .lerp(cream, 0.68)
      .lerp(oat, clamp(0.39 * neck + 0.55 * flank + 0.31 * stripe))
      .lerp(milk, Math.max(0.59 * blade, 0.67 * breast, 0.61 * tuck))
      .lerp(ash, 0.65 * sock)
      .multiplyScalar(1 + 0.047 * grain - 0.049 * flank)
    c.setXYZ(i, tint.r, tint.g, tint.b)
  }
  g.computeVertexNormals()
}

// Spread the tips away from the rider as they turn down and forward.
// Each growth ring crosses a shallow keel on the outside of the curve.
function hook(m, d) {
  const n = m.world.cpu ? 10 : 15,
    rows = m.world.cpu ? 64 : 96
  const growth = (t) =>
    bell((1 - Math.cos(TAU * (9 * t + 2.1 * t * t + 0.047 * d))) / 0.72) * (1 - ease(t, 0.66, 0.94))
  const horn = rings(
    m,
    rows + 1,
    n,
    (i, a) => {
      const t = i / rows,
        angle = -0.17 + (3.37 + 0.117 * d) * t
      const r = 0.085 * (1 - t) ** 0.75 * (1 + 0.134 * growth(t)) + 0.0006
      const edge = Math.sin(a),
        r1 = r * edge * (1 + 0.24 * Math.max(0, edge) ** 5)
      return [
        0.012 - 0.249 * (1 - Math.cos(angle)) + r1 * Math.cos(angle),
        0.119 + 0.178 * Math.sin((t * Math.PI) / 2) + (0.374 + 0.015 * d + r1) * Math.sin(angle) + 0.064,
        d * (0.108 + 0.339 * t + 0.062 * Math.sin(Math.PI * t)) + r * 0.844 * Math.cos(a),
      ]
    },
    (x, y, z, i) => {
      const t = Math.floor(i / n) / rows
      const grain = Math.sin((5 * TAU * (i % n)) / n + 2 * t)
      return color(0x44362a)
        .lerp(oat, 0.53 + 0.09 * grain - 0.43 * t)
        .lerp(cream, 0.25 * growth(t) + 0.16 * ease(t, 0.89, 1))
    }
  )
  bind(horn, 4)
}

function beard(m) {
  for (let i = -10; i <= 10; i++) {
    const u = i / 10,
      wave = Math.cos(4.213 * i),
      z = 0.079 * u
    const x = 0.263 + 0.039 * wave,
      length = 0.341 - 0.144 * u * u + 0.034 * Math.sin(2.71 * i)
    const hair = m.curl(
      [
        [x, -0.344, z * 0.75],
        [x + 0.034, -0.415, z],
        [x + 0.008, -0.406 - 0.47 * length, z * 1.12],
        [x - 0.061, -0.406 - 0.78 * length, z * 0.92],
        [x - 0.109 + 0.021 * wave, -0.406 - length, z * 0.64 + 0.03],
      ],
      [0.012, 0.026, 0.02, 0.014, 0.0005],
      (x, y) => ash.clone().lerp(i % 4 ? milk : oat, 0.33 + 0.45 * ease(-y, 0.37, 0.65) + 0.143 * wave),
      14,
      5
    )
    bind(hair, 5, chin, (_, y) => ease(-y, 0.423, 0.667))
  }
}

// Fork each hoof from the coronary band down. The two soles use the
// existing foot joint and the same ground contact point.
function toes(m, g) {
  const { position: p } = g.attributes
  const x = p.getX(0),
    z = p.getZ(0)
  for (const d of [-1, 1]) {
    const toe = g.clone(),
      q = toe.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) - x,
        y = p.getY(i)
      const spread = ease(u, -0.061, 0.083) * (1 - ease(y, 0.021, 0.125))
      q.setXYZ(
        i,
        x + u + 0.012 * spread,
        y,
        z + d * (0.024 + 0.013 * spread) + (p.getZ(i) - z) * (0.54 - 0.18 * spread)
      )
    }
    toe.computeVertexNormals()
    m.shapes.push(toe)
  }
}

function face(g, joint) {
  const { position: p, color: c, joints: j } = g.attributes
  const skull = joint === 4 && p.count > 1000
  const tint = color(0)
  // The inner corners of the eyes taper into long lines of umber.
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    tint.fromBufferAttribute(c, i)
    if (joint === 6 || joint === 7) {
      const u = clamp((Math.abs(z) - 0.132 + 0.718 * (y - 0.081)) / 0.538)
      p.setXYZ(i, x + 0.061 * u, y - 0.218 * u * u, z + Math.sign(z) * 0.043 * u)
      tint.lerp(oat, 0.15).lerp(kohl, 0.84 * ease(u, 0.694, 0.99))
    } else if (joint >= 8) {
      if (g.type !== 'TubeGeometry') {
        // Keep the shared lids and glint, widen the honey iris around a
        // horizontal pupil with nearly squared ends.
        if (tint.r < 0.12) {
          const v = (y - 0.002) / 0.017
          p.setXYZ(i, 0.125 + (x - 0.128) * 1.41, 0.002 + Math.sign(v) * 0.009 * Math.abs(v) ** 0.56, z)
        } else if (tint.r > 0.3 && tint.r < 0.71) {
          p.setX(i, 0.12 + (x - 0.121) * 1.31)
          tint.lerp(oat, 0.39 + 0.43 * ease(-y, -0.024, 0.027) + 0.081 * Math.cos(415 * x))
        }
      } else if (tint.r > 0.5) tint.lerp(ash, 0.82)
    } else {
      const bridge = ease(x, 0.181, 0.547)
      const dish = bell((x - 0.322) / 0.112) * ease(y + 0.52 * x, -0.006, 0.155)
      const pad = bell((x - 0.509) / 0.074) * bell((y + 0.275) / 0.086)
      p.setXYZ(
        i,
        x - 0.059 * bridge,
        y - 0.081 * bridge - 0.029 * dish,
        z * (1 - 0.246 * bridge + 0.062 * pad)
      )
      if (joint === 4)
        j.setXYZ(i, 4, nose, Math.round(255 * clamp(1.32 * pad) * ease(Math.abs(z), 0.021, 0.096)))
      if (skull || joint === 5) {
        const stripe = bell((y + 0.69 * (x - 0.103) - 0.009 * Math.cos(x * 28)) / 0.044)
        const side = ease(Math.abs(z), 0.042, 0.139)
        const orbit = bell((x - 0.084) / 0.137) * bell(y / 0.067)
        const blaze = bell((z + 0.012 * Math.sin(x * 22)) / 0.072) * ease(y + 0.56 * x, -0.024, 0.096)
        const lip = ease(x - 0.262 * y, 0.562, 0.647)
        tint
          .lerp(cream, 0.753)
          .lerp(oat, 0.46 * bridge)
          .lerp(milk, 0.89 * blaze)
          .lerp(kohl, clamp(side * (0.83 * stripe + 0.74 * orbit) + 0.86 * lip * ease(y, -0.398, -0.304)))
        if (joint === 5) tint.lerp(ash, 0.89 * ease(y + 0.29 * x, -0.262, -0.181))
      } else if (x < 0.246 && Math.abs(y) < 0.087 && tint.r > 0.41) tint.lerp(kohl, 0.75)
      else if (x > 0.396 && tint.r > 0.36) tint.lerp(ash, 0.74)
    }
    c.setXYZ(i, tint.r, tint.g, tint.b)
  }
  g.computeVertexNormals()
}

export function crag(m, beast) {
  const { reach, eye } = beast
  const scale = 0.88
  const frame = new Matrix4()
    .makeRotationY(0.153)
    .scale(new Vector3(scale, scale, scale))
    .setPosition(reach + forward, eye + rise, 0)
  const local = (x, y, z = 0) => new Vector3(x, y, z).applyMatrix4(frame).toArray()
  const feet = []
  m.shapes = m.shapes.filter((g) => {
    const { position: p, joints: j } = g.attributes
    const joint = j.getX(0)
    if (joint === 1 || joint === 2) coat(g)
    if (joint >= 12 && p.getY(0) < 0.03) {
      feet.push(g)
      return false
    }
    if (joint === 10) return false
    if (joint < 4 || joint > 9) return true
    g.translate(-reach, -eye, 0)
      .rotateY(0.086)
      .scale(1 / scale, 1 / scale, 1 / scale)
    if (joint === 4) {
      g.computeBoundingBox()
      if (g.boundingBox.max.y > 0.361 || g.boundingBox.min.y < -0.488) return false
    }
    face(g, joint)
    g.applyMatrix4(frame)
    return true
  })
  for (const hoof of feet) toes(m, hoof)
  for (let i = -6; i <= 6; i++) {
    const z = 0.011 * i,
      t = Math.cos(2.39 * i)
    const dock = m.curl(
      [
        [-0.945, 1.526, z * 0.5],
        [-1.083, 1.621, z],
        [-1.162 + 0.02 * t, 1.789, z * 1.2],
        [-1.19 + 0.041 * t, 1.881 - 0.014 * Math.abs(i) + 0.023 * t, z],
      ],
      [0.03, 0.04, 0.031, 0.001],
      (x, y) => cream.clone().lerp(ash, 0.58 * ease(-x, 1.078, 1.211) + 0.126 * t),
      12,
      6
    )
    bind(dock, 10)
  }
  const start = m.shapes.length
  for (const d of [-1, 1]) hook(m, d)
  beard(m)
  bind(m.oval([0.323, -0.433, 0], [0.139, 0.036, 0.066], 0x582c29, [0, 0, -0.573], 16), 5)
  for (const g of m.shapes.slice(start)) g.applyMatrix4(frame)
  beast.eye += rise
  beast.reach += forward
  beast.chin = local(0.264, -0.406)
  beast.hinge = local(0.078, -0.168)
  beast.ears = [-1, 1].map((d) => local(-0.096, 0.081, d * 0.132))
  beast.voice = ['bellow', 11.9, 0.163, 18.7, 1.378]
  beast.voiceCue = [beast.voice[3], 4.32]
  beast.voiceJoint = 4
  beast.voicePoint = local(0.461, -0.397)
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
  const env = cuts.bellow[2],
    f = 20 * s,
    i = Math.floor(f)
  const note = mix(env[i] ?? 0, env[i + 1] ?? 0, f - i)
  const lift = pulse(s, -0.193, 0.639, 1.439, 2.419)
  const prick = pulse(s, -0.709, -0.134, 1.17, 2.146)
  const draw = pulse(s, -0.56, -0.192, 0.012, 0.474)
  const gait = a.gaitWeight ?? 1,
    stride = (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const nod = 0.047 * gait * Math.sin(2 * stride + 0.933)
  const roll = 0.093 * drift(t, id, 27, 2.86)
  const chew = pulse((t + phase) % 7.82, 1.32, 1.94, 3.73, 4.49) * (1 - prick)
  pivot(
    b[4],
    b[3],
    [reach - 0.121, eye - 0.048, 0],
    roll,
    0.18 * drift(t, id, 23, 2.32) + 0.179 * prick,
    nod + 0.182 * lift - 0.086 * draw
  )
  pivot(
    b[5],
    b[4],
    beast.hinge,
    0,
    0,
    -0.227 * note - 0.032 * chew * (1 + Math.cos(8.2 * t)),
    0,
    0,
    0.017 * chew * Math.sin(8.2 * t)
  )
  pivot(
    b[chin],
    b[5],
    beast.chin,
    -roll + 0.112 * gait * Math.sin(stride),
    0,
    -0.168 * lift + 0.159 * note + 0.173 * gait * Math.sin(2 * stride - 0.914)
  )
  const [x, y, z] = beast.voicePoint
  const flare = 0.029 * (1 + Math.sin(2.09 * t + phase)) + 0.111 * draw + 0.088 * note
  b[nose]
    .makeScale(1 + flare, 1 + flare, 1 + flare)
    .setPosition(-x * flare, -y * flare, -z * flare)
    .premultiply(b[4])
  const close = 0.947 * Math.max(blink(t, id + 33), 0.274 * note)
  for (const d of [-1, 1]) {
    const flick = pulse((t + phase) % (3.81 + 0.537 * d), 1.467, 1.586, 1.687, 1.938)
    const swivel = drift(t, id, 13 + d, 1.54)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      beast.ears[d < 0 ? 0 : 1],
      d * (0.319 * flick - 0.181 * prick),
      d * (0.316 * swivel + 0.283 * prick - 0.398 * flick),
      0.163 * flick - 0.061 * note
    )
    b[d < 0 ? 8 : 9]
      .makeScale(1, 1 - close, 1)
      .setPosition(0, eye * close, -d * 0.011 * close)
      .premultiply(b[4])
  }
}
