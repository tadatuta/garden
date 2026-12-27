import * as T from 'three'
import { Model } from '../art.js'
import { X, Z } from '../map.js'
import { terrainY } from '../grove.js'
import { pulse } from '../rig.js'
import { color } from '../../paint.js'
import { smallBird, part, ground } from './bank.js'

// The pendant on the left passes behind the second bird.
// Dimensions and curvature on the back are inferred.
function ledge(w) {
  const base = new T.Group()
  base.position.set(X(216), 0, Z(546))
  base.scale.setScalar(1.07)
  w.scene.add(base)
  const sites = [
    [-4.57, 4.82, 0.82],
    [-5.18, 4.28, 0.97],
    [-3.49, 3.26, 1.44],
  ]
  part(w, base, 'Левая ветвь чаши', (f) => {
    for (const [i, p] of sites.entries()) {
      const [x, y, z] = p
      f.curl(
        [
          [-1.76, 3.14, 0.49],
          [-2.41, 3.64, 0.58],
          [x + 0.67, y - 0.14, z - 0.04],
          p,
          [x - 0.41, y - 0.08, z],
        ],
        [0.188, 0.14, 0.079, 0.041, 0.012],
        i === 2 ? 0x885932 : 0xd58368,
        27,
        9
      )
      if (i === 2) continue
      for (let j = 0; j < 7; j++) {
        const t = j / 7
        f.rod(
          [x + 0.19 + t * 0.86, y - t * 0.22, z - 0.05],
          [x + 0.29 + t * 0.87, y + 0.23 - t * 0.21, z - 0.14],
          0.064,
          0.002,
          0xefba94,
          7
        )
      }
    }
    f.curl(
      [
        [-4.13, 4.72, 0.78],
        [-4.07, 3.56, 0.91],
        [-4.3, 2.57, 0.99],
        [-4.71, 2.46, 1.01],
        [-4.87, 2.76, 0.98],
      ],
      [0.021, 0.016, 0.012, 0.01, 0.002],
      0x372b1e,
      32,
      7
    )
    for (let j = 0; j < 13; j++)
      f.oval(
        [-4.13 + 0.051 * Math.sin(0.38 * j), 4.66 - 0.138 * j, 0.78 + 0.015 * j],
        [0.041, 0.059, 0.043],
        j % 2 ? 0xc6994e : 0x292926,
        [],
        9
      )
  })
  for (const [i, p] of sites.entries())
    smallBird(
      w,
      base,
      ['Лазоревый затылок', 'Золотое крыло', 'Тонкий клюв под чашей'][i],
      [1, 2, 0][i],
      p,
      [0.67, 0.42, -0.19][i],
      [1.27, 1.19, 0.98][i],
      [0x143445, 0x75552a, 0x475039][i],
      [0x829996, 0xd49829, 0x192924][i],
      4.24 + i * 0.78
    )
}

