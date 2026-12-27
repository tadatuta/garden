import * as T from 'three'
import { color, clamp, fb } from '../../paint.js'
import { Model } from '../art.js'
import { actorAt, expression } from '../acting.js'
import { assign, attach, bind, blink, drift, pivot, pulse } from '../rig.js'
import { rings, sweep, surfaceSampler, placeParts, tone } from '../sculpt.js'
import { eye, ribbon } from '../eyes.js'
import { hair } from '../tresses.js'

const { sin, cos, abs, exp, PI } = Math
const bell = (x, y = 0) => exp(-x * x - y * y)
const lowerLid = 6,
  nearLid = 12
const ivory = 0xf1e8ca,
  umber = 0x43372a
const chalk = color(0xfffae1),
  clay = color(0xb28569),
  earth = color(0x785643),
  ash = color(0x949182)

// The rim shades the brow. The reflected light on the long plane of the
// nose and the near cheek comes from the eggshell and the pale disc.
function wash(x, y, z) {
  const u = abs(x),
    front = clamp(z * 2.3)
  const orbit = bell((u - 0.263) / 0.218, (y - 0.067) / 0.101)
  const hollow = bell((u - 0.397) / 0.142, (y + 0.436) / 0.224)
  const trough = bell((u - 0.25) / 0.143, (y + 0.069 - 0.071 * (u - 0.26)) / 0.034)
  const fold = bell((u - 0.19 + 0.42 * (y + 0.416)) / 0.033, (y + 0.409) / 0.135)
  const noseWing = bell((x + 0.08 + 0.18 * (y + 0.23)) / 0.043, (y + 0.231) / 0.125)
  const cheekPlane = bell((x - 0.306 + 0.39 * (y + 0.204)) / 0.154, (y + 0.204) / 0.247)
  const grain = fb(19 * x + 5 * y + 2 * z, 11 * y)
  return color(ivory)
    .lerp(ash, (0.35 - 0.21 * x) * hollow + 0.15 * clamp(-y) + 0.13 * front * noseWing)
    .lerp(
      clay,
      front *
        (0.18 * bell((u - 0.361) / 0.17, (y + 0.157) / 0.11) + 0.28 * bell(x / 0.152, (y + 0.33) / 0.092))
    )
    .lerp(
      earth,
      front *
        ((0.56 - 0.29 * x) * orbit +
          0.18 * trough +
          (0.21 - 0.19 * x) * fold +
          0.12 * noseWing +
          0.34 * bell(x / 0.134, (y + 0.37) / 0.039) +
          0.17 * bell(x / 0.177, (y + 0.615) / 0.042))
    )
    .lerp(
      chalk,
      front *
        (0.64 * cheekPlane +
          0.64 * bell((x - 0.024) / 0.061, (y + 0.134) / 0.24) +
          0.19 * bell((x - 0.064) / 0.162, (y + 0.72) / 0.094))
    )
    .multiplyScalar(
      1.046 +
        0.048 * grain +
        front *
          (0.088 * x -
            0.29 * T.MathUtils.smoothstep(y, 0.13, 0.39) +
            0.11 * bell(x / 0.174, (y + 0.756) / 0.12) +
            0.08 * bell((u - 0.359) / 0.146, (y + 0.136) / 0.078) -
            0.18 * bell((u - 0.239) / 0.037, (y + 0.523) / 0.046))
    )
}

