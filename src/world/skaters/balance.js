import { Quaternion, Vector3 } from 'three'
import { plant } from '../acting.js'

// Both skates use the same clock as their riders' voices. Keep the
// scripted look in the moving frame, even on the tightest turns.
export function balance(a, target) {
  const { character: role, o } = a
  const point = new Vector3(...target),
    focus = new Vector3()
  a.ice = { point, beat: 0 }
  a.focusTarget = () => focus.copy(point).applyMatrix4(o.matrixWorld)
  a.study = (t) => {
    const [period, at] = role.cue
    const raw = t - at
    const local = raw - period * Math.floor((raw + 4) / period)
    const cue = role.phrase(local, a.ice.beat)
    a.ice.effort = cue.reach
    // The outer shin takes the weight before the return stroke. The
    // rider contracts both forearms while hanging on to the crossbar.
    const load = a.glide?.swing ?? 0
    const planes = a.b[27].elements
    planes[12] = a.glide ? Math.max(0, -load) : 0.42
    planes[13] = a.glide ? Math.max(0, load) : 0.42
    planes[14] = a.glide ? cue.reach * role.hand : 0.38 + 0.62 * cue.reach
    planes[15] = a.glide ? -4 : -5
    return cue
  }
}

// The crossbar rests just inside each hooked hand. Solve a two-link
// chain from the shoulder to the moving wrist, leaving finger flexion
// independent of the pole used by the elbow.
export function hold(a, arm, at, axis, pole) {
  const { d, id, elbow, wrist, shoulder, finger, knuckle } = arm
  const root = new Vector3(...wrist),
    rest = new Vector3(...knuckle).sub(root).normalize()
  const direction = new Vector3(...axis).normalize()
  // Match the hand sculpt's palm plane, including its small rest roll.
  const inward = new Vector3(-d, 0, 0.18)
  inward
    .addScaledVector(rest, -rest.dot(inward))
    .normalize()
    .applyAxisAngle(rest, -0.07 * d)
  const hinge = rest.clone().cross(inward)
  const turn = new Quaternion().setFromUnitVectors(rest, direction)
  const down = new Vector3(0, -1, 0)
  down.addScaledVector(direction, -down.dot(direction)).normalize()
  const flat = inward.applyQuaternion(turn)
  const twist = Math.atan2(direction.dot(flat.clone().cross(down)), flat.dot(down))
  turn.premultiply(new Quaternion().setFromAxisAngle(direction, twist))
  const offset = root.clone().applyQuaternion(turn)
  const hook = new Vector3(...at)
  const grip = hook
    .clone()
    .addScaledVector(direction, -0.057)
    .addScaledVector(down, a.pose === 'bend' ? -0.057 : -0.048)
  const seat = new Vector3()
  const target = a.b[id + 2]
  const joint = new Vector3(...knuckle),
    bend = new Vector3()
  const bar = {
    arm,
    grip,
    hook,
    place(delta) {
      target.makeRotationFromQuaternion(turn)
      seat.copy(grip).sub(offset)
      if (delta) seat.add(delta)
      target.setPosition(seat)
      plant(a.b, id, shoulder, elbow, wrist, a.b[2], target, pole)
      const curl = a.b[finger].makeRotationAxis(hinge, 1.03 + 0.112 * a.ice.effort)
      curl.setPosition(bend.copy(joint).multiplyScalar(-1).applyMatrix4(curl).add(joint))
      a.b[finger].premultiply(target)
    },
  }
  return bar
}

// Crossings on simulation time, with no replay after a jump or a pause.
export function accents(w, a, events) {
  const [period, at] = a.character.cue
  const p = new Vector3()
  let last
  return (t) => {
    if (w.pitSound && last < t && t - last < 0.37) {
      for (const [dt, kind, prop, local] of events) {
        const beat = at + dt
        if (Math.floor((t - beat) / period) === Math.floor((last - beat) / period)) continue
        prop.updateMatrix()
        p.fromArray(local).applyMatrix4(prop.matrix)
        w.pitSound(p.x, p.z, kind, p.y)
      }
    }
    last = t
  }
}
