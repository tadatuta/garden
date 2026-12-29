import { MathUtils } from 'three'
import { clamp, mix } from '../paint.js'

// A map visit and Home both start a fresh shot. Close studies use a
// narrow lens. Looking around preserves it.
export function framing(start, point) {
  const active = point.portraitAngle != null || point.panoramaAngle != null || start === 'world'
  let weight = active ? 1 : 0
  let shifted
  // Keep the walker's sightline (also the listener and the flight direction)
  // through the centre of the frame. A nearly level film plane keeps the two
  // outer towers upright. Ease back to the ordinary lens as the visitor leaves.
  function capture(camera) {
    if (point.architecturalPitch == null || !weight) return camera
    const look = Math.abs(camera.rotation.x - point.pitch)
    const tilt =
      (point.architecturalPitch - point.pitch) * weight * (1 - MathUtils.smoothstep(look, 0, 0.6))
    if (!tilt) return camera
    shifted ??= camera.clone()
    shifted.copy(camera, false)
    shifted.rotation.x += tilt
    const rise = (Math.tan(tilt) * camera.projectionMatrix.elements[5]) / 2
    shifted.setViewOffset(camera.aspect, 1, 0, rise, camera.aspect, 1)
    return shifted
  }
  function angle(aspect) {
    const ordinary = aspect < 1 ? 81 : 62
    if (!weight) return ordinary
    // Frame all five buildings across the width, even after a phone
    // rotates. On ultrawide displays keep the spires and river in shot.
    if (point.panoramaAngle) {
      const span = Math.tan(MathUtils.degToRad(point.panoramaAngle / 2))
      const half = Math.atan(span / clamp(aspect, 0.4, point.architecturalPitch == null ? 2 : 2.25))
      return mix(ordinary, 2 * MathUtils.radToDeg(half), weight)
    }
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
  return { active, angle, move, capture }
}
