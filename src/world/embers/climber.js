// Round light above the ladder, x 31430–31488, y 3196–3296 in the museum image.
// The long stroke bends and broadens just before its tip. Read it as
// the near arm reaching down. Clothes, hair and far foot are inferred.
import { BufferAttribute, MathUtils } from 'three'
import { color, fb, TAU } from '../../paint.js'
import { expression } from '../acting.js'
import { Model } from '../art.js'
import { cueOffset } from '../events.js'
import { hand } from '../extremities.js'
import { modelJoint, modelTrunk } from '../figurePlanes.js'
import { assign, attach, bind, chain, pivot, pulse } from '../rig.js'
import { blend, join, rings, sweep } from '../sculpt.js'
import { sitter } from '../sitter.js'

const { sin, cos } = Math
const { smoothstep } = MathUtils
const breath = [17, 5.72]
const hip = [-0.229, 0.213, -0.03]
const neck = [-0.133, 0.357, -0.03]
const head = [-0.106, 0.397, -0.029]
const arms = [
  {
    id: 13,
    shoulder: [-0.155, 0.307, 0.018],
    elbow: [-0.131, 0.196, 0.047],
    wrist: [-0.084, 0.091, 0.046],
  },
  {
    id: 16,
    shoulder: [-0.168, 0.323, -0.078],
    elbow: [-0.235, 0.231, -0.117],
    wrist: [-0.213, 0.126, -0.118],
  },
]
const skin = 0x916046
const wool = 0x3e332e
const dark = color(0x100f12)
const gold = color(0xbc8043)

// Broken umber on the near side, a thin ochre light along the left
// contour and inside the opening. Keep the grain in the resting mesh.
function shade(g) {
  const { position: p, normal: n, color: c } = g.attributes
  const art = new BufferAttribute(new Float32Array(3 * p.count), 3)
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const u = 4 * (x + 0.71 * z - 0.28 * y)
    const v = 4 * (y + 0.34 * z)
    const grain = fb(32 * u, 18 * v)
    const light = Math.max(0, -0.62 * n.getX(i) + 0.32 * n.getY(i) - 0.71 * n.getZ(i))
    const floor = smoothstep(y, 0, 0.1)
    dye
      .fromBufferAttribute(c, i)
      .lerp(dark, 0.79 + 0.07 * grain)
      .lerp(gold, (0.12 + 0.065 * grain) * light ** 5)
      .multiplyScalar(0.59 + 0.41 * floor)
    c.setXYZ(i, dye.r, dye.g, dye.b)
    art.setXYZ(i, u, v, -0.32)
  }
  g.setAttribute('art', art)
}

function tunic(m, n) {
  // Level hem around the bent thighs, then turn each section across
  // the curve of the back. The nearer shoulder drops towards the sill.
  const rows = [
    [-0.208, 0.169, 0, 0, 0],
    [-0.208, 0.158, 0.061, 0.058, 0],
    [-0.208, 0.157, 0.066, 0.061, 0],
    [-0.21, 0.163, 0.065, 0.06, 0],
    [-0.221, 0.189, 0.061, 0.058, 0.003],
    [-0.229, 0.213, 0.055, 0.053, 0.008],
    [-0.223, 0.233, 0.049, 0.049, 0.013],
    [-0.216, 0.246, 0.045, 0.042, 0.017],
    [-0.212, 0.257, 0.045, 0.042, 0.019],
    [-0.204, 0.274, 0.049, 0.045, 0.021],
    [-0.195, 0.29, 0.053, 0.046, 0.025],
    [-0.183, 0.305, 0.056, 0.045, 0.027],
    [-0.17, 0.317, 0.058, 0.039, 0.027],
    [-0.159, 0.327, 0.057, 0.034, 0.025],
    [-0.149, 0.336, 0.051, 0.029, 0.021],
    [-0.142, 0.344, 0.037, 0.024, 0.017],
    [-0.137, 0.354, 0.03, 0.025, 0.015],
    [-0.135, 0.359, 0.029, 0.023, 0.014],
    [-0.135, 0.359, 0.023, 0.019, 0.011],
    [-0.123, 0.37, 0.022, 0.018, 0.012],
    [-0.11, 0.39, 0.017, 0.014, 0.008],
  ]
  const g = rings(
    m,
    rows.length,
    n,
    (i, a) => {
      const [x, y, width, depth, tilt] = rows[i]
      const s = sin(a),
        f = cos(a)
      const skirt = i === 0 ? 0 : 1 - smoothstep(i, 3, 7)
      const fold = cos(10 * a - 7 * y) + 0.34 * sin(17 * a + 24 * y)
      const r = 1 + (0.015 + 0.04 * skirt) * fold
      const twist = smoothstep(i, 8, 13) * (1 - smoothstep(i, 13, 18))
      return [
        x + depth * f * r + s * (0.013 * skirt - 0.006 * twist),
        y - tilt * f + 0.008 * s * twist + skirt * (0.009 * f + 0.002 * fold),
        hip[2] - width * s * r,
      ]
    },
    (_x, _y, _z, i) => {
      const row = Math.floor(i / n)
      if (row >= 18) return color(skin)
      return color(wool).multiplyScalar(row === 3 || row === 17 ? 1.37 : row < 2 || row === 7 ? 0.49 : 1)
    }
  )
  modelTrunk(g, n, { hip: 5, chest: 12, strength: 0.61, reach: 0.054 })
  chain(g, n, [0, 2, 3], [0.3, 0.75, 1])
  return g
}

