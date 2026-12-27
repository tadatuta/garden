import { MathUtils, Vector3 } from 'three'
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

const start = new Vector3(-2.115, 0.239, 0.173)
const centre = new Vector3(),
  spreadAt = new Vector3(),
  size = new Vector3()
export function flight(f, sample) {
  return order.map(([bird, x, y, z, roll, s], i) => {
    const slot = 1 + 3 * i
    const first = f.shapes.length
    bird.model(f, slot)
    assign(f, first, slot)
    for (const g of f.shapes.slice(first))
      g.scale(s, s, s)
        .rotateX(roll + 0.53)
        .rotateZ(roll)
        .translate(x, y, z)
    // Sample once, including the hand lifting the second captive. The
    // launch point belongs to the pelvis, the subsequent path to the sky.
    const at = 12.81 + (4 - i) * 0.296
    const painted = new Vector3(x, y, z)
    const takeoff = sample(4, painted, false)
    const birth = sample(at, start, true)
    return { point: painted.toArray(), slot, roll, bird, at, takeoff, birth }
  })
}

export function soar(b, flock, { t }, inverse) {
  // Three distinct cohorts share the five rigs. A departing flock only
  // resets beyond the court, with the wings and body already invisible.
  for (const [i, { point, slot, roll, bird, at, takeoff, birth }] of flock.entries()) {
    const [speed, span, phase] = bird.flutter
    const wing = speed * t + phase + 0.29 * Math.sin(t * 1.23 + phase)
    const glide = MathUtils.smoothstep(Math.sin(t * 1.61 + phase), -0.49, 0.52)
    const launch = t >= 11
    const settling = t >= 21
    const age = t - (settling ? 25.31 + (4 - i) * 0.476 : launch ? at : 4)
    let scale = 1,
      active = 0
    if (settling) {
      const arrive = MathUtils.smootherstep(age, 0, 0.76 + 0.167 * i)
      scale = MathUtils.smootherstep(age, 0, 0.24)
      centre.copy(start).applyMatrix4(b[23]).lerp(spreadAt.fromArray(point), arrive)
      centre.y += 0.12 * Math.sin(Math.PI * arrive)
      active = pulse(age, 0, 0.17, 0.25, 0.76 + 0.167 * i)
    } else if (t > 4) {
      const dt = Math.max(0, age)
      const run = launch ? dt : (dt * dt) / (dt + 0.39)
      const retreat = MathUtils.smootherstep(run, 3.52, 5.01)
      scale = (launch ? MathUtils.smootherstep(dt, 0, 0.168) : 1) * (1 - retreat)
      active = MathUtils.smoothstep(dt, 0, 0.22)
      const fan = Math.sin(1.9 * run + phase) - Math.sin(phase)
      centre.copy(launch ? birth : takeoff)
      centre.x -= run * (4.28 + 0.098 * i)
      centre.y += run * (1.21 + 0.329 * i) + 0.214 * fan
      centre.z += run * (roll * 2.41 + 0.21 * i - 0.49) + 0.172 * fan
      centre.applyMatrix4(inverse)
    } else centre.fromArray(point)
    const effort = active * (0.33 + 0.67 * glide)
    const beat = effort * (Math.sin(wing) + 0.12 * Math.sin(wing * 2))
    const bank = 0.193 * active * Math.sin(age * 1.58 + phase)
    centre.y += 0.036 * beat
    // Map the breast back to the new centre after banking and changing
    // apparent size. Both wings and the directional call share that centre.
    const m = b[slot]
    pivot(m, b[0], point, 0.084 * beat + bank, roll * 0.39 * active, -0.221 * active + 0.049 * beat)
    m.setPosition(0, 0, 0).scale(size.setScalar(Math.max(0.00001, scale)))
    m.setPosition(centre.sub(spreadAt.fromArray(point).applyMatrix4(m)))
    const spread = span * beat - 0.138 * (active - effort)
    pivot(b[slot + 1], m, point, spread + bank)
    pivot(b[slot + 2], m, point, -spread + bank)
  }
}
