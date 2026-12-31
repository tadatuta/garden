// Eastern crossing, around (37133,2170) in the large panel. The long
// downhill stroke ends below the waist. The turn of the far palm and
// the depth of the uphill knee are inferred from the shorter strokes.
import { MathUtils } from 'three'
import { fb, TAU } from '../../paint.js'
import { expression } from '../acting.js'
import { skinCage } from '../anatomy.js'
import { Model } from '../art.js'
import { foot, hand } from '../extremities.js'
import { modelJoint, modelTrunk } from '../figurePlanes.js'
import { X, Z } from '../map.js'
import { assign, attach, bind, chain, pivot, pulse } from '../rig.js'
import { blend, rings, sweep } from '../sculpt.js'
import { sitter } from '../sitter.js'
import { torsoStudy } from '../torso.js'

const skin = 0xf5efc8
const pelvis = [0, 0.881, 0]
const nape = [0.064, 1.537, 0.023]
const arms = [
  {
    d: -1,
    id: 13,
    shoulder: [-0.13, 1.346, 0.068],
    elbow: [-0.331, 1.124, 0.145],
    wrist: [-0.52, 0.98, 0.283],
  },
  {
    d: 1,
    id: 16,
    shoulder: [0.18, 1.396, -0.062],
    elbow: [0.431, 1.353, -0.228],
    wrist: [0.59, 1.207, -0.066],
  },
]

function trunk(m) {
  // Height, half breadth, depth and the sideways displacement of the spine.
  const rows = [
    [0.883, 0.166, 0.141, 0],
    [0.935, 0.169, 0.136, 0],
    [0.985, 0.158, 0.117, 0],
    [1.04, 0.137, 0.102, 0],
    [1.093, 0.129, 0.099, 0.002],
    [1.145, 0.137, 0.103, 0.004],
    [1.202, 0.154, 0.11, 0.009],
    [1.249, 0.164, 0.116, 0.012],
    [1.289, 0.172, 0.116, 0.017],
    [1.326, 0.179, 0.107, 0.019],
    [1.367, 0.18, 0.097, 0.024],
    [1.398, 0.171, 0.088, 0.028],
    [1.424, 0.137, 0.075, 0.033],
    [1.444, 0.09, 0.063, 0.041],
    [1.474, 0.056, 0.055, 0.052],
    [1.524, 0.052, 0.051, 0.065],
    [1.591, 0.043, 0.041, 0.079],
  ]
  const g = rings(
    m,
    rows.length,
    24,
    (j, a) => {
      const [h, width, depth, offset] = rows[j]
      const x = width * Math.sin(a),
        z = depth * Math.cos(a)
      const turn = 0.39 * MathUtils.smoothstep(h, 0.88, 1.35)
      const axis = 0.033 * MathUtils.smoothstep(h, 1.32, 1.58) - 0.02 * Math.sin(6 * (h - 0.88))
      return [
        offset + x * Math.cos(turn) + z * Math.sin(turn),
        h + 0.147 * x,
        axis + z * Math.cos(turn) - x * Math.sin(turn),
      ]
    },
    skin
  )
  modelTrunk(g, 24, { hip: 1, chest: 9, reach: 0.063, strength: 0.86 })
  chain(g, 24, [1, 2, 3], [0.11, 0.73, 1])
  return g
}

