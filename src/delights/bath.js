import { peacock } from './peacock.js'
import { X, Z } from '../world/map.js'
import { shape, crown, cherry, bird } from './tokens.js'
import * as T from 'three'

// The narrow oval lies across two lanes of riders. The bank is shallow:
// the low silhouettes kneel or recline on the bed rather than sinking
// upright through it. Each row faces the next group of bathers.
const gestures = {
  open: { armL: [22, 69, 30, 8], armR: [-7, 32, 37, 12], look: [-22, -4, 5] },
  turn: { armL: [22, 12, 65, 33], armR: [12, 26, 96, 17], twist: 22, look: [30, 8, -8] },
  call: { armR: [42, 32, 83, 8], armL: [16, 12, 19, -3], look: [-31, -21] },
  look: { armL: [-14, 23, 37, 29], armR: [22, 15, 66, 18], look: [27, 4, -4] },
  arch: { armL: [113, 36, 27, 27], armR: [127, 21, 16, 34], look: [-18, -28], lean: -9 },
  lift: { armL: [115, 28, 31, -6], armR: [11, 11, 21, 6], look: [35, -18] },
}
// Angles are relative to the pelvis. On the near edge the two pale
// silhouettes cross in projection, the open hand passes behind the wrist.
const poses = {
  0: {
    portrait: 'peacock',
    lean: -9,
    tilt: 4,
    look: [9, -12, 4],
    armL: { elbow: [0.26, 0.22, 0.94], fore: [-0.16, 0.97, 0.21], fingers: [0.23, 0.34, 0.41, 0.5] },
    palmL: [-0.1, 0.25, 0.96],
    pronationL: -101,
    armR: [-35, 16, 11, -11, 0.09],
    legL: [17, 4, 22],
    legR: [22, 6, 32],
    motion: 0.17,
  },
  1: {
    lean: 19,
    look: [-5, -20, 2],
    armL: [49, 21, 56, 4, 0.06],
    armR: { elbow: [-0.48, -0.39, 0.79], fore: [0.34, 0.54, 0.77], indexCurl: 0.02, curl: 0.52 },
    legL: [17, 4, 27],
    legR: [24, 5, 37],
    portrait: 'profile',
  },
  2: { lean: 13, look: [7, -12, -7], armL: [48, 15, 42, 21], armR: [26, 12, 34, 18] },
  3: { lean: 17, look: [-50, -13, -8], armL: [10, 9, 54, 14], armR: [19, 11, 41, 25] },
  4: { look: [-46, 6], armL: [-15, 28, 106, 47], armR: [9, 12, 24] },
  5: { lean: 4, look: [-28, 1], armL: [27, 27, 102, 12, 0.14], armR: [6, 12, 22] },
  8: { portrait: 'peacock', look: [8, 17, 5] },
  11: {
    lean: -4,
    tilt: -4,
    look: [14, 6, 3],
    portrait: 'profile',
    armL: { elbow: [0.46, -0.86, 0.23], fore: [0.08, 0.31, 0.95], fingers: [0.03, 0.06, 0.09, 0.18] },
    armR: [-11, 11, 4, 7, 0.09],
    pronationL: -63,
    legL: [6, 4, 12],
    legR: [1, 3, 5],
    motion: 0.22,
  },
  12: {
    lean: 1,
    tilt: -5,
    look: [-17, 9, -8],
    portrait: 'heron',
    armL: { elbow: [0.81, -0.57, 0.12], fore: [0.76, 0.49, 0.37], fingers: [0.07, 0.09, 0.14, 0.18] },
    armR: { elbow: [-0.46, -0.83, 0.31], fore: [-0.81, -0.49, 0.29], curl: 0.14 },
    pronationL: -96,
    legL: [8, 3, 6],
    legR: [-1, 3, 11],
    motion: 0.21,
  },
  16: { lean: -9, look: [-6, 4], armL: [139, 38, 11, 29, 0.04], armR: [129, 45, 14, 17, 0.06] },
  17: { pitch: 78, lean: 4, look: [40, -66], armL: [154, 25, 9, 1, 0.04], armR: [152, 31, 22, 17, 0.05] },
  18: { look: [8, 2, -19], armL: [6, 22, 135, 14, 0.07], armR: [52, 17, 32, 21], portrait: 'heron' },
  20: { twist: 9, armL: [-9, 28, 103, 48], armR: [16, 11, 26, 5] },
  21: { look: [-50, 7, -8], tilt: 5, lean: 9 },
  22: { lean: -3, armR: [-12, 17, 5], armL: [61, 25, 77, 18] },
}
const ink = 0x402e26,
  pale = 0xffebc7,
  russet = 0xb76936