function leg(m, n, near) {
  const z = near ? 0.006 : -0.066
  const seat = [hip[0], hip[1], near ? 0 : -0.06]
  const knee = [near ? -0.203 : -0.166, near ? 0.116 : 0.128, z]
  const x = near ? -0.251 : -0.182
  const ankle = [x, 0.024, z]
  const g = sweep(
    m,
    [
      [...seat, 0.025, 0.018],
      [...blend(seat, knee, 0.36), 0.029, 0.022],
      [...blend(seat, knee, 0.69), 0.026, 0.02],
      [...blend(seat, knee, 0.89), 0.021, 0.018],
      [...knee, 0.02, 0.017],
      [...blend(knee, ankle, 0.14), 0.017, 0.016],
      [...blend(knee, ankle, 0.34), 0.019, 0.017],
      [...blend(knee, ankle, 0.54), 0.016, 0.014],
      [...blend(knee, ankle, 0.79), 0.012, 0.011],
      [...ankle, 0.011, 0.01],
    ],
    0x322922,
    n
  )
  bind(modelJoint(g, n, 4, true), 0)
  const shoe = [
    [0, 0.021, 0, 0],
    [0, 0.021, 0.04, 0.016],
    [0.004, 0.021, 0.042, 0.016],
    [0.008, 0.021, 0.041, 0.016],
    [0.014, 0.02, 0.038, 0.015],
    [0.019, 0.009, 0.026, 0.014],
    [0.025, 0.002, 0.016, 0.013],
    [0.031, near ? 0.004 : 0.002, 0.014, 0.013],
    [0.032, near ? 0.004 : 0.002, 0.006, 0.006],
  ]
  bind(
    rings(
      m,
      shoe.length,
      n,
      (i, a) => {
        const [y, u, l, w] = shoe[i]
        const f = u + l * cos(a)
        return [x + f, y, z - w * sin(a) * (1 + 0.13 * cos(a)) + (near ? 0.16 : -0.08) * f]
      },
      (_x, y) => color(0x352820).multiplyScalar(y < 0.005 ? 0.42 : 1)
    ),
    0
  )
}

