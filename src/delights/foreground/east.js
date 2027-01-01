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
  p('Обнявший землянику', 8.23, 38.96, 5.04, 18, 'stand', {
    portrait: 'berry',
    lean: 65,
    tilt: 14,
    look: [-16, -51, 23],
    hair: 'gray',
    armL: { target: [8.64, 4.33, 41.22], pole: [10.01, 5.22, 42.19], curl: 0.13 },
    armR: { target: [7.61, 3.34, 40.95], pole: [6.61, 3.94, 40.22], curl: 0.13 },
    motion: 0.097,
    legR: [9, 11, 16, 4, 17],
    legL: [7, 3, 15, 4, 7],
  })
  const girl = p('Девушка на лугу', 13.11, 40.86, 5.58, 66, 'ground', {
    female: true,
    hair: 'gold',
    portrait: 'meadow',
    armR: { target: [12.41, 1.937, 41.92], pole: [11.94, 2.37, 42.39], curl: 0.13 },
    armL: {
      target: [13.2, 3.453, 41.267],
      pole: [13.96, 2.49, 41.6],
      curl: 0.5,
      fingers: [0.112, 0.35, 0.46, 0.55],
    },
    pronationL: 9,
    tilt: 15,
    look: [-39, -4, -35],
    twist: -37,
    legR: [99, 5, 26, 7, 21],
    legL: [97, 17, 28, 12, 11],
  })
  const pip = new Forms()
  pip.oval([0, 0, 0], [0.096, 0.102, 0.1], 0xb6321b, [], 24)
  pip.oval([-0.038, 0.033, 0.089], [0.013, 0.016, 0.013], 0xffcf91)
  // The thumb supports the fruit from below, with the index over it.
  const tip = girl.userData.joint
  const centre = tip('LeftHandThumbEnd').lerp(tip('LeftHandIndexEnd'), 0.5)
  centre.add(new T.Vector3(-0.03, -0.008, -0.007))
  attach(girl, 'LeftHand', 'Вишня у губ девушки', pip, centre)
  p('У длинных тычинок', 16.54, 43.86, 5.24, -65, 'kneel', {
    lean: 57,
    look: [24, -11, 2],
    armR: [11, 16, 13, 8],
    armL: [31, 17, 27, 13],
    hair: 'auburn',
    motion: 0.146,
  })
  view('fieldberry', 'Объятие земляники', [10.79, 7.41, 48.54], [12.64, 3.98, 41.04])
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
    portrait: 'witness',
    xyz: [31.92, 1.428, 42.47],
    hair: 'dark',
    cloth: 0x63422c,
    skirt: 0x39261a,
    look: [-14, -3, -6],
    armR: { target: [32.16, 2.8, 43.57], pole: [30.64, 3.01, 43.73], curl: 0.81, indexCurl: 0.015 },
    pronationR: 24,
    armL: [-16, 27, 30, 6],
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
  const woman = p('У входа в грот', 32.94, 43.02, 3.48, -9, 'prone', {
    portrait: 'cave',
    xyz: [32.94, 1.432, 43.02],
    female: true,
    hair: 'gold',
    pitch: 79,
    lean: -10,
    look: [-27, -79, -10],
    armL: { target: [33.247, 2.43, 44.038], pole: [33.87, 1.6, 44.25], curl: 0.46 },
    armR: { target: [32.82, 1.67, 44.22], pole: [31.54, 1.37, 44.53], curl: 0.26 },
    legL: [25, 9, 90, 8, 21],
    legR: [22, 9, 88, 6, 24],
    motion: 0.11,
  })
  const fruit = new Forms()
  fruit.oval([0, 0, 0], [0.193, 0.198, 0.18], 0xba8772, [], 24)
  fruit.curl(
    [
      [-0.106, 0.163, 0.015],
      [-0.052, 0.171, 0.067],
      [0.023, 0.153, 0.103],
      [0.092, 0.159, 0.064],
    ],
    [0.005, 0.011, 0.003],
    0x6e4324,
    11,
    5
  )
  attach(
    woman,
    'RightHand',
    'Розовый плод у стеклянной трубки',
    fruit,
    palm(woman, 'Right').add(new T.Vector3(0.056, 0.15, -0.285))
  )
  view('pointer', 'Указывающий в гроте', [31.54, 3.38, 46.51], [32.34, 3.665, 42.8])
  view('witness', 'Жест у входа в грот', [32.19, 3.15, 47.55], [32.58, 2.79, 43.68])
}
export function east(ctx) {
  veils(ctx)
  berries(ctx)
  circle(ctx)
  witness(ctx)
}
