import { thornPalace } from './thornPalace.js'
import { moonPalace } from './moonPalace.js'
import { roseVault, pavilion } from './carving.js'
import { Model, transplant, ink, cream, ivory, gold, coral, pink, blue, teal, brown } from './art.js'
import { X, Z, base } from './map.js'
import { radial } from '../forms.js'
import { TAU, color, clamp } from '../paint.js'
import { roseStem } from './scenes/crystal.js'
import { harp } from './instruments.js'
import { spring, treeMan } from '../wings.js'
import { riverFountain } from '../towers.js'
const woad = 0x427a96,
  peach = 0xd78076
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
function citadel(w, u, v, type) {
  const m = new Model(w, u, v, ['Лазурный бутон', 'Дворец с месяцем', 'Сфера с шипами'][type]),
    s = type === 2 ? 1.15 : 0.93
  const baseColor = type === 1 ? peach : blue
  const bulb = m.oval([0, 3.48, 0], [4.42, 4.84, 4.29], baseColor, [], 40)
  m.wash(
    bulb,
    [
      [746, 160, 78, 58],
      [981, 118, 87, 92],
      [1154, 243, 100, 95],
    ][type],
    0.72
  )
  radial(type === 2 ? 10 : 7, (x, z, a, i) => {
    const h = i % 2 ? 5.46 : 3.36
    if (type === 2 || (type === 1 && i % 2)) {
      m.oval([x * 4.01, h, z * 4.01], [0.94, 1.15, 0.83], 0x193b50, [0, a, 0])
      m.curl(
        [
          [x * 3.97, h, z * 3.97],
          [x * 5.27, h + 0.18, z * 5.27],
          [x * 7.51, h + (i % 2), z * 7.51],
        ],
        [0.64, 0.38, 0.014],
        woad,
        14,
        12
      )
      radial(9, (u, v, phi, j) => {
        const d = 4.65 + j * 0.227
        m.oval([x * d, h + 0.4 + Math.sin(d * 3) * 0.16, z * d], [0.064, 0.146, 0.064], cream, [], 7)
      })
    } else {
      m.curl(
        [
          [x * 2.23, 0.41, z * 2.23],
          [x * 3.85, 3.52, z * 3.85],
          [x * 3.96, 7.13, z * 3.96],
          [x * 6.41, 9.24 + (i % 2), z * 6.41],
        ],
        [1.46, 1.99, 1.11, 0.014],
        type === 1 ? pink : i % 2 ? woad : 0x6ca4ad,
        21,
        14
      )
    }
  })
  if (type === 2) {
    radial(8, (x, z) => m.rod([x * 2.51, 6, z * 2.51], [x * 2.51, 11, z * 2.51], 0.44, 0.25, cream))
    m.oval([0, 10.7, 0], [5.16, 1.48, 3.5], pink, [0, 0, 0.12], 32)
    for (const j of [-1, 1]) {
      m.curl(
        [
          [0, 10.16, 0],
          [3.32 * j, 10.31, 0],
          [5.05 * j, 12.41, 0],
          [5.64 * j, 13.33, 0],
        ],
        [0.86, 0.97, 0.48, 0.018],
        peach
      )
      m.rod([j * 2, 10, 1.9], [j * 4.39, 15, 1.74], 0.08, 0.016, gold)
    }
  }
  const h = [7, 6.22, 11.3][type]
  m.lathe(
    [0, h, 0],
    [
      [2.32, 0],
      [1.69, 1.59],
      [1.99, 3.73],
      [1.3, 5.05],
      [0.55, 6.12],
      [0.31, 7.15],
      [0, 9.6],
    ],
    type === 0 ? pink : type === 1 ? 0xedbca4 : 0x88a39c
  )
  pavilion(m, type, h)
  m.ring([0, h + 5.33, 0], 1.02, 0.081, gold)
  radial(8, (x, z, a, i) => {
    m.curl(
      [
        [x * 2.67, h - 1, z * 2.67],
        [x * 2.31, h + 1.25, z * 2.31],
        [x * 2.5, h + 5.3, z * 2.5],
        [x * 4.21, h + 6.23 + (i % 3), z * 4.21],
      ],
      [0.24, 0.19, 0.08, 0.023],
      i % 2 ? gold : teal
    )
    m.oval([x * 4.21, h + 6.23 + (i % 3), z * 4.21], [0.158, 0.24, 0.152], coral)
  })
  m.oval([0, h + 7.91, 0], [0.67, 1, 0.67], type ? coral : blue)
  m.ring([0, h + 9.58, 0], 0.92, 0.077, gold, [0, 0, 0])
  m.rod([0, h + 10.42, 0], [0.12, h + 12.75, 0], 0.133, 0.01, coral)
  m.place(s, 0, 4.19, Math.max(-0.05, base(u, v)))
}
export function towers(w) {
  transplant(w, (local) => spring(local, (...args) => w.pitSound?.(...args)), 216, 546, 1.07, 0, -10)
  riverFountain(w)
  transplant(w, treeMan, 1551, 524, 0.95, 0, -9)
  harp(w)
  vault(w)
  citadel(w, 783, 215, 0)
  moonPalace(w)
  thornPalace(w)
}
export { vault }