// Separate silhouettes on the bank below the date palm. Keep low rounded
// heads on the water side and the more angular bodies on dry ground.
export const shore = [
  [402, 515, 1.14, -2.57, 'Выходящий из грота', 'newt'],
  [400, 525, 0.78, -2.3, 'Чёрный у расщелины', 'shell'],
  [390, 531, 1.19, 1.84, 'Змейка под уступом', 'snake'],
  [378, 522, 0.79, -2.97, 'Петля у основания', 'snake'],
  [374, 535, 0.86, 3.04, 'Панцирь с ножками', 'shell'],
  [361, 528, 0.69, -2.7, 'Тёмный у кромки', 'newt'],
  [367, 549, 1.62, 0.94, 'Две шеи', 'twins'],
  [361, 541, 0.81, -0.31, 'Взмах у воды', 'frog'],
  [353, 546, 0.78, 2.4, 'Лягушка у развилки', 'frog'],
  [346, 551, 0.71, -0.36, 'Малый пловец', 'newt'],
  [355, 559, 1.04, 0.44, 'Тёмный гребень', 'newt'],
  [369, 564, 0.97, 2.44, 'Шипы за спиной', 'shell'],
  [381, 562, 0.81, 0.52, 'Рыжий бок', 'newt'],
  [350, 566, 0.86, 2.93, 'Хвост на мелководье', 'newt'],
  [342, 570, 0.69, 0.16, 'Развилка над водой', 'frog'],
  [310, 545, 0.9, -0.17, 'Лягушка на камне', 'frog'],
  [145, 482, 0.71, -0.43, 'Нырок на левом краю', 'frog'],
]
function crawler(w, [u, v, size, yaw, name, kind], i) {
  const root = new T.Group(),
    [x, y, z] = ground(w, u, v),
    rock = u === 310
  const swims = y < -0.135 && !rock
  root.name = name
  root.position.set(
    x,
    rock ? 0.211 : swims ? -0.082 * size : y - (kind === 'snake' ? 0.079 : 0) * size,
    z
  )
  root.scale.setScalar(size)
  root.rotation.y = yaw
  w.scene.add(root)
  if (rock) {
    const m = new Model(w, u, v, 'Камень у лягушки')
    m.oval([0, -0.216, 0], [0.53, 0.433, 0.46], 0x23313a, [0, 0, 0.13], 17)
    m.place(1, 0, 0.36, 0)
  }
  const shell = kind === 'shell',
    snake = kind === 'snake',
    frog = kind === 'frog',
    twin = kind === 'twins'
  const coat = i === 4 ? 0x8a8558 : i === 12 ? 0x673223 : i % 3 ? 0x221e19 : 0x15252a
  const grain = (x, y, z) =>
    color(coat).lerp(color(0xac985e), 0.055 + 0.053 * Math.sin(147 * x + 47 * y + 91 * z))
  const back = part(w, root, 'Спина · ' + name, (f) => {
    f.oval(
      [0, 0.128, 0],
      [snake ? 0.281 : 0.223, snake ? 0.054 : shell ? 0.153 : 0.09, snake ? 0.053 : frog ? 0.144 : 0.115],
      grain,
      [0, 0, 0.16],
      18
    )
    if (shell)
      for (let j = 0; j < 43; j++) {
        const a = j * 2.4,
          r = Math.sqrt(j / 44)
        f.oval(
          [
            0.221 * r * Math.cos(a),
            0.128 + 0.151 * Math.sqrt(1 - r * r) + 0.034 * r * Math.cos(a),
            0.114 * r * Math.sin(a),
          ],
          [0.014, 0.015, 0.013],
          i === 4 ? 0x292421 : 0x867247,
          [],
          7
        )
      }
    if (!snake)
      for (const d of [-1, 1])
        for (const k of [-1, 1]) {
          const px = 0.12 * k,
            az = 0.19 * d
          f.curl(
            [
              [px, 0.143, 0.06 * d],
              [px - 0.1, 0.18, az],
              [px + 0.013, 0.041, az * 1.28],
              [px + 0.076, 0.018, az * 1.35],
            ],
            [0.048, k < 0 && frog ? 0.058 : 0.034, 0.017, 0.009],
            grain,
            10,
            7
          )
          for (let n = -1; n <= 1; n++)
            f.rod(
              [px + 0.056, 0.024, az * 1.31],
              [px + 0.118, 0.009, az * 1.34 + 0.037 * n],
              0.011,
              0.001,
              coat,
              5
            )
        }
    if (twin || i === 11)
      for (let k = 0; k < 8; k++)
        f.rod(
          [-0.17 + k * 0.039, 0.17, 0],
          [-0.242 + k * 0.041, 0.263 + 0.065 * Math.sin(0.43 * k), 0],
          0.024,
          0.001,
          coat,
          6
        )
  })

  let tail
  if (!frog && !shell) {
    const l = snake ? 1.14 : twin ? 0.97 : 0.54
    tail = part(
      w,
      root,
      'Хвост · ' + name,
      (f) => {
        const p = Array.from({ length: 9 }, (_, j) => [
          (-l * j) / 8,
          0.067 * Math.sin(0.9 * j) + 0.006 * j,
          0.163 * Math.sin(0.83 * j),
        ])
        f.curl(
          p,
          p.map((_, j) => 0.061 - 0.0074 * j),
          grain,
          32,
          8
        )
      },
      -0.163,
      0.113
    )
  }
  // Both sloping bank triangles and the tail's outside swing matter.
  // Bake the bank into the low vertices. Leave the shoulders rigid.
  if (!swims && !rock)
    for (const o of [back, tail].filter(Boolean)) {
      o.updateWorldMatrix(true, false)
      const p = o.geometry.attributes.position,
        q = new T.Vector3()
      for (let j = 0; j < p.count; j++) {
        q.fromBufferAttribute(p, j).applyMatrix4(o.matrixWorld)
        const floor = terrainY(w.ground, q.x, q.z)
        const dy = (floor - y) / size
        const weight = o === tail ? 1 : 1 - T.MathUtils.smoothstep(p.getY(j), 0.032, 0.183)
        const free = o === tail ? 0.016 + 0.026 * Math.abs(p.getX(j)) : -0.004
        p.setY(j, p.getY(j) + Math.max(dy * weight, (floor - q.y) / size + free))
      }
      o.geometry.computeVertexNormals()
    }
  for (const d of twin ? [-1, 1] : [0]) {
    const h = twin ? 0.491 : snake ? 0.207 : frog ? 0.115 : 0.089
    const head = part(
      w,
      root,
      'Морда · ' + name,
      (f) => {
        f.curl(
          [
            [0, 0, 0],
            [0.079, h * 0.42, 0.03 * d],
            [0.135, h, 0.101 * d],
            [0.203, h + 0.016, 0.106 * d],
          ],
          [0.067, 0.046, 0.043, 0.03],
          grain,
          14,
          8
        )
        f.oval([0.171, h, 0.101 * d], [0.102, frog ? 0.081 : 0.055, frog ? 0.095 : 0.057], grain, [], 13)
        for (const k of [-1, 1]) {
          const p = 0.101 * d + (frog ? 0.071 : 0.042) * k
          f.oval([0.193, h + 0.037, p], [0.019, 0.02, 0.015], 0xb2853d, [], 10)
          f.oval([0.201, h + 0.039, p + 0.01 * k], [0.009, 0.014, 0.007], 0x100f0c, [], 8)
        }
        if (frog) f.oval([0.196, h - 0.044, 0], [0.074, 0.056, 0.078], 0x856e3b, [], 13)
      },
      0.101,
      0.128,
      0.017 * d
    )
    const period = 13.35 + i * 0.79 + 0.18 * d,
      at = 1.57 + 0.53 * i + 0.35 * d
    let prev
    w.animate.push((t) => {
      const s = t % period,
        look = pulse(s, at - 0.66, at, at + 0.31, at + 1.43)
      head.rotation.z = 0.103 * Math.sin(2 * t + i) + 0.23 * look
      head.rotation.y = 0.147 * Math.sin(1.81 * t + i + d) + 0.19 * d * look
      if (tail) tail.rotation.y = (swims ? 1 : 0.22) * (0.143 * Math.sin(2.4 * t + i) + 0.13 * look)
      if (swims) root.position.y = size * (-0.082 + 0.021 * Math.sin(2.5 * t + i))
      if (prev < at && s >= at && s - at < 0.18) w.cue?.(frog ? 'toad' : twin ? 'gulp' : 'bristle', head)
      prev = s
    })
  }
}
export function inlet(w) {
  ledge(w)
  const m = new Model(w, 401, 504, 'Грот у пальмы')
  const rock = (x, y, z) =>
    color(0x53342b).lerp(
      color(0xd09a64),
      0.43 + 0.2 * Math.sin(y * 13 + z) + 0.16 * Math.sin(6 * x + z) + 0.12 * z
    )
  for (const d of [-1, 1]) m.oval([1.16 * d, 1.02, 0], [0.63, 1.96, 1.15], rock, [0, 0, 0.113 * d], 22)
  m.oval([0, 2.23, 0], [1.69, 0.91, 1.21], rock, [0, 0, -0.09], 25)
  m.oval([0, 0.94, -0.42], [1.35, 1.65, 0.63], 0x160f12, [], 21)
  m.place(1, 0, 1.59)
  shore.forEach((row, i) => crawler(w, row, i))
}
