import { cherry, cluster, flower, pair, pear, knapsack } from './fruit.js'
import { mallard, vessel, corolla } from './ornaments.js'

function pearDance({ person: p, view }) {
  const g = p('Груша с цветами', -34.75, 41.19, 5.53, 19, 'stand', {
    female: true,
    look: [17, 2],
    hair: 'gold',
    twist: 17,
    tilt: -5,
    armR: [-6, 19, 64, 14, 0.35],
    armL: [43, 9, 58, 62, 0.29],
  })
  pear(g)
  p('Обращённый к небу', -32.86, 42.76, 5.85, -20, 'stand', {
    look: [-16, -25, 12],
    hair: 'auburn',
    lean: -9,
    tilt: 8,
    armR: [128, 41, 25, -16],
    armL: [-21, 12, 35, -13],
  })
  const girl = p('Вишня на макушке', -30.93, 42.32, 5.44, -38, 'stand', {
    hair: 'black',
    skin: 0x573c30,
    female: true,
    look: [12, -8],
    armL: [-33, 43, 93, 36],
    armR: [-18, 25, 87, 62],
    legL: [8, 6, 8, 4],
    legR: [-6, 7, 11, 7, 12],
  })
  pair(girl, true)
  for (const [i, [x, z, yaw]] of [
    [-35.22, 38.96, 23],
    [-33.18, 39.74, 42],
    [-31.28, 39.66, -18],
    [-32.78, 38.12, -9],
  ].entries())
    p('У края сада · ' + (i + 1), x, z, 5.27 + 0.46 * Math.cos(i * 2) ** 2, yaw, 'stand', {
      female: i % 2 === 0,
      lean: 4,
      look: [23 - i * 9, i * 3 - 4],
      armL: [11, 9, 31, 7],
      armR: [6, 7, 33, 18],
    })
  view('pear', 'Груша с синими цветами', [-33.51, 4.03, 50.14], [-32.99, 4.79, 42.44])
}
function rose({ person: p, view }) {
  // Top, little round aperture at the base, and the ragged breach at right.
  p('В верхней щели розовой оболочки', -22.58, 40.95, 3.17, 1, 'crouch', {
    xyz: [-22.36, 2.84, 40.95],
    pelvis: true,
    female: true,
    lean: 39,
    hair: 'gold',
    look: [-30, -64, -8],
    motion: 0.036,
    block: false,
    armR: [54, 11, 106, 24, 0.11],
    armL: [-27, 17, 62, 29, 0.16],
    legL: [64, 9, 131, 5, 29],
    legR: [58, 6, 124, 11, 29],
  })
  p('У стеклянного горла', -23.02, 40.64, 2.92, 0, 'prone', {
    xyz: [-23.22, 1.8, 40.75],
    pelvis: true,
    hair: 'gold',
    female: true,
    armR: [13, 8, 82, 32],
    armL: [3, 17, 73, 21],
    pitch: 90,
    look: [-5, -54, 7],
    motion: 0.035,
    block: false,
    legL: [-3, 4, 61, 5, 19],
    legR: [-3, 4, 68, 5, 12],
  })
  p('Через пролом в розовом плоде', -20.12, 43.36, 3.34, 227, 'crawl', {
    pitch: 89,
    armR: [46, 11, 36, 8],
    armL: [36, 18, 71, 9],
    look: [11, -47],
    motion: 0.07,
  })
  p('Наклонившийся к пролому', -24.66, 42.63, 4.96, 120, 'bent', {
    lean: 54,
    look: [-16, 1, -8],
    hair: 'gold',
    armL: [27, 23, 41, 12],
    armR: { target: [-22.99, 3.12, 43.25], pole: [-24.49, 3.13, 43.89], curl: 0.08 },
    legL: [3, 11, 6, 7],
    legR: [9, 6, 17, 8],
  })
  const a = p('Разговор у розовой скорлупы', -23.51, 36.49, 4.96, 42, 'stand', {
    look: [6, -14, -6],
    lean: -4,
    armL: [11, 12, 114, 21],
    armR: [-20, 17, 65, 13],
    hair: 'auburn',
  })
  flower(a)
  p('Склонившая голову', -21.18, 35.61, 5.47, -38, 'stand', {
    female: true,
    look: [-9, 26, 5],
    lean: 12,
    armR: [37, 12, 64, 13],
    armL: [-7, 17, 27, 18],
  })
  const porter = p('Земляника на спине', -19.72, 37.18, 5.28, -53, 'stand', {
    female: true,
    lean: 31,
    look: [-17, -18, 11],
    armR: [46, 11, 26, 13],
    armL: [12, 26, 37, 14],
  })
  knapsack(porter)
  view('rose', 'Три пролома в розовом плоде', [-22.72, 3.73, 48.27], [-22.59, 3.18, 41.71])
}

function berryGatherers({ person: p }) {
  const low = p('Поднявший синие ягоды', -28.16, 29.28, 4.22, 61, 'kneel', {
    lean: 23,
    look: [9, 8],
    armR: [43, 12, 37, 14],
    armL: [59, 9, 26, 13],
    hair: 'gold',
  })
  cluster(low, 'Right', 0.87)
  const girl = p('Девушка с вишней', -13.53, 40.15, 4.94, 42, 'ground', {
    female: true,
    hair: 'gold',
    look: [-12, 22, 7],
    lean: -3,
    legR: [87, 12, 15, 7, 11],
    legL: [103, 9, 49, 9, 16],
    armR: [14, 12, 117, 22, 0.38],
    armL: [8, 22, 41, 7, 0.17],
  })
  cherry(girl, 'Right', 0.161)
  p('У пёстрой кожуры', -11.86, 36.97, 4.71, -10, 'ground', {
    female: true,
    hair: 'auburn',
    lean: -4,
    tilt: -6,
    look: [-31, 12, -9],
    legR: [97, 15, 33, 5, 19],
    legL: [79, 17, 23, 4, 17],
    armL: [-9, 28, 89, 36],
    armR: [4, 22, 88, 43],
  })
  const thirst = p('Пьющий из синего сосуда', -15.93, 32.62, 4.77, 67, 'kneel', {
    lean: -9,
    look: [-9, -44, 5],
    hair: 'auburn',
    armL: [91, 8, 34, 19],
    armR: [91, 7, 47, 18],
  })
  vessel(thirst)
}

