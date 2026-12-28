import { westHanger } from './westHanger.js'
import { westDome } from './westDome.js'
import { westCrawler } from './westCrawler.js'
import { westAudience } from './westAudience.js'
import { edgeFlight } from './edgeFlight.js'
import { edgeBlackbird } from './edgeBlackbird.js'
import { edgeShadow } from './edgeShadow.js'
import { edgeBirdSeat } from './edgeBirdSeat.js'
import { edgePear } from './edgePear.js'
import { edgeListener } from './edgeListener.js'
import { edgeReach } from './edgeReach.js'
import { edgeApple } from './edgeApple.js'
import { grapeBearer } from './grapeBearer.js'
import { shellLegs } from './shellLegs.js'
import { shellLean } from './shellLean.js'
import { shellUpturned } from './shellUpturned.js'
import { shellTube } from './shellTube.js'
import { shellFriend } from './shellFriend.js'
import { shellFlower } from './shellFlower.js'
import { roseShell, roseTube, roseThorn } from './roseShell.js'
import { lawnStrawHat } from './lawnStrawHat.js'
import { lawnListener } from './lawnListener.js'
import { lawnCherry } from './lawnCherry.js'
import { mottledFruit, tornFruit } from './lawnFruit.js'
import { bluePale } from './bluePale.js'
import { blueHidden } from './blueHidden.js'
import { blueLeftProfile } from './blueLeftProfile.js'
import { blueCheek } from './blueCheek.js'
import { blueClosed } from './blueClosed.js'
import { blueHigh } from './blueHigh.js'
import { blueCurls } from './blueCurls.js'
import { blueFair } from './blueFair.js'
import { bluePeering } from './bluePeering.js'
import { bluePointer } from './bluePointer.js'
import { blueCrowned } from './blueCrowned.js'
import { blueRim } from './blueRim.js'
import { blueVessel } from './blueVessel.js'
import { blueDrinker } from './blueDrinker.js'
import { blueFisher } from './blueFisher.js'
import { blueProfile } from './blueProfile.js'
import { blueGrapes } from './blueGrapes.js'
import { blueCherry } from './blueCherry.js'
import { lawnFish } from './lawnFish.js'
import { blueHandstand } from './blueHandstand.js'
import { blueInverted } from './blueInverted.js'
import { blueTaster } from './blueTaster.js'
import { blueFruit, fruitStalk } from './blueFruit.js'
import { footbird } from './footbird.js'
import { restByOwl } from './owlRest.js'
import { offerCherry } from './owlCherry.js'
import { owlLeft } from './owlLeft.js'
import { owlRight } from './owlRight.js'
import { plum, cherry, roseCup, shoots } from './owlFruit.js'
import { nightOwl } from './nightOwl.js'
import { amberLawn } from './amberLawn.js'
import { fitAmberPointer } from './amberPointer.js'
import { fitAmberProfile } from './amberProfile.js'
import { fitAmberLeft } from './amberLeft.js'
import { fitAmberMiddle } from './amberMiddle.js'
import { fitAmberRight } from './amberRight.js'
import { amberHouse, chamberLight } from './amberHouse.js'
import { fruitTree } from './grove.js'
import * as T from 'three'
import { Model, ink, blue, teal, coral, pink, ivory, gold, cream, brown } from './art.js'
import { base, X, Z } from './map.js'
import { radial } from '../forms.js'
import { blade } from '../land.js'

import { person } from './people.js'
import { bird } from './fauna.js'
import { bind } from './rig.js'
import { bramble, berry, thorn, glass } from './fruits.js'
const red = 0xa33121,
  leaf = 0x576527
