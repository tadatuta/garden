import { Group } from 'three'
import { Forms } from '../../forms.js'
import { color } from '../../paint.js'
import { rings } from '../../world/sculpt.js'
import { pearl, red, rose, night, at, bone, finish, drift, carry } from './pigments.js'

const { sin, cos, PI } = Math
const south = 0x503429

// Human torsos rise from long, silver fish tails. Enclose the folded
// legs in the tapering tail so that the hips still move as a unit.
function merfolk({ fig, root }, u, v, size, side, shade, index, reach = false) {
  const p = at(u, v, size > 1.82 ? 0.143 : 0.053)
  const person = fig({
    name: 'Морской народ · ' + index,
    size,
    xyz: p,
    yaw: side * (index > 4 ? 148 : 71),
    pelvis: true,
    lean: side * 7,
    skin: shade,
    hair: shade === pearl ? 'gold' : 'bald',
    motion: 0.27,
    block: false,
    armL: reach ? [91, 26, 19, 12] : [22, 16, 57, 18],
    armR: reach ? [42, 42, 8, -4] : [12, 12, 67, 33],
    legL: [-12, 1, 115, 0, 29],
    legR: [-9, 1, 119, 0, 24],
    look: [side > 0 ? -28 : 30, -11, 6],
  })
  const tail = new Forms()
  const scales = (x, y, z) =>
    color(0x16363b).lerp(
      color(0x87918b),
      0.37 + 0.21 * sin(41 * y + 9 * cos(4 * z)) + 0.16 * cos(69 * x + 23 * z)
    )
  const spine = [
    [0, 0, 0],
    [0, -0.19, -0.05],
    [0, -0.23, -0.36],
    [0.06, -0.12, -0.65],
    [0.12, 0.21, -0.93],
    [0.15, 0.4, -1],
  ]
  tail.curl(spine, [0.134, 0.19, 0.166, 0.131, 0.075, 0.029], scales, 31, 13)
  for (const d of [-1, 1])
    tail.curl(
      [
        [0.15, 0.38, -1],
        [0.15, 0.45, -1 + 0.078 * d],
        [0.14, 0.54, -1 + 0.15 * d],
        [0.16, 0.6, -1 + 0.25 * d],
      ],
      [0.021, 0.052, 0.033, 0.002],
      scales,
      14,
      7
    )
  const skin = finish(tail, 'Раздвоенный плавник', root)
  skin.scale.setScalar(size)
  person.userData.attach('Hips', skin)
  return person
}

