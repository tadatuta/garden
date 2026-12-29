import { color, clamp, TAU } from '../paint.js'
import { Model } from './art.js'
import { blend, rings, sweep } from './sculpt.js'
import { riverFace } from './riverFaces.js'
import { riverFork } from './riverFork.js'
import { figure } from './towerFigures.js'

// From the full 39137 × 22279 reproduction, crop 15700,3900 +8100×4500.
// Measurements below use the 1580-wide study. X=799 is the pole of the
// blue sphere. Use the same width as the arc figures on the gilt ledge.
const unit = 1.06
const model = (w, name) => new Model(w, 907, 313, name)
const at = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z]
const toX = (px) => (px - 799) / 53
const locks = [0x563021, 0x3a2821, 0x705137, 0x483321, 0x856642]
const flesh = [0xe2af83, 0xeacfa4, 0xc58f62, 0xf0d6a8, 0xd79f77]
const cycle = 16

// A hollow shell on the bank. The triangular bite turns away from the
// viewer at the top and bottom, leaving two white points and a dark lip.
// Join the inside to the outside around the same irregular section.
function shell(w) {
  const m = model(w, 'Разбитая скорлупа у воды')
  const rows = w.cpu ? 24 : 42,
    sides = w.cpu ? 48 : 84
  const paint = (x, y, z, i) => {
    const inside = i >= rows * sides
    if (inside)
      return color(0x422322).lerp(color(0xb96d47), clamp(0.53 - 0.74 * (y - 0.8) + 0.15 * (x + 8.8)))
    return color(0xaa9567).lerp(
      color(0xfff7d8),
      clamp(0.46 + 0.48 * y - 0.19 * (z + 2) + 0.042 * Math.cos(x * 7 + z * 6))
    )
  }
  const ceramic = rings(
    m,
    rows * 2,
    sides,
    (j, a) => {
      const inner = j >= rows
      const f = (inner ? rows * 2 - j - 1 : j) / (rows - 1)
      const notch = Math.max(0, Math.cos(a - 0.17))
      const end =
        2.43 -
        0.59 * notch ** 6 -
        0.49 * Math.max(0, -Math.sin(a)) ** 3 +
        0.1 * Math.cos(5 * a + 0.5) +
        0.028 * Math.cos(15 * a)
      const b = 0.005 + f * end,
        r = inner ? 0.956 : 1
      const x = -9.55 - 1.69 * r * Math.cos(b)
      const radius = r * Math.sin(b) * (1 + 0.064 * Math.cos(b))
      return [x, 1.003 + 1.062 * radius * Math.sin(a) - 0.145 * (x + 9.55), -2.01 + radius * Math.cos(a)]
    },
    paint
  )
  m.wash(ceramic, [770.8, 258.8, 40.1, 26.2], 0.13)
  const shell = m.place(unit, 0, 0, 0)
  const pos = shell.position
  w.block?.(pos.x - 9.86 * unit, pos.z - 2 * unit, 1.31)
  return shell
}

function glance(body, w, p, index, skin, turn, tilt, size, roll = 0) {
  const f = model(w, body.name + ' · лицо')
  riverFace(f, skin, locks[index % locks.length], Math.sign(turn))
  const head = f.place()
  body.add(head)
  head.position.set(...p)
  head.scale.setScalar(size)
  const phase = index * 0.85
  w.animate.push((t) => {
    const a = (TAU * t) / cycle
    head.rotation.set(
      tilt + 0.036 * (Math.cos(2 * a + phase) - Math.cos(phase)),
      turn + 0.077 * (Math.sin(a + phase) - Math.sin(phase)),
      roll,
      'YXZ'
    )
  })
  return head
}

