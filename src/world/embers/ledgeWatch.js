import { nativeHead } from '../nativeHead.js'
import { supporting } from '../cast.js'
// Lower crossing, original crop (32200, 2490, 870, 640) at 1.7x.
// Work in that enlargement with the tread at (190, 512), y up.
// Two curved tips, a narrow hanging profile and two dark strokes show
// against the gap. The grips and the splayed crouch in shadow are inferred.
import { MathUtils } from 'three'
import { color, fb } from '../../paint.js'
import { Model } from '../art.js'
import { modelJoint, modelTrunk } from '../figurePlanes.js'
import { assign, attach, bind, chain, pivot, pulse } from '../rig.js'
import { blend, join, placeParts, rings, sweep } from '../sculpt.js'
import { abutment } from '../skyline.js'

const { smoothstep } = MathUtils
const ink = color(0x100f10)
const ash = color(0x39353a)
const reflected = color(0x814929)
const hip = [25, 86, 0]
const neck = [136, 149, -4]

function shadow(x, y, z) {
  const grain = fb(0.16 * x + 0.24 * z, 0.3 * y - 0.1 * x)
  const stroke = Math.sin(0.49 * x - 0.81 * y + 0.57 * z + 2.1 * grain)
  return ink
    .clone()
    .lerp(ash, 0.29 + 0.24 * grain + 0.094 * stroke)
    .lerp(reflected, smoothstep(x, 48, 180) * (0.08 + 0.068 * grain))
}

function ridge(x, y, z) {
  return shadow(x, y, z).lerp(reflected, 0.13 + 0.11 * Math.sin(1.39 * y + 0.31 * z + 0.9 * x))
}

function back(m, sides) {
  const g = sweep(
    m,
    [
      [-2, 69, 0, 0],
      [0, 71, 0, 14, 17],
      [7, 75, 0, 24, 26],
      [17, 82, 0, 30, 32],
      [...hip, 31, 33],
      [39, 91, 0, 29, 31],
      [53, 96, -1, 28, 28],
      [65, 100, -2, 30, 29],
      [78, 106, -2, 31, 32],
      [91, 113, -2, 32, 37],
      [101, 119, -3, 32, 39],
      [110, 125, -3, 30, 37],
      [118, 133, -3, 26, 30],
      [124, 141, -4, 22, 23],
      [...neck, 19, 18],
      [146, 152, -5, 15, 13],
    ],
    shadow,
    sides
  )
  modelTrunk(g, sides, { hip: 4, chest: 10, front: Math.PI / 2, strength: 0.95 })
  chain(g, sides, [0, 1, 2], [4 / 15, 11 / 15, 1])
}

function profile(m, sides) {
  const start = m.shapes.length
  const face = sweep(
    m,
    [
      [128, 153, -4, 12, 14],
      [137, 156, -5, 20, 19],
      [147, 157, -6, 21, 20],
      [155, 157, -7, 20, 18],
      [163, 155, -8, 17, 15],
      [169, 151, -9, 13, 12],
      [173, 145, -10, 10, 10],
      [175, 138, -10, 9, 9],
      [175, 133, -10, 7, 7],
      [174, 130, -10, 0],
    ],
    shadow,
    sides
  )
  nativeHead(face, supporting(), [151, 154, -7], 1)
  join(face, neck, [22, 22, 20], 0.62)
  for (const d of [-1, 1]) {
    const z = -7.2 + d * 15.4
    m.oval([161, 155, z], [4.8, 2.9, 2.4], ink, [0, d * 0.29, -0.4], 14)
    m.oval([162, 155, z + d * 2], [2.2, 1.55, 1.1], 0x815435, [0, d * 0.29, -0.4], 12)
    m.oval([163, 155, z + d * 2.7], [1, 1.4, 0.8], ink, undefined, 10)
    m.curl(
      [
        [152, 159, z + d * 3],
        [158, 160, z + d * 2],
        [165, 157, z - d],
      ],
      [0.5, 2.5, 0.3],
      ridge,
      10
    )
    m.oval([179, 138, -10 + d * 7], [2.9, 1.6, 1.3], ink, [0, d * 0.6, -0.95], 12)
  }
  m.curl(
    [
      [160, 144, -8],
      [167, 136, -9],
      [173, 130, -10],
      [175, 131, -10],
    ],
    [7, 5, 2.3, 0.2],
    shadow
  )
  m.curl(
    [
      [166, 167, 0],
      [171, 182, 2],
      [167, 202, 4],
      [158, 216, 5],
      [146, 222, 6],
      [147, 230, 6],
    ],
    [8.2, 7.1, 6.4, 5.8, 5, 0.4],
    ridge,
    30,
    14
  )
  m.curl(
    [
      [151, 166, -18],
      [147, 186, -22],
      [140, 204, -24],
      [129, 214, -26],
      [111, 215, -26],
    ],
    [6.2, 5.3, 4.4, 3.5, 0.25],
    ridge,
    26,
    12
  )
  assign(m, start, 2)
}

