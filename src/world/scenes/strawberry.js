import { CatmullRomCurve3, Vector3 } from 'three'
import { Model, ivory } from '../art.js'
import { sweep } from '../sculpt.js'
import { color, clamp } from '../../paint.js'

// The fork above the figure leaning on the strawberry reads as a headdress.
// Coordinates in the study, relative to the head, with an inferred folded back.
const point = (x, y, z) => [x - 480, 416 - y, z]
const root = point(428, 351, 9)
function vane(m, rows, blue) {
  const stations = [[...root, 2], ...rows.map(([x, y, z, r]) => [...point(x, y, z), r])]
  const spine = new CatmullRomCurve3(stations.map((row) => new Vector3(...row)))
  const path = spine.getPoints(4 * rows.length).map((p, i) => {
    const k = Math.min(rows.length - 1, Math.floor(i / 4))
    const r = stations[k][3] + (stations[k + 1][3] - stations[k][3]) * (i / 4 - k)
    return [...p, r, 0.39 * r]
  })
  const g = sweep(
    m,
    path,
    (x, y, z, i) => {
      const t = Math.floor(i / 12) / (path.length - 1)
      const fold = Math.sin((i * Math.PI) / 6)
      const shade = blue ? (t > 0.72 ? 0x103952 : t > 0.67 ? 0xeacd79 : ivory) : 0x803d28
      return color(shade)
        .lerp(color(0x45221c), clamp(0.94 - 1.9 * t))
        .multiplyScalar(0.86 + 0.18 * fold + 0.06 * Math.cos((i * Math.PI) / 3))
    },
    12
  )
  g.computeBoundingBox()
  const { min, max } = g.boundingBox
  m.wash(
    g,
    [
      876 + (480 + min.x) / 3.75,
      782 + (416 - max.y) / 3.75,
      (max.x - min.x) / 3.75,
      (max.y - min.y) / 3.75,
    ],
    0.46
  )
  m.curl(
    stations.map(([x, y, z, r]) => [x, y, z + 0.36 * r]),
    [0.8, 1.1, 0.26],
    blue ? 0xd4b576 : 0xa55c35,
    22,
    5
  )
}

export default function (w) {
  const actor = w.cast.find((a) => a.u === 1020 && a.v === 950 && a.pose === 'sit')
  if (!actor) return
  const { face } = actor.body
  const hat = new Model(w, 1020, 950, 'Двуцветные перья у земляники')
  const red = 0x743623
  hat.oval(point(478, 377, -9), [31, 12, 35], red, [0, 0, -0.13], 22)
  vane(
    hat,
    [
      [457, 365, -5, 10],
      [505, 362, -11, 17],
      [547, 357, -6, 14],
      [582, 350, 5, 8],
      [602, 330, 10, 0],
    ],
    false
  )
  vane(
    hat,
    [
      [442, 387, -3, 10],
      [441, 432, -5, 15],
      [438, 481, 2, 14],
      [425, 514, 12, 8],
      [404, 529, 21, 0],
    ],
    false
  )
  vane(
    hat,
    [
      [458, 359, 20, 6],
      [489, 351, 23, 12],
      [512, 341, 20, 9],
      [534, 333, 17, 0],
    ],
    true
  )
  vane(
    hat,
    [
      [427, 385, 20, 8],
      [431, 422, 23, 12],
      [426, 444, 20, 10],
      [417, 471, 22, 0],
    ],
    true
  )
  vane(
    hat,
    [
      [440, 369, 22, 6],
      [453, 382, 28, 7],
      [463, 391, 31, 0],
    ],
    true
  )
  for (const [x, y, z] of [
    [524, 364, -4],
    [447, 468, 4],
  ]) {
    hat.oval(point(x, y, z), [4, 5, 2], 0x502417, [], 10)
    hat.oval(point(x - 1, y - 1, z + 1.6), [1.6, 2.1, 1], ivory, [], 8)
  }
  hat.oval(root, [9, 10, 8], red)
  const cap = hat.place()
  actor.o.add(cap)
  cap.matrixAutoUpdate = false
  const rest = face.frame.clone().scale(new Vector3().setScalar(face.h / 43))
  cap.matrix.copy(rest)
  // The hooked twig is free to flex at the knot, carrying both dark fruits.
  const twig = new Model(w, 1020, 950, 'Две чёрные ягоды на усике')
  twig.curl(
    [
      [0, 0, 0],
      [-12, 25, 0],
      [-10, 65, 2],
      [6, 101, 6],
      [36, 112, 9],
      [43, 89, 11],
    ],
    [5, 2.7, 1.8, 1.5, 2.3, 0.24],
    red,
    38,
    8
  )
  for (const d of [-1, 1]) {
    const x = d * 16 - 9,
      y = 44 + 4 * d
    twig.curl(
      [
        [-11, 28, 0],
        [-10, 53, 0],
        [x, 56 + 4 * d, 2],
        [x, y, 4],
      ],
      [1.7, 1.2, 1, 0.7],
      0x574022
    )
    twig.oval(
      [x, y, 4],
      [10, 11.5, 10],
      (_, h, z) => color(0x130f14).lerp(color(0x58503c), clamp(0.22 + (h - y) * 0.034 + z * 0.014)),
      [0, 0, d * 0.2],
      18
    )
    twig.oval([x - 4, y + 5, 12], [2, 2.7, 1], ivory, [0, 0, -0.5], 9)
    twig.curl(
      [
        [-9, 23, 0],
        [d * 16 - 5, 12, 3],
        [d * 27, 13 + 6 * d, 4],
      ],
      [3, 2, 0.23],
      red
    )
  }
  const stem = twig.place()
  cap.add(stem)
  stem.position.set(...root)
  stem.userData.foley = { profile: ['silk', 6.7, 0.066, 16, 1.22, 'brush'], point: [-8, 46, 2] }
  const move = actor.update
  actor.update = (a, t, ...args) => {
    move(a, t, ...args)
    cap.matrix.multiplyMatrices(a.b[face.slot], rest)
    cap.matrixWorldNeedsUpdate = true
    stem.rotation.z = 0.075 * Math.sin(t * 1.67) + 0.024 * Math.sin(t * 3.7 + 0.8)
    stem.rotation.x = 0.046 * Math.sin(t * 1.67 - 0.86)
  }
}
