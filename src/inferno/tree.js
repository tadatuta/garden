import { Model, brown, ink, ivory } from '../world/art.js'
import { X, Z } from '../world/map.js'
import { tavern } from './tree/tavern.js'
import { boats } from './tree/boats.js'
import band from './tree/band.js'
import { frozenLake } from './tree/ice.js'
import { procession } from './tree/procession.js'
import { pilgrim, server, observer } from './tree/garb.js'
import { judgment } from './tree/judgment.js'

const to = (x, y, z) => [X(1551) + 0.95 * x, 0.95 * y, Z(524) + 0.95 * z]
const gray = 0x6a6656,
  saffron = 0xaa8437
const wool = (c) => ({ cloth: c, skirt: c, hat: 'hood' })
const ice = (u, v, y = 0) => [X(u), y, Z(v)]

// The shell rises behind the skull. Longer dark locks trail over the
// ivory rim and follow the head socket, down to the hollow at the nape.
function tresses(w, head) {
  const m = new Model(w, 1551, 524, 'Пряди под блюдом')
  for (let i = 0; i < 41; i++) {
    const a = 0.96 + i * 0.109
    const reach = 0.96 + 0.236 * Math.sin(i * 13.07)
    const wave = 0.047 * Math.cos(17 * i)
    const line = Array.from({ length: 12 }, (_, j) => {
      const t = j / 11
      const r =
        0.77 + 0.179 * Math.sin(Math.min(1, t * 2.88) * 1.57) + wave + 0.037 * Math.sin(10 * t + i)
      return [
        r * Math.sin(a) + t * 0.068 * Math.cos(8 * t + i),
        0.93 - (0.95 + reach) * t,
        1.039 * r * Math.cos(a) + 0.105 - t * t * 0.29,
      ]
    })
    m.curl(line, [0.019, 0.122, 0.138, 0.062, 0.001], i % 4 === 0 ? 0x38281a : 0x221911, 18, 7)
    m.curl(
      line.map(([x, y, z]) => [x + 0.108 * Math.sin(a), y, z + 0.11 * Math.cos(a)]),
      [0.003, 0.018, 0.012, 0.002],
      i % 3 ? 0x4c3728 : 0x664c30,
      12,
      4
    )
  }
  const locks = m.place(1, 0, 0, 0)
  locks.position.set(0, 0, 0)
  head.userData.attach('Head', locks)
}
function highTable(w, fig) {
  const head = fig({
    name: 'Человек-дерево',
    xyz: to(3.48, 10.43, 2.86),
    size: 19.1,
    portrait: 'tree',
    yaw: 9,
    roll: 3,
    pitch: 3,
    headOnly: true,
    hair: 'bald',
    skin: 0xfff9df,
    motion: 0.075,
  })
  tresses(w, head)
  for (const [i, detail] of [
    { hair: 'dark', lean: 8, yaw: 38, look: [14, -8, 2], skin: 0xc48b68 },
    { hair: 'black', look: [19, -11, 2], lean: 11, skin: 0xba8b69 },
    { female: true, hair: 'black', lean: 19, yaw: 9, look: [17, -8, -8], skin: 0xe5af81 },
    { demon: 'bird', cloth: 0x4a231e, skin: 0x724626, lean: 18, look: [-23, -7, 6] },
  ].entries()) {
    const x = -1.88 + i * 0.843
    const hand = (d) => ({
      target: to(
        x + 0.179 * d + (i === 0 ? 0.125 : 0),
        7.237 + (i === 1 && d === 1 ? 0.145 : 0),
        i === 0 && d === 1 ? 4.674 : 4.766
      ),
      pole: to(x + 0.42 * d, 7, 4.46),
      curl: 0.24,
    })
    fig({
      name: 'За столом в скорлупе ' + (i + 1),
      xyz: to(x, 6.926, 4.241),
      legL: [99.5, 9, 100, 7, -1],
      legR: [99.3, 8, 100, 8, -1],
      pose: 'sit',
      size: 1.67,
      pelvis: true,
      armL: hand(1),
      armR: hand(-1),
      block: false,
      ...detail,
    })
  }
  const pouring = fig({
    name: 'У бочки с вином',
    xyz: to(-4.779, 6.698, 3.78),
    yaw: 90,
    size: 1.73,
    pose: 'kneel',
    ...wool(0x8c805a),
    lean: 69,
    look: [-7, -35],
    armL: { target: to(-4.12, 7.531, 3.498), pole: to(-4.61, 7.328, 3.271), curl: 0.27 },
    armR: { target: to(-4.302, 7.035, 3.818), pole: to(-4.94, 6.907, 4.16), curl: 0.55 },
    block: false,
  })
  server(w, pouring)
  const onlooker = fig({
    name: 'Выглянувший из скорлупы',
    xyz: to(-0.097, 6.534, 5.624),
    pelvis: true,
    size: 1.52,
    pose: 'prone',
    pitch: 61,
    yaw: -68,
    look: [57, -57, -11],
    armL: { target: to(-0.551, 6.307, 6.047), pole: to(-0.239, 6.521, 6.183), curl: 0.1 },
    armR: { target: to(-0.656, 6.806, 5.772), pole: to(-0.657, 6.431, 5.637), curl: 0.29 },
    legL: [-25, 6, 18.38, 4, 11],
    legR: [-25, 6, 19.32, 4, 7],
    hair: 'black',
    skin: 0xb87c52,
    cloth: 0x655d4a,
    skirt: 0x493927,
    block: false,
  })
  observer(w, onlooker)
  // The ladder and both grips use the same rise. The climb pauses just
  // below the broken shell, with one foot two rungs higher than the other.
  const rail = (n, d) =>
    to(-3.8 + (0.79 * n) / 17 + 0.37 * d, (6.55 * n) / 17, 5.9 - (1.69 * n) / 17 + 0.112)
  const climber = fig({
    name: 'Поднимающийся в таверну',
    size: 2.66,
    xyz: to(-3.526, 3.519, 5.778),
    pelvis: true,
    yaw: 179,
    pose: 'walk',
    ...wool(gray),
    skin: 0x575544,
    hat: undefined,
    hair: 'black',
    lean: 24,
    look: [4, -20],
    armL: { target: rail(12, -1), pole: to(-4.31, 3.84, 5.67), curl: 0.74 },
    armR: { target: rail(11, 1), pole: to(-2.67, 3.84, 5.77), curl: 0.8 },
    legR: [98, 6, 123, 0, -24],
    legL: [26, 3, 35, 0, -8],
    block: false,
  })
  pilgrim(w, climber)
}

