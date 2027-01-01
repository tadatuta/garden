import { Matrix4, Vector3 } from 'three'

// Axial rotation in bind coordinates. The shoulder and elbow stay fixed,
// so a hand constrained to a moving prop can keep its own world transform.
export function shoulderTurn({ shoulder, elbow }) {
  const axis = new Vector3(...elbow).sub(new Vector3(...shoulder)).normalize()
  const toJoint = new Matrix4().makeTranslation(...shoulder)
  const fromJoint = toJoint.clone().invert()
  const twist = new Matrix4()
  return (angle) => twist.makeRotationAxis(axis, angle).premultiply(toJoint).multiply(fromJoint)
}
