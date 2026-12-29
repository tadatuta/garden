import { fitFishBearer } from './amberFish.js'
import { fitCalyx, blueCalyx } from './amberCalyx.js'
import { fitLeaning } from './amberLeaning.js'
import { fitFlower } from './amberFlower.js'
import { Vector3 } from 'three'
import { carryFish, redFlower } from './amberGifts.js'
import { fitEggShoulders } from './eggShoulders.js'
import { lawnSupports } from './lawnSupports.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { person } from './people.js'
import { fitGrass } from './amberGrass.js'

function onBank(w, o, house, j, fit) {
  const targets = o.actor.body.arms.map((arm) => ({ ...arm }))
  const move = fit(w, o, house, targets)
  lawnSupports(w, o, move)
  // The reach across the sitter and the counter-turn of the seated
  // torso both pull the clavicle away from the rib cage in the bind pose.
  o.updateWorldMatrix(true, false)
  move(o.actor, 0, house.position)
  fitEggShoulders(o, w.cpu ? 24 : 32, j === 6 ? targets[1] : undefined)
  if (j === 1) carryFish(w, o, targets[1].hand)
  if (j === 3) blueCalyx(w, o)
  if (j === 6) {
    redFlower(w, o, targets[0].hand)
    // Both hands of the kneeling figure reach the walking lane,
    // well outside the cylinder around the hips.
    o.actor.pathObstacles = targets.map(({ knuckle, hand }) => new Vector3(...knuckle).applyMatrix4(hand))
  }
}

// Keep the original registration order around the two people in the door.
const positions = {
  1: ['stand', -1.76, 3.81, -2.12, fitFishBearer],
  2: ['open', -1.46, 5.76, 0, fitGrass],
  3: ['sit', 0.53, 6.84, 0.08, fitCalyx],
  5: ['stand', 1.88, 6, -0.79, fitLeaning],
  6: ['kneel', -3.05, 6.35, 0.1, fitFlower],
}

export function amberLawn(w, house, j) {
  const [pose, dx, dz, yaw, fit] = positions[j]
  const o = person(w, 1057 + (j % 3) * 11, 772 + (j % 4) * 4, 1.67, yaw, pose, j % 3)
  const x = house.position.x + dx
  const z = house.position.z + dz
  o.position.set(x, w.ground ? terrainY(w.ground, x, z) : height(x, z), z)
  o.actor.carrier = true
  if (j === 2) fit(w, o, house)
  else onBank(w, o, house, j, fit)
  const block = w.blocks?.[o.actor.collider]
  if (block) {
    block[0] = x
    block[1] = z
  }
  return o
}
