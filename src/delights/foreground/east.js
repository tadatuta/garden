import * as T from 'three'
import { Forms } from '../../forms.js'
import { color } from '../../paint.js'
import { attach, palm, flower, pair, cherry } from './fruit.js'

const { sin, cos } = Math

function fish(g) {
  const m = new Forms()
  const belly = 0xf1d9a4,
    green = 0x647051
  m.oval(
    [0, 0.43, 0],
    [1.19, 0.516, 0.311],
    (x, y, z) => color(belly).lerp(color(green), Math.min(1, Math.max(0, (y - 0.1) * 1.14))),
    [0, 0, -0.041],
    25
  )
  for (let i = 0; i < 11; i++) {
    m.curl(
      [
        [0.79, 0.44, 0],
        [1.21, 0.41 + 0.107 * (i - 5), 0],
        [1.68, 0.36 + 0.123 * (i - 5), 0],
      ],
      [0.083, 0.066, 0.03],
      i % 2 ? 0x948755 : 0x836c43,
      14,
      6
    )
    m.rod(
      [-0.23 + i * 0.05, 0.91, 0],
      [-0.31 + i * 0.087, 1.03 + 0.116 * sin(0.29 * i), 0],
      0.034,
      0.012,
      0x8a763c
    )
  }
  for (const d of [-1, 1]) {
    m.oval([-0.928, 0.54, d * 0.177], [0.091, 0.094, 0.047], 0xcb9a42)
    m.oval([-0.94, 0.54, d * 0.21], [0.058, 0.056, 0.037], 0x1b1107)
    m.oval([-0.958, 0.56, d * 0.244], [0.017, 0.017, 0.011], 0xfff8e5)
    for (let j = 0; j < 39; j++) {
      const x = -0.48 + (j % 13) * 0.104,
        y = 0.42 + Math.floor(j / 13) * 0.117
      const z = d * 0.314 * Math.sqrt(Math.max(0.01, 1 - (x / 1.19) ** 2 - ((y - 0.43) / 0.516) ** 2))
      m.curl(
        [
          [x - 0.054, y + 0.056, z],
          [x, y, z + 0.006 * d],
          [x + 0.037, y + 0.037, z],
        ],
        [0.003, 0.009, 0.003],
        0xdab76e,
        8,
        4
      )
    }
    m.curl(
      [
        [-1.177, 0.372, 0],
        [-1.14, 0.344, d * 0.076],
        [-1.054, 0.368, d * 0.121],
      ],
      [0.023, 0.019, 0.001],
      0x71421b
    )
  }
  attach(g, 'RightHand', 'Рыба в ладонях', m, palm(g, 'Right'))
}

function veils({ person: p }) {
  const man = p('Предносящий рыбу', 11.61, 22.59, 4.07, -114, 'walk', {
    armR: [35, 28, 47, -7],
    armL: [31, 11, 56, 12],
    look: [-14, 16],
    twist: 9,
    lean: 17,
    hair: 'auburn',
  })
  fish(man)
  const g = p('У розового куста', 7.56, 26.41, 4.39, 17, 'kneel', {
    tilt: 24,
    look: [27, -4, -11],
    armR: [17, 43, 112, 7, 0.31],
    armL: [49, 45, 17, 3],
    hair: 'auburn',
  })
  flower(g, 'Right', 0xce5327)
  p('Ничком среди цветов', 10.93, 26.61, 4.19, -14, 'crawl', {
    pitch: 84,
    lean: 31,
    look: [27, 16],
    armL: [93, 13, 28, 12],
    armR: [74, 19, 61, 11],
    legL: [121, 12, 131, 10, 44],
    legR: [114, 14, 127, 11, 37],
  })
  const girl = p('Девушка в прозрачном уборе', 13.85, 26.17, 4.81, 63, 'ground', {
    female: true,
    hair: 'gold',
    twist: -23,
    look: [-36, 3, 1],
    armL: [-21, 31, 5, 11],
    armR: [-13, 34, 11, -4],
    legL: [92, 8, 11, 3, 5],
    legR: [89, 9, 11, 4, 11],
  })
  const m = new Forms()
  m.oval([0, 0.385, 0], [0.192, 0.073, 0.197], 0x255876)
  for (const d of [-1, 1]) {
    m.curl(
      [
        [0, 0.42, 0.014],
        [d * 0.163, 0.24, 0.22],
        [d * 0.381, -0.12, 0.17],
        [d * 0.471, -0.338, 0.027],
      ],
      [0.028, 0.012, 0.008, 0.014],
      0xd7ba7c
    )
    for (let i = 0; i < 12; i++)
      m.oval(
        [d * (0.17 + (0.314 * i) / 12), 0.25 - i * 0.052, 0.223 - 0.177 * (i / 12) ** 2],
        [0.018, 0.018, 0.018],
        0xffdea6
      )
  }
  attach(girl, 'Head', 'Кайма прозрачного убора', m, girl.userData.joint('Head'))
  const scarf = new T.Mesh(
    new T.CylinderGeometry(0.149, 0.478, 0.84, 24, 1, true, -1.29, 2.58),
    new T.MeshStandardMaterial({
      color: 0xe2e4c7,
      opacity: 0.21,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    })
  )
  scarf.position.set(0, 0.017, -0.018)
  girl.userData.attach('Head', scarf)
  p('Склонившийся над убором', 17.35, 23.65, 4.66, -43, 'stand', {
    lean: 33,
    tilt: 15,
    armR: [41, 19, 46, 8],
    armL: [-17, 42, 51, 38],
    look: [20, -12, -4],
    legL: [19, 7, 21, 7],
    legR: [-8, 14, 18, 12, 11],
  })
}

