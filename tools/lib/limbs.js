import * as T from 'three'

const near = new T.Vector3(),
  line = new T.Line3(),
  inverse = new T.Matrix4(),
  local = new T.Vector3()

// Mirror the final clearance pass in bind coordinates. The point passed
// to the inspector is in the current frame of the visible world.
export function limbContacts(actors, onOverlap) {
  let tests = 0
  for (const a of actors) {
    inverse.copy(a.o.matrixWorld).invert()
    function test(ball, other, kind, r, skip) {
      tests++
      local.copy(ball.centre).applyMatrix4(inverse)
      line.closestPointToPoint(local, true, near)
      const depth = r + (ball.radius * other.size) / a.size - local.distanceTo(near)
      if (skip && near.distanceTo(line.start) < 0.00001) return
      if (depth > 0.005) {
        onOverlap(a, other, kind, depth, near.clone().applyMatrix4(a.o.matrixWorld))
      }
    }
    for (const { thigh, hip, knee, ankle } of a.body.legs) {
      for (const [j, from, to, r] of [
        [thigh, hip, knee, 0.059],
        [thigh + 1, knee, ankle, 0.043],
      ]) {
        line.start.fromArray(from).applyMatrix4(a.b[j])
        line.end.fromArray(to).applyMatrix4(a.b[j])
        // The top of the thigh shares its socket with the pelvis.
        for (let k = 2; k < a.shell.length; k++)
          if (!a.shell[k].hip) test(a.shell[k], a, 'leg/self', r, false)
        for (const other of a.nearBodies) {
          for (const ball of other.shell) test(ball, other, 'leg/body', r, false)
          for (const ball of other.outline ?? []) test(ball, other, 'leg/limb', r, false)
        }
        for (const ball of a.props ?? []) test(ball, ball, 'leg/prop', r, false)
      }
    }
    for (const arm of a.body.arms) {
      const { id, shoulder, elbow, wrist, knuckle } = arm
      for (const [j, from, to, r] of [
        [id, shoulder, elbow, 0.045],
        [id + 1, elbow, wrist, 0.04],
        [id + 2, wrist, knuckle, 0.032],
      ]) {
        line.start.fromArray(from).applyMatrix4(a.b[j])
        line.end.fromArray(to).applyMatrix4(a.b[j])
        for (const ball of a.shell) test(ball, a, 'self', r, j === id)
        for (const other of a.nearBodies) {
          for (const ball of other.shell) test(ball, other, 'body', r, false)
          for (const ball of other.outline ?? []) test(ball, other, 'limb', r, false)
        }
        for (const ball of a.props ?? []) test(ball, ball, 'prop', r, false)
      }
    }
  }
  return tests
}
