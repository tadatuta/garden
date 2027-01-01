import * as T from 'three'
import { crown, shape, fish, cherry } from './tokens.js'
import { X, Z } from '../world/map.js'

// The rider has no independent clock. The moving frame follows the
// animal's actual rib cage, including roll, breath and stops in a queue.
export function riders({ w, fig, root, view }) {
  const frames = []
  const poses = [
    { armR: [28, 31, 43, 15], armL: [44, 22, 46, 22], look: [9, -7] },
    { armR: [-7, 38, 103, 37], armL: [14, 19, 111, 21], look: [-36, -19] },
    { armR: [65, 45, 15, -11], armL: [18, 53, 71, -12], look: [47, -12, 5] },
    { armR: [101, 51, 23, -9], armL: [60, 36, 12, -9], look: [-17, -32] },
    { armR: [23, 29, 67, 24], armL: [-22, 31, 98, 35], look: [12, -9] },
    { armR: [14, 38, 77, 7], armL: [11, 34, 63, 8], look: [-42, -4, -6] },
    { armL: [54, 37, 48, 12], armR: [-31, 30, 105, 16], look: [-11, -23] },
    { armR: [135, 21, 25, 3], armL: [135, 18, 28, 3], look: [2, -46] },
    { armL: [32, 33, 33, 10], armR: [20, 36, 64, 12], look: [25, 3] },
  ]
  const drop = { stag: 0.685, goat: 0.726, boar: 0.772, unicorn: 0.771 }
  for (const [i, mount] of w.herd.entries()) {
    const animal = mount.children[0].actor
    const { kind, h } = animal.beast
    const frame = new T.Group()
    frame.matrixAutoUpdate = false
    root.add(frame)
    frames.push({ mount, animal, frame })
    const pattern = (i * 7 + Math.floor(i / 7)) % poses.length
    // Stay aft of the sweep of the antlers as the stag turns its head.
    const width = kind === 'stag' ? 0.68 : kind === 'goat' ? 0.76 : 0.863
    const r = fig({
      name: 'Всадник · ' + (i + 1),
      xyz: [kind === 'stag' ? -0.255 : -0.15, h + (drop[kind] ?? 0.762) + 0.006, 0],
      pelvis: true,
      size: 2.14,
      block: false,
      yaw: 90,
      lean: kind === 'stag' ? -14 : [6, 11, 18, 8, 3, 12, 15, 5, 9][pattern],
      twist: [0, 7, -9, 3, -6, 0, -3, 0, 11][pattern],
      motion: 0.55,
      saddle: [width, 0.49, 0.34],
      legL: [0, 0, 0, 0, 17],
      legR: [0, 0, 0, 0, 17],
      ...poses[pattern],
    })
    frame.add(r)
    if (pattern === 1) crown(r, 'egg')
    if (pattern === 6) crown(r, 'bird')
    if (pattern === 4) crown(r, 'fruit')
    if (pattern === 7 || pattern === 5) {
      const upper = pattern === 7
      const token = shape(upper ? 'Шар над всадником' : 'Рыба в руках', (m) => {
        if (upper) cherry(m, 0, -0.34, 0, 0.34, i % 2 ? 0xa63921 : 0xbbb184)
        else fish(m, 0.86)
      })
      const at = () => r.userData.joint('LeftHandMiddle2').lerp(r.userData.joint('RightHandMiddle2'), 0.5)
      token.position.copy(frame.worldToLocal(at()))
      token.position.y += upper ? 0.226 : 0.137
      token.rotation.y = upper ? 0 : -0.35
      frame.add(token)
      const hand = r.userData.attach('RightHand', new T.Group())
      hand.attach(token)
    }
    if (pattern === 0 && i % 2) {
      const calyx = shape('Красный венчик всадника', (m) => {
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4
          m.oval(
            [0.227 * Math.sin(a), 0, 0.227 * Math.cos(a)],
            [0.178, 0.397, 0.156],
            j % 2 ? 0x992416 : 0xb8321c,
            [0.52 * Math.cos(a), 0, -0.52 * Math.sin(a)],
            17
          )
        }
        m.curl(
          [
            [0, 0.28, 0],
            [0.08, 0.54, 0],
            [0.3, 0.61, 0],
          ],
          [0.074, 0.044, 0.004],
          0x887731,
          13,
          6
        )
      })
      calyx.position.y = 0.075
      r.userData.attach('Head', calyx)
    }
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
  view('cavalcade', 'Кавалькада', [X(917), 3.82, Z(561)], [X(912), 2.38, Z(527)])
  view('bend', 'На повороте', [X(1226), 4.74, Z(480)], [X(1149), 2.42, Z(451)])
}
