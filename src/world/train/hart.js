import { cueSpeed } from '../events.js'
import { Euler, MathUtils, Matrix4, Vector3 } from 'three'
import { clamp, color, mix } from '../../paint.js'
import { bind, blink, drift, pivot, pulse, random } from '../rig.js'
import { rings } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const cream = color(0xf2e5be),
  ochre = color(0xbe8d55),
  walnut = color(0x755333),
  umber = color(0x392d21)
const rise = 0.118,
  forward = 0.064,
  nostril = 24

// Warm light on the blade and haunch, a cooler breast below the dark ruff.
// Carry the guard hairs through the same turn as the front of the throat.
function mantle(g, hair) {
  const { position: p, color: c } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const neck = ease(x, 0.429, 0.81) * ease(y, 1.371, 2.208)
    const blade = bell((x - 0.564 + 0.49 * (y - 1.29)) / 0.141) * bell((y - 1.33) / 0.291)
    const haunch = bell((x + 0.736 - 0.31 * (y - 1.27)) / 0.182) * bell((y - 1.264) / 0.336)
    const loin = bell((x + 0.381 + 0.26 * (y - 1.29)) / 0.14) * bell((y - 1.19) / 0.25)
    const tuck = bell((x + 0.241) / 0.338) * bell((y - 0.955) / 0.18)
    const chest = bell((x - 1.048) / 0.21) * bell((y - 1.393) / 0.358)
    const cord = bell((x - 0.901 - 0.36 * (y - 1.81)) / 0.072) * neck
    const side = ease(Math.abs(z), 0.026, 0.26)
    const crest = bell((x - 0.465) / 0.106) * ease(y, 1.59, 1.705)
    p.setXYZ(
      i,
      x + forward * neck + 0.052 * chest - 0.23 * neck * (x - 0.952) + crest * (1.75 - y),
      y + rise * neck + 0.079 * tuck - 0.027 * chest + crest * (1.771 - y) * 0.88,
      z * (1 - 0.146 * neck) +
        Math.sign(z) * side * (0.019 * haunch + 0.012 * blade - 0.017 * loin + 0.011 * cord)
    )
    const grain = Math.sin(36 * x + 12 * z + 3 * Math.cos(9 * y)) * Math.cos(31 * y - 14 * x)
    const bib = ease(x + 0.028 * grain, 0.884, 1.111) * bell((y - 1.433) / 0.488)
    const mirror = ease(-x - 0.48 * Math.abs(z), 0.767, 1.03) * bell((y - 1.253) / 0.408)
    const belly = bell(x / 0.643) * bell((y - 0.873) / 0.163)
    const stocking = 1 - ease(y + 0.04 * grain, 0.289, 0.902)
    dye
      .fromBufferAttribute(c, i)
      .lerp(walnut, hair ? 0.75 : 0.83)
      .lerp(ochre, 0.61 * haunch + 0.58 * blade + 0.39 * cord)
      .lerp(umber, clamp(0.47 * neck + 0.32 * loin + 0.49 * (1 - ease(y, 0.15, 0.39))))
      .lerp(cream, Math.max(0.79 * bib, 0.81 * mirror, 0.67 * belly, 0.38 * stocking))
      .multiplyScalar(1 + 0.083 * grain + 0.11 * cord)
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
}

// Two pointed toes diverge at ground level and meet inside the coronet.
// Both soles stay on the same rigid joint used by the terrain probes.
function cloven(m, hoof) {
  const { position: p, joints } = hoof.attributes
  const x = p.getX(0),
    z = p.getZ(0)
  const levels = [
    [0.001, 0.001, 0.001],
    [0, 0.093, 0.032],
    [0.018, 0.102, 0.036],
    [0.048, 0.093, 0.035],
    [0.111, 0.062, 0.031],
    [0.141, 0.044, 0.023],
  ]
  for (const d of [-1, 1]) {
    const toe = rings(
      m,
      levels.length,
      16,
      (i, a) => {
        const [y, length, width] = levels[i]
        const u = Math.sin(a)
        return [
          x + length * u - 0.338 * y,
          y,
          z + d * (0.033 - 0.088 * y + 0.004 * u) + width * Math.cos(a) * (1 - 0.33 * u),
        ]
      },
      (u, y, v) => color(0x221f1a).lerp(walnut, 0.17 + 2.47 * y + 0.084 * Math.sin(83 * u + 41 * v))
    )
    bind(toe, joints.getX(0))
  }
}

