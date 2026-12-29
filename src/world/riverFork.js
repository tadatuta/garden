import { Model } from './art.js'
import { figure } from './towerFigures.js'
import { riverFace } from './riverFaces.js'
import { color, clamp, TAU } from '../paint.js'
import { sweep } from './sculpt.js'

// The 625 × 440 study starts at (17850,5260). A fork against blue,
// the pale open hand, a long gold lock and two converging profiles.
// Only the upper body of the second figure is visible.
export function riverFork(w) {
  const scale = 1 / 271
  const p = (x, y, z = 0) => [-5.73 + (x - 405) * scale, (380 - y) * scale, -5.66 + z * scale]
  const model = (name) => new Model(w, 907, 313, name)
  const n = w.cpu ? 10 : 17
  function face(body, at, skin, hair, angle, pitch, sign) {
    const f = model(body.name + ' · профиль')
    riverFace(f, skin, hair, sign)
    const head = f.place()
    body.add(head)
    head.position.set(...at)
    const yaw = angle
    w.animate.push((t) => {
      const a = (TAU * t) / 16
      head.rotation.set(
        pitch + 0.036 * Math.sin(2 * a),
        yaw + sign * 0.068 * Math.sin(a),
        -0.08 * sign,
        'YXZ'
      )
    })
  }
  const m = model('У слияния вод · раздвоенный хвост')
  const skin = 0xf1dfb5
  const slate = (x, y, z) =>
    color(0x13282a).lerp(
      color(0xa6aa92),
      clamp(0.11 + 0.66 * (x + 6.67) - y * 0.62 + 0.08 * Math.cos(61 * x + 14 * y))
    )
  const sweepFish = (path) =>
    sweep(
      m,
      path.map(([x, y, z, r, d = r]) => [...p(x, y, z), r * scale, d * scale]),
      slate,
      n
    )
  sweepFish([
    [446, 264, -1, 10],
    [440, 299, 0, 42, 46],
    [423, 331, 1, 51, 52],
    [373, 353, 6, 56, 51],
    [294, 363, 10, 44, 43],
    [220, 358, 12, 34, 36],
    [151, 331, 9, 29],
    [112, 293, 2, 22],
    [94, 239, -3, 15],
    [97, 203, -4, 10],
  ])
  for (const [x, y, cx, cy] of [
    [53, 143, 85, 158],
    [179, 220, 149, 167],
  ]) {
    sweepFish([
      [95, 219, -4, 10],
      [94, 201, -3, 16],
      [(cx + 94) / 2, (cy + 201) / 2, -5, 13],
      [cx, cy, -4, 7],
      [x, y, -5, 1],
    ])
  }
  // Dark fin and short bronze ridges on the flank.
  sweepFish([
    [290, 347, 3, 19],
    [307, 321, 5, 13],
    [294, 295, 4, 1],
  ])
  for (let i = 0; i < 9; i++) {
    const x = 235 + 21 * i,
      y = 358 - Math.pow(i / 8, 4) * 23
    const z = 50 + 6 * Math.sin(i * 0.26)
    m.curl(
      [p(x - 10, y - 20, z - 8), p(x, y, z), p(x + 3, y + 17, z - 10)],
      [0.001, 0.004, 0.001],
      i % 2 ? 0x637467 : 0xa5996c,
      9,
      5
    )
  }
  const head = p(404, 105, 0),
    neck = p(410, 147, 1)
  figure(m, {
    hip: p(438, 299),
    neck,
    skin,
    female: true,
    size: 1.03,
    yaw: 0.46,
    arms: [
      [p(334, 233, 26), p(273, 258, 58), p(386, 178, 13)],
      [p(491, 215, -6), p(488, 132, -12), p(452, 166, -13)],
    ],
  })
  sweep(
    m,
    [
      [...neck, 0.063],
      [...head, 0.058],
    ],
    skin,
    n
  )
  for (let j = -2; j <= 2; j++) {
    m.curl(
      [
        p(387 + j * 8, 90, -24),
        p(371 + j * 8, 142, -21),
        p(362 + j * 7, 229, -22),
        p(375 + j * 6, 291, -15),
        p(356 + j * 8, 327, -15),
      ],
      [0.026, 0.033, 0.029, 0.019, 0.002],
      j % 2 ? 0x935d21 : 0xb8892c,
      22,
      7
    )
  }
  for (let j = 0; j < 4; j++)
    m.curl(
      [p(265, 260 + j * 3, 59), p(254, 262 + j * 5, 60), p(245, 265 + j * 6, 59)],
      [0.006, 0.006, 0.001],
      skin,
      6,
      5
    )
  m.curl([p(273, 259, 58), p(264, 253, 62), p(252, 251, 59)], [0.009, 0.006, 0.001], skin, 7, 5)
  const a = m.place(1.06, 0, 0, 0)
  face(a, head, skin, 0xbf8c35, 1.25, -0.18, 1)
  const partner = model('У слияния вод · тёмные кудри')
  const other = p(475, 88, -55),
    root = p(498, 132, -56)
  figure(partner, {
    neck: root,
    hip: p(501, 296, -67),
    yaw: -1.11,
    skin: 0xdec59a,
    arms: [
      [p(552, 218, -52), p(512, 266, -22), p(516, 167, -30)],
      [p(438, 235, -110), p(402, 189, -74), p(471, 162, -96)],
    ],
    legs: [
      [p(481, 380, -58), p(562, 431, -55), p(535, 445, -48)],
      [p(454, 385, -104), p(530, 428, -110), p(499, 443, -100)],
    ],
  })
  sweep(
    partner,
    [
      [...root, 0.066],
      [...other, 0.06],
    ],
    0xe0c39a,
    n
  )
  const b = partner.place(1.06, 0, 0, 0)
  // Leave space behind the raised forearm for the contour of the ribs.
  b.position.z -= 8 * scale * 1.06
  face(b, other, 0xead0ad, 0x45342a, -0.96, 0.33, -1)
  return [a, b]
}