function sleeve(m, n, body, { id, shoulder, elbow, wrist }) {
  const g = sweep(
    m,
    [
      [...blend(shoulder, elbow, -0.211), 0],
      [...blend(shoulder, elbow, -0.19), 0.01],
      [...blend(shoulder, elbow, -0.13), 0.018],
      [...shoulder, 0.023],
      [...blend(shoulder, elbow, 0.2), 0.023],
      [...blend(shoulder, elbow, 0.46), 0.02],
      [...blend(shoulder, elbow, 0.8), 0.016],
      [...elbow, 0.015],
      [...blend(elbow, wrist, 0.17), 0.016],
      [...blend(elbow, wrist, 0.39), 0.015],
      [...blend(elbow, wrist, 0.68), 0.012],
      [...blend(elbow, wrist, 0.9), 0.009],
      [...blend(elbow, wrist, 0.98), 0.01],
      [...wrist, 0.009],
      [...blend(elbow, wrist, 1.01), 0.005],
    ],
    wool,
    n
  )
  modelJoint(g, n, 7)
  for (const shape of [g, body]) join(shape, shoulder, [0.034, 0.035, 0.03], 0.67)
  chain(g, n, [2, id, id + 1, id + 2], [3 / 14, 5 / 14, 9 / 14, 1])
  // Carve in the wrist frame, with the palm turned towards the leg.
  const start = m.shapes.length
  const [x, y, z] = wrist
  hand(
    m,
    [z - elbow[2], 1 + elbow[1] - y, elbow[0] - x],
    [0, 1, 0],
    id === 13 ? -1 : 1,
    skin,
    false,
    0.42,
    -0.19
  )
  for (const part of m.shapes.slice(start))
    part
      .translate(0, -1, 0)
      .rotateY(Math.PI / 2)
      .scale(0.326, 0.326, 0.326)
      .translate(x, y, z)
  assign(m, start, id + 2)
}

function reach({ b, face }, time) {
  const t = cueOffset(time, breath, breath[1])
  const rise = 0.5 - 0.5 * cos((TAU * 4 * (t + breath[1])) / breath[0])
  const bend = pulse(t, -2.14, -0.16, 0.31, 2.33)
  const lower = pulse(t, -1.55, 0, 0.19, 1.54)
  const turn = pulse(t, 4.39, 5.88, 6.76, 8.79)
  pivot(b[2], b[0], hip, 0, -0.082 * turn, 0.012 * rise - 0.093 * bend + 0.061 * turn)
  pivot(b[3], b[2], neck, 0.036 * turn, -0.32 * turn, 0.17 * turn - 0.069 * bend)
  const blink =
    pulse(t, -0.73, -0.65, -0.61, -0.46) +
    pulse(t, 4.51, 4.6, 4.66, 4.81) +
    pulse(t, 9.26, 9.34, 9.39, 9.58)
  expression(
    b,
    face,
    blink,
    -0.43 * turn,
    -0.52 + 0.63 * turn,
    -0.21 * bend,
    -0.15,
    0.04 + 0.08 * rise + 0.38 * pulse(t, -0.19, 0.05, 0.38, 1.22),
    0.12 * lower
  )
  for (const { id, shoulder, elbow, wrist } of arms) {
    const near = id === 13
    pivot(b[id], b[2], shoulder, 0, 0, near ? 0.067 * bend - 0.14 * turn : 0.11 * turn - 0.042 * bend)
    pivot(b[id + 1], b[id], elbow, 0, 0, near ? -0.095 * lower + 0.19 * turn : 0.17 * lower)
    pivot(b[id + 2], b[id + 1], wrist, 0, near ? -0.14 * lower : 0.13 * turn, 0.065 * lower)
  }
}

export function climber(w, gable, origin, b) {
  const u = 1447,
    v = 149
  const m = new Model(w, u, v, 'У лестницы в круглом окне')
  const n = w.cpu ? 16 : 26
  const body = tunic(m, 2 * n)
  for (const near of [true, false]) leg(m, n, near)
  for (const arm of arms) sleeve(m, n, body, arm)
  sitter(
    m,
    head,
    4,
    [0.45, 1.28, -0.06],
    { skin, wig: 0x36251f, size: 0.039, length: 0.5 },
    { tension: 0.64, lean: 0.16, flush: 0.19 }
  )
  for (const g of m.shapes) shade(g)
  const o = m.place(b, gable.rotation.y, 0, 0)
  o.position.copy(origin).applyQuaternion(gable.quaternion).add(gable.position)
  o.material = w.flesh
  o.actor = attach(w, o, reach, { key: 'round-climber', face: m.faces[0], u, v })
  return o.actor
}
