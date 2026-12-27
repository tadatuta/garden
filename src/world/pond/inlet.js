import { azure } from './azure.js'
import { cliff } from './cliff.js'
import { lip } from './lip.js'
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
  [367, 549, 1.62, 0.94, 'Три шеи на отмели', 'fork'],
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
    forked = kind === 'fork'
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
    if (forked || i === 11)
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
    const l = snake ? 1.14 : forked ? 0.97 : 0.54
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
  for (const d of forked ? [-1, 0, 1] : [0]) {
    const h = forked ? 0.449 + 0.132 * d : snake ? 0.207 : frog ? 0.115 : 0.089
    const head = part(
      w,
      root,
      'Морда · ' + name,
      (f) => {
        f.curl(
          [
            [0, 0, 0],
            [0.079, h * 0.42, 0.03 * d],
            [0.135, h, 0.151 * d],
            [0.203, h + 0.016, 0.154 * d],
          ],
          [0.067, 0.046, 0.043, 0.03],
          grain,
          14,
          8
        )
        f.oval([0.171, h, 0.151 * d], [0.102, frog ? 0.081 : 0.055, frog ? 0.095 : 0.057], grain, [], 13)
        for (const k of [-1, 1]) {
          const p = 0.151 * d + (frog ? 0.071 : 0.042) * k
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
      if (tail && d === 0)
        tail.rotation.y = (swims ? 1 : 0.22) * (0.143 * Math.sin(2.4 * t + i) + 0.13 * look)
      if (swims) root.position.y = size * (-0.082 + 0.021 * Math.sin(2.5 * t + i))
      if (prev < at && s >= at && s - at < 0.18)
        w.cue?.(frog ? 'toad' : forked ? 'gulp' : 'bristle', head)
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
      T.MathUtils.clamp(
        0.21 +
          0.16 * y +
          0.093 * z +
          0.077 * Math.sin(y * 19 - 4 * x + z) +
          0.093 * Math.cos(6 * x - 3 * z) -
          0.37 * Math.exp(-3 * x * x) * Math.max(0, 2.64 - y),
        0,
        1
      )
    )
  // Two joint planes at the schist ledge. Keep the bearing areas
  // flat, roughen the exposed edges and the sides behind the arch.
  const slab = (x, y, z, w, h, d, pigment) => {
    const roof = y > 2,
      left = x < -1
    const block = new T.BoxGeometry(w, h, d, 30, 22, 18)
    const v = block.attributes.position,
      smooth = T.MathUtils.smoothstep
    const r = roof ? 0.41 : 0.284
    const edge = (p, l) => T.MathUtils.clamp(p, r - l / 2, l / 2 - r)
    for (let i = 0; i < v.count; i++) {
      const a = v.getX(i),
        b = v.getY(i),
        c = v.getZ(i)
      const u = x + a,
        t = y + b
      // Fade the rounded overhang out around the feet. The left
      // creature coils tightly around the lower exposed arris.
      const fixed = roof
        ? (1 - smooth(Math.abs(u + 0.91), 0.8, 1.27)) * smooth(t, 2.56, 2.95) * smooth(c, 0.19, 0.65)
        : left
          ? (1 - smooth(u, -1.48, -0.98)) *
            (1 - smooth(Math.abs(t - 1.02), 0.69, 0.94)) *
            smooth(c, 0.81, 1.04)
          : (1 - smooth(Math.abs(u - 1.192), 0.42, 0.6)) *
            (1 - smooth(t, 1.89, 2.26)) *
            smooth(c, 0.79, 1.13)
      const free = 1 - fixed
      const ax = edge(a, w),
        by = edge(b, h),
        cz = edge(c, d)
      const len = Math.hypot(a - ax, b - by, c - cz)
      const fold =
        Math.sin(5.23 * u + 3.27 * t + 1.23 * c) + 0.36 * Math.sin(14.9 * u + 10.46 * t - 6 * c)
      const wear = free * ((r + 0.056 * fold) / Math.max(0.01, len) - 1)
      const arch = roof
        ? 0.41 * (1 - smooth(Math.abs(u), 0, 1.33)) * (1 - smooth(b, -h * 0.5, h * 0.35))
        : 0
      const dx = roof
        ? 0.23 * b - 0.19 * Math.sin(c)
        : 0.093 * Math.sin(3 * t + u) + 0.168 * Math.cos(1.53 * t)
      v.setXYZ(
        i,
        u + (a - ax) * wear + free * dx,
        t + (b - by) * wear + free * ((roof ? 0.18 * u : 0) + 0.052 * fold + arch),
        z + c + (c - cz) * wear + free * (0.084 * fold + 0.118 * Math.cos(u * 2.71 + t))
      )
    }
    block.computeVertexNormals()
    m.ink(block, pigment)
  }
  slab(-1.36, 0.777, 0.024, 1.36, 2.54, 2.4, rock)
  slab(1.196, 1.164, -0.075, 1.24, 3.53, 2.6, rock)
  slab(-0.117, 2.54, -0.046, 3.96, 1.16, 2.892, (x, y, z) =>
    rock(x, y, z).lerp(color(0xd0aa63), 0.36 + 0.23 * Math.cos(4 * x + y))
  )
  m.oval([0, 0.94, -0.42], [1.35, 1.65, 0.72], 0x160f12, [], 21)
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4
    m.oval(
      [0.66 * Math.sin(a), 1.59 + 0.24 * Math.cos(a), 0.16 + 0.46 * Math.cos(a)],
      [0.22, 0.28, 0.33],
      0x3e271e,
      [],
      13
    )
  }
  m.oval([-0.82, 1.34, -0.94], [1.66, 2.47, 1.02], rock, [0, 0, 0.31], 22)
  m.oval([1.08, 2.39, -0.54], [1.08, 2.19, 0.98], rock, [0, 0, -0.17], 22)
  // The fruit stem rises behind the animal, through the broken
  // ochre edge. The roots and the return toward the palm are hidden.
  for (const d of [-1, 1]) {
    const p = (u, k = 0) => [
      -1.16 + d * (0.19 + 0.72 * u * u) + k,
      2.94 + 2.31 * u,
      -0.11 + 0.15 * Math.cos(4 * u),
    ]
    m.curl([p(0), p(0.42), p(0.79), p(1)], [0.041, 0.029, 0.014, 0.002], 0x433a23, 17, 7)
    for (let i = 0; i < 7; i++) {
      const u = 0.18 + 0.109 * i,
        k = (i % 2 ? 1 : -1) * (0.19 + 0.078 * Math.sin(i)),
        start = p(u),
        end = p(u + 0.11, k)
      m.rod(start, end, 0.016, 0.006, 0x564425, 6)
      m.oval(end, [0.059, 0.064, 0.061], i % 2 ? 0xc14321 : 0xa22c18, [], 10)
      for (let j = 0; j < 12; j++) {
        const a = j * 2.4,
          r = 0.073 + 0.174 * Math.sin(j * 0.39)
        const leaf = [
          end[0] + Math.cos(a) * r,
          end[1] + 0.109 + 0.137 * Math.sin(j * 1.1),
          end[2] + Math.sin(a) * r,
        ]
        m.rod(end, leaf, 0.005, 0.001, 0x525429, 5)
        m.oval(leaf, [0.023, 0.085, 0.045], j % 3 ? 0x4a5e27 : 0x828039, [0, a, 0.64 * Math.sin(j)], 8)
      }
    }
  }
  const cave = m.place(1, 0, 1.59)
  for (const d of [-1, 1]) w.block(cave.position.x + d * 1.395, cave.position.z + 0.33, 0.94)
  for (const [name, draw, x, y, z] of [
    ['Голубой панцирь', azure, -0.91, 3.12, 1.03],
    ['Ящерица на стене', cliff, 1.192, 1.343, 1.225],
    ['Завиток под навесом', lip, -2.044, 1.02, 1.229],
  ]) {
    const root = new T.Group()
    root.name = name
    root.position.set(x, y, z)
    cave.add(root)
    draw(w, root)
  }
  shore.forEach((row, i) => crawler(w, row, i))
}
