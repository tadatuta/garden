import { MathUtils, Vector3 } from 'three'
import { color } from '../../paint.js'
import { cuts } from '../../foley.js'
import { expression } from '../acting.js'
import { Model } from '../art.js'
import { hand } from '../extremities.js'
import { sitter as studyHead } from '../sitter.js'
import { assign, attach, bind, blink, pivot, pulse } from '../rig.js'
import { placeParts, rings, sweep } from '../sculpt.js'

const edge = 6.173
const origin = [-0.72, 6.553, 5.84]
const angle = [0.104, -0.159, 0.184]
const skin = 0xb58159
const period = 19.34
const cue = 16.8
const rate = 1.08

const shade = color(0x323736)
const wool = color(0x646e70)
const seam = color(0x7d8580)
const cap = color(0x201e1d)

function cloth(x, y, z) {
  const ridge = Math.sin(44 * x + 26 * y - 40 * z + 1.4 * Math.sin(13 * y))
  const speck = Math.sin(192 * x + 138 * y) * Math.sin(235 * (y + z))
  return shade
    .clone()
    .lerp(wool, MathUtils.smoothstep(z, 5.67, 5.961) * (0.73 + 0.2 * ridge))
    .lerp(seam, (0.07 + 0.06 * speck) * MathUtils.smoothstep(y, 6.18, 6.51))
}

function brim(m, sides) {
  const start = m.shapes.length
  const profile = [
    [0.79, 0.83, 0.02, 0.36],
    [0.93, 0.96, 0.04, 0.405],
    [1, 1, 0.08, 0.45],
    [1.005, 0.99, 0.165, 0.51],
    [0.91, 0.91, 0.38, 0.65],
    [0.8, 0.81, 0.62, 0.81],
    [0.65, 0.66, 0.83, 0.941],
    [0.43, 0.44, 0.997, 1.041],
    [0.22, 0.23, 1.084, 1.091],
    [0.003, 0.003, 1.108, 1.108],
  ]
  rings(
    m,
    profile.length,
    sides,
    (j, a) => {
      const [w, d, low, high] = profile[j]
      const { sin, cos } = Math
      const front = Math.max(0, cos(a))
      const fold = 1 + 0.035 * sin(6 * a + 0.4 * j) + 0.028 * cos(9 * a - 0.3 * j)
      return [
        0.106 * (low - 0.48) + 0.864 * w * fold * sin(a),
        low + (high - low) * front + low * 0.022 * sin(3 * a),
        -0.08 + 0.98 * d * fold * cos(a),
      ]
    },
    (x, y, z) => cap.clone().multiplyScalar(0.91 + 0.22 * y + 0.12 * Math.sin(21 * x - 11 * y))
  )
  placeParts(m, start, origin, angle, [0.187, 0.187, 0.187])
  assign(m, start, 1)
  const flap = sweep(
    m,
    [
      [-0.824, 6.608, 5.828, 0.011, 0.013],
      [-0.854, 6.593, 5.84, 0.042, 0.024],
      [-0.878, 6.56, 5.849, 0.063, 0.024],
      [-0.92, 6.493, 5.834, 0.071, 0.028],
      [-0.96, 6.425, 5.819, 0.062, 0.027],
      [-0.989, 6.349, 5.81, 0.061, 0.023],
      [-1.01, 6.266, 5.813, 0.043, 0.019],
      [-1.015, 6.193, 5.824, 0.028, 0.012],
      [-0.992, 6.181, 5.822, 0.003, 0.003],
    ],
    (x, y, z) =>
      cap.clone().multiplyScalar(0.92 + 0.23 * Math.sin(160 * x + 42 * y) + 0.07 * Math.sin(240 * z)),
    m.world.cpu ? 8 : 13
  )
  bind(flap, 0, 1, (_, y) => MathUtils.smoothstep(y, 6.28, 6.59))
}

