import { modelTrunk, modelJoint } from './figurePlanes.js'
import * as T from 'three'
import { Model } from './art.js'
import { assign, bind, attach, pivot, pulse } from './rig.js'
import { expression } from './acting.js'
import { hand, foot } from './extremities.js'
import { sitter as studyHead } from './sitter.js'
import { placeParts, sweep, surfaceSampler } from './sculpt.js'
import { color, clamp } from '../paint.js'

const period = 13
const tint = (tone) => (x, y, z) =>
  color(tone).multiplyScalar(
    0.94 + 0.064 * Math.sin(37 * x + 22 * y + 18 * z) + 0.051 * Math.sin(12 * x - 14 * z)
  )
const mix = (a, b, t) => a.map((v, j) => v + t * (b[j] - v))
function body(m, hip, shoulder, neck, r, dye, front, reach, wide = [0, 1, 0]) {
  const rows = [
    [0, 0.012, 0.01],
    [0.05, 0.116, 0.074],
    [0.15, 0.155, 0.103],
    [0.27, 0.143, 0.109],
    [0.39, 0.12, 0.092],
    [0.46, 0.116, 0.089],
    [0.54, 0.13, 0.103],
    [0.64, 0.148, 0.119],
    [0.74, 0.167, 0.112],
    [0.86, 0.176, 0.109],
    [1, 0.165, 0.094],
    [1.2, 0.087, 0.068],
    [1.4, 0.057, 0.055],
    [1.8, 0.042, 0.04],
    [2, 0.01, 0.01],
  ]
  const chest = sweep(
    m,
    rows.map(([t, w, h]) => [
      ...(t <= 1 ? mix(hip, shoulder, t) : mix(shoulder, neck, t - 1)),
      w * r,
      h * r,
    ]),
    tint(dye),
    m.world.cpu ? 22 : 35,
    wide
  )
  const p = chest.attributes.position,
    col = chest.attributes.color,
    n = p.count / rows.length
  for (let i = 0; i < p.count; i++) {
    const row = Math.floor(i / n),
      a = (i / n) * Math.PI * 2,
      x = Math.sin(a),
      y = Math.cos(a)
    const groove = Math.exp(-((x / 0.17) ** 2)) * Math.min(1, row * 0.4) * clamp((12 - row) / 3)
    const rib = row > 5 && row < 10 ? Math.cos(x * 8 + row * 0.21) * 0.043 : 0
    const flesh = 1 - 0.072 * groove + rib + (row === 8 ? 0.038 : 0)
    const t = rows[row][0],
      c = t <= 1 ? mix(hip, shoulder, t) : mix(shoulder, neck, t - 1)
    const gain = 1 - 0.157 * groove + 0.069 * y + 0.079 * Math.sin(0.72 * row)
    p.setXYZ(i, ...c.map((v, j) => v + flesh * (p.array[3 * i + j] - v)))
    col.setXYZ(i, col.getX(i) * gain, col.getY(i) * gain, col.getZ(i) * gain)
  }
  modelTrunk(chest, n, { hip: 2, chest: 8, front, reach, strength: 1.13, support: front === 0 ? -1 : 1 })
  bind(chest, 0, 13, (_, __, ___, i) => clamp((Math.floor(i / n) - 2) / 7))
  return { shoulder, pelvis: mix(hip, shoulder, 0.14) }
}

