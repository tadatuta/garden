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
const ink = 0x55382b,
  pale = 0xffebc7,
  russet = 0xb76936
export function bath({ fig, root, view, w }) {
  const bed = [
    [790, 449, -145, 'lift', 'bird', 'stand', ink],
    [802, 438, 123, 'open', 'fruit'],
    [813, 435, -126, 'turn', 'fruit'],
    [821, 441, 155, 'look', 'fruit'],
    [830, 436, -35, 'call', null, 'stand', ink],
    [859, 446, -69, 'look', 'egret'],
    [872, 437, -8, 'call', 'egret'],
    [884, 444, 42, 'turn', 'egret'],
    [895, 436, -10, 'look', null, 'stand', ink],
    [909, 439, 21, 'look', 'egret'],
    [920, 447, -31, 'turn', 'egret'],
    [890, 457, 41, 'look', null, 'stand', pale],
    [904, 460, -25, 'open', null, 'stand', pale],
    [872, 455, -141, 'turn', null, 'crouch'],
    [849, 465, 73, 'look', 'fruit', 'ground'],
    [816, 462, -64, 'look', null, 'ground', pale],
    [945, 435, 134, 'arch', null, 'ground'],
    [962, 438, -45, 'open', null, 'ground'],
    [956, 465, 13, 'turn', null, 'kneel'],
    [969, 465, -55, 'look', null, 'kneel', ink],
    [993, 454, 134, 'look', 'bird', 'kneel'],
    [1006, 458, -154, 'look', 'bird', 'kneel'],
    [1017, 452, 171, 'turn', 'bird', 'kneel'],
    [1009, 443, 9, 'call', null, 'kneel'],
    [1028, 445, -37, 'turn', null, 'kneel', pale],
    [1046, 440, 98, 'look', null, 'crawl'],
    [942, 459, 64, 'turn', null, 'ground', ink],
    [935, 446, 120, 'look', null, 'kneel', russet],
  ]
  const wakes = shape('Круги на воде', (m) => {
    for (const [i, [u, v, yaw, gesture, token, pose = 'stand', skin]] of bed.entries()) {
      const size = 1.81 + 0.19 * Math.cos(i * 3.73) ** 2
      const b = fig({
        name: 'Купальщица · ' + (i + 1),
        female: true,
        at: [u, v],
        size,
        pose,
        yaw,
        skin: skin ?? [0xf9dcb5, 0xeecaa0, 0xffe4c3][i % 3],
        portrait: pose === 'ground' ? 'rest' : i % 2 ? 'glance' : 'sun',
        hair: skin === ink ? 'black' : i % 7 === 0 ? 'auburn' : 'gold',
        motion: 0.53,
        ...(pose === 'crawl' ? {} : gestures[gesture]),
      })
      if (token) crown(b, token, i % 2 ? -1 : 1)
      if (i === 0) {
        const stem = shape('Вишня над прудом', (m) => cherry(m, 0, -0.11, 0, 0.113))
        stem.position.set(0, 0.024, 0.01)
        b.userData.attach('LeftHandIndex3', stem)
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
  heron.position.set(X(772), w.height(X(772), Z(431)), Z(431))
  root.add(heron)
  view('bathers', 'Купальщицы', [X(897), 2.04, Z(493)], [X(900), 1.11, Z(456)])
  view('peacock', 'Вишни и павлин', [X(786), 1.72, Z(478)], [X(810), 1.16, Z(443)])
  view('oval', 'Овальный пруд', [X(920), 18, Z(594)], [X(912), 0.66, Z(448)])
}