// In the painting the rack reads as a single sapling, then divides into
// two spare, unequal forks. Seat every tine on a knot of its parent beam.
function crown(m, d) {
  const tine = (points, radii) => {
    const path = points.map(([x, y, z]) => [x + 0.049 * d * y, y * (1 - d * 0.045), z * d])
    const [a, b, c] = path.at(-1)
    const g = m.curl(
      path,
      radii,
      (x, y, z) => {
        const tip = bell(Math.hypot(x - a, y - b, z - c) / 0.079)
        const grain = Math.cos(88 * x + 37 * y - 59 * z + 2 * Math.sin(23 * y))
        return color(0x2c251c)
          .lerp(walnut, 0.2 + 0.09 * grain + 0.107 * Math.cos(137 * y))
          .lerp(ochre, 0.71 * tip)
      },
      points.length * 5,
      points.length > 4 ? 11 : 8
    )
    bind(g, 4)
  }
  const burr = [-0.067, 0.081, 0.107],
    fork = [-0.149, 0.514, 0.164],
    node = [-0.222, 0.796, 0.391],
    bend = [-0.308, 1.086, 0.501]
  tine(
    [
      burr,
      [-0.089, 0.192, 0.143],
      fork,
      node,
      bend,
      [-0.346, 1.347, 0.541],
      [-0.289, 1.53, 0.473],
      [-0.162 + 0.064 * d, 1.629, 0.309],
    ],
    [0.066, 0.05, 0.042, 0.036, 0.03, 0.023, 0.015, 0.001]
  )
  const spur = [-0.027, 0.935, 0.673]
  tine([node, [-0.143, 0.893, 0.513], spur, [0.132, 1.073, 0.839]], [0.028, 0.02, 0.012, 0.001])
  tine([spur, [0.046, 0.939, 0.752], [0.142, 0.922 + 0.042 * d, 0.806]], [0.012, 0.009, 0.001])
  const prong = [-0.476, 1.351, 0.74]
  tine([bend, [-0.423, 1.236, 0.632], prong, [-0.479, 1.547, 0.819]], [0.022, 0.017, 0.011, 0.001])
  tine([prong, [-0.563, 1.404, 0.804], [-0.648, 1.435, 0.879]], [0.012, 0.008, 0.001])
  tine([fork, [-0.042, 0.609, 0.192], [0.071, 0.773, 0.173]], [0.024, 0.016, 0.001])
}

export function hart(m, beast) {
  const { reach, eye } = beast
  const scale = 0.826
  const angles = new Euler(0, -0.29, 0.014, 'YXZ')
  const origin = new Vector3(reach + forward, eye + rise, 0)
  const frame = new Matrix4()
    .makeRotationFromEuler(angles)
    .scale(new Vector3(scale, scale, scale))
    .setPosition(origin)
  const local = (x, y, z) => new Vector3(x, y, z).applyMatrix4(frame).toArray()
  const dye = color(0)
  const hooves = []
  m.shapes = m.shapes.filter((g) => {
    const { position: p, color: c, joints: j } = g.attributes
    const joint = j.getX(0)
    if (joint === 1 || joint === 2) {
      mantle(g, joint === 2)
      return true
    }
    if (joint >= 12 && p.getY(0) < 0.03) {
      hooves.push(g)
      return false
    }
    if (joint === 10) {
      for (let i = 0; i < p.count; i++) {
        const stripe = bell(p.getZ(i) / 0.044) * ease(p.getY(i), 1.36, 1.597)
        dye.copy(cream).lerp(umber, 0.94 * stripe)
        c.setXYZ(i, dye.r, dye.g, dye.b)
      }
      return true
    }
    if (joint < 4 || joint > 9) return true
    // Undo the shared stag's head frame before shaping the cheeks, lids,
    // whiskers and lips together. Keep the textured burrs above the ears.
    g.translate(-reach, -eye, 0)
      .rotateY(-0.227)
      .rotateZ(-0.084)
      .scale(1 / scale, 1 / scale, 1 / scale)
    if (joint === 4) {
      g.computeBoundingBox()
      if (g.boundingBox.max.y > 0.35) return false
      // The old short tufts start at the top of the skull and would
      // show through the blaze. Keep the longer whiskers at the lip.
      if (g.parameters?.path?.points?.length === 3 && g.boundingBox.max.x < 0.23) return false
    }
    const skull = joint === 4 && p.count > 1000
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      dye.fromBufferAttribute(c, i)
      if (joint === 6 || joint === 7) {
        const tip = clamp((y - 0.081 + 1.39 * (Math.abs(z) - 0.132)) / 0.748)
        p.setXYZ(i, x - 0.093 * tip, y + 0.137 * tip, z - 0.071 * tip * Math.sign(z))
        dye.lerp(walnut, 0.24).lerp(umber, 0.88 * ease(tip, 0.72, 0.96))
      } else {
        const bridge = ease(x, 0.13, 0.521)
        const jaw = joint === 5
        const chin = jaw ? ease(x, 0.19, 0.501) : 0
        p.setXYZ(
          i,
          x + 0.053 * bridge + 0.019 * chin,
          y - 0.104 * bridge + 0.023 * chin,
          z * (0.887 - 0.197 * bridge)
        )
        if (joint === 4) {
          const pad = bell((x - 0.468) / 0.081) * bell((y + 0.267) / 0.071)
          j.setXYZ(i, 4, nostril, Math.round(255 * clamp(1.37 * pad) * ease(Math.abs(z), 0.034, 0.106)))
        }
        if (skull || jaw) {
          const orbit = bell((x - 0.092) / 0.102) * bell(y / 0.065)
          const star = bell((z + 0.006 * Math.sin(29 * x)) / 0.03) * bell((x - 0.163) / 0.135)
          const lip = ease(-y - 0.23 * x, 0.18, 0.277) * ease(x, 0.199, 0.403)
          dye
            .lerp(ochre, 0.67)
            .lerp(walnut, 0.43 * (1 - bridge))
            .lerp(umber, 0.68 * orbit + 0.39 * bridge * (1 - lip))
            .lerp(cream, clamp(1.48 * star * ease(y, 0.005, 0.073) + 0.96 * lip))
          if (jaw) dye.lerp(umber, 0.88 * ease(y + 0.31 * x, -0.248, -0.204))
        } else if (joint === 4 && y > 0.13) dye.lerp(umber, 0.78)
        else if (x < 0.23 && dye.r > 0.36 && dye.r < 0.919) dye.lerp(walnut, 0.65)
      }
      c.setXYZ(i, dye.r, dye.g, dye.b)
    }
    g.computeVertexNormals()
    g.applyMatrix4(frame)
    return true
  })
  for (const hoof of hooves) cloven(m, hoof)
  const start = m.shapes.length
  for (const d of [-1, 1]) crown(m, d)
  // The dark inner lip rolls into view when the stag opens his mouth.
  bind(m.oval([0.413, -0.398, 0], [0.149, 0.043, 0.071], 0x512923, [0, 0, -0.416], 17), 5)
  for (const g of m.shapes.slice(start)) g.applyMatrix4(frame)
  beast.reach = origin.x
  beast.eye = origin.y
  beast.ears = [-1, 1].map((d) => local(-0.096, 0.081, d * 0.132))
  beast.hinge = local(0.084, -0.18, 0)
  beast.voice = ['stag', 13.9, 0.211, 19.6, 0.948, 'huff']
  beast.voiceCue = [beast.voice[3], 2.04]
  beast.voicePoint = local(0.523, -0.39, 0)
  beast.voiceJoint = 4
}