// Shoulder, elbow, wrist or hip, knee, ankle. Each joint is one continuous
// sweep, with a folded contour over the back of the joint.
function limb(m, a, b, c, dye, leg = false, h = 1, socket) {
  const profile = leg
    ? [0.081, 0.098, 0.094, 0.079, 0.062, 0.057, 0.061, 0.062, 0.053, 0.041, 0.035, 0.036, 0.016]
    : [0.038, 0.061, 0.056, 0.05, 0.039, 0.038, 0.044, 0.043, 0.036, 0.028, 0.024, 0.023, 0.009]
  const stations = [0, 0.14, 0.42, 0.71, 0.88, 1, 1.18, 1.39, 1.59, 1.81, 1.97, 2.03, 2.06]
  const path = stations.map((t, i) => [
    ...(t <= 1 ? mix(a, b, t) : mix(b, c, t - 1)),
    profile[i] * h,
    profile[i] * h * (leg ? 1.04 : 0.94),
  ])
  // The reaching arm turns away from the torso. Continue the rounded
  // cap into the shoulder girdle so its rim never shows from behind.
  if (socket) {
    const r = leg ? 0.084 : 0.059
    path[0] = [...a, r, r * 0.96]
    path.unshift([...mix(socket, a, 0.33), 0.012], [...mix(socket, a, 0.72), r * 0.83])
  }
  const n = m.world.cpu ? 11 : 17
  const mesh = sweep(m, path, tint(dye), n)
  return modelJoint(mesh, n, socket ? 7 : 5, leg)
}

function reach(m, sockets, a, b, c, d, dye, roll = 0, raise = false) {
  const limbMesh = limb(m, a, b, c, dye, false, 1, sockets.shoulder)
  // Keep both inset rings with the chest and share the pull uniformly
  // around each ring, from the deltoid down to the elbow.
  const sides = m.world.cpu ? 11 : 17
  bind(limbMesh, 13, raise ? 14 : 0, (_x, _y, _z, i) => clamp((Math.floor(i / sides) - 2) / 5))
  const first = m.shapes.length
  // The hand helper chooses a planted-palm frame by absolute height.
  // Construct this gesture above that threshold, then restore the wrist.
  hand(m, [b[0], b[1] + 1, b[2]], [c[0], c[1] + 1, c[2]], d, dye, false, 1.27, roll)
  for (const mesh of m.shapes.slice(first)) mesh.translate(0, -1, 0)
  assign(m, first, raise ? 14 : 0)
}

function leg(m, sockets, a, b, c, side, tone, angles) {
  limb(m, a, b, c, tone, true, 1, sockets.pelvis)
  const index = m.shapes.length
  foot(m, [0, 0, 0], false, side, tone)
  placeParts(m, index, c, angles, [0.91, 0.91, 0.91])
}

// Press against the actual triangles of the bank. Flatten only the soft
// underside; planted arms, feet and cheek keep their form above contact.
function rest(m, floor) {
  for (const g of m.shapes) {
    const p = g.attributes.position
    let changed = false
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      if (y > 0.21) continue
      const level = floor(p.getX(i), p.getZ(i)) + 0.0014
      if (y < level + 0.013) {
        p.setY(i, level + 0.013 * Math.exp((y - level - 0.013) / 0.013))
        changed = true
      }
    }
    if (changed) g.computeVertexNormals()
  }
}

