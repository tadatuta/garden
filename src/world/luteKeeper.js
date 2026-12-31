import { supporting } from './cast.js'
import { deferSpan, tubeDigit, movingArm } from './nativeSpan.js'
import { nativePad } from './nativeHand.js'
import * as T from 'three'
import { color } from '../paint.js'
import { Model } from './art.js'
import { mount, resonator } from './chorus.js'
import { terrainY } from './grove.js'
import { pulse } from './rig.js'
import { blend, join, rings, sweep } from './sculpt.js'

const soot = color(0x211b15)
const umber = color(0x725138)
const olive = color(0x51472d)
const gum = color(0x524238)
const lip = color(0xb2a17e)
const throat = color(0x100a08)
const smooth = T.MathUtils.smoothstep
const period = 14.3
const breathAt = 9.36

function hide(x, y, z) {
  const grain = Math.sin(78 * x + 112 * z + 8 * Math.sin(3 * y - x)) * Math.sin(21 * y - 16 * z)
  const wash = 0.23 + 0.16 * Math.sin(5 * x + 3 * y + 4 * z) ** 2 + 0.08 * grain
  return soot
    .clone()
    .lerp(umber, wash)
    .lerp(olive, 0.16 * Math.sin(17 * x - 7 * y + z) ** 2)
}

function part(w, name) {
  return new Model(w, 1397, 768, name)
}

function flesh(m, points, sides, axis) {
  const path = points.flatMap((p, i) => (i ? [blend(points[i - 1], p, 0.5), p] : [p]))
  return sweep(m, path, hide, sides, axis)
}

