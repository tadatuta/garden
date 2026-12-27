import { Matrix4, Quaternion, Vector3, MathUtils } from 'three'
import { plant } from '../acting.js'
import { pivot } from '../rig.js'

// Read the same joint as the visible prop. A turning head, a trailing
// sleeve and a carried lamp have different paths around the platter.
export function partner(a, guide, pair) {
  const { character: role, body } = a
  const { origin, joint, grip } = guide.masque
  const arm = body.arms.find((arm) => arm.d === role.hand)
  const { id, shoulder, elbow, wrist, knuckle, finger, d } = arm
  const upper = new Vector3(...shoulder)
  const fore = new Vector3(...elbow)
  const base = new Vector3(...wrist)
  const rest = base.clone().sub(fore).normalize()
  const span = upper.distanceTo(fore) + base.distanceTo(fore) - 0.006
  const eye = new Vector3(),
    hand = new Vector3(),
    from = new Vector3(),
    to = new Vector3(),
    path = new Vector3()
  const inverse = new Matrix4(),
    rotation = new Quaternion(),
    start = new Quaternion()
  const outward = new Vector3(0.47 * d, -0.95, -0.49)
  const pole = new Vector3(),
    outside = []
  const target = grip ?? { point: origin, slot: joint }
  // Find the leading fingertip once on this LOD. The last few rows of
  // the middle finger are entirely on the distal joint of the hand.
  const tip = new Vector3()
  if (pair === 0) {
    const { position, joints } = a.o.geometry.attributes
    let far = 0
    for (let j = 0; j < position.count; j++) {
      if (joints.getY(j) !== finger || joints.getZ(j) !== 255) continue
      const depth = to.fromBufferAttribute(position, j).sub(base).dot(rest)
      if (depth > far) {
        far = depth
        tip.fromBufferAttribute(position, j)
      }
    }
  }
  const point = (out, at, slot) =>
    out.fromArray(at).applyMatrix4(guide.b[slot]).applyMatrix4(guide.o.matrixWorld)
  const dance = {
    guide,
    pair,
    hand,
    arm,
    tip,
    reach: 0,
    follow(b, cue) {
      const reach = cue.reach
      // Fourth column of the individual palette, unused by bare skin.
      // Load moves continuously from the standing leg to the other.
      const load = Math.sin(Math.PI * a.beat)
      const palette = b[27].elements
      palette[12] = Math.max(0, load)
      palette[13] = Math.max(0, -load)
      palette[14] = d * (pair === 0 ? 0.42 + 0.58 * reach : reach)
      palette[15] = -3
      const weight = pair === 0 ? 1 : 0.67 * reach
      // Aim the fingertips, not the wrist. Stay within the limb's actual
      // span throughout the arc, and allow a miss when the guide turns.
      point(hand, target.point, target.slot)
      if (!weight) return
      from.copy(upper).applyMatrix4(b[2])
      to.copy(hand).applyMatrix4(inverse.copy(a.o.matrixWorld).invert())
      const length = path.subVectors(to, from).length()
      path.normalize()
      const wristPose = b[id + 2]
      pivot(b[finger], b[0], knuckle, 0.035 * reach, 0, -d * (0.074 + 0.204 * reach))
      const bent = eye.copy(tip).applyMatrix4(b[finger]).sub(base)
      const gap = pair === 0 ? bent.length() : 0.276
      to.copy(from).addScaledVector(path, MathUtils.clamp(length - gap, 0.21, span))
      rotation.setFromUnitVectors(pair === 0 ? bent.normalize() : rest, path)
      const offset = eye.copy(base).applyMatrix4(wristPose)
      start.setFromRotationMatrix(wristPose).slerp(rotation, weight)
      offset.lerp(to, weight)
      wristPose.makeRotationFromQuaternion(start)
      wristPose.setPosition(offset.sub(path.copy(base).applyMatrix4(wristPose)))
      // Keep the free elbow plane as the gesture starts and releases.
      pole.copy(fore).applyMatrix4(b[id]).sub(from).normalize().lerp(outward, weight).toArray(outside)
      plant(b, id, shoulder, elbow, wrist, b[2], wristPose, outside)
      b[finger].premultiply(wristPose)
    },
  }
  a.dance = dance
  a.study = (t) => {
    const [period, at] = role.cue
    const elapsed = t - at
    const local = elapsed - period * Math.floor((elapsed + 5) / period)
    const cue = role.phrase(local, Math.PI * a.beat)
    dance.reach = cue.reach
    return cue
  }
  a.focusTarget = () => {
    point(eye, origin, joint)
    return eye.lerp(point(hand, target.point, target.slot), dance.reach * 0.93)
  }
}