function animated(m, base, floor, head, skin, k, angles, voice, at, rate, kind) {
  const w = m.world
  studyHead(
    m,
    head,
    k,
    angles,
    { skin, size: 0.117, length: kind === 0 ? 0.74 : 0.27 },
    {
      tension: [0.89, 0.62, 0.69, 0.34][kind],
      lean: [0.33, -0.36, 0.19, -0.23][kind],
      flush: [0.48, 0.31, 0.22, 0.16][kind],
    }
  )
  const face = m.faces[0]
  Object.assign(face, {
    voice: [voice, 7.8, 0.106, period, rate],
    breathAt: at + 0.29,
    breathPeriod: period,
  })
  assign(m, 0, 0)
  if (kind !== 3) rest(m, floor)
  const o = m.place(1, base.rotation.y, 0, base.position.y)
  o.material = w.flesh
  const press = kind === 0 || kind === 3
  attach(
    w,
    o,
    ({ b }, t) => {
      const s = t % period
      if (kind === 3) b[0].makeScale(1, 1 - 0.019 * (0.5 - 0.5 * Math.cos((Math.PI * 2 * s) / period)), 1)
      const breath = pulse(s, at - 0.78, at - 0.1, at + 0.03, at + 0.73)
      const pull = pulse(s, 2.45, 3.91, 4.25, 5.64)
      const down = 0.5 - 0.5 * Math.cos((Math.PI * 2 * t) / period)
      const glance = pulse(s, at - 0.53, at + 0.23, at + 0.46, at + 1.56)
      const blink = pulse(s, at - 0.25, at - 0.14, at - 0.094, at + 0.116)
      const clench = pulse(s, at + 0.03, at + 0.35, at + 0.54, at + 1.37)
      pivot(b[13], b[0], head, 0, 0, 0, 0, breath * (kind === 1 ? 0.002 : 0.006), 0)
      pivot(
        b[3],
        b[13],
        head,
        kind === 0 ? -0.21 * glance : kind === 3 ? 0.142 * glance : 0.024 * glance,
        (kind === 3 ? -0.089 : 0.099) * glance,
        0.05 * breath
      )
      expression(
        b,
        face,
        blink,
        (kind === 3 ? -0.27 : 0.27) * glance,
        (kind === 3 ? -0.61 : 0.58) * glance,
        0.25 * glance,
        0,
        0.48 * clench,
        0.12 + 0.17 * clench
      )
      // Both hands inherit one translation at the wrist. The keeper's
      // downward lean follows the hand, without moving the grounded hips.
      b[14].makeTranslation(0.023 * pull, 0.031 * pull - 0.017 * down, 0.019 * pull)
      if (press) b[13].elements[12] += 0.006 * pull
    },
    { additional: true, face }
  )
  return o
}

// Left captive with one arm pulled up out of the group.
function dragged(m) {
  const skin = 0xa16d48
  const sockets = body(
    m,
    [-1.18, -0.064, 1.21],
    [-0.901, 0.303, 1.29],
    [-0.939, 0.466, 1.32],
    1,
    skin,
    -Math.PI / 2,
    0.154,
    [0.1, 0.08, 1]
  )
  reach(
    m,
    sockets,
    [-0.839, 0.309, 1.205],
    [-0.782, 0.567, 1.325],
    [-0.552, 0.747, 1.348],
    1,
    skin,
    1.22,
    true
  )
  reach(
    m,
    sockets,
    [-0.955, 0.278, 1.417],
    [-1.161, 0.104, 1.527],
    [-1.422, 0.043, 1.631],
    -1,
    skin,
    1.78
  )
  leg(
    m,
    sockets,
    [-1.116, 0.036, 1.165],
    [-1.477, 0.118, 1.132],
    [-1.889, 0.047, 1.195],
    -1,
    skin,
    [-0.79, -1.67, 0.38]
  )
  leg(
    m,
    sockets,
    [-1.145, 0.023, 1.316],
    [-1.494, 0.064, 1.407],
    [-1.857, 0.001, 1.561],
    1,
    skin,
    [-0.89, -1.2, -0.21]
  )
  return [[-0.923, 0.465, 1.358], skin, 3, [-0.38, 0.77, 0.39], 'huff', 3.43, 1.16]
}

// One back bears on the slope below the lobe. The raised palm presses
// the front edge. Both extended legs reappear to the right of the ear.
function pinned(m) {
  const skin = 0xbd885f
  const sockets = body(
    m,
    [0.32, -0.106, 0.746],
    [-0.197, -0.047, 0.994],
    [-0.336, -0.044, 1.104],
    0.938,
    skin,
    0,
    -0.125
  )
  reach(m, sockets, [-0.174, -0.031, 1.119], [-0.096, 0.137, 1.32], [0.026, 0.377, 1.328], 1, skin, -1.22)
  reach(
    m,
    sockets,
    [-0.225, -0.06, 0.846],
    [-0.456, -0.01, 0.717],
    [-0.604, -0.032, 0.516],
    -1,
    skin,
    0.69
  )
  for (const d of [-1, 1]) {
    leg(
      m,
      sockets,
      [0.225, -0.098, 0.767 + 0.086 * d],
      [0.63, -0.074, 0.694 + 0.096 * d],
      [1.047, -0.135, 0.765 + 0.118 * d],
      d,
      skin,
      [-0.35, 1.59, d * 1.12]
    )
  }
  return [[-0.358, -0.024, 1.118], skin, 5, [-1.14, -0.71, 1.07], 'groan', 6.37, 0.78]
}