function face(w, figure) {
  const m = part(w, 'Широкая пасть у лютни')
  // The last rings pass over the rolled-out lips and descend inside the mouth.
  const profile = [
    [0.003, 0.004, 0.028, -0.245],
    [0.143, 0.165, 0.033, -0.207],
    [0.232, 0.241, 0.03, -0.123],
    [0.254, 0.257, 0.019, -0.027],
    [0.246, 0.231, 0.003, 0.091],
    [0.239, 0.182, -0.026, 0.162],
    [0.228, 0.123, -0.056, 0.204],
    [0.211, 0.074, -0.08, 0.232],
    [0.192, 0.049, -0.082, 0.261],
    [0.175, 0.035, -0.081, 0.255],
    [0.158, 0.031, -0.081, 0.222],
    [0.124, 0.029, -0.076, 0.155],
    [0.062, 0.018, -0.067, 0.122],
    [0.001, 0.001, -0.067, 0.111],
  ]
  const sides = w.cpu ? 38 : 62
  rings(
    m,
    profile.length,
    sides,
    (j, a) => {
      const [rx, ry, y, z] = profile[j]
      const c = Math.cos(a)
      const s = Math.sin(a)
      const grain = 1 + 0.023 * Math.sin(9 * a + j * 0.4) + 0.015 * Math.cos(15 * a - j * 0.5)
      const ridge = smooth(j, 2, 7)
      return [
        -rx * s * (1 + 0.12 * c) * grain,
        y + ry * c * grain - ridge * (0.049 * s * s + 0.014 * s),
        z - ridge * (0.072 * s * s - 0.016 * c) + 0.007 * Math.sin(a * 3),
      ]
    },
    (x, y, z, i) => {
      const j = Math.floor(i / sides)
      const pigment = hide(x, y, z)
      if (j < 7) return pigment
      if (j > 9) return gum.clone().lerp(throat, smooth(j, 9, 12))
      const brokenEdge = 0.52 + 0.19 * Math.sin(20 * x + 18 * y) + 0.085 * Math.cos(107 * x)
      return pigment.lerp(j === 8 ? lip : gum, brokenEdge)
    }
  )

  for (const side of [-1, 1]) {
    // The left eye catches the light. The other is recessed under the hood.
    const bright = side < 0
    const x = side * 0.12
    const y = bright ? 0.108 : 0.095
    const z = bright ? 0.184 : 0.173
    m.oval([x, y, z], [0.071, 0.054, 0.027], 0x171410, [0, side * 0.43, side * 0.17], 24)
    m.oval([x - 0.005, y - 0.008, z + 0.016], [0.034, 0.026, 0.017], bright ? 0xaf8951 : 0x5c4a31, [], 20)
    m.oval([x + 0.001, y - 0.005, z + 0.03], [0.017, 0.019, 0.008], 0x130e0b, [], 16)
    if (bright) m.oval([x - 0.008, y + 0.001, z + 0.036], [0.007, 0.006, 0.003], 0xddc89d, [], 12)
    m.curl(
      [
        [side * 0.057, y + 0.033, z + 0.035],
        [side * 0.105, y + 0.057, z + 0.028],
        [side * 0.153, y + 0.049, z + 0.017],
        [side * 0.191, y + 0.014, z - 0.005],
        [side * 0.207, y - 0.018, z - 0.033],
      ],
      [0.012, 0.023, 0.023, 0.018, 0.003],
      (x, y, z) => hide(x, y, z).lerp(umber, bright ? 0.31 : 0.19),
      17
    )
    m.curl(
      [
        [side * 0.063, y - 0.021, z + 0.028],
        [side * 0.114, y - 0.039, z + 0.032],
        [side * 0.161, y - 0.03, z + 0.02],
        [side * 0.196, y - 0.027, z + 0.003],
      ],
      [0.003, 0.012, 0.009, 0.002],
      (x, y, z) => hide(x, y, z).lerp(umber, 0.24),
      13
    )
    m.oval(
      [side * 0.052, 0.014, 0.237],
      [0.027, 0.012, 0.013],
      0x1a130e,
      [0, side * 0.21, side * 0.16],
      15
    )
    // Small ears stay nearly buried in the fur along the cheek.
    flesh(
      m,
      [
        [side * 0.212, 0.041, -0.08, 0.057, 0.054],
        [side * 0.263, 0.075, -0.077, 0.049, 0.032],
        [side * 0.291, 0.062, -0.087, 0.027, 0.018],
        [side * 0.282, 0.033, -0.092, 0.002, 0.002],
      ],
      12
    )
  }
  m.curl(
    [
      [-0.119, -0.032, 0.234],
      [-0.064, -0.015, 0.255],
      [0.002, -0.006, 0.261],
      [0.073, -0.025, 0.251],
      [0.115, -0.041, 0.229],
    ],
    [0.002, 0.009, 0.012, 0.008, 0.002],
    (x, y, z) => hide(x, y, z).lerp(lip, 0.34),
    18
  )
  // The chin skin follows the lower lip, leaving the temples steady.
  const mesh = mount(m, figure, [-2.56, 1.5, 0.87])
  mesh.rotation.order = 'YXZ'
  const pos = mesh.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
  const moving = []
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const weight = (1 - smooth(y, -0.163, -0.09)) * smooth(z, 0.03, 0.236)
    if (weight > 0.001) moving.push([i, y, weight])
  }
  resonator(w, 'keeperBreath', mesh, [-0.02, -0.101, 0.252])
  return (t, air) => {
    mesh.rotation.set(0.16 + 0.045 * air, 0.26 + 0.058 * Math.sin(t * 0.61), -0.087)
    for (const [i, y, weight] of moving)
      pos.setY(i, y - weight * (0.033 * air + 0.004 * Math.sin(t * 2.1)))
    pos.needsUpdate = true
  }
}