// (335…519, 370…444). Seven overlapping backs at the fracture.
// Stagger their knees in depth to recover the space hidden by the water.
function procession(w) {
  const cluster = []
  for (const [i, [px, y, z, turn]] of [
    [363, 0.972, -1.94, -0.13],
    [379, 1.031, -1.49, -0.69],
    [397, 1.108, -2.48, -0.24],
    [406, 1.143, -2.98, -0.82],
    [421, 1.049, -2.06, -0.52],
    [434, 0.956, -2.57, -1.31],
    [447, 0.926, -1.53, -0.31],
    [441, 0.615, -0.85, -0.56],
    [478, 0.348, -1.17, -1.02],
    [509, 0.161, -1.61, -1.31],
  ].entries()) {
    const m = model(w, 'У скорлупы · ' + (i + 1))
    const skin = [
      0xb77a55, 0xe0b380, 0xd79c69, 0xc48857, 0xe6b88a, 0xb8805e, 0xcc8859, 0xe9b780, 0xce9968, 0xd3966b,
    ][i]
    const p = [toX(px), y, z]
    const h = i >= 8 ? 0.84 : 0.99
    const neck = at(p, 0.054 * h, -0.144 * h, 0)
    const hip = at(p, i === 0 ? 0.214 : i === 7 ? 0.088 : 0.268, i === 9 ? -0.38 : -0.717 * h, -0.047)
    const arms = [],
      legs = []
    // For a figure facing -X the left hip is at -Z. The knee on
    // each side must start at that hip, even for the outstretched leg.
    for (const d of [-1, 1]) {
      const shoulder = at(neck, 0.024, -0.094, 0.143 * d)
      const elbow = at(shoulder, i === 6 ? 0.105 : -0.063, -0.244, 0.064 * d)
      const hand = at(elbow, i === 6 ? -0.138 : -0.14, -0.21, 0.024 * d)
      if (i === 4 && d === 1) {
        arms.push([at(shoulder, -0.122, -0.195, 0.121), at(shoulder, -0.379, -0.288, 0.16), shoulder])
      } else if (i === 0) {
        arms.push([
          at(shoulder, -0.231, -0.122, 0.063 * d),
          at(shoulder, -0.495, -0.15, 0.046 * d),
          shoulder,
        ])
      } else if (i === 7) {
        arms.push([
          at(shoulder, -0.077, -0.218, 0.08 * d),
          at(shoulder, d === 1 ? -0.322 : -0.012, -0.345, 0.157 * d),
          shoulder,
        ])
      } else if (i > 7) {
        arms.push([
          at(shoulder, 0.02, -0.181, 0.063 * d),
          at(shoulder, -0.208, -0.249, 0.071 * d),
          shoulder,
        ])
      } else arms.push([elbow, hand, shoulder])
      const knee = at(hip, -0.301, -0.209, d * 0.09)
      const ankle = at(hip, i === 0 && d > 0 ? -0.586 : 0.027, -0.406, d * 0.117)
      if (i === 0 && d > 0) {
        legs.push([
          at(hip, -0.375, -0.058, 0.097),
          at(hip, -0.608, -0.328, 0.183),
          at(hip, -0.718, -0.382, 0.206),
        ])
      } else if (i >= 7) {
        legs.push([
          at(hip, 0.214, -0.095, d * 0.084),
          at(hip, 0.483, -0.112, d * 0.091),
          at(hip, 0.581, -0.083, d * 0.101),
        ])
      } else legs.push([knee, ankle, at(ankle, -0.147, -0.026, 0)])
    }
    figure(m, { hip, neck, arms, legs, size: h, skin, yaw: -1.38 })
    sweep(
      m,
      [
        [...neck, 0.068],
        [...p, 0.059],
      ],
      skin,
      9
    )
    const body = m.place(unit, 0, 0, 0)
    glance(body, w, p, i, skin, turn, i === 7 ? -0.27 : 0.08, 1.03 * h, i === 5 ? -0.22 : 0.06)
    cluster.push(body)
  }
  return cluster
}

