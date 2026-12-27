import { Matrix4, Vector3 } from 'three'
import { plant } from '../acting.js'
import { pulse } from '../rig.js'
import { palm } from './support.js'

// The thumb points toward the bent elbow, the remaining fingers hang
// well below it. Follow the elbow without pulling either arm out of joint.
export function reachDown(w, root, a, other) {
  a.o.updateMatrix()
  other.o.updateMatrix()
  const relative = a.o.matrix.clone().invert()
  const into = relative.clone().multiply(other.o.matrix)
  const board = relative.multiply(root.matrixWorld)
  const { b } = a
  const { shoulder, elbow, wrist, id, finger } = a.body.arms[1]
  const far = other.body.arms[0]
  const from = new Vector3(...shoulder),
    via = new Vector3(...elbow),
    end = new Vector3(...wrist)
  const length = from.distanceTo(via) + end.distanceTo(via)
  const along = end.clone().sub(via).normalize()
  const skin = new Vector3(-1, 0, 0.18).applyAxisAngle(along, -0.07)
  const bind = palm(along, skin, wrist)
  const inverse = bind.clone().invert()
  const hand = palm([0.31, -1, 0.294], [0.21, 0.17, 1], [0, 0, 0])
  hand.premultiply(new Matrix4().extractRotation(board))
  const direction = new Vector3(),
    aim = new Vector3()
  const [period, at] = a.character.cue
  // Keep the elbow outside the chest as the hand retreats. The wrist
  // stays on the same path to the other player throughout the reach.
  const pole = [-0.38, 0.39, 0.32]
  const turn = new Matrix4(),
    roll = new Matrix4()
  const hinge = new Matrix4().makeTranslation(0, 0.079, 0)
  const undo = hinge.clone().invert().multiply(inverse)
  function follow(t) {
    const d = (t % period) - at
    const extend = pulse(d, -0.98, -0.25, 0.06, 0.96)
    const give = pulse(d, 0.07, 0.4, 0.74, 1.46)
    from.fromArray(shoulder).applyMatrix4(b[2])
    aim.fromArray(far.elbow).applyMatrix4(other.b[far.id]).applyMatrix4(into)
    direction.subVectors(aim, from)
    const max = direction.length() - 0.195 + 0.012 * extend - 0.026 * give
    direction.normalize()
    end
      .copy(from)
      .addScaledVector(direction, Math.min(max, length * (0.961 + 0.032 * extend - 0.02 * give)))
    roll.makeRotationZ(0.046 * extend - 0.068 * give)
    const target = b[id + 2].copy(hand).setPosition(end).multiply(roll).multiply(inverse)
    plant(b, id, shoulder, elbow, wrist, b[2], target, pole)
    turn.makeRotationX(0.12 - 0.104 * extend + 0.24 * give)
    b[finger].copy(target).multiply(bind).multiply(hinge).multiply(turn).multiply(undo)
  }
  ;(w.afterHands ??= []).push(follow)
}