function skull(m) {
  // Chin, angle of the jaw, malar arch, temple and crown. The unusual
  // forward set of the chin leaves the throat in shadow in profile.
  const outline = new T.CatmullRomCurve3(
    [
      [-0.99, 0, 0],
      [-0.958, 0.162, 0.183],
      [-0.866, 0.265, 0.35],
      [-0.721, 0.36, 0.497],
      [-0.547, 0.452, 0.609],
      [-0.361, 0.547, 0.678],
      [-0.186, 0.618, 0.734],
      [0.015, 0.646, 0.754],
      [0.199, 0.666, 0.782],
      [0.418, 0.657, 0.76],
      [0.634, 0.584, 0.662],
      [0.832, 0.437, 0.481],
      [0.965, 0.216, 0.225],
      [1, 0, 0],
    ].map((p) => new T.Vector3(...p))
  )
  const rows = outline.getPoints(m.world.cpu ? 91 : 123)
  return rings(
    m,
    rows.length,
    m.world.cpu ? 98 : 146,
    (j, a) => {
      a -= 0.68 * sin(a)
      const { x: y, y: rx, z: rz } = rows[j],
        f = Math.max(0, cos(a))
      const x = rx * sin(a),
        u = abs(x)
      const jaw = clamp((-y - 0.77) / 0.22)
      const profile =
        0.667 - 0.061 * T.MathUtils.smoothstep(-y, 0.33, 0.795) - 0.102 * jaw * jaw - 0.05 * jaw ** 8
      const centre = T.MathUtils.lerp(-0.064, profile - rz, T.MathUtils.smoothstep(-y, 0.144, 0.377))
      const ridge =
        0.04 * bell((u - 0.226) / 0.234, (y - 0.159) / 0.075) -
        0.057 * bell((u - 0.252) / 0.165, (y - 0.037) / 0.085) -
        0.016 * bell((u - 0.233) / 0.162, (y + 0.075) / 0.038) +
        (0.041 + 0.019 * x) * bell((u - 0.358 + 0.24 * (y + 0.153)) / 0.191, (y + 0.153) / 0.127) -
        (0.026 - 0.023 * x) * bell((u - 0.397) / 0.12, (y + 0.439) / 0.179)
      const bridge =
        0.17 * bell(x / 0.087, (y + 0.151) / 0.251) +
        0.127 * bell(x / 0.095, (y + 0.288) / 0.077) +
        0.093 * bell((u - 0.094) / 0.056, (y + 0.31) / 0.05) -
        0.023 * bell((u - 0.072) / 0.034, (y + 0.345) / 0.021) +
        0.021 * bell(x / 0.087, (y - 0.133) / 0.124)
      const mouth =
        0.065 * bell(x / 0.268, (y + 0.472) / 0.176) +
        0.013 * bell((u - 0.042) / 0.023, (y + 0.432) / 0.062) -
        0.017 * bell((u - 0.192 + 0.42 * (y + 0.416)) / 0.031, (y + 0.412) / 0.133) -
        0.023 * bell((u - 0.24) / 0.034, (y + 0.52) / 0.056) -
        0.019 * bell(x / 0.142, (y + 0.616) / 0.046) +
        0.036 * bell((x - 0.023) / 0.211, (y + 0.766) / 0.125)
      return [
        x + 0.018 * f * bell(x / 0.162, (y + 0.292) / 0.191),
        y + 0.013 * x,
        centre + rz * cos(a) + f * (ridge + bridge + mouth),
      ]
    },
    wash
  )
}

function gaze(m, g, d) {
  const sample = surfaceSampler(g, -0.18, 0.27)
  const start = m.shapes.length
  eye(m, 1, ivory, umber, 1, d, sample, wash)
  // A cool limbal ring around an amber-grey iris, with the eyes at
  // slightly different apertures. Retain the glints in the dark.
  for (const part of m.shapes.slice(start)) {
    const { color: c, position: p, joints } = part.attributes
    const iris = joints.getX(0) === (d < 0 ? 3 : 4)
    for (let i = 0; i < p.count; i++) {
      const r = c.getX(i),
        b = c.getZ(i)
      if (iris) {
        p.setY(i, 0.029 + (p.getY(i) - 0.039) * 0.79)
        p.setZ(i, p.getZ(i) - 0.004)
      }
      if (iris && r > 0.29 && r < 0.75) c.setXYZ(i, r * 0.66, c.getY(i) * 0.86, b * 1.21)
      else if (!iris) c.setXYZ(i, 0.89 * r + 0.11 * b, 0.88 * c.getY(i) + 0.12 * r, 0.78 * b + 0.22 * r)
      if (joints.getY(i) === 5) p.setY(i, p.getY(i) - ((d > 0 ? 0.019 : 0.014) * joints.getZ(i)) / 255)
      if (d > 0 && joints.getY(i) === lowerLid) joints.setY(i, nearLid)
    }
  }
  // The shadow below each lid doubles back on the plane of the cheek.
  for (let j = 0; j < 3; j++) {
    const line = Array.from({ length: 19 }, (_, i) => {
      const t = i / 18,
        x = d * (0.116 + 0.338 * t),
        y = -0.027 - (0.047 + 0.012 * j) * sin(PI * t) + 0.009 * t + 0.004 * d
      return [x, y, sample(x, y, 0.611) + 0.001]
    })
    const crease = m.curl(
      line,
      [0.0002, 0.002, 0.003, 0.001, 0.0001],
      j === 1 ? 0xeadfc3 : 0xbfaf98,
      20,
      5
    )
    bind(crease, 1, d > 0 ? nearLid : lowerLid, (x) => (0.31 - 0.09 * j) * bell((abs(x) - 0.278) / 0.103))
  }
  for (let j = 0; j < 8; j++) {
    const line = Array.from({ length: 16 }, (_, i) => {
      const t = i / 15,
        x = d * (0.077 + 0.026 * sin(j * 1.47) + 0.419 * t)
      const y =
        0.125 + 0.031 * sin(t * 3.78 + 0.08 * d) + 0.005 * (j - 3) * sin(0.5 + 2.6 * t) - 0.013 * d * t
      return [x, y, sample(x, y, 0.58) + 0.003]
    })
    bind(
      m.curl(
        line,
        [0.0003, 0.005, 0.004, 0.002, 0.0001],
        tone(0x6c5641, 0.89 + 0.19 * cos(1.84 * j)),
        22,
        5
      ),
      1,
      7,
      (x) => 1 - abs(x)
    )
  }
}