// The waterline cuts some faces at the mouth, others just above the
// eyebrow. Each has a continuous submerged spine, tucked knees and feet.
// A little flexion in the neck keeps the face above the trailing body.
function swimmer(w, name, p, i, side, reach = false) {
  const m = model(w, name)
  const [x, y, z] = p
  const scale = reach ? 1 : 0.78
  const skin = flesh[(i * 3 + 1) % 5]
  const hair = locks[i % 5]
  const damp = (x, y, z) => color(skin).lerp(color(0x568089), clamp(0.14 - y * 2.34, 0, 0.68))
  const back = (dx, h, d = 0) => [x - dx * side * scale, h, z + d * scale]
  const span = (a, b, t, r, d = r) => [...blend(a, b, t), scale * r, scale * d]
  const stroke = (path, axis = [0, 1, 0]) => sweep(m, path, damp, w.cpu ? 7 : 11, axis)
  const neck = back(0.046, y - 0.117 * scale)
  const top = back(0.147, reach ? y - 0.244 : clamp(y - 0.17, -0.185, -0.106))
  const hip = back(reach ? 0.494 : 0.669, -0.206)
  stroke([
    [...p, 0.042],
    [...neck, 0.055],
    span(neck, top, 0.48, 0.098, 0.072),
    [...top, 0.14 * scale, 0.092 * scale],
    span(top, hip, 0.22, 0.155, 0.117),
    span(top, hip, 0.52, 0.108, 0.094),
    span(top, hip, 0.86, 0.143, 0.11),
    [...hip, 0.127 * scale, 0.107 * scale],
    span(top, hip, 1.12, 0.013),
  ])
  for (const d of [-1, 1]) {
    const root = at(hip, 0, 0, d * 0.067 * scale)
    const knee = at(root, -0.357 * side * scale, -0.094, 0.053 * d * scale)
    const heel = at(knee, -0.351 * side * scale, 0.092, -0.007 * d * scale)
    const toe = at(heel, -0.118 * side, 0.049, 0.011 * d)
    stroke([
      span(root, knee, -0.16, 0.018),
      span(root, knee, 0.06, 0.081, 0.093),
      span(root, knee, 0.33, 0.08, 0.086),
      span(root, knee, 0.79, 0.055),
      span(root, knee, 1, 0.051),
      span(knee, heel, 0.17, 0.05),
      span(knee, heel, 0.38, 0.057),
      span(knee, heel, 0.87, 0.03),
      span(knee, heel, 1, 0.034, 0.037),
      span(heel, toe, 0.38, 0.041, 0.032),
      span(heel, toe, 0.79, 0.044, 0.02),
      [...toe, 0.003],
    ])
    const shoulder = at(top, 0, 0, 0.122 * d * scale)
    let elbow = at(shoulder, -0.125 * side, -0.124, d * 0.054)
    let wrist = at(elbow, 0.189 * side, -0.029, d * 0.018)
    if (reach && i === 0) {
      elbow = at(shoulder, 0.287, 0.174, d * 0.079)
      wrist = at(elbow, 0.236, 0.176, d * 0.015)
    }
    if (reach && i === 3) {
      elbow = at(shoulder, d > 0 ? -0.232 : 0.152, -0.08, 0.132 * d)
      wrist = at(elbow, d > 0 ? -0.281 : 0.105, -0.086, 0.108 * d)
    }
    const hand = blend(elbow, wrist, 1.34)
    stroke(
      [
        span(shoulder, elbow, -0.14, 0.005),
        span(shoulder, elbow, -0.08, 0.046),
        span(shoulder, elbow, 0.09, 0.061),
        span(shoulder, elbow, 0.49, 0.05),
        span(shoulder, elbow, 1, 0.036),
        span(elbow, wrist, 0.26, 0.041),
        span(elbow, wrist, 0.93, 0.025),
        [...wrist, 0.022],
        span(wrist, hand, 0.46, 0.032, 0.018),
        [...hand, 0.006],
      ],
      [0, 0, 1]
    )
  }
  // Bring skull, nose and hair up as one over the nape. Only the
  // nearer ranks have their lids individually picked out.
  const o = m.place(unit, 0, 0, 0)
  const startX = o.position.x
  if (reach || y > 0.054)
    glance(o, w, p, i, skin, side * (reach ? 1.06 : 1.19), reach ? -0.085 : -0.38, scale)
  else {
    const head = model(w, name + ' · у воды')
    head.oval([0, 0, 0], [0.094, 0.117, 0.106], skin, [], 16)
    head.oval([0, 0.029, -0.032], [0.097, 0.099, 0.092], hair, [], 16)
    head.oval([0, -0.017, 0.099], [0.014, 0.026, 0.025], skin, [], 9)
    for (const d of [-1, 1])
      head.oval([d * 0.04, 0.001, 0.091], [0.017, 0.004, 0.004], 0x432419, [0, d * 0.35, 0], 8)
    const f = head.place()
    o.add(f)
    f.position.set(...p)
    f.scale.setScalar(scale)
    f.rotation.set(-0.37, side * 1.22, 0, 'YXZ')
  }
  w.animate.push((t) => {
    const phase = i * 0.89,
      a = (TAU * t) / cycle
    // The feet trail the lift of the face. Rock about the waterline
    // at the head, keeping its painted position and breathing rhythm.
    const pitch = side * 0.026 * (Math.cos(3 * a + phase) - Math.cos(phase))
    const sin = Math.sin(pitch),
      vers = 1 - Math.cos(pitch)
    const lift = 0.014 * (Math.sin(3 * a + phase) - Math.sin(phase))
    const drift = side * 0.038 * (Math.sin(a + phase) - Math.sin(phase))
    o.rotation.z = pitch
    o.position.y = lift + unit * (y * vers - x * sin)
    o.position.x = startX + drift + unit * (x * vers + y * sin)
  })
  return o
}

