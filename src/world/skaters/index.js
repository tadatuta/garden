import { stature } from '../stature.js'
import { balance } from './balance.js'
import { Vector3 } from 'three'
import { assign, pulse } from '../rig.js'
import { Model } from '../art.js'
import { X, Z } from '../map.js'
import { TAU, randomSeed } from '../../paint.js'
import { penitent } from '../costume.js'
import { person } from '../people.js'
import { sweep } from '../sculpt.js'
import p105 from './p105.js'
import p106 from './p106.js'
import p107 from './p107.js'
import p108 from './p108.js'
import p109 from './p109.js'
import p110 from './p110.js'
import p111 from './p111.js'
import p112 from './p112.js'
import p113 from './p113.js'

// Centres from the panel, allowing for the relief of the shore and the
// archer's circuit. A separate footprint leaves room for each free arm.
const paths = [
  [p105, 1709, 546, 0.91, 0.78, 5],
  [p106, 1769, 555, 0.74, 0.89, 6],
  [p107, 1767, 520, 0.72, 0.63, 4],
  [p108, 1408, 570, 0.79, 0.83, 5],
  [p109, 1732, 573, 0.69, 0.76, 4],
  [p110, 1456, 578, 1.06, 0.67, 5],
  [p111, 1671, 526, 0.81, 1.02, 4],
  [p112, 1400, 520, 0.51, 1.13, 5],
  [p113, 1747, 599, 0.83, 0.56, 4],
]

const { sin, cos } = Math
const depth = 0.098
function blades(w, a) {
  const m = new Model(w, a.u, a.v, 'Лезвия · ' + a.o.name)
  for (const { ankle, thigh, d } of a.body.legs) {
    const [x, , z] = ankle,
      start = m.shapes.length
    const points = [
      [-0.098, -0.012, 0.011, 0.036],
      [-0.077, -0.018, 0.021, 0.054],
      [-0.012, -0.018, 0.021, 0.059],
      [0.119, -0.018, 0.022, 0.072],
      [0.188, -0.015, 0.02, 0.067],
      [0.253, 0.01, 0.013, 0.035],
      [0.287, 0.054, 0.004, 0.011],
    ]
    sweep(
      m,
      points.map(([q, y, h, b]) => [x + d * q * 0.089, y, z + q, b, h]),
      0xb88645,
      12,
      [0, 1, 0]
    )
    m.box([x + 0.006 * d, -0.072, z + 0.063], [0.014, 0.052, 0.294], 0x838988, [0, d * 0.089, 0])
    m.box([x + 0.006 * d, -0.093, z + 0.063], [0.017, 0.006, 0.294], 0xdee2cd, [0, d * 0.089, 0])
    m.curl(
      [
        [x + 0.018 * d, -0.087, z + 0.203],
        [x + 0.019 * d, -0.069, z + 0.243],
        [x + 0.023 * d, 0.042, z + 0.287],
      ],
      [0.009, 0.014, 0.001],
      0xbdbfb3,
      9,
      5
    )
    // The laces span the instep, returning underneath the wooden sole.
    for (const q of [0.034, 0.114]) {
      const h = q < 0.07 ? 0.096 : 0.046
      m.curl(
        [
          [-0.067, -0.016],
          [-0.042, h * 0.77],
          [0.004, h],
          [0.054, h * 0.51],
          [0.074, -0.016],
        ].map(([v, y]) => [x + d * (v + 0.09 * q), y, z + q + 0.046 * v]),
        [0.009, 0.013, 0.013, 0.012, 0.007],
        0x43281a,
        8,
        5
      )
    }
    assign(m, start, thigh + 2)
  }
  const pair = m.place()
  pair.position.setScalar(0)
  pair.material = w.flesh
  pair.onBeforeRender = a.o.onBeforeRender
  a.o.add(pair)
}