// The recording has a long quiet intake. The first strong pulse of the
// cry lands at 1.45 s, with a second crest and a short, uneven release.
const roar = [
  0, 0.08, 0.25, 0.66, 0.56, 0.72, 0.61, 1, 0.88, 0.47, 0.68, 0.69, 0.42, 0.31, 0.18, 0.18, 0.17, 0.19,
  0.12, 0.13, 0.17, 0.14, 0.09, 0,
]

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
  const huff = cycle % 3 === 1
  const f = 20 * s - 26,
    k = Math.floor(f)
  const note = huff
    ? 0.51 * pulse(s, 0.13, 0.35, 0.406, 0.566) + pulse(s, 0.924, 1.07, 1.145, 1.53)
    : mix(roar[k] ?? 0, roar[k + 1] ?? 0, f - k)
  const lift = huff ? -0.32 * note : pulse(s, 0.539, 1.47, 1.891, 2.98)
  const listen = pulse(s, -0.891, -0.182, 1.751, 3.44)
  const step = (a.rideTime ?? t) * a.pace + phase
  const trot = (a.gaitWeight ?? 1) * Math.sin(2 * step + 0.97)
  const turn = 0.15 * drift(t, id, 28, 3.49) - 0.389 * listen
  const breath = 0.5 + 0.5 * Math.sin(t * (1.51 + 0.683 * random(id, 97)) + phase)
  // Leave the lower neck on the trot. Turn the face out of the file and
  // tip the muzzle up just before opening the jaw.
  pivot(b[4], b[3], [reach - 0.107, eye - 0.064, 0], -0.112 * listen, turn, 0.046 * trot + 0.244 * lift)
  pivot(b[5], b[4], beast.hinge, 0, 0, -0.009 * breath - (huff ? 0.047 : 0.143) * note - 0.069 * lift)
  const flare = 0.038 * breath + 0.083 * listen + 0.119 * note
  const [x, y, z] = beast.voicePoint
  b[nostril]
    .makeScale(1 + flare, 1 + flare, 1 + flare)
    .setPosition(-x * flare, -y * flare, -z * flare)
    .premultiply(b[4])
  const shut = blink(t, id + 33)
  for (const d of [-1, 1]) {
    const flick = pulse((t + phase) % (4.27 + 0.61 * d), 0.713, 0.839, 0.923, 1.233)
    const angle = drift(t, id, 12 + d, 1.86)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      beast.ears[d < 0 ? 0 : 1],
      d * (0.38 * flick - 0.109 * listen + 0.08 * angle),
      d * (0.34 * angle - 0.411 * flick + 0.156 * listen),
      0.149 * flick + 0.097 * note
    )
    b[d < 0 ? 8 : 9]
      .makeScale(1, 1 - 0.944 * shut, 1)
      .setPosition(0, eye * 0.944 * shut, -d * 0.011 * shut)
      .premultiply(b[4])
  }
}