function lips(m, g) {
  const sample = surfaceSampler(g, -0.637, -0.265)
  for (const d of [-1, 1]) {
    const alar = [
      [0.023, -0.353],
      [0.063, -0.339],
      [0.095, -0.34],
      [0.139, -0.327],
      [0.151, -0.305],
      [0.146, -0.279],
    ].map(([u, y]) => [u * d + 0.014, y, sample(u * d + 0.014, y, 0.72)])
    m.curl(alar, [0.001, 0.009, 0.007, 0.003, 0.002, 0.0003], 0x795d46, 22, 6)
  }
  const smile = (x) => T.MathUtils.smoothstep(abs(x), 0.026, 0.231)
  const split = (t) => {
    const x = 0.231 * t + 0.006,
      y = -0.5 + 0.006 * t - 0.003 * t * t + 0.004 * cos(5.8 * t)
    return [x, y, sample(x, y, 0.62) + 0.004 + 0.024 * (1 - t * t)]
  }
  for (const d of [-1, 1]) {
    const dye = color(d < 0 ? 0xe2c5a2 : 0xb28b71)
    const lip = ribbon(
      m,
      36,
      8,
      (t, v) => {
        const [x, y, z] = split(t),
          arch = (1 - t * t) ** 0.72
        const b = y + d * v * arch * (d > 0 ? 0.032 + 0.018 * bell((abs(t) - 0.283) / 0.25) : 0.055)
        return [
          x,
          b,
          z + v * (sample(x, b, z) - 0.004 - z) + arch * (d < 0 ? 0.023 : 0.015) * sin(PI * v),
        ]
      },
      (x, y, z, i) =>
        dye
          .clone()
          .lerp(wash(x, y, z), (Math.floor(i / 37) / 8) ** 2)
          .multiplyScalar(0.84 + 0.17 * bell(x / 0.16))
    )
    bind(lip, d < 0 ? 9 : 1, 8, smile)
  }
  const seam = Array.from({ length: 31 }, (_, i) => split(i / 15 - 1))
  bind(m.curl(seam, [0.0005, 0.005, 0.008, 0.006, 0.003, 0.0004], 0x82644c, 32, 6), 10, 8, smile)
  const glint = seam.slice(11, 23).map(([x, y, z]) => [x, y - 0.017, z + 0.013])
  bind(m.curl(glint, [0.0003, 0.003, 0.002, 0.0003], ivory, 17, 5), 9, 8, smile)
}

