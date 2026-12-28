import { azureBud } from './azureBud.js'
import { thornPalace } from './thornPalace.js'
import { moonPalace } from './moonPalace.js'
import { roseVault } from './carving.js'
import { Model, transplant, ivory, coral, pink } from './art.js'
import { X, Z } from './map.js'
import { radial } from '../forms.js'
import { color, clamp } from '../paint.js'
import { roseStem } from './scenes/crystal.js'
import { harp } from './instruments.js'
import { spring, treeMan } from '../wings.js'
import { riverFountain } from '../towers.js'
const peach = 0xd78076
function vault(w) {
  const m = new Model(w, 610, 322, 'Полый розовый дворец')
  for (const x of [-3, 3]) {
    for (const z of [-1.84, 1.84]) {
      m.lathe(
        [x, 0, z],
        [
          [1.41, -0.69],
          [1.51, 0.09],
          [0.89, 2.17],
          [0.71, 5.09],
          [1.013, 5.366],
          [0, 5.396],
        ],
        x > 0 ? pink : peach,
        24
      )
      m.rod([x, 7.19, z], [x + 0.32, 10.2, z], 0.26, 0.02, coral)
    }
  }
  roseVault(m)
  for (const s of [-1, 1]) {
    m.curl(
      [
        [s * 3.54, 6, 0],
        [s * 2.78, 10.2, 0.15],
        [s * 1.12, 14.8, 0],
        [s * 1.7, 16.17, 0],
      ],
      [1.51, 1.22, 0.57, 0.025],
      pink,
      27,
      16
    )
    m.curl(
      [
        [s * 3.46, 5, 0],
        [s * 4.37, 10.3, 0.26],
        [s * 5.98, 13.29, 0.71],
        [s * 7.4, 14.45, 0.55],
      ],
      [0.87, 0.64, 0.28, 0.02],
      peach,
      25,
      11
    )
    m.curl(
      [
        [s * 3.44, 8.78, 0.31],
        [s * 3.06, 6.84, 1.3],
        [s * 1.67, 7.19, 1.66],
        [s * 0.79, 7.75, 1.96],
      ],
      [0.52, 0.41, 0.178, 0.027],
      ivory
    )
    w.block(X(610) + s * 3, Z(322) + 1.84, 1.04)
    w.block(X(610) + s * 3, Z(322) - 1.84, 1.04)
  }
  m.oval([0, 15, 0], [1.59, 1.88, 1.59], 0x9c3f3a, [], 24)
  radial(19, (x, z, a, i) => {
    m.curl(
      [
        [x, 14, z],
        [x * 1.49, 15.31, z * 1.49],
        [x * 1.14, 16.3, z * 1.14],
        [x * 1.25, 17.34 + (i % 2), z * 1.25],
      ],
      [0.28, 0.201, 0.086, 0.009],
      pink
    )
    m.oval([x * 1.56, 15.19, z * 1.56], [0.093, 0.279, 0.098], 0x6b1c26)
  })
  // This crest can be visited at arm's length. Carry the pale, cool
  // upper edge round the same curve that supports the two feet.
  const shade = color(0x883f40),
    blush = color(0xe99f91)
  m.curl(
    roseStem,
    [0.15, 0.102, 0.068, 0.049, 0.018],
    (x, y, z, i) =>
      shade
        .clone()
        .lerp(blush, clamp(0.43 + 2.1 * z + 0.14 * Math.sin(x * 14 + y * 3) + 0.084 * Math.cos(i * 1.1))),
    108,
    16
  )
  m.place(1, 0, 0, 0)
}
export function towers(w) {
  transplant(w, (local) => spring(local, (...args) => w.pitSound?.(...args)), 216, 546, 1.07, 0, -10)
  riverFountain(w)
  transplant(w, treeMan, 1551, 524, 0.95, 0, -9)
  harp(w)
  vault(w)
  azureBud(w)
  moonPalace(w)
  thornPalace(w)
}
export { vault }