function skeleton(w, figure) {
  const m = part(w, 'Сутулая спина и опорные лапы')
  const sides = w.cpu ? 14 : 23
  flesh(
    m,
    [
      [-2.93, 0.57, 0.53, 0.005, 0.005],
      [-2.91, 0.66, 0.54, 0.148, 0.151],
      [-2.87, 0.79, 0.56, 0.174, 0.171],
      [-2.83, 0.92, 0.58, 0.133, 0.151],
      [-2.77, 1.057, 0.64, 0.18, 0.179],
      [-2.71, 1.19, 0.71, 0.24, 0.216],
      [-2.66, 1.28, 0.765, 0.229, 0.197],
      [-2.6, 1.37, 0.8, 0.145, 0.15],
      [-2.56, 1.48, 0.83, 0.097, 0.107],
    ],
    sides
  )
  deferSpan(m.shapes.at(-1), supporting(), 4, sides)
  for (const side of [-1, 1]) {
    const x = side < 0 ? -3.12 : -2.49
    const z = side < 0 ? 0.43 : 0.77
    const leg = flesh(
      m,
      [
        [-2.9, 0.72, 0.55 + side * 0.11, 0.099, 0.103],
        [-2.89 + side * 0.1, 0.6, 0.56 + side * 0.15, 0.105, 0.095],
        [x - 0.035, 0.402, z + 0.022, 0.058, 0.055],
        [x - 0.091, 0.266, z - 0.071, 0.04, 0.037],
        [x - 0.045, 0.133, z - 0.044, 0.032, 0.031],
        [x, 0.061, z, 0.043, 0.047],
        [x + 0.042, 0.041, z + 0.02, 0.028, 0.045],
      ],
      sides
    )
    deferSpan(leg, supporting(), 2, sides)
    join(leg, [-2.9, 0.7, 0.55], [0.17, 0.16, 0.18])
    for (let j = -1; j <= 1; j++) {
      const d = j * 0.037
      const length = j === 0 ? 0.141 : 0.11
      m.curl(
        [
          [x + 0.019, 0.045, z + d * 0.6],
          [x + 0.075, 0.034, z + d],
          [x + length, 0.02, z + 1.52 * d],
          [x + length + 0.029, 0.009, z + 1.66 * d],
        ],
        [0.024, 0.022, 0.014, 0.001],
        hide,
        12
      )
    }
  }
  const support = flesh(
    m,
    [
      [-2.858, 1.21, 0.73, 0.114, 0.111],
      [-2.977, 1.097, 0.82, 0.11, 0.098],
      [-3.056, 0.874, 0.94, 0.064, 0.059],
      [-3.033, 0.661, 1.04, 0.054, 0.051],
      [-2.976, 0.493, 1.095, 0.066, 0.053],
      [-2.91, 0.312, 1.145, 0.045, 0.034],
      [-2.863, 0.153, 1.228, 0.036, 0.032],
      [-2.835, 0.087, 1.267, 0.058, 0.043],
      [-2.817, 0.052, 1.295, 0.055, 0.031],
    ],
    sides
  )
  deferSpan(support, supporting(), 0, sides)
  join(support, [-2.78, 1.19, 0.72], [0.235, 0.17, 0.22])
  for (let j = 0; j < 4; j++) {
    const d = (j - 1.5) * 0.031
    const length = 0.18 - 0.029 * Math.abs(j - 1)
    m.curl(
      [
        [-2.825 + d, 0.058, 1.291],
        [-2.81 + 1.4 * d, 0.043, 1.344],
        [-2.797 + 2.1 * d, 0.027, 1.289 + length],
        [-2.78 + 2.23 * d, 0.008, 1.31 + length],
      ],
      [0.022, 0.02, 0.014, 0.001],
      hide,
      12
    )
    tubeDigit(m.shapes.at(-1), supporting(), j + 1)
  }
  m.curl(
    [
      [-2.784, 0.09, 1.26],
      [-2.736, 0.055, 1.268],
      [-2.701, 0.021, 1.303],
      [-2.687, 0.008, 1.329],
    ],
    [0.024, 0.022, 0.015, 0.001],
    hide,
    12
  )
  tubeDigit(m.shapes.at(-1), supporting(), 0)
  const lower = mount(m, figure, [0, 0, 0])
  if (!w.ground) return
  lower.updateWorldMatrix(true, false)
  const pos = lower.geometry.attributes.position
  const point = new T.Vector3()
  // Each claw follows the triangle directly beneath it. Blend the bank
  // offset out by the knees and elbow to keep the raised arm undisturbed.
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i)
    if (y > 0.68) continue
    point.fromBufferAttribute(pos, i).applyMatrix4(lower.matrixWorld)
    const bank = terrainY(w.ground, point.x, point.z) - lower.matrixWorld.elements[13]
    pos.setY(i, y + (bank - 0.005) * (1 - smooth(y, 0.12, 0.68)))
  }
  lower.geometry.computeVertexNormals()
}

