import { MathUtils } from 'three'
import { clamp, mix } from '../paint.js'

// A map visit and Home both start a fresh shot. Only the five studies
// of the rear row use the narrow lens. Looking around preserves it.
export function framing(start, point) {
  let weight = point.portraitAngle != null || start === 'world' ? 1 : 0
  function angle(aspect) {
    const ordinary = aspect < 1 ? 81 : 62
    if (!weight) return ordinary
    const opening = point.portraitAngle
      ? Math.min(76, point.portraitAngle / Math.min(1, aspect))
      : Math.min(104, (2 * Math.atan(1.072 / aspect) * 180) / Math.PI)
    return mix(ordinary, opening, weight)
  }
  function move(position, dt) {
    const dx = position.x - point.x,
      dz = position.z - point.z
    if (start === 'world') weight = 1 - clamp(Math.hypot(dx, dz) / 18)
    else if (weight) {
      const travel = Math.hypot(dx, position.y - point.y, dz)
      const target = 1 - MathUtils.smoothstep(travel, 0.08, 2.25)
      // Limit the rate on fast descents. Walking back to the original
      // spot must not cause an unexpected second zoom.
      weight = Math.min(weight, Math.max(target, weight - dt * 1.5))
    }
  }
  return { angle, move }
}