export function bath({ fig, root, view, w }) {
  const bed = [
    [788, 449, 77, 'lift', 'peacock', 'stand', ink],
    [806, 438, -116, 'open', 'fruit'],
    [813, 435, -126, 'turn', 'fruit'],
    [822, 442, -63, 'look', 'fruit'],
    [832, 436, 194, 'call', null, 'stand', ink],
    [859, 446, -69, 'look', 'egret'],
    [872, 437, -8, 'call', 'egret'],
    [884, 444, 42, 'turn', 'egret'],
    [895, 436, -10, 'look', null, 'stand', ink],
    [909, 439, 21, 'look', 'egret'],
    [920, 447, -31, 'turn', 'egret'],
    [889, 457, 63, 'look', null, 'stand', pale],
    [902, 456, -8, 'open', 'egret', 'stand', pale],
    [872, 455, -141, 'turn', null, 'crouch'],
    [849, 465, 73, 'look', 'fruit', 'ground'],
    [816, 462, -64, 'look', null, 'ground', pale],
    [942, 440, -7, 'arch', null, 'ground'],
    [955, 447, -90, 'open', null, 'swim'],
    [956, 465, 13, 'turn', null, 'kneel'],
    [969, 465, -55, 'look', null, 'kneel', ink],
    [993, 454, 134, 'look', 'bird', 'kneel'],
    [1006, 458, -154, 'look', 'bird', 'kneel'],
    [1017, 452, 171, 'turn', 'bird', 'kneel'],
    [1009, 443, 9, 'call', null, 'kneel'],
    [1028, 445, -37, 'turn', null, 'kneel', pale],
    [1046, 440, 98, 'look', null, 'crawl'],
    [942, 459, 64, 'turn', null, 'ground', ink],
    [930, 447, 120, 'look', null, 'kneel', russet],
  ]
  const wakes = shape('Круги на воде', (m) => {
    for (const [i, [u, v, yaw, gesture, token, pose = 'stand', skin]] of bed.entries()) {
      const size = 1.81 + 0.19 * Math.cos(i * 3.73) ** 2
      const b = fig({
        name: 'Купальщица · ' + (i + 1),
        female: true,
        at: [u, v, pose === 'swim' ? 0.222 : 0],
        size,
        pose,
        yaw,
        skin: skin ?? [0xf9dcb5, 0xeecaa0, 0xffe4c3][i % 3],
        portrait: pose === 'ground' ? 'rest' : i % 2 ? 'glance' : 'sun',
        hair: skin === ink ? 'black' : i === 5 || i === 7 || i === 22 ? 'auburn' : 'gold',
        tresses: skin !== ink && (pose === 'stand' || token === 'bird'),
        motion: 0.53,
        ...(pose === 'crawl' ? {} : gestures[gesture]),
        ...poses[i],
      })
      if (token === 'peacock') peacock(b)
      else if (token) crown(b, token, i % 2 ? -1 : 1)
      if (i === 0) {
        const stem = shape('Вишня над прудом', (m) => cherry(m, 0, -0.104, 0, 0.104))
        stem.geometry.userData.keepProfile = true
        stem.position.copy(b.userData.joint('LeftHandMiddle2')).add(new T.Vector3(-0.028, 0.19, 0.04))
        root.add(stem)
        b.userData.attach('LeftHand', new T.Group()).attach(stem)
      }
      if (i % 3 !== 1)
        for (const d of [0.27, 0.44]) {
          const ring = m.ring([X(u), 0.007, Z(v)], d, 0.0045, 0x88a193, undefined, 33)
          const p = ring.attributes.position
          for (let j = 0; j < p.count; j++) p.setZ(j, Z(v) + 0.73 * (p.getZ(j) - Z(v)))
        }
    }
  })
  root.add(wakes)
  const flight = shape('Ласточка над водой', (m) => {
    m.oval([0, 0, 0], [0.23, 0.083, 0.095], 0x253136)
    for (const d of [-1, 1]) {
      m.curl(
        [
          [0, 0, 0],
          [-0.05, 0.17, 0.38 * d],
          [-0.21, 0.28, 0.61 * d],
        ],
        [0.09, 0.072, 0.002],
        0x141d22,
        17,
        6
      )
      m.rod([-0.13, 0, 0], [-0.44, 0.06, 0.09 * d], 0.06, 0.004, 0x151a20)
    }
  })
  root.add(flight)
  w.animate.push((t) => {
    const angle = t * 0.53
    flight.position.set(
      X(957) + 4.5 * Math.cos(angle),
      2.66 + 0.29 * Math.cos(4 * angle),
      Z(445) + 1.86 * Math.sin(angle)
    )
    flight.rotation.set(
      -0.34,
      Math.atan2(-1.86 * Math.cos(angle), -4.5 * Math.sin(angle)),
      0.08 * Math.sin(angle * 4),
      'YXZ'
    )
  })
  const heron = shape('Белая цапля у воды', (m) => bird(m, 0, 0, 0, 1.02, true, 1, true))
  heron.position.set(X(924), w.height(X(924), Z(417)), Z(417))
  root.add(heron)
  view('bathers', 'Купальщицы', [X(896), 1.56, Z(489)], [X(901), 1.27, Z(457)])
  view('swimmers', 'Пловчихи и вороны', [X(961), 1.63, Z(488)], [X(957), 0.43, Z(448)])
  view('peacock', 'Вишни и павлин', [X(800), 2.22, Z(478)], [X(798), 1.7, Z(445)])
  view('oval', 'Овальный пруд', [X(920), 18, Z(594)], [X(912), 0.66, Z(448)])
}
