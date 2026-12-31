import { modelJoint } from './figurePlanes.js'
import { Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { Model } from './art.js'
import { assign, attach, bind, pivot } from './rig.js'
import { riverFace } from './riverFaces.js'
import { blend, join, placeParts, sweep, tone } from './sculpt.js'

const { sin, cos } = Math
const vec = (p) => new Vector3(...p)
const section = (a, b, t, r, d = r) => [...blend(a, b, t), r, d]

// Four profiles at the waterline. The swimmer in front shows his left
// shoulder. Behind him the water cuts the other face just below the nose.
function profile(m, skin, hair, at, yaw, pitch, long) {
  const start = m.shapes.length
  riverFace(m, skin, hair, Math.sign(yaw))
  // Keep the cropped hair below the ear; only the fair bather has
  // the long, continuous sweep of ochre from crown to water.
  if (!long)
    for (const d of [-1, 1]) {
      m.oval([d * 0.054, 0.001, -0.076], [0.047, 0.074, 0.061], hair, [0.18], 13)
      m.curl(
        [
          [d * 0.04, 0.119, 0.038],
          [d * 0.085, 0.083, 0.034],
          [d * 0.094, 0.037, 0.028],
          [d * 0.09, -0.014, 0.018],
        ],
        [0.004, 0.012, 0.014, 0.002],
        tone(hair, 1.08),
        10,
        6
      )
    }
  // The light hair fans out to the left, almost to the wrist that
  // embraces the bather. Taper individual ends under the surface.
  if (long)
    for (let j = -4; j <= 4; j++) {
      const x = j * 0.024
      m.curl(
        [
          [x * 0.65, 0.085, -0.048],
          [x, 0.018, -0.108 + 0.003 * j * j],
          [x * 1.1, -0.109, -0.14],
          [x * 1.23, -0.256, -0.231],
          [x * 1.29, -0.455 - 0.013 * cos(j), -0.363],
        ],
        [0.026, 0.039, 0.04, 0.032, 0.006],
        tone(hair, 1 + 0.12 * cos(4 * j)),
        14,
        7
      )
    }
  const frame = placeParts(m, start, at, [pitch, yaw, 0], [1.1, 1.09, 1.1])
  for (const g of m.shapes.slice(start)) delete g.interior
  assign(m, start, 1)
  return new Vector3(0, -0.067, 0.097).applyMatrix4(frame).toArray()
}

function swimmer(w, key, name, skin, hair) {
  const m = new Model(w, 907, 313, name)
  const n = w.cpu ? 8 : 14
  const flesh = (x, y, z) =>
    color(skin).lerp(color(0x93715c), clamp(0.12 - y * 0.47 + 0.05 * cos(x * 11 + z * 15)))
  const tube = (rows, axis) => sweep(m, rows, flesh, n, axis)
  const joints = []
  let face, mouth, pelvis
  function body(hip, shoulder, head, axis, yaw, pitch, long = false) {
    face = head
    pelvis = hip
    const widths = [
      [-0.17, 0.012, 0.01],
      [-0.12, 0.117, 0.103],
      [-0.05, 0.156, 0.134],
      [0.04, 0.17, 0.14],
      [0.17, 0.148, 0.119],
      [0.32, long ? 0.114 : 0.133, 0.101],
      [0.49, 0.142, 0.118],
      [0.66, 0.167, 0.139],
      [0.85, 0.19, 0.14],
      [0.96, 0.196, 0.111],
      [1.04, 0.164, 0.087],
      [1.13, 0.071, 0.058],
    ]
    const points = widths.map(([t, r, d]) => section(hip, shoulder, t, r, d))
    const trunk = sweep(m, points, flesh, n * 2, axis)
    // Sculpt the paired scapulae and hips on the same turning surface.
    const p = trunk.attributes.position
    for (let i = 0; i < p.count; i++) {
      const j = Math.floor(i / (n * 2)),
        a = (Math.PI * i) / n
      const back = Math.max(0, -cos(a))
      const relief = [0, 0.09, 0.14, 0.13, 0.05, -0.04, 0, 0.05, 0.1, 0.06, 0, 0][j]
      const depth = 1 + back * (relief * sin(2 * a) ** 2 - 0.051 * back ** 8)
      const [x, y, z] = points[j]
      p.setXYZ(i, x + (p.getX(i) - x) * depth, y + (p.getY(i) - y) * depth, z + (p.getZ(i) - z) * depth)
    }
    trunk.computeVertexNormals()
    sweep(
      m,
      [
        [...shoulder, 0.094],
        section(shoulder, head, 0.41, 0.072),
        section(shoulder, head, 0.78, 0.069),
        [...head, 0.059],
      ],
      (x, y, z) => flesh(x, y, z).lerp(color(0xb06846), 0.23),
      n
    )
    mouth = profile(m, skin, hair, head, yaw, pitch, long)
  }

  // Use one skin through each bend. Only the free limbs stroke, pivoting
  // around the shoulder or knee without detaching a hand from the embrace.
  function limb(a, b, c, leg, motion) {
    const r = leg ? 0.098 : 0.067
    const middle = leg ? 0.059 : 0.043
    const end = leg ? 0.036 : 0.027
    const bend = (t) => {
      const from = blend(a, b, 0.82),
        to = blend(b, c, 0.18)
      return [...b.map((v, i) => v + (1 - t) ** 2 * (from[i] - v) + t * t * (to[i] - v)), middle]
    }
    const g = tube([
      section(a, b, -0.15, r * 0.12),
      section(a, b, -0.09, r * 0.76),
      section(a, b, 0.02, r),
      section(a, b, 0.23, r * 1.03),
      section(a, b, 0.52, r * 0.86),
      section(a, b, 0.74, middle * 1.09),
      bend(0),
      bend(0.27),
      bend(0.5),
      bend(0.73),
      bend(1),
      section(b, c, 0.32, middle * 1.15),
      section(b, c, 0.55, middle * 0.99),
      section(b, c, 0.86, end),
      [...c, end],
      section(b, c, 1.06, end * 0.62),
    ])
    modelJoint(g, n, 8, leg)
    join(g, a, [r * 1.46, r * 1.46, r * 1.46])
    if (!motion) return 0
    const bone = 2 + joints.length
    joints.push({ point: leg ? b : a, motion })
    bind(g, 0, bone, (_x, _y, _z, i) => clamp((Math.floor(i / n) - (leg ? 6 : 1)) / (leg ? 4 : 3)))
    return bone
  }
  function arm(a, b, c, sign, motion) {
    const bone = limb(a, b, c, false, motion)
    const start = m.shapes.length
    const along = vec(c).sub(vec(b)).normalize()
    const across = along
      .clone()
      .cross(new Vector3(0, 1, 0))
      .normalize()
      .multiplyScalar(sign)
    const down = along.clone().cross(across).multiplyScalar(sign)
    const q = (l, u = 0, v = 0) =>
      vec(c).addScaledVector(along, l).addScaledVector(across, u).addScaledVector(down, v).toArray()
    tube(
      [
        [...q(-0.012), 0.022, 0.019],
        [...q(0.024), 0.032, 0.022],
        [...q(0.065), 0.042, 0.017],
        [...q(0.09), 0.036, 0.013],
        [...q(0.098), 0.021, 0.004],
      ],
      down.toArray()
    )
    for (let i = 0; i < 4; i++) {
      const u = (i - 1.5) * 0.019
      // Positive u is the thumb side in both mirrored hand frames.
      const l = [0.143, 0.164, 0.174, 0.163][i]
      m.curl(
        [q(0.078, u), q(0.111, u * 1.12, 0.003), q(l - 0.022, u * 1.27, 0.01), q(l, u * 1.33, 0.02)],
        [0.011, 0.009, 0.008, 0.003],
        flesh,
        7,
        6
      )
    }
    m.curl(
      [q(0.015, 0.012), q(0.052, 0.036, 0.009), q(0.086, 0.051, 0.02), q(0.104, 0.055, 0.033)],
      [0.015, 0.016, 0.012, 0.004],
      flesh,
      8,
      6
    )
    assign(m, start, bone)
  }
  function leg(a, b, c, toe, motion) {
    const bone = limb(a, b, c, true, motion)
    const start = m.shapes.length
    tube(
      [
        section(c, toe, -0.24, 0.007),
        section(c, toe, -0.17, 0.037, 0.035),
        [...c, 0.045, 0.054],
        section(c, toe, 0.29, 0.042, 0.049),
        section(c, toe, 0.62, 0.052, 0.035),
        section(c, toe, 0.77, 0.047, 0.026),
        section(c, toe, 0.83, 0.023, 0.012),
      ],
      [0, 1, 0]
    )
    const side = vec(toe)
      .sub(vec(c))
      .cross(new Vector3(0, 1, 0))
      .normalize()
    // Orient each foot independently. Negative offsets are medial,
    // including on the swimmers facing one another.
    if (side.dot(vec(a).sub(vec(pelvis))) < 0) side.negate()
    for (let i = -2; i <= 2; i++) {
      const q = (t) =>
        vec(blend(c, toe, t))
          .addScaledVector(side, i * 0.019)
          .toArray()
      const width = 0.012 - (i + 2) * 0.0009
      m.curl(
        [q(0.68), q(0.83), q(0.985 - 0.02 * i - 0.016 * i * i)],
        [width, width * 0.91, 0.004],
        flesh,
        6,
        6
      )
    }
    assign(m, start, bone)
  }
  function finish(period, dx, dy, turn, nod, voice, rate, count, beat) {
    assign(m, 0, 0)
    const o = m.place(1.06, 0, 0, 0)
    o.material = w.flesh
    attach(
      w,
      o,
      ({ b }, t) => {
        const a = (TAU * t) / period
        b[0].makeTranslation(dx * sin(a), dy * sin(a * 2), 0)
        pivot(b[1], b[0], face, nod * sin(a * 2), turn * sin(a), 0)
        joints.forEach(({ point, motion }, i) => pivot(b[i + 2], b[0], point, ...motion(a)))
      },
      {
        key,
        // Quiet breaths at alternate crests of the vertical motion.
        masque: {
          voice,
          rate,
          gain: 0.045,
          joint: 1,
          origin: mouth,
          cue: [period * count, period * beat],
        },
      }
    )
  }
  return { body, arm, leg, finish }
}

function left(w) {
  const s = swimmer(w, 'river-kick', 'Пловец с поднятой пяткой', 0xefdbb6, 0x372f25)
  s.body(
    [-1.99, 0.027, 4.02],
    [-2.49, 0.345, 4.02],
    [-2.594, 0.567, 4.02],
    [-0.5, -0.86, 0],
    -1.51,
    0.035
  )
  s.arm([-2.49, 0.333, 4.195], [-2.708, 0.071, 4.268], [-2.916, -0.103, 4.153], 1, (a) => [
    0,
    0.12 * sin(a),
    -0.21 * sin(a),
  ])
  s.arm([-2.49, 0.337, 3.844], [-2.605, 0.021, 3.753], [-2.385, -0.168, 3.739], -1, (a) => [
    0,
    -0.09 * sin(a),
    0.19 * sin(a),
  ])
  s.leg(
    [-1.99, 0.02, 4.112],
    [-1.527, -0.087, 4.142],
    [-1.126, 0.216, 4.126],
    [-0.966, 0.063, 4.124],
    (a) => [0, 0, 0.15 * (cos(a * 2) - 1)]
  )
  s.leg(
    [-1.99, 0.02, 3.928],
    [-1.533, -0.135, 3.902],
    [-1.068, -0.081, 3.896],
    [-0.899, -0.208, 3.898],
    (a) => [0, 0, 0.1 * sin(a * 2)]
  )
  s.finish(3.6, -0.053, 0.016, 0.057, 0.04, 'huff', 1.16, 3, 0.125)

  // The second swimmer floats on his back, knees just below the surface.
  const b = swimmer(w, 'river-float', 'Лицо у кромки сферы', 0xe3c195, 0x402d1f)
  b.body([-1.36, -0.233, 3.424], [-1.91, -0.146, 3.424], [-2.04, 0.056, 3.424], [0, 1, 0], 1.27, -0.39)
  for (const d of [-1, 1]) {
    b.arm(
      [-1.91, -0.146, 3.424 + d * 0.17],
      [-1.653, -0.311, 3.424 + d * 0.207],
      [-1.355, -0.315, 3.424 + d * 0.209],
      d,
      (a) => [0, 0, 0.087 * d * sin(a * 2)]
    )
    b.leg(
      [-1.36, -0.229, 3.424 + d * 0.09],
      [-1.032, -0.108, 3.424 + d * 0.096],
      [-0.872, -0.463, 3.424 + d * 0.097],
      [-0.683, -0.393, 3.424 + d * 0.109]
    )
  }
  b.finish(5.3, 0.022, 0.012, 0.042, 0.038, 'huff', 1.04, 3, 1.125)
}

function pair(w) {
  const fair = swimmer(w, 'river-gold', 'Золотые волосы над водой', 0xe9ca9d, 0xc88a42)
  const dark = swimmer(w, 'river-embrace', 'Объятие в реке', 0xf0dcbb, 0x452e22)
  fair.body(
    [1.09, -0.266, 3.988],
    [1.336, 0.146, 3.988],
    [1.461, 0.347, 3.988],
    [1, 0, 0],
    1.435,
    0.13,
    true
  )
  dark.body(
    [2.13, -0.256, 3.988],
    [1.865, 0.164, 3.988],
    [1.725, 0.362, 3.988],
    [-1, 0, 0],
    -1.387,
    -0.088
  )
  for (const d of [-1, 1]) {
    const z = 3.988 + d * 0.17
    fair.arm([1.35, 0.136, z], [1.61, -0.066, z], [1.9, -0.119, z + 0.014 * d], d)
    dark.arm([1.863, 0.16, z], [1.551, 0.113, z + 0.165 * d], [1.238, 0.03, z + 0.122 * d], -d)
    const l = 3.988 + d * 0.093
    fair.leg(
      [1.09, -0.266, l],
      [1.28, -0.587, l],
      [0.88, -0.521, l + 0.049 * d],
      [0.68, -0.494, l + 0.06 * d]
    )
    dark.leg(
      [2.13, -0.256, l],
      [2.054, -0.59, l],
      [2.439, -0.536, l + 0.044 * d],
      [2.639, -0.514, l + 0.051 * d]
    )
  }
  fair.finish(6.4, 0.019, 0.012, 0.022, 0.02, 'sigh', 1.19, 3, 0.625)
  dark.finish(6.4, 0.019, 0.012, -0.014, -0.021, 'sigh', 0.94, 3, 1.625)
}
export function riverSwimmers(w) {
  left(w)
  pair(w)
}
