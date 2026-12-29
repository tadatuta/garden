import { Model } from './art.js'
import { terrainY } from './grove.js'
import { X, Z } from './map.js'
import { figure } from './towerFigures.js'
import { riverFace } from './riverFaces.js'
import { TAU } from '../paint.js'
import { sweep } from './sculpt.js'
import { cueOffset } from './events.js'
import { pulse } from './rig.js'

// Five daubs at (689–702,194–201). One hand reaches across the gap.
// In depth, place the group on the grassy saddle clear of the western
// buttress of the blue rock, with the solitary walker further uphill.
const walkers = [
  [692.9, 225, 0.411, 1.09, 0xe6b387, 0x7d4722, 0.033],
  [698.8, 228, 0.389, 1.29, 0xf7d5ac, 0xc29253, -0.059],
  [704.1, 228.6, 0.408, -0.156, 0xedc6a5, 0x925733, 0.013],
  [706.8, 226.4, 0.385, -0.88, 0xa96043, 0x482719, 0.047],
  [709.9, 229, 0.395, -1.13, 0xbe7a59, 0x77361b, 0.015],
]
const call = [15.8, 6.42],
  answer = [15.8, 7.93]
export function hillFriends(w) {
  return walkers.map(([u, v, size, yaw, skin, hair, lean], i) => {
    const x = X(u),
      z = Z(v),
      y = terrainY(w.ground, x, z)
    const floor = (a, b) =>
      (terrainY(
        w.ground,
        x + size * (a * Math.cos(yaw) + b * Math.sin(yaw)),
        z + size * (b * Math.cos(yaw) - a * Math.sin(yaw))
      ) -
        y) /
      size
    const part = (suffix) => new Model(w, u, v, 'За рощей · ' + (i + 1) + suffix)
    const m = part('')
    const hip = [0, 0.9, 0],
      neck = [0.026 * Math.sin(4 * i), 1.505, lean]
    const arms = [],
      legs = []
    for (const d of [-1, 1]) {
      const f = d * (i % 2 ? -1 : 1)
      const a = d * (0.095 + i * 0.006),
        b = (i === 0 ? 0.183 : 0.063) * f
      const ankle = [a, floor(a, b) + 0.065, b]
      const toe = [a + 0.024 * d, floor(a + 0.024 * d, b + 0.184) + 0.035, b + 0.184]
      legs.push([[a, 0.485, b * 0.59 + 0.033], ankle, toe])
      const fold = (i === 4 && d < 0) || (i === 1 && d > 0)
      arms.push(
        i === 2 && d < 0
          ? null
          : [
              [d * 0.203, 1.108, lean - 0.045 * f],
              [d * (fold ? 0.135 : 0.178), fold ? 0.954 : 0.802, fold ? 0.243 : 0.072 + 0.074 * f],
            ]
      )
    }
    figure(m, { hip, neck, skin, arms, legs, female: i === 1 || i === 4 })
    m.curl(
      [neck, [neck[0], 1.57, lean + 0.018], [neck[0], 1.652, lean + 0.026]],
      [0.064, 0.052, 0.059],
      skin,
      10,
      8
    )
    for (const g of m.shapes) {
      const p = g.attributes.position
      for (let k = 0; k < p.count; k++)
        if (p.getY(k) < 0.2) p.setY(k, Math.max(floor(p.getX(k), p.getZ(k)) - 0.002, p.getY(k) - 0.017))
      g.computeVertexNormals()
    }
    const o = m.place(size, yaw, 0.411, y)
    const portrait = part(' · взгляд')
    riverFace(portrait, skin, hair, i === 2 ? -1 : 1, true)
    if (i === 0 || i === 4)
      for (let j = -3; j <= 3; j++) {
        const h = j * 0.026
        portrait.curl(
          [
            [h, 0.079, -0.048],
            [h, 0.003, -0.105],
            [h, -0.112, -0.097],
            [h * 0.82, -0.211, -0.138],
            [h * 0.79 + 0.023, -0.279 + 0.013 * j, -0.161],
          ],
          [0.012, 0.021, 0.019, 0.013, 0.002],
          hair,
          14,
          6
        )
      }
    const head = portrait.place()
    o.add(head)
    head.position.set(neck[0], 1.647, lean + 0.028)
    let arm
    if (i === 2) {
      // Begin the gesture before the quiet call. Roll the palm to
      // reveal the thumb while the elbow is still below the shoulder.
      const hand = part(' · навстречу')
      sweep(
        hand,
        [
          [0.025, 0, 0, 0.034],
          [-0.035, -0.016, 0.016, 0.069],
          [-0.137, -0.059, 0.052, 0.061],
          [-0.291, -0.095, 0.096, 0.042],
          [-0.354, -0.09, 0.109, 0.048],
          [-0.537, -0.124, 0.103, 0.027],
          [-0.578, -0.124, 0.101, 0.019, 0.038],
          [-0.624, -0.126, 0.102, 0.013, 0.034],
        ],
        skin,
        11
      )
      for (let j = 0; j < 4; j++) {
        const b = 0.074 + 0.017 * j
        hand.curl(
          [
            [-0.609, -0.124, b],
            [-0.648, -0.122, b],
            [-0.692 + 0.006 * Math.abs(j - 1), -0.11, b + 0.005 * j],
          ],
          [0.012, 0.01, 0.004],
          skin,
          7,
          5
        )
      }
      hand.curl(
        [
          [-0.556, -0.129, 0.101],
          [-0.595, -0.114, 0.069],
          [-0.617, -0.082, 0.062],
        ],
        [0.017, 0.013, 0.004],
        skin,
        8,
        5
      )
      arm = hand.place()
      o.add(arm)
      arm.position.set(-0.166, 1.413, 0.008)
    }
    if (i === 1 || i === 2)
      head.userData.foley = {
        key: i === 2 ? 'rivers/ridge-call' : 'rivers/ridge-answer',
        profile: i === 2 ? ['sigh', 4.7, 0.073, call[0], 1.23] : ['chuckle', 4.3, 0.047, answer[0], 1.14],
        cue: i === 2 ? call : answer,
        point: [0, -0.066, 0.093],
      }
    w.animate.push((t) => {
      const phase = cueOffset(t, call, 2)
      const point = pulse(phase, -1.65, -0.06, 0.51, 2.12)
      const notice = pulse(phase, 0.24 + i * 0.091, 1.23, 2.1, 3.55 + i * 0.08)
      const glance = Math.sin((t * TAU * 2) / call[0] + i * 2.08)
      head.rotation.set(
        0.067 * glance + 0.081 * notice,
        (i === 2 ? -0.72 - 0.183 * point : i === 0 ? 0.136 : 0.155 - 0.31 * notice) + 0.097 * glance,
        -0.068 * notice + 0.04 * Math.sin((t * TAU * 3) / call[0] + i),
        'YXZ'
      )
      if (arm) arm.rotation.set(-0.19 * point, 0.064 * point, 0.285 * (1 - point) + 0.037 * glance)
    })
    return o
  })
}
