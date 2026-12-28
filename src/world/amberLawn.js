import { Vector3 } from 'three'
import { carryFish, redFlower, blueCalyx } from './amberGifts.js'
import { plant } from './acting.js'
import { lawnSupports, palmTarget } from './lawnSupports.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { person } from './people.js'
import { fitRecliningFigure } from './eggReclining.js'

// Only the low face between the two people on the grass can be seen.
// Lay the hidden body along the path behind them.
function reclining(w, o, house) {
  fitRecliningFigure(w, o, house, {
    centre: [-0.72, 5.27],
    along: [0, 1],
    heels: [
      [-0.22, 4.39],
      [-0.76, 4.58],
    ],
    wrists: [
      [0.12, 0.38, 5.89],
      [-1.62, 0.09, 6.55],
    ],
    yaw: -2.055,
    name: 'Лицо в траве у янтарного дома',
  })
}

// Wrist, finger direction, palm normal, and elbow pole. The fish rests
// on the upturned hand of the person seen from behind at the door.
const gestures = {
  1: [
    [
      [-0.35, 0.93, 0.13],
      [-0.2, -1, 0.35],
      [1, 0, 0],
      [-1, 0, -0.6],
    ],
    [
      [0.41, 1.19, 0.39],
      [0.56, 0.18, 0.84],
      [0, 1, 0],
      [0.54, -1, -0.22],
    ],
  ],
  3: [
    [
      [-0.43, 0.43, 0.29],
      [-0.77, 0.08, 0.6],
      [0, -1, 0],
      [-1, -0.66, 0.1],
    ],
  ],
  5: [
    [
      [-0.32, 1.05, 0.34],
      [0.05, -0.64, 0.87],
      [1, 0, 0],
      [-1, 0, -0.45],
    ],
    [
      [0.32, 0.93, 0.14],
      [0.04, -1, 0.17],
      [-1, 0, 0],
      [1, 0, -0.62],
    ],
  ],
  6: [
    [
      [-0.43, 1.02, 0.34],
      [-0.43, 0.33, 0.86],
      [0, 1, 0],
      [-1, -1, 0.14],
    ],
    [
      [0.57, 0.79, 0.28],
      [0.9, -0.46, 0.35],
      [0, -1, 0],
      [0.64, 0.67, -1],
    ],
  ],
}

function onBank(w, o, j) {
  const { arms } = o.actor.body
  const targets = gestures[j].map(([at, forward, normal, pole], i) => {
    const arm = arms[i]
    const roll = j === 3 ? 1.48 : j === 6 ? 0.23 : -0.07
    return { ...arm, pole, hand: palmTarget(arm, roll, at, forward, normal) }
  })
  lawnSupports(w, o, ({ b }) => {
    for (const { id, finger, shoulder, elbow, wrist, hand, pole } of targets) {
      b[id + 2].copy(hand)
      b[finger].copy(hand)
      plant(b, id, shoulder, elbow, wrist, b[2], hand, pole)
    }
  })
  if (j === 1) carryFish(w, o, targets[1].hand)
  if (j === 3) blueCalyx(w, o)
  if (j === 6) {
    redFlower(w, o, targets[0].hand)
    // Both fixed hands of the kneeling figure reach the walking lane,
    // well outside the cylinder around the hips.
    o.actor.pathObstacles = targets.map(({ knuckle, hand }) => new Vector3(...knuckle).applyMatrix4(hand))
  }
}

// Keep the original registration order around the two people in the door.
const positions = {
  1: ['stand', -1.76, 3.81, -2.12],
  2: ['open', -0.72, 5.27, 0, reclining],
  3: ['sit', 0.53, 6.84, 0.08],
  5: ['stand', 2.38, 5.66, -0.79],
  6: ['kneel', -3.05, 6.35, 0.1],
}

export function amberLawn(w, house, j) {
  const [pose, dx, dz, yaw, fit] = positions[j]
  const o = person(w, 1057 + (j % 3) * 11, 772 + (j % 4) * 4, 1.67, yaw, pose, j % 3)
  const x = house.position.x + dx
  const z = house.position.z + dz
  o.position.set(x, w.ground ? terrainY(w.ground, x, z) : height(x, z), z)
  o.actor.carrier = true
  if (fit) fit(w, o, house)
  else onBank(w, o, j)
  const block = w.blocks?.[o.actor.collider]
  if (block) {
    block[0] = x
    block[1] = z
  }
  return o
}
