import { Group } from 'three'
import { accents } from '../chorus.js'
import { terrainY } from '../grove.js'
import { height, X, Z } from '../map.js'
import { supine } from './supine.js'
import { pearl } from './pearl.js'
import { spike } from './spike.js'

// Under the mirror on the right wing (1546–1689, 824–920 on the atlas).
// Leave the two silhouettes almost superimposed in front view. Walk around
// the crown to distinguish the dark coil from its ivory counterpart.
export function hounds(w) {
  const root = new Group()
  root.name = 'На склоне под зеркалом'
  const x = X(1619),
    z = Z(891)
  const surface = (a, b) => (w.ground ? terrainY(w.ground, a, b) : height(a, b))
  const y = surface(x, z)
  const floor = (a, b) => surface(x + a, z + b) - y
  root.position.set(x, y, z)
  w.scene.add(root)

  const man = supine(w, root, floor)
  // The skin is posed first. Let each muzzle ride the local rise of the
  // throat between breaths, without moving the paws or the shoulders.
  const near = pearl(w, root, floor, man.userData.contacts.near)
  const far = spike(w, root, floor, man.userData.contacts.far)
  // Put the intake before the human answer. Delay the plate noise until
  // the muzzle turns back. The existing voices of the throne run independently.
  const cue = (key, part, at, point) => {
    const fire = accents(w, key, part, 18, [at], point)
    w.animate.push(fire)
    return w.accents[key].emitter
  }
  const { mouth } = man.userData
  const catchBreath = cue('gasp', man, 3.14, mouth.toArray())
  const exhale = cue('spent', man, 10.83, mouth.toArray())
  // Both cues must keep tracking the lips while a sound is already playing.
  catchBreath.point = exhale.point = mouth
  cue('ruff', near.userData.mouth, 2.22, [0, 0, 0])
  cue('rumble', near.userData.mouth, 9.23, [0, 0, 0])
  cue('links', near.userData.rings, 2.46, [0, 0, 0])
  cue('whiskers', far.userData.mouth, 4.49, [0, 0, 0])
  cue('plates', far.userData.plates, 12.57, [0, 0, 0])

  // Match the three low silhouettes and the two coils. Open ground
  // beyond the head lets the walker inspect both profiles from the side.
  for (const [a, b, r] of [
    [-1.89, 0, 0.366],
    [-1.24, 0, 0.415],
    [-0.53, 0, 0.53],
    [0.33, 0, 0.596],
    [1.029, 0, 0.512],
    [1.624, 0, 0.317],
    [-2.012, 1.04, 0.382],
    [-1.147, 1.064, 0.541],
    [-0.378, 1.043, 0.554],
    [0.31, 0.98, 0.502],
    [0.817, 0.559, 0.39],
    [-1.466, -1.047, 0.526],
    [-0.732, -1.049, 0.558],
    [0.112, -0.96, 0.592],
    [0.785, -0.618, 0.46],
  ])
    w.block(x + a, z + b, r)
  return { man, near, far, root }
}
