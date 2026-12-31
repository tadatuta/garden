import { BufferGeometry, MathUtils, Vector3 } from 'three'

// Heights of the flat returns under the four seated portraits.
export const paleSeat = 4.764
export const closedSeat = 5.636
export const profileSeat = 4.828
export const fairSeat = 6.351

// The seat passes under the crease where the thigh rotates out of the
// pelvis. Compress this small patch in the final pose, accounting for both
// weights. The mesh is private to the portrait. The feet stay on their
// own, lower step.
export function settleSeat(o, level) {
  const { b } = o.actor
  const { position, normal, joints } = o.geometry.attributes
  const p = new Vector3(),
    q = new Vector3()
  const moved = []
  for (let i = 0; i < position.count; i++) {
    const a = joints.getX(i)
    if (a !== 1 && a !== 19 && a !== 22) continue
    p.fromBufferAttribute(position, i)
    const amount = 1 - MathUtils.smoothstep(p.x * p.x + p.z * p.z, 0.032, 0.063)
    if (!amount) continue
    const left = b[a],
      right = b[joints.getY(i)],
      blend = joints.getZ(i) / 255
    q.copy(p).applyMatrix4(left).lerp(p.applyMatrix4(right), blend).applyMatrix4(o.matrixWorld)
    const rise = level + 0.002 - q.y
    if (rise <= -0.008) continue
    const lift = rise >= 0.008 ? rise : (rise + 0.008) ** 2 / 0.032
    // These portraits have only yaw and uniform scale above the rig.
    const vertical = MathUtils.lerp(left.elements[5], right.elements[5], blend) * o.scale.y
    position.setY(i, position.getY(i) + (amount * lift) / vertical)
    moved.push(i)
  }
  // Preserve the painted normals of the face, hair and fingertips.
  const surface = new BufferGeometry().setIndex(o.geometry.index).setAttribute('position', position)
  surface.computeVertexNormals()
  for (const i of moved) normal.copyAt(i, surface.attributes.normal, i)
}
