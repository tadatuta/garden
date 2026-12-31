import { Vector3 } from 'three'
import { bareback } from './seat.js'
import { lapisBird } from './lapisBird.js'
import { pied } from './pied.js'
import { sable } from './sable.js'
import { rook } from './rook.js'
import { coal, react as twitch } from './coal.js'
import { crescent, react as blow } from './crescent.js'
import { malt } from './malt.js'
import { boughRider } from './boughRider.js'
import { honey, react as wicker } from './honey.js'
import { white, rear, settle } from './levade.js'

// Give the blue bird the index left by the redundant pillion rider.
// The others keep the same glance, skin variation and movement seeds.
function offering(w, rider, group) {
  group.add(lapisBird(w))
}
// Register both birds before the next group. Their two regular slots
// replace the former passenger and jay, preserving the subsequent cast.
function rightHand(w, rider, group) {
  group.add(pied(w))
}
function roost(w, blue, group) {
  const magpie = group.children[2]
  group.add(blue, magpie)
  const { actor: a } = group.children[1]
  a.freeLook = false
  const { position: p, joints: j } = a.o.geometry.attributes
  const crown = new Vector3(),
    v = new Vector3()
  // Once in the bind pose. The short curls are rigid on the head, and
  // their highest point is different on the two levels of detail.
  let high = -Infinity
  for (let i = 0; i < p.count; i++) {
    if (j.getX(i) !== 3 || j.getY(i) !== 2) continue
    v.fromBufferAttribute(p, i).applyMatrix4(a.b[29])
    if (v.y > high) {
      high = v.y
      crown.fromBufferAttribute(p, i)
    }
  }
  blue.rotation.y = 0.131
  magpie.rotation.y = -0.157
  function balance() {
    blue.position.copy(crown).applyMatrix4(a.b[3]).applyMatrix4(a.o.matrix)
    blue.position.y -= 0.005
    magpie.position.copy(a.perch).applyMatrix4(a.b[15]).applyMatrix4(a.o.matrix)
    blue.updateWorldMatrix(false, false)
    magpie.updateWorldMatrix(false, false)
  }
  ;(w.afterHands ??= []).push(balance)
}

function join(w, members) {
  const [white, , chestnut, last] = members
  roost(w, white.group.children[2], last.group)
  for (const { group } of members) group.children[1].actor.trackMount = true
  // The flanks are covered by the default walking capsules. The tip
  // of the plume and both sets of horns project beyond those ends.
  white.actor.beast.bounds = [
    [1.67, 0, 0.494, 2.87],
    [-1.63, 0, 0.385, 2.6],
    [-2.19, 0, 0.315, 2.85],
    [0.59, -0.41, 0.34, 4.23],
    [0.59, 0.41, 0.34, 4.23],
  ]
  chestnut.actor.beast.bounds = [
    [1.91, 0, 0.431, 4.22],
    [2.49, 0, 0.412, 4.23],
    [2.91, 0, 0.272, 4.21],
  ]
  last.actor.beast.bounds = [
    [-1.23, 0.36, 0.366, 3.27],
    [-1.72, 0, 0.331, 2.48],
  ]
}
const formation = {
  count: 4,
  outside: 1.0,
  span: 1.47,
  scale: 0.585,
  frequency: 4.76,
  reach: 3.09,
  tail: 2.61,
  settle,
  join,
}
// The four riders lean back with the raised forelegs. Allow the inner
// thigh to follow the arched barrel without lowering the head or hands.
const contact = (rider, mount, coat) => bareback(rider, mount, coat, 0.077)
const line = { formation, contact, order: 8.45, solo: true, kind: 'horse' }
export const four = [
  {
    ...line,
    name: 'Белый зверь с ветвистым рогом',
    side: -1.5,
    kind: 'stag',
    tint: 0xeee4c4,
    finish: white,
    react: rear,
    riderKind: 0,
    ahead: boughRider,
    offering,
  },
  {
    ...line,
    name: 'Буланый конь со светлым хвостом',
    side: -0.5,
    tint: 0xc19a71,
    finish: honey,
    react: wicker,
    riderKind: 2,
    ahead: malt,
  },
  {
    ...line,
    name: 'Гнедой с дугами рогов',
    side: 0.5,
    tint: 0x8a4729,
    riderKind: 1,
    finish: crescent,
    react: blow,
    ahead: sable,
  },
  {
    ...line,
    name: 'Вороной с приподнятым хвостом',
    side: 1.5,
    tint: 0x332b20,
    riderKind: 2,
    finish: coal,
    react: twitch,
    ahead: rook,
    offering: rightHand,
  },
]
