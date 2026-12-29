import { MathUtils, Vector3 } from 'three'
import { assign, pivot } from '../rig.js'
import { period } from '../cycle.js'
import swift from './bird1.js'
import jackdaw from './bird2.js'
import rook from './bird3.js'
import swallow from './bird4.js'
import high from './bird5.js'

// The five silhouettes are not copies of a single bird. Their centres
// and wing roots are in the bill frame so the fan turns with the head.
const order = [
  [swift, -2.213, 0.249, 0.159, -0.48, 0.61],
  [jackdaw, -2.532, 0.624, 0.184, 0.29, 0.89],
  [rook, -3.189, 0.876, 0.389, -0.034, 1.11],
  [swallow, -3.947, 0.776, -0.056, 0.474, 0.84],
  [high, -3.641, 1.499, -0.263, -0.537, 1.04],
]

// Median cleft, just inside the contour. Same blend as follow() on the
// pelvis between the hip and knee stations at -2.020 and -2.754.
const vent = new Vector3(-2.169, 0.117, 0.142)
const blend = 52 / 255
export function originAt(out, bones) {
  return out.copy(vent).applyMatrix4(bones[23]).lerp(spreadAt.copy(vent).applyMatrix4(bones[24]), blend)
}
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
    const takeoff = sample(0, painted)
    const birth = sample(at)
    const firstAt = period - [0.192, 0.521, 0.912, 1.353, 1.821][i]
    const firstBirth = sample(firstAt)
    // The rest pose is pitched around Z. In the bill frame, each bird's
    // breast-to-tail axis is therefore different even before banking.
    const axis = new Vector3(Math.cos(roll), Math.sin(roll), 0)
    return { point: painted.toArray(), axis, slot, roll, bird, at, takeoff, birth, firstAt, firstBirth }
  })
}

function flap(out, body, point, axis, angle) {
  out.makeRotationAxis(axis, angle)
  const p = spreadAt.fromArray(point).applyMatrix4(out)
  out.setPosition(point[0] - p.x, point[1] - p.y, point[2] - p.z)
  out.premultiply(body)
}

export function soar(b, flock, { t }, inverse) {
  // Two flocks share five rigs. A departing flock only
  // resets beyond the court, with the wings and body already invisible.
  for (const [
    i,
    { point, axis, slot, roll, bird, at, takeoff, birth, firstAt, firstBirth },
  ] of flock.entries()) {
    const [speed, span, phase] = bird.flutter
    // Split the first flight across the loop. At zero it passes through
    // the painted arrangement, even though the larger figures are at rest.
    const launch = t >= 11 && t < 21
    const age = launch ? t - at : t >= 21 ? t - firstAt : t + period - firstAt
    const wing = speed * age + phase + 0.29 * Math.sin(age * 1.23 + phase)
    const glide = MathUtils.smoothstep(Math.sin(age * 1.61 + phase), -0.49, 0.52)
    const dt = Math.max(0, launch ? age : t >= 21 ? 0 : t)
    const run = launch ? dt : (dt * dt) / (dt + 0.83)
    const retreat = MathUtils.smootherstep(run, 4.61, 5.84)
    const scale = MathUtils.smootherstep(age, 0, 0.181) * (1 - retreat)
    const active =
      MathUtils.smoothstep(age, 0.036, 0.21) *
      (launch
        ? 1
        : t >= 21
          ? 1 - MathUtils.smoothstep(t, firstAt + 0.09, period)
          : MathUtils.smoothstep(t, 0, 0.26))
    if (t >= 21) {
      const reach = MathUtils.clamp(age / (period - firstAt), 0, 1)
      const ease = reach * (2 - reach)
      centre.copy(firstBirth).lerp(takeoff, ease)
      centre.y += 0.39 * ease * (1 - ease)
      centre.applyMatrix4(inverse)
    } else {
      const fan = Math.sin(1.9 * run + phase) - Math.sin(phase)
      centre.copy(launch ? birth : takeoff)
      centre.x -= run * (4.28 + 0.098 * i)
      centre.y += run * (1.21 + 0.329 * i) + 0.214 * fan
      centre.z += run * (roll * 2.41 + 0.21 * i - 0.49) + 0.172 * fan
      centre.applyMatrix4(inverse)
    }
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
    // Both shoulders inherit the bank from the body.
    flap(b[slot + 1], m, point, axis, spread)
    flap(b[slot + 2], m, point, axis, -spread)
  }
}