function shipwreck(w, fig) {
  boats(w, (side, h) => {
    const boat = (x, y, z) => to(...h.transform(x, y, z))
    const left = side < 0
    fig({
      name: left ? 'Золотой рукав у румпеля' : 'В белом капюшоне над бортом',
      size: 1.68,
      pose: 'crouch',
      xyz: boat(-1.69, -0.03, 0.34),
      yaw: 44,
      ...wool(left ? saffron : ivory),
      look: [-27, -6, 8],
      armR: [51, 27, 53, 17],
      block: false,
    })
    if (!left)
      fig({
        name: 'Укрытый в корнях',
        size: 1.58,
        pose: 'ground',
        xyz: boat(1.72, -0.041, 0.23),
        yaw: 70,
        cloth: 0x4a3021,
        lean: 20,
        look: [-42, -26, 0],
        block: false,
      })
  })
  const m = new Model(w, 1551, 524, 'Доска среди льдов')
  // A diagonal plank balances between the stern and a fallen spar.
  const plank = (x, y, z) => [8.526 + 0.841 * x - 0.541 * z, 0.535 + y, -0.19 + 0.541 * x + 0.841 * z]
  m.box(plank(0, 0, 0), [4.73, 0.163, 0.82], 0x665f4e, [0, -0.571, 0])
  for (const d of [-1, 1]) {
    for (const z of [-0.303, 0.303]) m.oval(plank(2.2 * d, 0.083, z), [0.037, 0.011, 0.037], ink)
    m.rod(plank(1.42 * d, -0.58, 0), plank(1.42 * d, -0.08, 0), 0.153, 0.14, brown)
    const [x, , z] = to(...plank(1.42 * d, 0, 0))
    w.block(x, z, 0.332)
    const o = fig({
      name: d > 0 ? 'Улитка с усиками' : 'У другого края доски',
      xyz: to(...plank(0.52 * d, 0.256, -0.129)),
      pelvis: true,
      pose: 'sit',
      size: 1.98,
      yaw: d > 0 ? 151 : 124,
      ...wool(d > 0 ? 0xb7b7a4 : 0x886c50),
      lean: d > 0 ? 18 : 28,
      look: [-19, 3],
      block: false,
    })
    if (d > 0) {
      const feelers = new Model(w, 1551, 524, 'Рожки улитки')
      for (const k of [-1, 1]) {
        feelers.rod([0.049 * k, 0.12, 0.07], [0.149 * k, 0.39, 0.107], 0.018, 0.006, 0xb8ad87)
        feelers.oval([0.149 * k, 0.39, 0.107], [0.015, 0.019, 0.013], 0xe9c368)
      }
      const tips = feelers.place(1, 0, 0, 0)
      tips.position.set(0, 0, 0)
      o.userData.attach('Head', tips)
    }
  }
  m.place(0.95, 0, 0, 0)
  // Only the exposed extremities break through the dark ice.
  for (const [i, parameters] of [
    { xyz: to(4.67, -0.71, 2.44), yaw: -106, pose: 'reach', lean: 38 },
    {
      xyz: to(7.63, -0.52, 2.461),
      yaw: 45,
      pose: 'stand',
      roll: 174,
      legL: [21, 4, 36, 8, 29],
      legR: [11, 6, 18, 2, 13],
    },
    { xyz: to(8.19, -0.529, 3.26), yaw: -31, pose: 'stand', lean: 11, hair: 'auburn', look: [17, -8, 8] },
  ].entries()) {
    const g = fig({
      name: 'В ледяной воде ' + (i + 1),
      size: 2.04,
      pelvis: true,
      block: false,
      ...parameters,
    })
    const y = g.position.y
    w.animate.push((t) => {
      g.position.y = y + 0.041 * Math.sin(t * 1.21 + 2.15 * i)
    })
  }
}

export function tree({ w, fig, view }) {
  tavern(w)
  band(w)
  highTable(w, fig)
  procession(w, fig, to, ice)
  shipwreck(w, fig)
  frozenLake(w, fig)
  judgment(w, fig)
  view('treeman', 'Человек-дерево', to(3.3, 10.3, 16.85), to(3.48, 10.63, 3.64))
  view('tavern', 'Таверна в скорлупе', to(-1.666, 8.173, 9.33), to(-1.579, 7.4, 4.058))
  view('pipes', 'Хоровод вокруг волынки', to(1.04, 15.25, 12.34), to(0.85, 13.64, 1.81))
  view('ice', 'На тонком льду', ice(1651, 691, 5.32), ice(1648, 583, 1.29))
  view('wafer', 'Рыцарь на розовом диске', ice(1709, 527, 6.86), ice(1706, 456, 4.38))
}