function cherries(m, x, y, z, s) {
  for (const d of [-1, 1]) {
    m.curl(
      [
        [x + d * s * 0.84, y, z],
        [x + d * s * 0.57, y + s * 1.65, z],
        [x, y + s * 2.91, z],
      ],
      [0.024, 0.016, 0.009],
      leaf
    )
    m.oval([x + d * s * 0.84, y, z], [s, s * 1.185, s], red)
    m.oval(
      [x + d * s * 0.84 - 0.46 * s, y + 0.58 * s, z + s * 0.76],
      [0.158 * s, 0.214 * s, 0.079 * s],
      pink,
      [],
      8
    )
  }
}
function tent(w) {
  const m = new Model(w, 997, 661, 'Красный шатёр')
  for (const d of [-1, 1]) {
    m.curl(
      [
        [2.13 * d, -0.18, 0],
        [1.47 * d, 2.31, 0],
        [0.62 * d, 4.69, 0],
        [-0.13 * d, 6.73, 0],
        [-0.94 * d, 7.67, 0],
      ],
      [0.748, 0.612, 0.43, 0.32, 0.006],
      0xaa3820
    )
    for (let j = 0; j < 5; j++) {
      const y = 2.11 + j * 0.956,
        x = d * (2.08 - y * 0.31)
      m.curl(
        [
          [x, y, -0.16],
          [x + 0.84 * d, y + 0.28, -0.16],
          [x + 1.36 * d, y + 0.917, -0.21],
        ],
        [0.361, 0.19, 0.009],
        red
      )
    }
  }
  // The jay grips a fork which grows from the crosspiece of the tent.
  for (const d of [-1, 1])
    m.curl(
      [
        [0.423, 5.269, 0],
        [-0.68, 5.344, -0.27],
        [-1.8, 5.536, -0.72 + d * 0.246],
        [-2.36, 5.772, -0.77 + d * 0.316],
      ],
      [0.228, 0.214, 0.108, 0.009],
      red,
      16,
      10
    )
  m.place(1, 0)
  const b = new Model(w, 974, 655, 'Птица с красной ягодой')
  bird(b, 0xc29455, blue, brown, 'jay')
  bind(b.oval([0.958, 0.899, 0], [0.069, 0.087, 0.069], red), 3)
  b.place(2.08, 3.26, 0, base(997, 661) + 5.61)
  for (let i = 0; i < 11; i++)
    person(
      w,
      976 + (i % 5) * 11,
      659 - Math.floor(i / 5) * 9,
      1.94,
      w.r(-0.86, 0.86),
      i % 3 ? 'lift' : 'open',
      i % 3
    )
}
export function citrine(w) {
  const m = new Model(w, 1077, 745, 'Янтарный дом')
  amberHouse(m)
  const house = m.place(1, 0, 2.67)
  // The translucent skirt hangs from the crown above the upper opening.
  w.after.push(() => {
    const skirt = new T.Mesh(new T.CylinderGeometry(2.62, 2.84, 0.42, 42, 1, true), w.film)
    skirt.name = 'Прозрачный козырёк янтарного дома'
    skirt.position.y = 8.43
    house.add(skirt)
  })
  for (const [j, fit] of [fitAmberLeft, fitAmberMiddle, fitAmberRight].entries()) {
    const o = person(w, 1065 + j * 11, 764, 1.21, 0, 'sit', j, house.position.y + 6.32)
    fit(w, o, house)
    chamberLight(w, o, j === 1 ? 0.46 : 0.94)
  }
  for (let j = 0; j < 7; j++) {
    if (j === 0) {
      const o = person(w, 1057, 772, 1.67, 0.14, 'point', 0, house.position.y + 0.64)
      fitAmberPointer(w, o, house)
      chamberLight(w, o, 0.61)
    } else if (j === 4) {
      const o = person(w, 1068, 772, 1.67, -0.43, 'reach', 1, house.position.y + 0.64)
      o.position.copy(house.position).add(new T.Vector3(-0.59, 0.64, 2.21))
      fitAmberProfile(w, o, house)
      chamberLight(w, o, 1)
    } else amberLawn(w, house, j)
  }
  const jar = new Model(w, 1194, 750, 'Хрустальный сосуд')
  jar.lathe(
    [0, 0, 0],
    [
      [0.08, 0],
      [1.91, 0.25],
      [1.93, 0.52],
      [1.75, 0.83],
      [0.39, 0.72],
    ],
    teal,
    29
  )
  jar.ring([0, 0.83, 0], 1.72, 0.046, cream)
  jar.wash(
    jar.oval([0, 2.83, 0], [1.439, 2.37, 1.34], 0xd48661, [0, 0, -0.19], 34),
    [1163, 712, 50, 65],
    0.76
  )
  jar.oval([0.59, 5.26, 0], [1.02, 0.39, 0.87], pink, [], 21)
  thorn(jar, 0.61, 5.41, -0.11, 1.34)
  jar.place(1, -0.12, 1.37)
}

