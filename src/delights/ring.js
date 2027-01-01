import * as T from 'three'
import { crown } from './tokens.js'
import { burden, loop, corolla } from './carriers.js'
import { X, Z } from '../world/map.js'

// The rider has no independent clock. The moving frame follows the
// animal's actual rib cage, including roll, breath and stops in a queue.
export function riders({ w, fig, root, view }) {
  const frames = []
  // From the white egg and raised globe on the near bank, round the
  // right-hand bend and back. The outer lane carries the fish, the
  // pendant flower and the long loop at u ≈ 906, 862 and 783.
  const inner = [1, 7, 6, 3, 2, 12, 6, 8, 10, 1, 8, 6, 11, 2, 1, 8, 6, 4, 2, 0, 7, 6, 0, 12]
  const outer = [
    6, 7, 12, 3, 2, 0, 8, 1, 3, 10, 8, 4, 5, 3, 12, 8, 6, 4, 3, 1, 8, 6, 4, 2, 0, 8, 6, 9, 2, 0, 5,
  ]
  const order = [...inner, ...outer]
  const poses = [
    { lean: 6, twist: 0, armR: [28, 31, 43, 15], armL: [44, 22, 46, 22], look: [9, -7] },
    { lean: 11, twist: 7, armR: [-7, 38, 103, 37], armL: [14, 19, 111, 21], look: [-36, -19] },
    { lean: 18, twist: -9, armR: [65, 45, 15, -11], armL: [18, 53, 71, -12], look: [47, -12, 5] },
    { lean: 8, twist: 3, armR: [101, 51, 23, -9], armL: [60, 36, 12, -9], look: [-17, -32] },
    { lean: 3, twist: -6, armR: [23, 29, 67, 24], armL: [-22, 31, 98, 35], look: [12, -9] },
    (hip) => {
      // The left hand bears the heavier front of the fish, the right
      // cups its tail. Keep the palm normals facing the belly.
      const arm = (x, y, z, d) => ({
        target: [x, hip + y, z],
        pole: [0.15, hip - 0.32, d * 0.68],
        curl: 0.22,
      })
      return {
        armL: arm(0.438, 0.352, -0.358, -1),
        armR: arm(0.172, 0.329, 0.385, 1),
        look: [14, -3],
        twist: -8,
        lean: 16,
        pronationR: 64,
        pronationL: -64,
        motion: 0.18,
        portrait: 'profile',
        hair: 'gold',
        skin: 0xf6d9b3,
      }
    },
    { lean: 15, twist: -3, armL: [54, 37, 48, 12], armR: [-31, 30, 105, 16], look: [-11, -23] },
    { lean: 5, twist: 0, armR: [133, 8, 23, 13, 0.2], armL: [133, 8, 23, 13, 0.2], look: [2, -46] },
    { lean: 9, twist: 11, armL: [32, 33, 33, 10], armR: [20, 36, 64, 12], look: [25, 3] },
    {
      armR: [-79, 44, 9, -6, 0.56],
      armL: [92, 55, 96, 22],
      look: [18, 17, 11],
      twist: -14,
      lean: 19,
      portrait: 'berry',
      hair: 'gold',
    },
    { armR: [87, 21, 26, 13], armL: [73, 39, 18, 11], look: [-2, -31], lean: -19 },
    {
      armR: [45, 51, 17, 11],
      armL: [59, 60, 27, -14],
      look: [-39, 4, -15],
      lean: 35,
      tilt: 14,
      twist: -21,
    },
    { armR: [-22, 25, 93, 12], armL: [98, 52, 36, 29], look: [61, -18, -9], lean: -11, twist: 32 },
  ]
  const drop = { stag: 0.685, goat: 0.726, boar: 0.772, unicorn: 0.771 }
  for (const [i, mount] of w.herd.entries()) {
    const animal = mount.children[0].actor
    const { kind, h } = animal.beast
    const frame = new T.Group()
    frame.matrixAutoUpdate = false
    root.add(frame)
    frames.push({ mount, animal, frame })
    const pattern = order[i]
    const hip = h + (drop[kind] ?? 0.762) + 0.006
    const action = poses[pattern]
    const pose = typeof action === 'function' ? action(hip) : action
    // Stay aft of the sweep of the antlers as the stag turns its head.
    const width = kind === 'stag' ? 0.68 : kind === 'goat' ? 0.76 : 0.863
    const r = fig({
      name: 'Всадник · ' + (i + 1),
      xyz: [kind === 'stag' ? -0.255 : -0.15, hip, 0],
      pelvis: true,
      size: 2.14,
      block: false,
      yaw: 90,
      motion: 0.55,
      saddle: [width, 0.49, 0.34],
      legL: [0, 0, 0, 0, 17],
      legR: [0, 0, 0, 0, 17],
      ...pose,
      lean: kind === 'stag' ? -14 : pose.lean,
    })
    frame.add(r)
    if (pattern === 1) crown(r, 'egg')
    if (pattern === 6) crown(r, 'bird')
    if (pattern === 4) crown(r, 'fruit')
    if (pattern === 5 || pattern === 7) burden(r, frame, hip, pattern === 7)
    if (pattern === 9) loop(r, frame)
    if (i === 22) corolla(r)
  }
  w.followHerd = () => {
    for (const { mount, animal, frame } of frames) {
      frame.matrix.multiplyMatrices(mount.matrixWorld, animal.b[1])
      frame.matrixWorldNeedsUpdate = true
    }
  }
  root.updateMatrixWorld()
  w.scene.updateMatrixWorld()
  w.followHerd()
  view('cavalcade', 'Кавалькада', [X(942), 3.86, Z(558)], [X(912), 3.1, Z(535)])
  view('bend', 'На повороте', [X(1226), 4.74, Z(480)], [X(1149), 2.42, Z(451)])
}
