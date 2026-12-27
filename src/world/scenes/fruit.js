import { actorAt, study } from '../acting.js'
import { pulse } from '../rig.js'
import { point } from '../../cove/studio.js'

export default function (w) {
  const at = (j) => [688 + 11 * j, 624 - 6 * Math.sin(j)]
  const swimmer = (j, target, cue) => study(w, ...at(j), (t) => cue(t % 15.2), target)
  const berry = w.banks?.fruit?.getObjectByName('Тёмное соплодие · купальщики')
  const upperLobe = point(1591, 1178, 5.45).sub(point(1598, 1388, 5.24))
  const worldPoint = upperLobe.clone()
  const berryFocus = () => berry?.localToWorld(worldPoint.copy(upperLobe))

  // The middle swimmer notices the berry, then a glance carries the reaction along the group.
  swimmer(0, actorAt(w, ...at(1)), (t) => {
    const stem = pulse(t, 0.72, 1.48, 2.28, 3.24)
    const reply = pulse(t, 2.77, 3.43, 4.21, 5.37)
    return {
      pitch: -0.046 * stem,
      yaw: 0.061 * reply,
      fix: 0.47 * reply,
      brow: 0.22 * stem,
      smile: 0.14 * reply,
      breath: 0.26 * stem,
    }
  })
  swimmer(1, berryFocus, (t) => {
    const glance = pulse(t, 1.71, 2.41, 3.18, 4.37)
    const smile = pulse(t, 2.53, 3.24, 4.39, 5.72)
    return {
      yaw: -0.054 * glance,
      fix: 0.54 * glance,
      squint: 0.12 * glance,
      brow: 0.13 * glance,
      smile: 0.18 * smile,
      breath: -0.17 * smile,
    }
  })
  swimmer(2, actorAt(w, ...at(6)), (t) => {
    const wait = pulse(t, 3.42, 4.29, 5.03, 6.15)
    const release = pulse(t, 4.81, 5.41, 5.93, 7.23)
    return {
      pitch: -0.032 * wait,
      fix: 0.39 * wait,
      part: 0.13 * release,
      brow: 0.16 * wait,
      smile: 0.1 * release,
      breath: 0.22 * wait - 0.16 * release,
    }
  })

  // This is the same swimmer visible behind the couple in the cove.
  // Keep the rustle and the rocking motion on the articulated shell.
  const shell = w.cove?.getObjectByName('Синяя скорлупа')
  if (!shell) return
  shell.userData.foley = {
    profile: ['silk', 11, 0.064, 11, 0.79, 'brush'],
    point: point(1712, 843, 9.62).sub(point(1712, 943, 10.05)).toArray(),
  }
  const y = shell.position.y
  w.animate.push((t) => {
    shell.position.y = y + 0.0165 * Math.sin(1.58 * t)
    shell.rotation.z += 0.021 * Math.sin(1.58 * t - 0.77)
    shell.rotation.x = 0.012 * Math.sin(1.1 * t)
  })
}