export function owl(w) {
  nightOwl(w)
  const cup = roseCup(w)
  shoots(w)
  for (const j of [-1, 1]) {
    const carrier = person(w, 1268 + 6 * j, 747, 2.01, j * 1.54, 'open', j > 0 ? 2 : 1)
    carrier.position.copy(cup.position).add(new T.Vector3(0.43 * j, 0, 0.06 * j))
    carrier.actor.carrier = true
    const hold = (j < 0 ? owlLeft : owlRight)(w, carrier)
    carrier.actor.gift = cherry(w, 1268 + 6 * j, 747, 0.165, hold)
    const baseBlock = w.blocks?.[carrier.actor.collider]
    if (baseBlock) {
      baseBlock[0] = carrier.position.x
      baseBlock[1] = carrier.position.z
    }
    const o = person(w, 1268 + 9 * j, 742, 1.89, 0, 'open', 0)
    if (j < 0) {
      restByOwl(w, o)
      o.actor.plum = plum(w, o)
    } else {
      const grip = offerCherry(w, o)
      w.owlGrip = grip
      cherry(w, 1277, 742, 0.111, grip.cherry)
    }
    const block = w.blocks?.[o.actor.collider]
    if (block) {
      block[0] = o.position.x
      block[1] = o.position.z
    }
  }
}
function orchard(w) {
  const { r } = w
  const u = 1139,
    v = 612
  for (let j of [-1, 1]) person(w, u + j * 8, v, 1.84, -j * 1.42, 'open', j > 0 ? 1 : 0)
  glass(w, u, v, base(u, v) + 1.43, 2.41, true)
  for (const [x, z] of [
    [1170, 586],
    [1231, 600],
    [1340, 633],
    [1318, 596],
    [446, 823],
    [467, 791],
    [1356, 871],
  ]) {
    const m = new Model(w, x, z, 'Плодовое дерево')
    fruitTree(m, r)
    m.place(1, 0, 0.27)
  }
  for (let i = 0; i < 17; i++)
    person(
      w,
      r(1201, 1323),
      r(598, 645),
      r(1.53, 1.86),
      r(-2, 2),
      ['lift', 'sit', 'reach', 'kneel', 'open'][i % 5],
      i % 4
    )
}
function pods(w) {
  let crown, offer, rose
  for (const [u, v, count] of [
    [621, 929, 4],
    [855, 877, 4],
    [949, 848, 2],
  ]) {
    if (u === 855) blueFruit(w)
    else if (u === 621) {
      rose = roseShell(w)
      roseTube(w)
      roseThorn(w)
    }
    for (let i = 0; i < count; i++) {
      const o = person(
        w,
        u - 14 + i * 10,
        v + 9 + 4 * (i % 2),
        1.81,
        -1.14 + 0.63 * i,
        i % 2 ? 'sit' : 'kneel',
        i % 3
      )
      if (u === 621 && i === 0) shellLean(w, o, rose)
      if (u === 621 && i === 1) shellUpturned(w, o)
      if (u === 621 && i === 2) shellTube(w, o)
      if (u === 621 && i === 3) shellLegs(w, o)
      if (u === 855 && i === 0) blueTaster(w, o)
      if (u === 855 && i === 1) offer = blueCherry(w, o)
      if (u === 855 && i === 2) blueInverted(w, o)
      if (u === 855 && i === 3) crown = blueHandstand(w, o)
      if (u === 949 && i === 0) fruitStalk(w, crown, blueGrapes(w, o))
      if (u === 949 && i === 1) blueProfile(w, o, (out) => out.copy(offer.fruit()))
    }
  }
  // The ochre fruit is carried, with no people inside. Use those two
  // former slots for the seated pair at the west edge of the procession.
  westAudience(w, 493)
  westAudience(w, 494)
  let drink
  for (let i = 0; i < 4; i++) {
    const o = person(w, 881 + i * 13, 846, 1.81, 0.319 * i, 'lift', i % 3)
    if (i === 0) drink = blueDrinker(w, o)
    if (i === 1) blueVessel(w, o, drink.grip)
    if (i === 2) blueCrowned(w, o)
    if (i === 3) blueRim(w, o)
  }
  lawnFish(w)
  const b = new Model(w, 1026, 930, 'Земляника')
  berry(b, 0, 1.81, 0, 1.967, 269)
  b.place(1, 0.16, 1.63)
  person(w, 1020, 950, 2.01, -0.41, 'sit', 1)
  person(w, 995, 930, 1.94, 0.71, 'bend', 0)
  person(w, 1058, 933, 1.92, -1.29, 'bend', 2)
  const p = new Model(w, 1071, 963, 'Плод с длинными тычинками')
  p.oval([0, 1.09, 0], [1.51, 1.51, 1.48], pink)
  radial(13, (dx, dz, a, i) => {
    p.oval(
      [dx * 1.21, 1.27, dz * 1.21],
      [0.55, 1.41, 0.29],
      i % 3 ? coral : 0x893947,
      [0.46, a, 0.19],
      13
    )
    p.curl(
      [
        [0, 1.1, 0],
        [1 + dx * 0.517, 0.67, dz * 1.67],
        [2.1 + dx * 0.913, 0.23, dz * 1.789],
      ],
      [0.044, 0.027, 0.017],
      cream,
      10
    )
    p.oval([2.1 + dx * 0.913, 0.237, dz * 1.789], [0.109, 0.136, 0.109], blue, [], 8)
  })
  p.place(1, -0.12, 1.31)
}

