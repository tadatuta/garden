import { MathUtils } from 'three'
import { TAU } from '../../paint.js'
import { assign, pivot, pulse } from '../rig.js'
import swift from './bird1.js'
import jackdaw from './bird2.js'
import rook from './bird3.js'
import swallow from './bird4.js'
import high from './bird5.js'

// The five silhouettes are not copies of a single bird. Their centres
// and wing roots are in the bill frame so the fan turns with the head.
const order = [
  [swift, -2.016, 0.387, 0.373, -0.48, 0.61],
  [jackdaw, -2.459, 0.624, 0.184, 0.29, 0.89],
  [rook, -3.189, 0.876, 0.389, -0.034, 1.11],
  [swallow, -3.947, 0.776, -0.056, 0.474, 0.84],
  [high, -3.641, 1.499, -0.263, -0.537, 1.04],
]

export function flight(f) {
  return order.map(([bird, x, y, z, roll, s], i) => {
    const slot = 1 + 3 * i
    const start = f.shapes.length
    bird.model(f, slot)
    assign(f, start, slot)
    for (const g of f.shapes.slice(start))
      g.scale(s, s, s)
        .rotateX(roll + 0.53)
        .rotateZ(roll)
        .translate(x, y, z)
    return { point: [x, y, z], slot, roll, bird }
  })
}

export function soar(b, flock, { flutter, t }) {
  // A few fast beats at the beak. Carry on flying through the intervening
  // arc, banking and gliding before returning to the painted silhouette.
  const orbit = TAU * MathUtils.smootherstep(t, 4, 28)
  const lift = 1 - Math.cos(orbit)
  const active = pulse(t, 4, 5.55, 26.5, 28)
  for (const { point, slot, roll, bird } of flock) {
    const [speed, span, phase] = bird.flutter
    const wing = speed * t + phase + 0.29 * Math.sin(t * 1.23 + phase)
    const glide = MathUtils.smoothstep(Math.sin(t * 1.61 + phase), -0.49, 0.52)
    const effort = active * Math.max(flutter, 0.14 + 0.83 * glide)
    const beat = effort * (Math.sin(wing) + 0.12 * Math.sin(wing * 2))
    const bank = 0.089 * lift * Math.sin(orbit + phase)
    pivot(
      b[slot],
      b[0],
      point,
      0.084 * beat + bank,
      roll * 0.12 * active,
      -0.104 * flutter + 0.049 * beat,
      -0.341 * flutter - (1.06 + 0.038 * slot) * lift,
      0.379 * flutter + 0.052 * beat + (1.01 + roll * 0.27) * lift,
      roll * 0.48 * flutter + 1.042 * Math.sin(orbit) + 0.09 * lift * roll
    )
    const spread = span * beat - 0.138 * (active - effort)
    pivot(b[slot + 1], b[slot], point, spread + bank)
    pivot(b[slot + 2], b[slot], point, -spread + bank)
  }
}
