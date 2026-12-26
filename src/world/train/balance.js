import * as T from 'three'
import { accents, resonator } from '../chorus.js'

// The living offerings shift their weight. Both palms follow
// the moving rush ring. The fingertips close just after the tail snaps.
export function carryFish(model, sound, period, beat) {
  return (w, rider) => {
    const fish = model(w)
    const a = rider.actor,
      { face } = a.body
    const pad = new T.Vector3(0, 1.13 * face.h, -0.065 * face.h).applyMatrix4(face.frame)
    const crown = new T.Vector3(),
      dest = crown.clone(),
      axis = crown.clone()
    const rot = new T.Quaternion(),
      twist = new T.Quaternion(),
      delta = crown.clone()
    const down = new T.Vector3(0, 1, 0)
    rider.add(fish)
    fish.scale.setScalar(0.81 / rider.scale.y)
    // The fish lies along the direction of travel. Keep the nose clear of
    // the horse's ears as the bearer looks from side to side.
    function balance() {
      crown.copy(pad).applyMatrix4(a.b[face.slot])
      fish.position.copy(crown)
      const up = axis.set(0, 1, 0).transformDirection(face.frame).transformDirection(a.b[face.slot])
      up.lerp(down, 0.64).normalize()
      fish.quaternion.setFromUnitVectors(down, up)
      twist.setFromAxisAngle(down, -Math.PI / 2)
      fish.quaternion.multiply(twist)
    }
    balance()
    const tail = fish.getObjectByName('Хвост щуки')
    const gasps = tail
      ? resonator(w, sound, tail, [-0.226, 0.017, 0])
      : resonator(w, sound, fish, [0.66, 0.277, 0])
    w.animate.push(accents(w, sound, gasps, period, [beat]))
    const hands = a.body.arms.map(({ wrist, elbow }) => {
      return new T.Vector3().fromArray(wrist).sub(new T.Vector3().fromArray(elbow)).normalize()
    })
    a.carry = (d, wrist, target) => {
      if (d < 0) balance()
      const load = a.character.braced
      // In rider space -X is the near side. The lower hands support the
      // two sides of the belly, keeping forearms clear of the temples.
      dest.set(d * (0.189 - 0.009 * load), -0.071 - 0.009 * load, d * 0.146 + 0.049).add(crown)
      axis.set(-d * (0.144 + 0.031 * load), 1, 0.21 * d).normalize()
      rot.setFromUnitVectors(hands[d < 0 ? 0 : 1], axis)
      delta.fromArray(wrist).applyQuaternion(rot)
      target.makeRotationFromQuaternion(rot).setPosition(dest.sub(delta))
    }
  }
}
