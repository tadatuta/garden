import { limbs, torso } from './clearance.js'

// The clearance pass must see the fitted pose while redirecting neighbours.
// Keep the verified contacts on the shell and ground after that pass.
// Preserve the individual expression, gaze and breathing controls in 27–31.
export function supportedPose(w, actor, fit) {
  const { b, update } = actor
  const saved = b.slice(1, 27).map((joint) => joint.clone())
  actor.update = (a, t, eye, distance) => {
    update(a, t, eye, distance)
    fit(a, t, eye)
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
