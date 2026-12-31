import { supporting } from '../cast.js'
import { deferSpan } from '../nativeSpan.js'
import { MathUtils } from 'three'
import { color, fb } from '../../paint.js'
import { digit } from '../extremities.js'
import { sitter } from '../sitter.js'
import { bind } from '../rig.js'
import { join, sweep } from '../sculpt.js'

const warm = color(0xb97858)
const cool = color(0x775947)
const chalk = color(0xffe7c7)
const bell = (t) => Math.exp(-t * t)

// The bird takes a prone figure. Each hand turns up on its own side
// of the face. The thumbs fold in toward the cheeks, away from the nails.
function shelter(m, side) {
  const arm = m.shapes.length
  const pale = color(side > 0 ? 0xe5c9a4 : 0xc69e80)
  const tone = (x, y, z) => {
    const tip = Math.abs(z - 0.145)
    const u = x + 0.71 * y
    const elbow = bell((u + 1.039) / 0.103)
    const tendon = bell((y + 0.386 - 0.28 * (x + 0.61)) / 0.027)
    const ridge = bell((tip - 0.482) / 0.09) * bell((x + 0.79) / 0.219)
    return pale
      .clone()
      .lerp(warm, 0.28 * elbow + 0.146 * tendon)
      .lerp(chalk, 0.32 * ridge)
      .lerp(cool, 0.196 * bell((tip - 0.374) / 0.059))
      .multiplyScalar(0.974 + 0.051 * fb(9 * u, 43 * y - 13 * z))
  }
  // Let the deltoid start inside the rib cage. The elbow bends below
  // the cheek instead of describing a single arc from shoulder to wrist.
  const stations = [
    [-1.048, 0.002, 0.214, 0.056, 0.051],
    [-0.994, 0.007, 0.247, 0.123, 0.091],
    [-0.944, -0.008, 0.275, 0.142, 0.116],
    [-0.903, -0.055, 0.302, 0.137, 0.119],
    [-0.859, -0.116, 0.325, 0.109, 0.105],
    [-0.813, -0.189, 0.336, 0.105, 0.094],
    [-0.78, -0.247, 0.335, 0.091, 0.086],
    [-0.746, -0.302, 0.327, 0.079, 0.076],
    [-0.715, -0.338, 0.315, 0.083, 0.076],
    [-0.665, -0.35, 0.305, 0.081, 0.076],
    [-0.608, -0.349, 0.286, 0.086, 0.072],
    [-0.557, -0.341, 0.269, 0.076, 0.064],
    [-0.471, -0.319, 0.242, 0.062, 0.055],
    [-0.397, -0.297, 0.222, 0.049, 0.049],
    [-0.365, -0.284, 0.213, 0.051, 0.044],
    [-0.339, -0.277, 0.211, 0.043, 0.042],
    [-0.308, -0.264, 0.209, 0.045, 0.059],
    [-0.264, -0.25, 0.209, 0.044, 0.069],
    [-0.221, -0.236, 0.209, 0.036, 0.075],
    [-0.203, -0.223, 0.207, 0.028, 0.071],
    [-0.196, -0.216, 0.206, 0.011, 0.052],
  ].map(([x, y, z, w, h]) => [x, y, 0.155 + side * z, w, h])
  const skin = sweep(m, stations, tone, m.world.cpu ? 16 : 26)
  deferSpan(skin,supporting(),0,m.world.cpu?16:26,0,15,9)
  join(skin, [-0.948, -0.044, 0.155 + 0.276 * side], [0.166, 0.177, 0.15], 0.81)
  const fingerTone = side > 0 ? 0xe2bb97 : 0xc19776
  for (let i = 0; i < 4; i++) {
    const offset = (i - 1.5) * 0.034
    const length = [0.154, 0.168, 0.156, 0.126][i]
    const splay = offset * 0.33
    digit(
      m,
      (t) => {
        const bend = Math.max(t - 0.43, 0)
        const end = Math.max(t - 0.76, 0)
        return [
          -0.222 + length * (0.863 * t - 0.641 * bend - 0.48 * end),
          -0.233 + length * (0.548 * t + 0.41 * bend),
          0.155 + side * (0.211 + offset + splay * t + 0.006 * t * t),
        ]
      },
      0.0173 - 0.00065 * i,
      fingerTone,
      [0.37, -0.93, 0],0.86,1,i+1
    )
  }
  digit(
    m,
    (t) => [
      -0.318 + 0.141 * t,
      -0.265 + 0.086 * t + 0.024 * Math.sin(t * 2.83),
      0.155 + side * (0.185 - 0.086 * t - 0.019 * Math.sin(t * 3.14)),
    ],
    0.0242,
    fingerTone,
    [0, -0.67, -0.74 * side],0.86,1,0
  )
  for (const part of m.shapes.slice(arm)) {
    bind(part, 18, 21, (x, y) => MathUtils.smoothstep(x - 0.32 * y, -0.69, -0.264))
  }
}

export function offering(m) {
  const start = m.shapes.length
  const skin = 0xe5c9a4
  // Continue the scapulae into the nape. Broader at the shoulders
  // and under the jaw than at the root of the skull.
  sweep(
    m,
    [
      [-0.861, 0.029, 0.16, 0.189, 0.228],
      [-0.735, 0.049, 0.152, 0.184, 0.198],
      [-0.668, 0.052, 0.142, 0.152, 0.159],
      [-0.581, 0.056, 0.138, 0.126, 0.128],
      [-0.503, 0.055, 0.139, 0.121, 0.115],
      [-0.437, 0.061, 0.141, 0.138, 0.13],
      [-0.38, 0.063, 0.143, 0.134, 0.125],
    ],
    (x, y, z) =>
      color(skin)
        .lerp(cool, 0.22 * bell((y + 0.079) / 0.079))
        .lerp(chalk, 0.09 * bell((y - 0.143) / 0.029)),
    m.world.cpu ? 18 : 28
  )
  sitter(
    m,
    [-0.341, 0.045, 0.145],
    0,
    [1.06, 0.22, -1.46],
    {
      size: 0.242,
      skin,
      length: 0.47,
      wig: 0x423123,
    },
    { tension: 0.82, lean: -0.33, flush: 0.25 }
  )
  for (const piece of m.shapes.slice(start)) bind(piece, 18)
  shelter(m, 1)
  shelter(m, -1)
}