function hold(w, figure, wrist) {
  const hand = part(w, 'Пальцы на поднятом запястье')
  hand.oval([-0.109, -0.042, 0.026], [0.043, 0.091, 0.052], hide, [0.07, -0.26, -0.05], 23)
  nativePad(hand.shapes.at(-1), supporting())
  for (let j = 0; j < 4; j++) {
    const y = -0.108 + j * 0.038
    const end = 0.039 - 0.012 * Math.abs(j - 1)
    hand.curl(
      [
        [-0.111, y, 0.039],
        [-0.083, y - 0.006, 0.077],
        [-0.033, y - 0.009, 0.085],
        [0.01, y - 0.004, 0.078],
        [end, y + 0.005, 0.06],
      ],
      [0.02, 0.019, 0.016, 0.012, 0.005],
      hide,
      19
    )
    tubeDigit(hand.shapes.at(-1), supporting(), j + 1)
    hand.curl(
      [
        [end - 0.011, y + 0.004, 0.071],
        [end + 0.002, y + 0.006, 0.063],
        [end + 0.011, y + 0.008, 0.053],
      ],
      [0.009, 0.007, 0.001],
      0x665440,
      8,
      5
    )
  }
  hand.curl(
    [
      [-0.116, 0.011, 0.011],
      [-0.105, 0.03, -0.033],
      [-0.075, 0.037, -0.065],
      [-0.032, 0.022, -0.068],
      [-0.015, 0.012, -0.061],
    ],
    [0.029, 0.023, 0.019, 0.013, 0.003],
    hide,
    18
  )
  tubeDigit(hand.shapes.at(-1), supporting(), 0)
  const paw = mount(hand, figure, [0, 0, 0])

  const arm = part(w, 'Рука вдоль края лютни')
  const sides = w.cpu ? 15 : 24
  const end = new T.Vector3(-0.118, -0.059, 0.027)
  const wristLocal = new T.Matrix4()
  const wristRest = new T.Vector3()
  function copyWrist() {
    wrist.updateWorldMatrix(true, false)
    figure.updateWorldMatrix(true, false)
    wristLocal.copy(figure.matrixWorld).invert().multiply(wrist.matrixWorld)
    wristLocal.decompose(paw.position, paw.quaternion, paw.scale)
  }
  copyWrist()
  wristRest.copy(end).applyMatrix4(wristLocal)
  const stations = [
    [-2.601, 1.224, 0.847, 0.097, 0.102],
    [-2.474, 1.235, 0.926, 0.111, 0.096],
    [-2.328, 1.287, 1.019, 0.093, 0.069],
    [-2.204, 1.382, 1.137, 0.063, 0.056],
    [-2.122, 1.498, 1.24, 0.055, 0.052],
    [-2.025, 1.598, 1.356, 0.073, 0.052],
    [-1.91, 1.718, 1.482, 0.068, 0.046],
    [-1.789, 1.821, 1.561, 0.052, 0.036],
    [...wristRest, 0.039, 0.038],
  ]
  const upper = flesh(arm, stations, sides)
  join(upper, [-2.67, 1.24, 0.79], [0.24, 0.195, 0.211])
  const weights = movingArm(upper, supporting(), sides, (i) => smooth(i, 2, (stations.length - 1) * 2))
  const armMesh = mount(arm, figure, [0, 0, 0])
  const pos = armMesh.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
  const rest = pos.array.slice()
  const shift = new T.Vector3()
  return () => {
    copyWrist()
    shift.copy(end).applyMatrix4(wristLocal).sub(wristRest)
    for (let i = 0; i < pos.count; i++) {
      const f = weights[i]
      pos.setXYZ(
        i,
        rest[3 * i] + f * shift.x,
        rest[3 * i + 1] + f * shift.y,
        rest[3 * i + 2] + f * shift.z
      )
    }
    pos.needsUpdate = true
  }
}

export function luteKeeper(w, frame, wrist) {
  const figure = new T.Group()
  figure.name = 'Демон слева от лютни'
  frame.add(figure)
  skeleton(w, figure)
  const breathe = face(w, figure)
  const grip = hold(w, figure, wrist)
  function pose(t) {
    const cycle = T.MathUtils.euclideanModulo(t, period)
    const air = pulse(cycle, breathAt - 0.39, breathAt + 0.19, breathAt + 0.48, breathAt + 1.16)
    breathe(t, air)
    grip()
  }
  pose(0)
  w.animate.push(pose)
  return figure
}