const grottoU = 1305,
  grottoV = 939

// The eastern wall also borders the landing beneath the gaming table.
export function grottoWalls(w) {
  for (const j of [-1, 1]) w.block(X(grottoU) + j * 3.16, Z(grottoV), 1.91)
}

function cave(w) {
  const u = grottoU,
    v = grottoV
  const m = new Model(w, u, v, 'Зелёный грот')
  radial(14, (x, z, a, i) => {
    const h = 2.67 + Math.sin(i * 2.41)
    if (z > 0.36) return
    m.oval(
      [x * 3.61, h - 0.92, z * 3.3],
      [1.94, h, 1.74],
      i % 2 ? 0x485523 : 0x323c18,
      [0.31, a, 0.34],
      13
    )
  })
  m.oval([0, 4.16, 0], [4.42, 1.67, 4.21], 0x4e5420, [], 26)
  for (let j = 0; j < 55; j++) {
    const t = j * 2.4,
      x = Math.sin(t) * 4,
      z = Math.cos(t) * 3.89
    m.oval(
      [x, 4.63 + 0.43 * Math.sin(t * 5), z],
      [0.73, 0.822, 0.513],
      j % 3 ? 0x485125 : leaf,
      [0.44, t, 0.71],
      10
    )
    if (z > 0)
      m.curl(
        [
          [x, 4.64, z],
          [x + 0.14, 4.11, z],
          [x - 0.19, 3.14 + 0.72 * Math.cos(t * 3), z],
        ],
        [0.054, 0.027, 0.006],
        leaf
      )
  }

  const tube = new T.Mesh(new T.CylinderGeometry(0.51, 0.651, 3.82, 28, 1, true), w.film)
  tube.position.set(X(u) - 2.22, base(u, v) + 1.91, Z(v) + 3.6)
  tube.rotation.z = -0.052
  w.after.push(() => w.scene.add(tube))
  for (let k = 0; k < 290; k++) {
    const a = k * 2.4,
      x = Math.sin(a),
      z = Math.cos(a),
      h = 1.94 + 1.48 * Math.cos(3.67 * k),
      d = 4.62 + 0.37 * Math.sin(k * 0.57)
    const side = z < 0.45
    m.oval(
      [x * d, side ? h : 3.68 + h * 0.39, z * d],
      [0.144, 0.32, 0.069],
      k % 4 ? leaf : 0x888633,
      [0.46, a, Math.sin(k)],
      9,
      0.024
    )
    if (k % 8 === 1)
      m.oval(
        [x * d, side ? h - 0.13 : 3.53 + h * 0.39, z * d],
        [0.077, 0.089, 0.079],
        k % 3 ? red : gold,
        [],
        8,
        0.026
      )
  }
  for (let k = 0; k < 11; k++) {
    const x = k * 0.41 - 2
    m.oval(
      [x, 0.14, 2.21 + 0.49 * Math.cos(k * 5.11)],
      [0.45, 0.25, 0.39],
      k % 2 ? 0x797245 : 0xac9466,
      [0.19, k, 0.19],
      11
    )
  }
  for (const y of [0.13, 0.26, 3.67, 3.76])
    m.ring([-2.32 + 0.052 * y, y, 3.6], 0.671 - y * 0.039, 0.098, y > 3 ? gold : ink)
  m.place(1, 0)
  grottoWalls(w)
  w.block(X(u) - 2.2, Z(v) + 3.6, 0.71)
  person(w, u + 10, v + 12, 1.84, -0.9, 'sit', 1)
  person(w, u - 11, v + 17, 1.55, 0.41, 'kneel', 0)
}
// Keep registration in groups() so the two faces retain their original IDs.
// Both sitters look at the same cherry as it rises and falls in the hand.
export function lawnPair(w, listener, sitter) {
  lawnListener(w, listener)
  const { cherry } = lawnCherry(w, sitter, listener.actor)
  listener.actor.focusTarget = cherry
  const mottled = mottledFruit(w, -10.36, 37.7, 0.46, 2.035)
  const shell = tornFruit(w, -11.865, 39.415, 0.33, 1.779)
  return { mottled, ...shell }
}

