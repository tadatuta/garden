import { Euler, Matrix4, Vector3 } from 'three'
import { limbs, torso } from './clearance.js'

// The clearance pass must see the fitted pose while redirecting neighbours.
// Keep the verified contacts on the shell and ground after that pass.
// Preserve the individual expression, gaze and breathing controls in 27–31.
export function supportedPose(w, actor, fit, ...planes) {
  const { b, update } = actor
  const elbows = planes.map(([index, ...angles]) => elbowPlane(b, actor.body.arms[index], ...angles))
  const saved = b.slice(1, 27).map((joint) => joint.clone())
  actor.update = (a, t, eye, distance) => {
    update(a, t, eye, distance)
    fit(a, t, eye)
    for (const settle of elbows) settle()
    for (let i = 1; i <= 26; i++) saved[i - 1].copy(b[i])
  }
  ;(w.afterHands ??= []).push((t) => {
    if (actor.last !== t) return
    for (let i = 1; i <= 26; i++) b[i].copy(saved[i - 1])
    // makeRoom may have tilted the temporary chest. Restore its collision
    // volumes together with the final bones and limb outlines.
    torso(actor)
    limbs(actor)
  })
}

// Swivel the whole bent arm around its shoulder–wrist axis. A small
// second rotation about the wrist lets the shoulder blade glide across
// the ribs in the tightest poses. Both segments keep their length and
// the hand remains fixed in the grip chosen by the portrait.
function elbowPlane(b, { id, shoulder, wrist }, swivel, x = 0, y = 0, z = 0) {
  const glide = new Matrix4().makeRotationFromEuler(new Euler(x, y, z))
  const transform = new Matrix4()
  const joint = new Vector3()
  const axis = new Vector3()
  return () => {
    joint.fromArray(wrist).applyMatrix4(b[id + 1])
    axis.fromArray(shoulder).applyMatrix4(b[id]).sub(joint).normalize()
    transform.makeRotationAxis(axis, -swivel).premultiply(glide)
    axis.copy(joint).applyMatrix4(transform)
    transform.setPosition(joint.sub(axis))
    b[id].premultiply(transform)
    b[id + 1].premultiply(transform)
  }
}