// Foreground figure with one knee drawn under the pelvis. Define the
// two shoulders independently of the hips, as the upper body rolls.
function fallen(m) {
  const skin = 0xc38c69
  const sockets = body(
    m,
    [-0.217, 0.058, 1.765],
    [0.273, -0.026, 1.677],
    [0.43, -0.061, 1.695],
    1.016,
    skin,
    Math.PI,
    0.102
  )
  leg(
    m,
    sockets,
    [-0.161, 0.046, 1.67],
    [-0.514, -0.093, 1.542],
    [-0.896, -0.098, 1.684],
    -1,
    skin,
    [0.064, -1.02, 0.86]
  )
  leg(
    m,
    sockets,
    [-0.15, 0.048, 1.842],
    [-0.329, 0.033, 2.196],
    [0.039, -0.047, 2.359],
    1,
    skin,
    [0.732, 1.33, 0.94]
  )
  reach(m, sockets, [0.252, -0.042, 1.8], [0.516, -0.152, 1.914], [0.789, -0.169, 1.967], 1, skin, 1.22)
  reach(
    m,
    sockets,
    [0.245, -0.064, 1.545],
    [0.005, -0.101, 1.465],
    [-0.262, -0.126, 1.473],
    -1,
    skin,
    -0.87
  )
  return [[0.428, -0.098, 1.673], skin, 1, [0.53, 1.281, -1.41], 'sigh', 9.41, 0.893]
}