function groups(w) {
  const { r } = w
  // The berry bearer stands to the right of the seated figure. The bent
  // neighbour belongs by the jar. The generated ellipse put both on top
  // of the low faces and the kneeling flower bearer at the amber door.
  const bank = new Map([
    [1, [1107, 823]],
    [6, [1129, 775]],
  ])
  // Grouping, orientation and central objects follow each knot of the front tier.
  // Original cast slots and random draws stay fixed. The new portraits
  // carry their own gestures instead of the crowd's generic fruit.
  let listener, friend, pear, perch, shell
  // Keep the original drawing order and both random draws per person.
  const firstSlot = new Map([
    [488, 504],
    [656, 512],
    [735, 518],
  ])
  const edgeRow = [edgeApple, edgeReach, edgePear, edgeListener, edgeBirdSeat, edgeShadow]
  const outerRow = [bluePale, blueHidden]
  const blueRow = [
    blueFisher,
    bluePointer,
    bluePeering,
    blueFair,
    blueCurls,
    blueCheek,
    blueClosed,
    blueHigh,
    blueLeftProfile,
  ]
  for (const [u, v, n, s, a, b] of [
    [488, 911, 8, 2.51, 28, 46],
    [656, 869, 6, 1.91, 24, 21],
    [735, 896, 8, 2.12, 19, 34],
    [785, 803, 17, 2.32, 47, 19],
    [837, 823, 8, 2.04, 22, 17],
    [913, 801, 9, 1.99, 41, 24],
    [966, 916, 6, 2.24, 19, 19],
    [1057, 816, 9, 2.18, 53, 31],
    [1131, 824, 7, 2.13, 31, 19],
    [1182, 899, 12, 2.61, 36, 43],
    [1297, 843, 7, 2.06, 36, 19],
    [1036, 705, 7, 1.69, 19, 17],
  ]) {
    const start = firstSlot.get(u)
    for (let i = 0; i < n; i++) {
      const t = i * 2.399 + u * 0.69,
        d = Math.sqrt((i + 1) / n)
      const [x, z] = (u === 1057 && bank.get(i)) || [
        u + a * d * Math.sin(t) + (u === 1057 ? -26 : u === 1131 ? 21 : 0),
        v + b * d * Math.cos(t),
      ]
      const c = i === 1 && u % 2 ? 3 : i % 3
      const yaw = t + Math.PI + r(-0.59, 0.59)
      const pose = ['reach', 'stand', 'open', 'kneel', 'sit', 'stand', 'bend', 'lift'][(i + v) % 8]
      const scale = s * r(0.876, 1.027)
      if (start && westAudience(w, start + i)) continue
      if (u === 735 && i === 3) {
        shell = westDome(w)
        westCrawler(w, shell)
        continue
      }
      if (u === 735 && i === 4) {
        westHanger(w, shell)
        continue
      }
      const sitter = person(w, x, z, scale, yaw, pose, c)
      if (u === 488 && i < edgeRow.length) {
        edgeRow[i](w, sitter, pear)
        if (i === 2) pear = sitter.actor
        if (i === 4) perch = sitter.actor
        continue
      }
      if (u === 656 && (i === 2 || i === 3)) {
        if (i === 2) friend = sitter
        else {
          shellFlower(w, sitter)
          shellFriend(w, friend, sitter.actor)
        }
        continue
      }
      if (u === 656 && i === 4) {
        grapeBearer(w, sitter)
        continue
      }
      if (u === 837 && i === 4) {
        listener = sitter
        continue
      }
      if (u === 837 && i === 5) {
        lawnPair(w, listener, sitter)
        continue
      }
      if (u === 837 && i >= 6) {
        outerRow[i - 6](w, sitter)
        continue
      }
      if (u === 913 && i < blueRow.length) {
        blueRow[i](w, sitter)
        continue
      }
      if (pose === 'lift' || (pose === 'stand' && i % 3 === 1)) {
        sitter.actor.carrier = true
        const m = new Model(w, x, z, 'Вишни и ягоды')
        const h = 1.86 * scale
        if (i % 2 === 0) cherries(m, 0, h + 0.116, 0, 0.179 * scale)
        else bramble(m, 0.06, h + 0.53, 0.04, 0.631, i % 4 === 1 ? blue : 0x9b2c1a, 37)
        m.place(1, yaw)
      }
    }
  }
  // The single fish belongs at the door. Keep the registered neighbour
  // at the edge of the group, looking across the bank.
  person(w, 1003, 766, 1.849, 1.61, 'open', 2)
  // Larger exotic birds among the fish and fruit.
  for (const [u, v, s, yaw, c] of [
    [690, 887, 1.17, -1.61, teal],
    [949, 946, 2.22, 2.87, pink],
    [969, 961, 1.74, -1.46, cream],
    [474, 795, 1.67, 1.161, blue],
    [1299, 786, 1.37, 3.66, blue],
    [1168, 870, 0.91, 0.22, teal],
  ]) {
    if (u === 690) {
      edgeBlackbird(w, perch)
      continue
    }
    if (u === 474) {
      edgeFlight(w)
      continue
    }
    if (u === 1299) {
      footbird(w, w.owlGrip)
      continue
    }
    const b = new Model(w, u, v, 'Садовые птицы')
    bird(b, c, ink, gold, s > 1.5 ? 'heron' : 'jay')
    b.place(s, yaw, 0.46)
  }
  lawnStrawHat(w, person(w, 651, 842, 2.1, 0.84, 'lift', 0))
  const fern = new Model(w, 1176, 940, 'Венчик на лугу')
  radial(16, (x, z, a, i) => blade(fern, 0, 0, 0, a, 1.43, 0.26, 0.82, i % 2 ? teal : blue))
  fern.place()
}
export function garden(w) {
  tent(w)
  citrine(w)
  owl(w)
  orchard(w)
  pods(w)
  cave(w)
  groups(w)
}
export { pods, cave, groups }