function leg(m, d, sides) {
  const seat = [24, 85, 19 * d]
  const knee = d > 0 ? [99, 73, 42] : [36, 56, -91]
  const ankle = d > 0 ? [84, 15, 21] : [-22, 16, -65]
  const limb = sweep(
    m,
    [
      [...seat, 15],
      [...blend(seat, knee, 0.19), 22, 19],
      [...blend(seat, knee, 0.44), 19, 17],
      [...blend(seat, knee, 0.67), 15, 14],
      [...blend(seat, knee, 0.8), 13, 12],
      [...blend(seat, knee, 0.92), 12.6, 11.4],
      [...knee, 12, 11],
      [...blend(knee, ankle, 0.11), 11.8, 10.8],
      [...blend(knee, ankle, 0.21), 11, 10],
      [...blend(knee, ankle, 0.38), 13, 11],
      [...blend(knee, ankle, 0.54), 11, 9],
      [...blend(knee, ankle, 0.76), 8, 7],
      [...ankle, 7],
      [ankle[0], 9, ankle[2], 4],
    ],
    shadow,
    sides
  )
  modelJoint(limb, sides, 6, true)
  join(limb, seat, [30, 24, 24])
  bind(limb, 0)
  const foot = m.shapes.length
  const sole = [
    [0, 10, 0, 0],
    [0, 10, 16, 8],
    [0, 11, 21, 10],
    [2, 12, 23, 11],
    [6, 11, 23, 12],
    [11, 6, 17, 11],
    [15, 2, 12, 9],
    [20, 0, 7, 7],
    [23, 0, 0, 0],
  ]
  rings(
    m,
    sole.length,
    sides,
    (i, a) => {
      const [h, shift, length, width] = sole[i]
      return [shift + length * Math.sin(a), h, width * Math.cos(a)]
    },
    shadow
  )
  for (const s of [-1, 0, 1]) {
    const toe = 6.8 * s
    m.curl(
      [
        [24, 5, toe],
        [34, 4, toe + s],
        [42 - 4 * Math.abs(s), 1.5, toe + 3 * s],
      ],
      [3.8, 3.1, 0.2],
      ridge,
      12
    )
  }
  placeParts(m, foot, [ankle[0], 0, ankle[2]], [0, d > 0 ? -0.21 : 0.65, 0])
  assign(m, foot, 0)
}

// Each grip uses its own axial frame. Fingers, thumb and the stroke
// beneath them turn together when the elbow gives.
function grip(m, point, angle, d, joint) {
  const start = m.shapes.length
  m.oval([-4, 4, d * 2.8], [11, 5, 6.4], shadow, [0, 0, 0.27])
  for (let i = 0; i < 4; i++) {
    const x = i * 3.5 - 6
    m.curl(
      [
        [x, 6, d * 3],
        [x + 1, 5, 0],
        [x + 1.4, 1, -d * 5],
        [x + 1.7, -3, -d * 4],
        [x + 2.2, -5, -d],
      ],
      [2, 2.1, 1.8, 1.6, 0.7],
      ridge,
      15
    )
  }
  m.curl(
    [
      [-10, 4, d * 4],
      [-5, 1, d * 6],
      [0, -3, d * 5],
      [3, -4, d * 2],
    ],
    [3, 2.6, 2.2, 0.8],
    shadow,
    13
  )
  const path =
    d > 0
      ? [
          [-10, 0, 0],
          [12, 0, 0],
          [38, -4, 1],
          [79, -14, 2],
          [129, -26, 3],
          [175, -35, 6],
          [228, -54, 5],
          [273, -73, 7],
          [312, -86, 8],
        ]
      : [
          [-10, 0, 0],
          [15, 0, 0],
          [52, -1, -5],
          [86, 0, -8],
          [101, 2, -9],
          [110, 1, -10],
        ]
  m.curl(
    path,
    d > 0 ? [3.7, 3.8, 5.1, 5.8, 4.2, 4.8, 3.6, 2.8, 0.3] : [3, 3.4, 2.6, 3.3, 4.9, 0.4],
    (x, y, z) => shadow(x, y, z).multiplyScalar(0.83 + 0.26 * fb(0.07 * x, 0.5 * y + 0.31 * z)),
    d > 0 ? 59 : 29,
    10
  )
  placeParts(m, start, point, [0, 0, angle])
  assign(m, start, joint)
}