function crowd({ person: p }) {
  const girl = p('Две вишни', -10.29, 32.14, 5.36, -7, 'stand', {
    female: true,
    hair: 'gold',
    look: [16, -4, 4],
    lean: -4,
    tilt: -7,
    armR: [-19, 23, 44, 28],
    armL: [-9, 31, 39, 18],
    legR: [-6, 5, 4, 8, 14],
    legL: [7, 6, 8, 2, 3],
  })
  pair(girl)
  p('Рука над синей кожурой', -8.16, 32.73, 5.27, 28, 'stand', {
    armL: [56, 33, 58, 23],
    armR: [-1, 7, 37, 31],
    look: [-39, 11, 8],
    lean: 9,
    twist: -12,
  })
  for (const [i, [x, z, yaw]] of [
    [-12.08, 31.4, -49],
    [-11.61, 29.47, 29],
    [-9.98, 30.18, 13],
    [-8.26, 30.22, -8],
    [-6.57, 30.35, -38],
    [-7.1, 28.63, 22],
    [-9.28, 28.61, -13],
    [-11.05, 27.67, 42],
  ].entries()) {
    p('У двух вишен · ' + (i + 1), x, z, 4.77 + 0.48 * Math.sin(i * 2) ** 2, yaw, 'stand', {
      female: i % 3 === 1,
      hair: i % 2 ? 'gold' : 'auburn',
      lean: (i % 3) * 5,
      tilt: 6 * Math.cos(i),
      armR: [10, 6, 20 + i * 5, 23],
      armL: [4, 8, 35, 16],
      look: [12 * Math.sin(i * 3.6), i % 3 ? 8 : -5, i % 2 ? 9 : -6],
    })
  }
}

function blue({ person: p, view }) {
  // The socket is oblique. Tuck the shins back into its volume to keep
  // the face at the opening, leaving the duck's beak level with the lips.
  const boy = p('Ягода из клюва', -4.09, 35.62, 4.39, 58, 'kneel', {
    xyz: [-4.09, 3.094, 34.98],
    pelvis: true,
    lean: 2,
    look: [-2, -44, -6],
    twist: 5,
    hair: 'dark',
    motion: 0.07,
    legL: [-11, 9, 122, 4, 27],
    legR: [6, 17, 135, 11, 23],
    armL: [-33, 21, 41, 11],
    armR: [-4, 11, 65, 8, 0.41],
  })
  mallard(boy)
  const fruit = p('Гроздь над синим плодом', 0.86, 31.51, 5.59, 38, 'stand', {
    female: true,
    lean: -5,
    look: [13, -18],
    armL: [85, 12, 41, 7],
    armR: [82, 8, 51, 8],
  })
  cluster(fruit, 'Left', 0.88)
  const red = p('Вишня у губ', -3.17, 30.34, 5.54, 48, 'stand', {
    female: true,
    armR: [23, 14, 112, 30, 0.31],
    armL: [-14, 9, 29, 24],
    look: [-12, 8],
    hair: 'gold',
  })
  cherry(red, 'Right', 0.113)
  p('Слушающий над плодом', -0.91, 30.66, 5.46, -34, 'stand', {
    armR: [8, 9, 38, 16],
    armL: [-12, 9, 49, 24],
    look: [14, -5, 3],
    lean: 11,
  })
  p('Профиль за плодом', -4.68, 30.25, 5.71, -71, 'stand', {
    skin: 0x583625,
    hair: 'black',
    armL: [19, 12, 96, 16],
    armR: [6, 11, 57, 8],
  })
  for (const [i, x] of [-4.48, -2.71, -0.73].entries())
    p('За уткой · ' + (i + 1), x, 28.52, 5.46 - i * 0.13, 33 - i * 27, 'stand', {
      female: i === 2,
      hair: i ? 'gold' : 'black',
      look: [-16, 9, 5 * i],
    })
  for (const [i, x] of [1.61, 4.15].entries()) {
    const inverted = p('Перевёрнутый в венчике · ' + (i + 1), x, 38.68, 4.34, 174 - i * 14, 'stand', {
      roll: 180,
      lean: 6,
      look: [18, 3, 0],
      armL: [168, 16, 13, 3],
      armR: [168, 16, 13, 3],
      legL: [54 + i * 13, 9, 103, 8, 17],
      legR: [36 - i * 11, 14, 69, 9, 14],
      motion: 0.09,
    })
    corolla(inverted, i === 1)
  }
  view('mallard', 'Утка и красная ягода', [-4.48, 5.71, 42.16], [-3.69, 4.84, 35.96])
  view('cherries', 'Хоровод у двух вишен', [-12.94, 5.19, 39.34], [-10.28, 4.77, 32.18])
}
export function meadow(ctx) {
  pearDance(ctx)
  rose(ctx)
  berryGatherers(ctx)
  crowd(ctx)
  blue(ctx)
}