function leg(m, d, slope) {
  // Rotate the whole foot about its tread line, including the pads.
  // Bring the shin down to the rotated ankle before stitching the instep.
  const heel = 0.15 * d,
    angle = Math.atan(slope)
  const z = -0.055 - 0.048 * d
  const ankle = [heel - 0.079 * Math.sin(angle), heel * slope + 0.079 * Math.cos(angle), z]
  const knee = d < 0 ? [-0.133, 0.441, 0.036] : [0.154, 0.486, 0.135]
  const hip = [d * 0.081, pelvis[1] + 0.013 * d, 0]
  const thigh = (t, r, h) => [...blend(hip, knee, t), r, h]
  const calf = (t, r, h) => [...blend(knee, ankle, t), r, h]
  const rows = [
    thigh(0.13, 0.079, 0.105),
    thigh(0.23, 0.081, 0.102),
    thigh(0.36, 0.079, 0.092),
    thigh(0.54, 0.072, 0.083),
    thigh(0.77, 0.055, 0.067),
    thigh(0.92, 0.052, 0.055),
    thigh(1, 0.052, 0.055),
    calf(0.109, 0.045, 0.049),
    calf(0.24, 0.052, 0.062),
    calf(0.39, 0.055, 0.064),
    calf(0.61, 0.043, 0.048),
    calf(0.79, 0.033, 0.036),
    calf(0.927, 0.033, 0.037),
  ]
  const n = m.world.cpu ? 14 : 20
  const g = modelJoint(sweep(m, rows, skin, n), n, 6, true)
  bind(g, 1)
  const start = m.shapes.length
  foot(m, [0, 0.079, 0], false, d, skin)
  for (const part of m.shapes.slice(start)) {
    part.rotateZ(angle).translate(heel, heel * slope, z)
    bind(part, 1)
  }
  const curve = [
    [0, 0.853, 0.117],
    [0, 0.806, 0.085],
    [0, 0.781, 0.032],
    [0, 0.783, -0.043],
    [0, 0.806, -0.096],
    [0, 0.846, -0.125],
  ]
  return { g, n, cut: 0, side: d, curve, foot: m.shapes[start] }
}

function arm(m, { d, id, shoulder, elbow, wrist }) {
  const upper = (t, r, h) => [...blend(shoulder, elbow, t), r, h]
  const lower = (t, r, h) => [...blend(elbow, wrist, t), r, h]
  const rows = [
    upper(0.06, 0.065, 0.067),
    upper(0.18, 0.061, 0.063),
    upper(0.34, 0.05, 0.054),
    upper(0.56, 0.046, 0.052),
    upper(0.79, 0.039, 0.044),
    upper(0.91, 0.036, 0.04),
    upper(1, 0.038, 0.035),
    lower(0.127, 0.038, 0.037),
    lower(0.251, 0.04, 0.041),
    lower(0.43, 0.037, 0.039),
    lower(0.68, 0.028, 0.031),
    lower(0.913, 0.023, 0.028),
    lower(1.018, 0.021, 0.024),
  ]
  const n = m.world.cpu ? 14 : 20
  const g = modelJoint(sweep(m, rows, skin, n), n, 6)
  chain(g, n, [2, id, id + 1, id + 2], [-0.1, 0.29, 0.71, 1])
  const start = m.shapes.length
  hand(m, elbow, wrist, d, skin, false, d < 0 ? 1.37 : 0.82, d < 0 ? 0.45 : -0.77)
  assign(m, start, id + 2)
  return { g, n, cut: 0, port: d < 0 ? 0 : 1 }
}

// Preserve the value of the bone-white stroke even in the black smoke.
// Cool the underside and break the edge of the light in the resting skin.
function chalk(m, g) {
  const { smoothstep } = MathUtils
  const { position: p, normal: n, color: c } = g.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const plane = 0.5 - 0.31 * n.getX(i) + 0.33 * n.getY(i) + 0.18 * n.getZ(i)
    const dry = fb(36 * x + 13 * z, 15 * y - 4 * x)
    // On the uphill side the light thins out at the elbow and knee.
    const forearm = smoothstep(x, 0.205, 0.51)
    const shin = smoothstep(x, 0, 0.097) * (1 - smoothstep(y, 0.38, 0.686))
    const light =
      (0.46 + 0.57 * plane + 0.086 * dry) *
      (0.57 + 0.43 * smoothstep(y, 0.04, 0.4)) *
      (1 - 0.48 * forearm - 0.38 * shin - 0.23 * smoothstep(-x, 0.327, 0.637))
    c.setXYZ(
      i,
      c.getX(i) * light * (1.37 + 0.27 * plane),
      c.getY(i) * light * 1.42,
      c.getZ(i) * light * (1.35 - 0.16 * plane)
    )
  }
  m.luminous(g)
}