const arms = [
  { d: -1, shoulder: [110, 117, -32], elbow: [164, 101, -54], hand: [231, 91, -67], angle: -0.057 },
  { d: 1, shoulder: [103, 117, 31], elbow: [148, 61, 64], hand: [213, 22, 55], angle: -0.81 },
]

function arm(m, { d, shoulder, elbow, hand, angle }, sides) {
  const joint = d > 0 ? 5 : 3
  const wrist = [
    hand[0] - 12 * Math.cos(angle) - 3 * Math.sin(angle),
    hand[1] - 12 * Math.sin(angle) + 3 * Math.cos(angle),
    hand[2] + d * 2,
  ]
  const g = sweep(
    m,
    [
      [...blend(shoulder, elbow, -0.15), 6],
      [...shoulder, 15, 13],
      [...blend(shoulder, elbow, 0.18), 16, 14],
      [...blend(shoulder, elbow, 0.36), 13, 11],
      [...blend(shoulder, elbow, 0.66), 11, 10],
      [...blend(shoulder, elbow, 0.86), 9, 8],
      [...elbow, 8],
      [...blend(elbow, wrist, 0.22), 8.7, 8],
      [...blend(elbow, wrist, 0.43), 7, 6.8],
      [...blend(elbow, wrist, 0.7), 5.6, 5.2],
      [...wrist, 4.5],
      [...blend(wrist, hand, 0.5), 4],
    ],
    shadow,
    sides
  )
  modelJoint(g, sides, 6)
  join(g, shoulder, [21, 22, 19])
  chain(g, sides, [1, joint, joint + 1], [0, 3 / 11, 9 / 11])
  grip(m, hand, angle, d, joint + 1)
}

function react({ b }, seconds) {
  const t = seconds % 18
  const lift = pulse(t, 7, 7.43, 7.92, 9.57)
  const follow = pulse(t, 7.19, 7.86, 8.68, 10.91)
  const dip = pulse(t, 12.63, 13.94, 14.48, 16.93)
  const breath = Math.sin((t * Math.PI) / 3) * pulse(t, 0, 1.4, 16.8, 18)
  pivot(b[1], b[0], hip, 0, 0.025 * follow, 0.041 * lift + 0.013 * breath)
  pivot(b[2], b[1], neck, -0.053 * lift, 0.164 * follow - 0.09 * dip, 0.098 * lift - 0.142 * dip)
  for (const { d, shoulder, elbow } of arms) {
    const joint = d > 0 ? 5 : 3
    pivot(b[joint], b[1], shoulder, 0, 0, d > 0 ? -0.022 * lift : 0.055 * follow)
    pivot(
      b[joint + 1],
      b[joint],
      elbow,
      0,
      0.031 * follow,
      d > 0 ? 0.034 * follow : 0.061 * lift - 0.028 * dip
    )
  }
}

export function ledgeWatch(w, span) {
  const m = new Model(w, span.left, span.v, 'Силуэт у левого пролома')
  const sides = w.cpu ? 12 : 24
  back(m, sides * 2)
  profile(m, sides)
  for (const a of arms) {
    leg(m, a.d, sides)
    arm(m, a, sides)
  }
  const o = m.place(0.00163, 0, 0, abutment(span, -1) + 0.4)
  o.position.x += 0.9
  o.position.z += 0.95
  o.material = w.flesh
  return attach(w, o, react, { key: 'ledge-watch' })
}