export function skaters(w) {
  // Earlier scenery consumes a different number of samples on desktop.
  // Preserve the stream for the next scene, but give the ice a fixed cast.
  for (let i = 0; i < 20; i++) {
    const u = w.r(1390, 1790)
    w.r(489, 614)
    if (Math.abs(u - 1551) >= 109) {
      w.r(0.78, 1.24)
      w.r(0, 6)
    }
  }
  const sample = randomSeed(2038198029)
  let n = 0
  for (let i = 0; i < 20; i++) {
    const source = sample(1390, 1790)
    sample(489, 614)
    if (Math.abs(source - 1551) < 109) continue
    const s = stature(sample(0.78, 1.24), 0.78, 1.24),
      phase = sample(0, 6)
    const [role, u, v, rx, rz, steps] = paths[n]
    const bent = i % 2
    const o = person(w, u, v, s, 0, bent ? 'bend' : 'stand', [0, 3, 5, 1, 4, 3, 1, 5, 4][n], s * depth)
    o.scale.setScalar(s)
    penitent(w, o, role, 21.4, 1.32 + n * 2.026)
    const a = o.actor
    blades(w, a)
    balance(a, [0, -depth, 1.44])
    const [spread, height, leaning] = role.push
    const contactPoint = new Vector3()
    let last
    const [cycle, hit] = a.character.cue
    const period = 7.815 + role.breath * 0.816
    const stride = { feet: [{}, {}], weight: 1 }
    a.stride = stride
    a.glide = {
      path: { u, v, rx, rz },
      period: period / steps,
      at: (((TAU - ((phase * steps + role.step) % TAU)) / TAU) * period) / steps,
    }
    const sign = n % 2 ? -1 : 1
    function glide(t) {
      const angle = phase + (TAU * t) / period
      const beat = steps * angle + role.step
      o.position.set(X(u) + sign * rx * sin(angle), depth * s, Z(v) + rz * cos(angle))
      o.rotation.y = Math.atan2(sign * rx * cos(angle), -rz * sin(angle))
      const lean = sin(beat)
      const elapsed = t - hit
      const local = elapsed - cycle * Math.floor((elapsed + 4) / cycle)
      const slip = pulse(local, -0.46, -0.08, 0.14, 0.87)
      const catchEdge = pulse(local, 0.15, 0.46, 0.54, 1.38)
      a.ice.beat = beat
      // The eyes go ahead of the bearing blade. The tracing point
      // stays on the ice rather than lifting with the knee.
      a.ice.point.x = 0.148 * lean + role.hand * 0.22 * slip
      a.ice.point.z = (bent ? 1.81 : 1.43) - 0.15 * slip
      a.glide.pitch = leaning * (0.67 * cos(2 * beat) + 0.86 * slip - 0.54 * catchEdge)
      a.glide.bank = sign * 0.052 * sin(angle) ** 2 + role.hand * (0.087 * slip - 0.038 * catchEdge)
      if (
        w.pitSound &&
        last < elapsed &&
        elapsed - last < 0.37 &&
        Math.floor((last + 0.16) / cycle) < Math.floor((elapsed + 0.16) / cycle)
      ) {
        const foot = a.body.legs[lean > 0 ? 1 : 0]
        contactPoint.fromArray(foot.ankle)
        contactPoint.z += foot.d * 0.132 * cos(beat)
        contactPoint.multiplyScalar(s).applyQuaternion(o.quaternion).add(o.position)
        w.pitSound(contactPoint.x, contactPoint.z, 'skate', 0.003)
      }
      last = elapsed
      a.glide.swing = lean
      stride.shift = (0.044 + 0.12 * spread) * lean + role.hand * (0.025 * slip - 0.018 * catchEdge)
      stride.twist = 0.153 * cos(beat)
      stride.chest = -0.171 * cos(beat)
      stride.rise = -(bent ? 0.041 : 0.089) - 0.021 * cos(2 * beat) - 0.024 * catchEdge
      for (const [j, foot] of stride.feet.entries()) {
        const d = 2 * j - 1
        // Only one runner is in the air. The bearing blade lies flat
        // through the entire push and tracks the tangent to the turn.
        const lift = Math.max(0, -d * lean)
        const swing = d * cos(beat)
        foot.x = spread * d * lift * lift * (1 + 0.21 * slip)
        foot.z = 0.132 * swing - 0.087 * lift
        foot.y = height * lift * lift * (1 + 0.092 * catchEdge)
        foot.pitch = 1.25 * height * lift * lift
        foot.yaw = d * (0.028 + 0.23 * lift + 0.12 * slip)
      }
    }
    glide(0)
    w.animate.push(glide)
    n++
  }
}