function balance(b, face, time) {
  const t = time % 21
  const sway = Math.sin((3 * TAU * t) / 21)
  const breath = Math.sin((5 * TAU * t) / 21)
  const slip = pulse(t, 5.61, 6.52, 6.77, 8.46)
  const catchUp = pulse(t, 5.96, 6.83, 7.11, 9.03)
  const glance = pulse(t, 11.47, 12.86, 14.59, 16.47)
  pivot(b[2], b[1], pelvis, 0.015 * breath, 0.065 * glance, 0.024 * sway + 0.085 * slip)
  pivot(
    b[3],
    b[2],
    nape,
    0.21 * slip - 0.15 * glance,
    0.38 * glance - 0.26 * slip,
    -0.09 * catchUp + 0.034 * breath
  )
  const blink = pulse(t % 4.2, 2.38, 2.47, 2.52, 2.68)
  expression(
    b,
    face,
    blink,
    0.34 + 0.39 * glance,
    0.21 - 0.75 * slip + 0.33 * glance,
    0.22 + 0.54 * slip,
    -0.32,
    0.11 + 0.38 * slip,
    0.08
  )
  for (const { d, id, shoulder, elbow, wrist } of arms) {
    pivot(b[id], b[2], shoulder, 0.034 * breath, d * 0.11 * catchUp, d * (0.064 * sway + 0.27 * catchUp))
    pivot(b[id + 1], b[id], elbow, -0.061 * slip, d * 0.039 * breath, d * 0.104 * catchUp)
    pivot(b[id + 2], b[id + 1], wrist, 0.056 * breath, d * 0.19 * catchUp, -d * 0.13 * slip)
  }
}

export function paleBeam(w, span) {
  const m = new Model(w, (span.left + span.right) / 2, span.v, 'Светлая фигура на наклонной балке')
  m.body = { pose: 'stand', arms, pelvis: pelvis[1], theta: 0, hips: 0, dip: 0.147, yaw: 0.39 }
  const torso = trunk(m)
  const limbs = [leg(m, -1, span.slope), leg(m, 1, span.slope), ...arms.map((a) => arm(m, a))]
  const study = torsoStudy(m.body, 5, w.cpu, true)
  const g = skinCage(
    m,
    torso,
    24,
    0,
    16,
    [
      [15, 7, 6, 5],
      [3, 7, 6, 5],
    ],
    limbs,
    (p, c, b) => {
      // Subdivision rounds off the two bearing patches of the sole.
      const tread = p.x * span.slope
      if (p.y - tread < 0.08)
        p.y = Math.max(tread, p.y - 0.002 * (1 - MathUtils.smoothstep(p.y - tread, 0.01, 0.08)))
      else study.model(p, c, b)
    },
    study.sharpen
  )
  study.finish(g)
  sitter(
    m,
    [0.107, 1.604, 0.068],
    5,
    [-0.14, 0.91, 0.24],
    { skin, wig: 0xded6a1, length: 0.19, size: 0.111, sitter: true },
    { tension: 0.71, lean: 0.4, flush: 0.38 }
  )
  for (const shape of m.shapes) chalk(m, shape)
  const o = m.mesh(w.flesh)
  o.name = m.name
  o.geometry.computeBoundingBox()
  o.scale.setScalar(0.545 / o.geometry.boundingBox.max.y)
  o.position.set(X(m.u), span.y, Z(m.v))
  w.scene.add(o)
  // Keep the portrait local. The audible cue comes from the slipping foot.
  const [face] = m.faces
  return attach(w, o, ({ b }, t) => balance(b, face, t), { key: 'pale-beam' })
}