// Two thin shells float in the starboard channel. Varying the length
// of each station leaves the aperture open on the upper part.
function barque({ fig, root, w }) {
  const ship = new Forms()
  const aboard = new Group()
  aboard.position.set(...at(1008, 300))
  root.add(aboard)
  const chalk = (x, y, z) =>
    color(0xc9ab7f).lerp(color(0xfff3cd), 0.57 + 0.11 * sin(37 * x) + 0.12 * cos(62 * z) + 0.24 * y)
  rings(
    ship,
    13,
    44,
    (i, a) => {
      const t = i / 12,
        r = Math.sqrt(0.05 + 1.1 * t)
      return [1.69 * r * cos(a), -0.24 + 0.61 * t + 0.08 * sin(a) * t, 0.83 * r * sin(a)]
    },
    chalk
  )
  ship.oval([0, 0.013, 0], [1.42, 0.21, 0.69], chalk)
  ship.curl(
    [
      [-1.69, 0.32, 0],
      [-1.88, 0.81, 0],
      [-1.67, 1.36, 0],
      [-1.13, 1.64, 0],
      [-0.64, 1.47, 0],
      [-0.58, 1.24, 0],
    ],
    [0.174, 0.128, 0.078, 0.055, 0.028, 0.007],
    chalk,
    37,
    9
  )
  finish(ship, 'Чёлн с изогнутым носом', aboard)
  for (const [i, x] of [-0.853, 0.036].entries()) {
    const person = fig({
      name: i ? 'Наклонённый над раковиной' : 'Светловолосая в раковине',
      size: 1.382,
      xyz: at(1008 + x / 0.08, 300, i ? 0.21 : 0.195),
      female: !i,
      yaw: i ? -72 : 66,
      skin: i ? 0x432e2a : 0xf6e6c3,
      pose: i ? 'kneel' : 'ground',
      look: [i ? -18 : 24, i ? 12 : -11],
      lean: i ? 49 : 3,
      portrait: i ? 'turn' : 'glance',
      armL: i ? [50, 25, 7, -12] : [-11, 8, 36, 34],
      armR: i ? [62, 8, 28, 7] : [-16, 20, 8, 6],
      legL: i ? [11, 10, 101, 5, 45] : [109, 4, 48, -1, 7],
      legR: i ? [10, 9, 97, 5, 34] : [115, 3, 75, 2, 13],
      hair: i ? 'black' : 'gold',
      motion: 0.44,
      block: false,
    })
    aboard.attach(person)
  }
  drift(w, aboard, 0.41)
  const right = new Group()
  right.position.set(...at(1082, 309))
  root.add(right)
  const bud = new Forms()
  bud.oval([0, 0.12, 0], [2.31, 0.42, 1.08], chalk)
  bud.curl(
    [
      [-1.79, 0.15, 0],
      [-2.6, 0.53, 0],
      [-2.56, 1.21, 0],
      [-2.07, 1.51, 0],
      [-1.62, 1.32, 0],
    ],
    [0.51, 0.34, 0.19, 0.092, 0.007],
    chalk,
    26,
    10
  )
  bud.curl(
    [
      [2.12, 0.19, 0],
      [2.41, 0.52, 0],
      [2.39, 0.89, 0],
      [2.29, 0.91, 0],
    ],
    [0.24, 0.14, 0.031, 0.004],
    chalk
  )
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5
    const height = 1.2 + 0.42 * sin(19 * i) ** 2
    const petal = (t, v) => {
      const r = 1.042 + 0.31 * sin(t * PI) - 0.37 * (t - 0.28) ** 2 - 0.14 * v * v
      const angle = a + v * (0.424 * (1 - t * t) + 0.003)
      return [0.51 + r * sin(angle), 0.36 + height * t, r * cos(angle)]
    }
    rings(
      bud,
      18,
      12,
      (j, u) => {
        const p = petal(j / 17, sin(u))
        p[2] += 0.025 * cos(u) * cos(a)
        p[0] += 0.025 * cos(u) * sin(a)
        return p
      },
      (x, y, z) => color(0xf6ba9d).lerp(color(0x932335), 0.24 + 0.29 * sin(x * 13 + z * 8) + y * 0.18)
    )
    for (let k = 0; k < 4; k++) {
      const p = petal(0.29 + 0.14 * k, 0.91)
      bud.rod(p, [p[0] + 0.14 * sin(a), p[1] + 0.24, p[2] + 0.14 * cos(a)], 0.042, 0.002, 0x8f2a29)
    }
  }
  bud.oval([0.5, 0.64, 0], [0.85, 0.34, 0.875], rose)
  // The ball stays beyond the fingertips. Only the wader's bill touches
  // its underside, just to the left of the highlight.
  bud.oval(
    [0.5, 3.135, 0],
    [0.36, 0.36, 0.36],
    (x, y, z) =>
      color(0x7b2018).lerp(color(0xca4a26), 0.44 + 0.69 * (y - 3.13) + 0.41 * z - 0.3 * (x - 0.5)),
    [],
    22
  )
  bud.oval([0.362, 3.332, 0.263], [0.046, 0.063, 0.011], 0xffc078, [0, -0.34, -0.38], 9)

  bud.oval([-1.16, 1.28, 0.36], [0.46, 0.39, 0.39], 0x334041)
  bud.curl(
    [
      [-1.38, 1.51, 0.35],
      [-1.524, 1.89, 0.28],
      [-1.345, 2.14, 0.19],
    ],
    [0.19, 0.117, 0.139],
    0x484e42
  )
  bud.oval([-1.35, 2.1, 0.19], [0.182, 0.197, 0.167], 0x59543f)
  for (const d of [-1, 1]) {
    bud.oval([-1.33, 2.15, 0.19 + d * 0.14], [0.055, 0.058, 0.026], pearl)
    bud.oval([-1.313, 2.16, 0.19 + d * 0.161], [0.031, 0.034, 0.024], night)
    bud.rod([-1.2 + d * 0.143, 1.08, 0.32], [-1.07 + d * 0.15, 0.38, 0.46], 0.024, 0.014, night)
  }
  bud.rod([-1.23, 2.18, 0.19], [0.189, 2.962, 0], 0.099, 0.009, night)
  // The pale front of the throat trails over the round dark wing.
  for (let j = 0; j < 8; ++j) {
    const t = j / 7
    bud.curl(
      [
        [-1.348 + 0.023 * j, 2.04, 0.32 - 0.014 * j],
        [-1.51 + 0.166 * t, 1.86, 0.38 - 0.065 * t],
        [-1.1 + 0.113 * t, 1.58, 0.682 - 0.146 * t],
        [-0.9 + 0.032 * j, 1.27, 0.683 - 0.193 * t],
        [-0.96 + 0.045 * j, 0.89 + 0.065 * cos(j), 0.621 - 0.123 * t],
      ],
      [0.012, 0.02, 0.018, 0.011, 0.001],
      j % 2 ? 0xada787 : 0xf2e4bf,
      17,
      5
    )
  }
  for (const d of [-1, 1]) {
    const ankle = [-1.07 + d * 0.15, 0.38, 0.46]
    for (const shift of [-0.1, 0, 0.1]) {
      bud.curl(
        [ankle, [ankle[0] + shift, 0.36, 0.55], [ankle[0] + shift * 1.2, 0.33, 0.67]],
        [0.016, 0.012, 0.001],
        night,
        8,
        5
      )
    }
  }
  finish(bud, 'Изогнутая раковина с розовым бутоном', right)
  for (let i = 0; i < 4; i++) {
    const a = (PI * i) / 2 + 0.5
    const x = 0.51 + 0.412 * sin(a),
      z = 0.412 * cos(a)
    const person = fig({
      name: 'В чаше под вишней · ' + (i + 1),
      size: [1.47, 1.544, 1.523, 1.446][i],
      xyz: at(1082 + x / 0.08, 309 + z / 0.12, 0.97),
      yaw: (a * 180) / PI + 180,
      pose: 'plead',
      look: [
        [17, -42],
        [-8, -37],
        [-13, -46],
        [10, -35],
      ][i],
      portrait: ['follow', 'glance', 'sun', 'turn'][i],
      hair: ['dark', 'gold', 'auburn', 'gold'][i],
      twist: [9, -5, 8, -11][i],
      lean: [-3, 0, 1, -4][i],
      female: i % 2 === 1,
      armL: [
        [162, 11, 9, 35],
        [151, 7, 18, 33],
        [168, 6, 12, 28],
        [143, 11, 18, 23],
      ][i],
      armR: [
        [138, 5, 19, 31],
        [162, 8, 13, 33],
        [157, 9, 16, 38],
        [164, 5, 8, 19],
      ][i],
      motion: 0.28,
      block: false,
    })
    right.attach(person)
  }
  drift(w, right, 3.17)
}
function floats({ fig, root }) {
  const egg = new Forms()
  const p = at(788, 283, 0.32)
  egg.oval(
    [0, 0, 0],
    [1.59, 1.075, 0.972],
    (x, y, z) => color(0xf7efdb).multiplyScalar(0.87 + 0.057 * sin(6 * y + 2 * x) + 0.08 * cos(11 * z)),
    [],
    29
  )
  egg.oval([1.286, 0.08, 0.276], [0.34, 0.57, 0.47], 0x723325, [0, 0.312, 0.021], 24)
  for (const s of [-1, 1])
    egg.curl(
      [
        [1.53, s * 0.037, 0.69],
        [1.19, s * 0.57, 0.596],
        [0.84, s * 0.84, 0.36],
      ],
      [0.02, 0.053, 0.013],
      pearl
    )
  finish(egg, 'Открытое яйцо в реке', root, p)
  for (let i = 0; i < 8; i++) {
    const x = 814.8 + (i % 4) * 9.37 - 1.5 * (i >> 2)
    const v = 280.9 + 6.8 * (i >> 2)
    fig({
      name: 'К яйцу · ' + (i + 1),
      size: 1.26 + 0.07 * cos(i),
      at: [x, v],
      pose: i % 3 ? 'kneel' : 'crouch',
      lean: 28 + 7 * sin(i),
      look: [-8, -19],
      yaw: -87 + cos(i) * 11,
      hair: i % 3 ? 'dark' : 'gold',
      female: i % 3 === 0,
      armL: [36, 8, 53, 11],
      armR: [40, 6, 42, 16],
      motion: 0.52,
      block: false,
    })
  }
  const melon = new Forms()
  melon.oval(
    [0, 0, 0],
    [1.13, 0.835, 0.831],
    (x, y, z) => color(0xa46224).lerp(color(0xe2a34a), 0.41 + 0.23 * sin(15 * Math.atan2(x, y))),
    [],
    24
  )
  melon.curl(
    [
      [-0.99, 0.21, 0],
      [-1.14, 0.39, 0],
      [-1.25, 0.46, 0],
    ],
    [0.074, 0.047, 0.006],
    0x764721
  )
  finish(melon, 'Золотая скорлупа', root, at(1307, 311, 0.025))
  const ball = fig({
    name: 'С синей ягодой',
    at: [1326, 313],
    size: 1.91,
    skin: south,
    pose: 'kneel',
    hair: 'black',
    armR: [142, 12, 28, 23],
    armL: [145, 14, 21, 27],
    look: [0, -38],
    yaw: -13,
    motion: 0.21,
    block: false,
  })
  const globe = new Forms()
  globe.oval([0, 0.295, 0], [0.288, 0.297, 0.288], 0x1a4e63, [], 21)
  carry(
    ball,
    'RightHand',
    finish(globe, 'Синяя ягода', root, bone(ball, 'Right').lerp(bone(ball, 'Left'), 0.5).toArray())
  )
}
export function pool(ctx) {
  const { fig, w, root, view } = ctx
  const specs = [
    [820, 236, -98],
    [828, 239, -62],
    [861, 244, 35],
    [975, 248, -15],
    [1004, 236, -161],
    [1010, 233, 172],
    [1033, 290, 47],
    [1033, 238, -34],
    [840, 311, 44],
    [847, 308, 74],
    [855, 313, 39],
    [962, 309, -81],
    [991, 292, 144],
    [918, 344, 79],
    [929, 347, -67],
    [880, 342, -113],
    [791, 296, 93],
    [1151, 282, 151],
    [1246, 313, 38],
    [1279, 307, 78],
    [1288, 303, 56],
    [679, 302, 54],
  ]
  for (const [i, [u, v, yaw]] of specs.entries()) {
    const swim = [6, 7, 11, 12, 15, 17, 18].includes(i)
    const size = (i < 6 ? 1.38 : 1.71) + 0.13 * sin(i * 2)
    const g = fig({
      name: 'У четырёх рек · ' + (i + 1),
      at: [u, v],
      size,
      pose: swim ? 'swim' : i % 3 ? 'kneel' : 'crouch',
      female: i % 3 === 2 || i === 4 || i === 13,
      yaw,
      look: swim ? [23, -46] : [22 * cos(i), -16 * sin(i)],
      armL: i === 8 || i === 19 ? [137, 29, 13, 21] : swim ? [164, 28, 13, 14] : [21, 16, 52, 20],
      skin: i === 12 || i === 19 ? south : undefined,
      hair: i % 4 === 1 ? 'gold' : 'dark',
      block: false,
    })
    if (swim) drift(w, g, i, 0.01)
  }
  // The cluster of heads floats in a narrow band level with the jets.
  for (let i = 0; i < 13; i++) {
    const u = 970 + (i % 7) * 8.38 + 3.1 * (i >> 2),
      v = 258 + Math.floor(i / 7) * 11.52 + 0.87 * cos(4 * i)
    fig({
      name: 'Головы в воде · ' + (i + 1),
      pose: 'prone',
      pelvis: true,
      xyz: at(u, v, -0.104 + 0.014 * sin(i)),
      size: 1.17 + 0.05 * cos(i),
      pitch: 75,
      armL: [-15, 12, 19, 17],
      armR: [-7, 11, 17, 18],
      look: [20 * cos(i), -57],
      yaw: 171 + cos(i) * 9,
      hair: 'auburn',
      block: false,
    })
  }
  const m = new Forms()
  m.oval([0, 0, 0], [0.238, 0.229, 0.24], red)
  const fruit = finish(m, 'Плавающая вишня', root, at(831, 306, 0.026))
  drift(w, fruit, 2.9)
  barque(ctx)
  floats(ctx)
  for (const [i, [u, v, s, d, skin]] of [
    [757, 320, 1.96, -1, pearl],
    [785, 319, 1.94, 1, 0x596362],
    [833, 251, 1.44, -1, pearl],
    [1353, 306, 1.72, 1, 0x484c4b],
  ].entries())
    merfolk(ctx, u, v, s, d, skin, i + 1, true)
  for (let i = 0; i < 14; i++)
    merfolk(
      ctx,
      i < 5 ? 480 + 7.51 * i : i < 10 ? 524 + 7.43 * (i - 5) : 676 + 7.22 * (i - 10),
      318 + (i % 2) * 3.16,
      1.19 + 0.061 * sin(6 * i),
      -1,
      0x61685f,
      i + 5
    )
  view('ivoryboat', 'Двое в белом чёлне', at(1007, 321, 1.39), at(1002, 300, 0.843))
  view('coracle', 'Под вишней в раковине', at(1065, 346, 3.2), at(1087, 309, 1.48))
}