// The dark figure sits deep in the concha. The diagonally held staff,
// hanging hood and the grasp at the prisoner's wrist are on tiles 77/93.
function keeper(m, ear) {
  const skin = 0x675344,
    cloth = 0x272828
  const hem = sweep(
    m,
    [
      [0.52, 1.093, 1.02, 0.039, 0.038],
      [0.39, 1.166, 1.069, 0.149, 0.093],
      [0.269, 1.227, 1.052, 0.2, 0.131],
      [0.226, 1.37, 1.077, 0.193, 0.152],
      [0.156, 1.497, 1.104, 0.159, 0.13],
      [0.024, 1.569, 1.169, 0.183, 0.155],
      [-0.116, 1.62, 1.182, 0.149, 0.147],
      [-0.218, 1.581, 1.212, 0.079, 0.092],
      [-0.268, 1.535, 1.241, 0.028, 0.041],
    ],
    tint(cloth),
    m.world.cpu ? 18 : 32,
    [0, 0, 1]
  )
  bind(hem, 0, 13, (_, y) => clamp((y - 1.2) * 3))
  for (let j = 0; j < 7; j++) {
    const z = 1.044 + j * 0.022
    m.curl(
      [
        [0.49, 1.127, z],
        [0.355, 1.181, z + 0.057],
        [0.207, 1.3, z + 0.073],
        [0.128, 1.411, z + 0.031],
      ],
      [0.006, 0.016, 0.012, 0.001],
      j % 2 ? 0x181a1a : 0x33302b,
      12,
      7
    )
  }
  // Fit the hanging pleats to the inside of the bowl, even at the
  // coarser sampling. The hem rests on the lip, not inside the cartilage.
  for (const g of m.shapes) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      p.setZ(i, Math.max(z, ear(x, y, z - 0.003) + 0.002))
    }
    g.computeVertexNormals()
  }
  // The peasant's wrist, not an outstretched finger, bears the grip.
  const grip = [-0.544, 0.754, 1.346]
  const sleeve = limb(
    m,
    [-0.113, 1.601, 1.293],
    [-0.323, 1.211, 1.419],
    [-0.513, 0.837, 1.383],
    cloth,
    false,
    1.62
  )
  bind(sleeve, 13, 14, (_, y) => clamp((1.6 - y) * 1.5))
  const first = m.shapes.length
  m.oval([-0.541, 0.815, 1.352], [0.048, 0.076, 0.036], skin, [-0.19, 0, -0.31], 14)
  for (let i = 0; i < 4; i++) {
    const [x, y, z] = grip
    m.curl(
      [
        [x + 0.028 + i * 0.009, y + 0.043 + i * 0.012, z + 0.042],
        [x - 0.018 + i * 0.009, y + 0.021 + i * 0.012, z + 0.043],
        [x - 0.042 + i * 0.009, y + 0.018 + i * 0.012, z + 0.019],
        [x - 0.034 + i * 0.009, y + 0.011 + i * 0.012, z - 0.022],
      ],
      [0.009, 0.01, 0.008, 0.004],
      skin,
      11,
      7
    )
  }
  m.curl(
    [
      [-0.515, 0.828, 1.345],
      [-0.506, 0.802, 1.314],
      [-0.528, 0.744, 1.312],
    ],
    [0.014, 0.012, 0.005],
    skin
  )
  assign(m, first, 14)
  const rod = [
    [-0.773, 1.054, 1.54],
    [0.792, 2.08, 1.621],
  ]
  m.rod(...rod, 0.015, 0.012, 0x151716, 10)
  m.oval(rod[1], [0.069, 0.079, 0.04], 0x141514, [], 14)
  const wrist = mix(...rod, 0.208)
  limb(m, [-0.041, 1.618, 1.117], [-0.475, 1.497, 1.211], wrist, cloth, false, 1.18)
  m.oval(wrist, [0.049, 0.04, 0.041], skin, [], 12)
  for (let j = 0; j < 4; j++) {
    const [x, y, z] = mix(...rod, 0.191 + j * 0.011)
    m.curl(
      [
        [x - 0.013, y + 0.019, z - 0.031],
        [x - 0.023, y + 0.035, z],
        [x - 0.015, y + 0.021, z + 0.032],
        [x + 0.004, y - 0.008, z + 0.047],
        [x + 0.021, y - 0.029, z + 0.021],
      ],
      [0.008, 0.009, 0.01, 0.009, 0.005],
      0x735e45,
      12,
      7
    )
  }
  // Cloth comes over the brow. Its tail runs back down the shoulders.
  const hood = m.shapes.length
  m.oval([-0.27, 1.576, 1.223], [0.126, 0.141, 0.132], cloth, [-0.14, 0, 0.12], 24)
  m.curl(
    [
      [-0.381, 1.616, 1.307],
      [-0.29, 1.694, 1.287],
      [-0.097, 1.774, 1.206],
      [0.16, 1.626, 1.123],
    ],
    [0.067, 0.08, 0.026, 0.008],
    cloth,
    21,
    10
  )
  assign(m, hood, 3)
  return [[-0.295, 1.522, 1.252], skin, 4, [0.72, -0.98, 0.02], 'grunt', 2.94, 0.71]
}

export function crushed(w, group, floor, shell) {
  const ear = surfaceSampler(shell, 0.88, 1.97)
  const bed = (x, z) => floor(x, z) - group.position.y
  for (const [i, build] of [dragged, pinned, fallen, keeper].entries()) {
    const name = ['Схваченный за запястье', 'Под мочкой', 'Упавший на колено', 'Ловец из ушной раковины'][
      i
    ]
    const m = new Model(w, 1474, 369, name)
    animated(m, group, bed, ...build(m, ear), i)
  }
}