function jacket(m, sides) {
  // The lower chest disappears below the lip. The upper back bends out
  // past the end of the planks before the neck rises in the opening.
  const profile = [
    [-0.57, 5.843, 5.582, 0.234, 0.067],
    [-0.57, 5.977, 5.646, 0.282, 0.107],
    [-0.595, 6.064, 5.698, 0.319, 0.119],
    [-0.61, 6.147, 5.729, 0.355, 0.108],
    [-0.61, 6.207, 5.781, 0.354, 0.092],
    [-0.581, 6.271, 5.79, 0.351, 0.102],
    [-0.552, 6.35, 5.794, 0.328, 0.111],
    [-0.543, 6.416, 5.802, 0.285, 0.109],
    [-0.572, 6.469, 5.806, 0.229, 0.102],
    [-0.619, 6.495, 5.803, 0.151, 0.085],
    [-0.678, 6.507, 5.807, 0.086, 0.068],
    [-0.704, 6.499, 5.827, 0.041, 0.038],
  ]
  const chest = rings(
    m,
    profile.length,
    sides,
    (j, a) => {
      const [x, y, z, width, depth] = profile[j]
      const { sin, cos } = Math
      const fold = 1 + 0.062 * sin(11 * a + 0.47 * j) + 0.046 * sin(16 * a - j * 0.62)
      return [x + width * sin(a), y + 0.04 * sin(a) * sin((j * Math.PI) / 11), z + depth * cos(a) * fold]
    },
    cloth
  )
  bind(chest, 0, 31, (_, y) => MathUtils.smoothstep(y, 6.16, 6.46))

  const collar = m.curl(
    [
      [-0.767, 6.474, 5.871],
      [-0.755, 6.423, 5.909],
      [-0.695, 6.371, 5.913],
      [-0.651, 6.451, 5.903],
      [-0.536, 6.498, 5.868],
    ],
    [0.009, 0.022, 0.011, 0.02, 0.008],
    cloth,
    21,
    6
  )
  bind(collar, 0, 31, 0.8)
  bind(
    sweep(
      m,
      [
        [-0.652, 6.405, 5.825, 0.078, 0.064],
        [-0.688, 6.459, 5.835, 0.082, 0.067],
        [-0.707, 6.498, 5.847, 0.078, 0.064],
        [-0.716, 6.531, 5.839, 0.051, 0.048],
      ],
      0x9a6a4d,
      sides,
      [0, 0, 1]
    ),
    31,
    1,
    (_, y) => MathUtils.smoothstep(y, 6.41, 6.52)
  )
}

function sleeve(m, rows, sides, brace) {
  const g = sweep(m, rows, cloth, sides, [0, 0, 1])
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const row = Math.floor(i / sides)
    const a = ((i % sides) * 2 * Math.PI) / sides
    const [x, y, z] = rows[row]
    const wrinkled = 1 + (0.09 * Math.cos(5 * a + 0.77 * row) + 0.06 * Math.cos(9 * a - 1.3 * row))
    const depth = z + (p.getZ(i) - z) * wrinkled
    const height = y + (p.getY(i) - y) * wrinkled
    p.setXYZ(
      i,
      x + (p.getX(i) - x) * wrinkled,
      row > 1 && depth >= 5.845 ? Math.max(edge, height) : height,
      depth
    )
  }
  g.computeVertexNormals()
  // The ledge holds the elbow while the upper forearm yields with the head.
  bind(g, 0, brace ? 1 : 31, (_x, _y, _z, i) =>
    brace
      ? MathUtils.smoothstep(i / sides, 6.6, rows.length - 1)
      : 1 - MathUtils.smoothstep(i / sides, 0, 4.5)
  )
}