function berries({ person: p, view }) {
  p('Обнявший землянику', 8.92, 38.31, 5.04, 16, 'stand', {
    lean: 61,
    look: [-12, -25, 11],
    hair: 'gold',
    armL: { target: [10.67, 3.72, 38.64], pole: [10.95, 4.43, 38.24], curl: 0.16 },
    armR: { target: [7.82, 3.32, 40.26], pole: [7.51, 4.01, 39.67], curl: 0.13 },
    motion: 0.097,
    legR: [9, 11, 16, 4, 17],
    legL: [13, 8, 19, 4, 7],
  })
  const girl = p('Девушка на лугу', 13.11, 40.86, 5.58, 48, 'ground', {
    female: true,
    hair: 'gold',
    armR: [-19, 19, 9, -7],
    armL: [-4, 16, 52, -9],
    tilt: 15,
    look: [15, -9, -11],
    twist: -19,
    legR: [99, 7, 71, 7, 21],
    legL: [97, 17, 82, 12, 11],
  })
  const pip = new Forms()
  pip.oval([0, -0.095, 0.342], [0.091, 0.098, 0.096], 0xb6321b)
  pip.oval([-0.038, -0.062, 0.428], [0.013, 0.016, 0.013], 0xffcf91)
  attach(girl, 'Head', 'Вишня у губ девушки', pip, girl.userData.joint('Head'))
  p('У длинных тычинок', 16.54, 43.86, 5.24, -65, 'kneel', {
    lean: 57,
    look: [24, -11, 2],
    armR: [11, 16, 13, 8],
    armL: [31, 17, 27, 13],
    hair: 'auburn',
    motion: 0.146,
  })
  view('fieldberry', 'Объятие земляники', [11.72, 4.64, 50.26], [10.73, 3.36, 40.22])
}

function circle({ person: p }) {
  const girl = p('Вишня у хрустального столба', 23.63, 42.95, 5.85, -22, 'stand', {
    female: true,
    hair: 'black',
    skin: 0x50382f,
    look: [-47, -12, 9],
    armR: [22, 18, 113, 11, 0.36],
    armL: [-14, 11, 38, 19],
    legL: [11, 9, 8, 7],
    legR: [-8, 11, 9, 6, 12],
  })
  pair(girl, true)
  const back = p('Лоза вокруг ног', 25.56, 44.34, 5.81, 198, 'stand', {
    hair: 'bald',
    lean: 4,
    look: [16, -6],
    armL: [-9, 19, 27, 14],
    armR: [17, 16, 34, 17],
  })
  const garland = new Forms()
  const vine = Array.from({ length: 51 }, (_, j) => {
    const t = j / 50
    return [0.574 * sin(12.11 * t), -0.42 - 2.01 * t, 0.62 * cos(12.11 * t)]
  })
  garland.curl(vine, [0.018, 0.026, 0.01], 0x4a5a29, 64, 6)
  for (let i = 0; i < 50; i += 3) {
    const [x, y, z] = vine[i]
    garland.oval([x + 0.062, y, z], [0.053, 0.12, 0.026], i % 2 ? 0x84933e : 0x5a6d23, [0, i, 0.55], 10)
  }
  attach(back, 'Hips', 'Стебель с зелёными листьями', garland, back.userData.joint('Hips'))
  p('Золотая прядь', 27.52, 44.09, 5.69, -68, 'stand', {
    female: true,
    hair: 'gold',
    armL: [-19, 21, 76, 34],
    armR: [7, 14, 84, 36],
    lean: -6,
    look: [16, -11],
  })
  p('Собеседница с локонами', 24.91, 41.38, 5.71, 33, 'stand', {
    female: true,
    hair: 'gold',
    look: [23, -1, -12],
  })
  p('В тени венка', 26.71, 39.88, 5.87, -24, 'stand', {
    armL: [11, 13, 74, 37],
    armR: [19, 19, 92, 46],
    hair: 'dark',
    lean: 6,
  })
}

function witness({ person: p, view }) {
  p('Указывающий в гроте', 31.92, 42.47, 3.46, 26, 'kneel', {
    xyz: [31.92, 1.457, 42.47],
    hair: 'dark',
    cloth: 0x63422c,
    skirt: 0x39261a,
    look: [-14, -5, 4],
    armR: [32, 12, 27, 31, 0.49],
    armL: [-5, 11, 28, 6],
    lean: 22,
    tilt: -12,
    motion: 0.13,
  })
  p('Свидетель в тени', 31.68, 41.02, 3.49, -1, 'kneel', {
    hair: 'black',
    skin: 0x644533,
    lean: 16,
    look: [22, 9],
    armR: [3, 7, 12, 14],
    armL: [5, 9, 35, 19],
  })
  const woman = p('У входа в грот', 33.41, 43.74, 3.48, -9, 'prone', {
    xyz: [33.01, 1.432, 43.56],
    female: true,
    hair: 'gold',
    pitch: 57,
    lean: 13,
    look: [-24, -53, -2],
    armL: [77, 11, 87, 15, 0.32],
    armR: [73, 33, 34, 37, 0.35],
    legL: [61, 9, 94, 8, 21],
    legR: [51, 12, 84, 6, 24],
    motion: 0.11,
  })
  cherry(woman, 'Right', 0.174, 0xb97159)
  view('witness', 'Жест у входа в грот', [32.34, 2.71, 48.34], [32.63, 2.67, 43.19])
}
export function east(ctx) {
  veils(ctx)
  berries(ctx)
  circle(ctx)
  witness(ctx)
}