function locks(m) {
  for (const d of [-1, 1]) {
    m.oval([d * 0.634, -0.092, -0.03], [0.102, 0.202, 0.119], 0xc9b090, [0.23, d * 0.21, 0.02], 18)
    m.oval([d * 0.723, -0.068, -0.025], [0.015, 0.125, 0.079], 0x94755c, [0.19, 0, 0], 14)
    m.curl(
      [
        [d * 0.716, -0.17, 0.051],
        [d * 0.72, -0.037, 0.068],
        [d * 0.704, 0.065, -0.022],
        [d * 0.706, 0.024, -0.107],
        [d * 0.719, -0.125, -0.102],
      ],
      [0.011, 0.024, 0.026, 0.018, 0.003],
      0xdbc6a5,
      19,
      6
    )
  }
  const start = m.shapes.length
  hair(m, umber, 1, 1.035, true)
  // Thin, unevenly lit locks hang forward of the ears. Let the ends
  // trail the turn of the head beneath the platter.
  for (const d of [-1, 1])
    for (let j = 0; j < 7; j++) {
      const a = j * 1.91 + d
      const path = Array.from({ length: 24 }, (_, i) => {
        const t = i / 23,
          r = 0.002 + (0.043 + 0.017 * sin(a)) * sin(t * PI) ** 0.65
        return [
          d * (0.507 + 0.032 * j + 0.122 * sin(PI * t) + 0.037 * sin(t * 10 + a) - 0.056 * t),
          0.469 - t * (1.527 + 0.162 * sin(a)),
          0.421 - 0.052 * j - 0.211 * t + 0.052 * sin(8 * t + a),
          r,
          r * 0.59,
        ]
      })
      sweep(m, path, tone(umber, 0.88 + 0.21 * cos(a)), 8)
      for (const side of [-1, 1]) {
        const line = path.map(([x, y, z, r], i) => [
          x + r * side * 0.46 + 0.007 * sin(i * 0.72 + a),
          y,
          z + 0.55 * r,
        ])
        m.curl(
          line,
          [0.0003, 0.003, 0.004, 0.002, 0.0001],
          tone(0x907455, 0.72 + 0.24 * sin(a + side)),
          25,
          4
        )
      }
    }
  for (const g of m.shapes.slice(start)) bind(g, 1, 11, (_, y) => T.MathUtils.smoothstep(-y, 0.09, 1.19))
}

function watch({ b, faces, chuckle }, t) {
  const f = faces[0],
    s = t % 13
  // The first diner's laugh draws the eyes left, toward the opening.
  // The head follows, and then the mouth tightens and lets go.
  const [period, at] = chuckle
  const heard = (t % period) - at
  const glance = pulse(heard, 0.25, 0.79, 1.89, 2.77),
    turn = pulse(heard, 0.51, 1.28, 2.14, 3.27)
  const narrow = pulse(heard, 0.67, 1.26, 2.06, 2.97),
    press = pulse(heard, 0.96, 1.59, 2.38, 3.48)
  const draw = pulse(s, 5.86, f.breathAt, 6.87, 7.41),
    sigh = pulse(s, 6.53, 7.18, 7.69, 8.78),
    breath = sin(1.32 * t)
  const closed = Math.max(blink(t * 0.84, 674), 0.13 * narrow)
  const down = drift(t, 674, 0, 4.51)
  pivot(
    b[1],
    b[0],
    [0, 0.76, 0],
    0.018 * down + 0.008 * breath + 0.035 * turn + 0.024 * sigh,
    -0.073 * turn + 0.023 * drift(t, 674, 3, 5.3),
    -0.009 * turn
  )
  pivot(b[11], b[1], [0, 0.36, 0], 0, 0.018 * breath, 0.016 * sin(t * 1.09))
  expression(
    b,
    f,
    closed,
    -0.56 - 0.31 * glance + 0.115 * drift(t, 674, 7, 2.47, 0.077),
    -0.14 - 0.23 * glance - 0.19 * down - 0.17 * sigh,
    0.18 * glance - 0.28 * press + 0.048 * draw - 0.097 * sigh,
    0.036 - 0.17 * press - 0.061 * sigh,
    (0.022 + 0.021 * breath) * (1 - 0.72 * press) + 0.18 * sigh
  )
  // The near lower lid tightens after the eyes move, then releases on the exhale.
  b[nearLid]
    .makeTranslation(0, f.h * (0.016 * narrow + 0.003 * draw) * (1 - closed), 0)
    .premultiply(f.frame)
    .multiply(f.inverse)
    .premultiply(b[lowerLid])
}

export function treeFace(w) {
  const m = new Model(w, 1596, 549, 'Лицо человека-дерева')
  const h = 1.73,
    angles = [0.19, -0.073, 0.043],
    frame = new T.Matrix4().makeRotationFromEuler(new T.Euler(...angles, 'YXZ'))
  const face = {
    slot: 1,
    origin: [0, 0, 0],
    angles,
    h,
    frame,
    inverse: frame.clone().invert(),
    eyeline: 0.039,
    voice: ['groan', 31, 0.284, 13, 0.54, 'sigh'],
    breathAt: 6.77,
  }
  const g = skull(m)
  for (const d of [-1, 1]) gaze(m, g, d)
  lips(m, g)
  locks(m)
  assign(m, 0, 1)
  placeParts(m, 0, face.origin, angles, [h, h, h])
  const head = m.place(1, 0, 0, 9.64)
  head.material = w.flesh
  const chuckle = actorAt(w, 1528, 554)?.character?.cue ?? [13, 3.1]
  attach(w, head, watch, { faces: [face], chuckle })
}