function arms(m, sides) {
  sleeve(
    m,
    [
      [-0.813, 6.394, 5.796, 0.08, 0.083],
      [-0.87, 6.35, 5.819, 0.079, 0.084],
      [-0.913, 6.302, 5.86, 0.081, 0.074],
      [-0.967, 6.253, 5.906, 0.075, 0.062],
      [-0.979, 6.226, 5.93, 0.057, 0.054],
      [-0.978, 6.256, 5.944, 0.053, 0.054],
      [-0.955, 6.304, 5.95, 0.052, 0.049],
      [-0.922, 6.358, 5.948, 0.042, 0.044],
      [-0.886, 6.414, 5.938, 0.038, 0.039],
      [-0.878, 6.424, 5.938, 0.038, 0.037],
    ],
    sides,
    true
  )
  sleeve(
    m,
    [
      [-0.433, 6.43, 5.797, 0.083, 0.084],
      [-0.353, 6.424, 5.792, 0.104, 0.098],
      [-0.285, 6.382, 5.798, 0.108, 0.106],
      [-0.229, 6.331, 5.81, 0.094, 0.093],
      [-0.203, 6.27, 5.844, 0.084, 0.079],
      [-0.222, 6.234, 5.867, 0.07, 0.067],
      [-0.253, 6.225, 5.894, 0.058, 0.055],
      [-0.292, 6.222, 5.924, 0.044, 0.045],
      [-0.313, 6.218, 5.951, 0.036, 0.038],
    ],
    sides,
    false
  )

  const cheek = m.shapes.length
  hand(m, [-0.936, 6.289, 5.967], [-0.879, 6.421, 5.942], -1, 0xa37c5b, false, 0.27, 0.18)
  assign(m, cheek, 1)

  const rest = m.shapes.length
  hand(m, [0, 0.065, -0.159], [0, 0.065, 0], 1, skin, false, 0.54, 0)
  placeParts(m, rest, [-0.316, 6.149, 5.948], [0, -0.76, 0], [1, 1, 1])
  for (const g of m.shapes.slice(rest)) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, Math.max(edge, p.getY(i)))
    g.computeVertexNormals()
  }
  assign(m, rest, 0)
}

export function peeper(w) {
  const m = new Model(w, 1551, 524, 'Наблюдатель под столом')
  const sides = w.cpu ? 17 : 36
  studyHead(
    m,
    origin,
    5,
    angle,
    { hero: true, size: 0.187, skin, wig: 0x382719, length: 0.35 },
    { tension: 0.56, lean: 0.2, flush: 0.26 }
  )
  // The cap replaces the stock hair, which uses a root weight on joint 0.
  m.shapes = m.shapes.filter((g) => g.attributes.joints.getY(0) !== 0)
  const [face] = m.faces
  brim(m, sides)
  jacket(m, sides)
  arms(m, sides)
  const o = m.place(0.95, 0, 0, 0)
  o.material = w.flesh
  const voice = 'grunt'
  const voicePoint = new Vector3(0, -0.486 * face.h, 0.686 * face.h).applyMatrix4(face.frame)
  const [, , envelope] = cuts[voice]
  attach(
    w,
    o,
    ({ b }, seconds) => {
      const t = seconds % period
      const listen = pulse(t, 3.55, 4.4, 5.37, 6.75)
      const inspect = pulse(t, 9.04, 10.08, 11.65, 13.32)
      const breathe = pulse(t, 15.83, 16.72, 17.07, 18.42)
      const gaze = listen - inspect
      const body = 0.22 * breathe + 0.08 * Math.sin(t * 1.83) * pulse(t, 0, 0.9, 18.36, period)
      const sample = Math.max(0, (t - cue) * 20 * rate)
      const n = Math.floor(sample)
      const mouth = 0.5 * MathUtils.lerp(envelope[n] ?? 0, envelope[n + 1] ?? 0, sample - n)
      pivot(b[31], b[0], [-0.666, 6.18, 5.8], -0.066 * body, 0, 0, 0, 0.009 * body, 0.018 * body)
      pivot(
        b[1],
        b[31],
        [-0.787, 6.465, 5.893],
        0.065 * listen - 0.084 * inspect,
        -0.091 * gaze,
        0.077 * listen - 0.047 * breathe
      )
      expression(
        b,
        face,
        blink(t, 92.6) * pulse(t, 0, 0.55, 18.8, period),
        -0.26 + 0.98 * gaze,
        -0.31 + 0.85 * inspect - 0.33 * listen,
        -0.2 + 0.79 * inspect - 0.28 * breathe,
        -0.38 - 0.27 * listen,
        mouth,
        0.16 + 0.22 * listen + 0.09 * breathe,
        -0.27 + 0.35 * inspect
      )
    },
    {
      additional: true,
      masque: { voice, rate, gain: 0.107, origin: voicePoint.toArray(), cue: [period, cue], joint: 1 },
    }
  )
  return o
}