export function riverBathers(w) {
  const egg = shell(w)
  // Keep the free swimmers and walker clear of the fixed groups.
  // Leave a lane down the centre for the view into the recess.
  for (const [x, z, r] of [
    [-6.1, -5.68, 0.87],
    [-7.76, -2, 1.17],
    [-6.43, -1.52, 0.96],
    [-5.84, 0.96, 1.02],
    [-2.09, 3.92, 0.76],
    [1.59, 3.89, 0.77],
    [5.1, -4.64, 1.5],
    [7.71, -4.45, 1.67],
    [8.5, -2.81, 0.69],
    [8.26, 0.55, 0.68],
  ])
    w.block?.(egg.position.x + x * unit, egg.position.z + z * unit, r * unit)
  const people = procession(w)
  const west = []
  for (const [i, p] of [
    [-5.71, 0.61, 0.08],
    [-5.99, 0.484, 0.65],
    [-5.31, 0.45, 1.049],
    [-5.43, 0.508, 1.68],
  ].entries())
    west.push(swimmer(w, 'У красного плода · ' + (i + 1), p, i, 1, true))
  const red = model(w, 'Красный плод в реке')
  red.oval(
    [-6.38, 0.006, 0.085],
    [0.262, 0.24, 0.248],
    (x, y, z) => color(0x873722).lerp(color(0xdd6334), clamp(0.39 + 2 * y)),
    [],
    22
  )
  const fruit = red.place(unit, 0, 0, 0)
  w.animate.push((t) => (fruit.position.y = 0.018 * Math.sin((TAU * t) / 8)))
  const east = []
  // Sixteen heads trace the shoal to the right bank, above the little boat.
  for (const [i, [px, h, z]] of [
    [1073, -0.054, -5.93],
    [1122, -0.052, -5.55],
    [1172, -0.044, -5.91],
    [1060, 0.061, -5.02],
    [1112, 0.051, -4.66],
    [1160, -0.018, -5.01],
    [1201, 0.078, -4.64],
    [1243, 0.072, -5.01],
    [1183, 0.064, -4.09],
    [1225, 0.035, -3.71],
    [1263, 0.079, -4.09],
    [1084, 0.012, -3.22],
    [1146, 0.027, -3.22],
    [1198, 0.073, -2.83],
    [1237, 0.048, -3.19],
    [1269, 0.047, -2.52],
  ].entries())
    east.push(swimmer(w, 'К восточному берегу · ' + (i + 1), [toX(px), h, z], i, 1))
  const fork = riverFork(w)
  const floating = swimmer(w, 'Лицом к струе', [4.45, 0.176, 1.84], 8, -1)
  return { egg, people, west, east, fork, floating }
}
