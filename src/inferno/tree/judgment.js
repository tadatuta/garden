import { Vector3 } from 'three'
import { X, Z, base } from '../../world/map.js'
import { Model, gold, ink, ivory, brown } from '../../world/art.js'
import { shieldCourt } from './wafer.js'
import { ewerCourt } from './ewer.js'
import { lanternCourt } from './lantern.js'

const frame = (o) => (x, y, z) => o.localToWorld(new Vector3(x, y, z)).toArray()
const iron = 0x494a46,
  red = 0x7b3823
const armor = { hat: 'helmet', cloth: iron, skirt: 0x292526 }

function knight(w, fig) {
  const disc = shieldCourt(w)
  const local = frame(disc)
  const grip = (d) => ({
    target: local(-0.17 + d * 0.31, 0.112, 0.612),
    pole: local(-0.17 + d * 0.649, 0.42, 0.479),
    curl: 0.41,
  })
  const man = fig({
    name: 'Рыцарь на розовом диске',
    size: 2.37,
    xyz: local(-0.17, 0.083, 0.172),
    pelvis: true,
    pose: 'stand',
    lean: 38,
    look: [-12, 13],
    legL: [17, 3, 26, 5, 21],
    legR: [24, 4, 27, 5, 19],
    armL: grip(1),
    armR: grip(-1),
    ...armor,
    block: false,
    motion: 0.31,
  })
  const suit = new Model(w, 1701, 457, 'Оплечья и ожерелье')
  for (const d of [-1, 1]) {
    suit.oval([d * 0.26, 0.135, 0], [0.167, 0.142, 0.158], iron, [0, 0, -0.26 * d], 16)
    suit.ring([d * 0.271, 0.115, 0], 0.156, 0.018, 0x74654c, [0, 0, -0.26 * d])
    for (let i = 0; i < 7; i++) {
      const t = i / 7
      suit.oval(
        [0.198 * t * d, 0.093 + 0.166 * t * t, 0.151 - 0.093 * t * t],
        [0.019, 0.023, 0.022],
        gold,
        [],
        8
      )
    }
  }
  suit.oval([0, 0.075, 0.165], [0.071, 0.073, 0.019], gold, [], 16)
  const attachment = suit.place(1, 0, 0, 0)
  attachment.position.set(0, 0, 0)
  man.userData.attach('Chest', attachment)
  for (const [i, [x, z, yaw, skin, demon]] of [
    [-1.061, -0.43, 61, 0x877d68, 'hound'],
    [-0.45, -1.05, 21, 0x393632, 'rat'],
    [0.729, -0.876, -38, 0x72762f, 'hound'],
    [1.13, 0.197, -88, 0xb6ab38, 'frog'],
  ].entries()) {
    fig({
      name: 'Стая у рыцаря ' + (i + 1),
      size: 1.43,
      skin,
      demon,
      xyz: local(x, 0.027, z),
      pose: 'crawl',
      pitch: 87,
      look: [4, -54],
      yaw,
      block: false,
    })
  }
  const coins = new Model(w, 1701, 457, 'Игральные кости и монеты')
  for (let i = 0; i < 7; i++) {
    const a = 2.32 * i
    const x = -0.63 + 0.162 * Math.cos(a),
      z = 1.014 + 0.13 * Math.sin(a)
    coins.rod([x, 0, z], [x, 0.026 + 0.006 * i, z], 0.074, 0.074, gold, 13)
  }
  for (const [x, z, n] of [
    [-0.38, 0.89, 2],
    [-0.21, 1.04, 5],
  ]) {
    coins.box([x, 0.06, z], [0.119, 0.119, 0.119], ivory, [0, 0.38, 0])
    for (let j = 0; j < n; j++) {
      const dx = j === 4 ? 0 : j % 2 ? 0.031 : -0.031
      const dz = j === 4 ? 0 : j === 0 || j === 2 ? 0.031 : -0.031
      coins.oval(
        [x + 0.928 * dx + 0.371 * dz, 0.12, z + 0.928 * dz - 0.371 * dx],
        [0.009, 0.003, 0.009],
        ink,
        [],
        7
      )
    }
  }
  const spoils = coins.place(1, 0, 0, 0)
  disc.add(spoils)
  spoils.position.set(0, 0, 0)
}

function jar(w, fig) {
  const ewer = ewerCourt(w)
  const local = frame(ewer)
  const hand = (d, y) => ({
    target: local(0.279 - d * 0.19, y, -0.136),
    pole: local(0.109 - d * 0.504, y - 0.201, 0.143),
    curl: 0.72,
  })
  fig({
    name: 'Внутри кувшина',
    xyz: local(0.104, 2.957, 0.157),
    pelvis: true,
    pose: 'walk',
    yaw: 168,
    size: 1.88,
    armL: hand(1, 3.725),
    armR: hand(-1, 3.478),
    legL: [49, 4, 79, 2, 8],
    legR: [25, 6, 33, 6],
    look: [-26, -21],
    block: false,
  })
  const porter = fig({
    name: 'С ношей у кувшина',
    at: [1732, 478],
    yaw: -73,
    pose: 'crawl',
    look: [31, -30],
    size: 2.13,
  })
  const back = porter.userData.joint('Chest')
  fig({
    name: 'В белой рубашке на спине',
    xyz: [back.x, back.y + 0.32, back.z],
    pelvis: true,
    pose: 'sit',
    legL: [64, 53, 106, 14],
    legR: [64, 53, 106, 14],
    size: 1.34,
    cloth: 0xc9bd97,
    hat: 'hood',
    lean: 17,
    yaw: -73,
    block: false,
  })
  fig({
    name: 'У ручки кувшина',
    at: [1781, 462],
    size: 1.83,
    yaw: -42,
    pose: 'despair',
    female: true,
    hat: 'hood',
    cloth: 0xede2c6,
  })
  fig({ name: 'В тени клинка', at: [1743, 464], size: 1.79, yaw: -41, pose: 'ground', look: [6, -18] })
  const rat = fig({
    name: 'Протянувший шест',
    at: [1773, 479],
    size: 1.98,
    yaw: -81,
    pose: 'guard',
    demon: 'rat',
    skin: 0x6c5540,
    hat: 'cap',
    cloth: 0x654634,
  })
  const rod = new Model(w, 1773, 479, 'Ореховый шест')
  rod.rod([-0.218, 0, 0], [1.57, -0.074, 0.087], 0.021, 0.014, brown)
  rod.rod([1.45, -0.071, 0.079], [1.62, -0.077, 0.092], 0.023, 0.011, gold)
  const stick = rod.place(1, 0, 0, 0)
  stick.position.set(0, -0.081, 0.012)
  rat.userData.attach('RightHand', stick)
}
function lamp(w, fig) {
  lanternCourt(w)
  const threshold = 1.033
  const point = (x, y, z) => [X(1760) + x, threshold + y, Z(414) + z]
  fig({
    name: 'За дверцей фонаря',
    size: 1.77,
    pose: 'lunge',
    xyz: point(-0.15, 0.034, 0.42),
    yaw: -19,
    ...armor,
    armR: [11, 22, 7, 5],
    look: [-19, 3],
  })
  fig({
    name: 'В куполе фонаря',
    size: 1.29,
    xyz: point(0, 1.941, 0),
    pose: 'reach',
    armL: [147, 15, 25, 17],
    hat: 'helmet',
    cloth: iron,
    yaw: -52,
    block: false,
  })
  const weapons = new Model(w, 1760, 414, 'Стража с пиками')
  for (const [i, [u, v, yaw]] of [
    [1724, 409, 18],
    [1742, 399, 53],
    [1771, 401, -37],
    [1783, 415, -57],
  ].entries()) {
    const a = (yaw * Math.PI) / 180
    const p = (x, y, z) => [
      X(u) - X(1760) + x * Math.cos(a) + z * Math.sin(a),
      base(u, v) + y,
      Z(v) - Z(414) - x * Math.sin(a) + z * Math.cos(a),
    ]
    const grip = (d) => ({
      target: point(...p(0.072 + d * 0.056, 1.351 + 0.163 * d, 0.425)).map((n, j) =>
        j === 1 ? n - threshold : n
      ),
      pole: point(...p(d * 0.463, -0.047, 0.184)),
      curl: 0.78,
    })
    fig({
      name: 'Страж у фонаря ' + (i + 1),
      at: [u, v],
      yaw,
      size: 1.92 + i * 0.056,
      pose: 'guard',
      ...armor,
      armL: grip(1),
      armR: grip(-1),
      look: [i === 1 ? 24 : -19, 7],
    })
    const top = 3.26 + 0.39 * Math.sin(8.7 * i)
    const spear = (h) => p(0.072 + (h - 1.351) * 0.343, h, 0.483)
    weapons.rod(spear(0), spear(top), 0.021, 0.014, brown)
    weapons.rod(spear(top), spear(top + 0.36), 0.069, 0.001, 0x959084, 4)
    weapons.rod(spear(top - 0.126), spear(top + 0.023), 0.029, 0.031, gold)
  }
  weapons.place(1, 0, 0, 0)
  fig({ name: 'У дверной петли', at: [1736, 429], size: 2.08, yaw: 19, pose: 'despair', hat: 'helmet' })
  fig({ name: 'Пленник под копьями', at: [1756, 432], size: 1.88, yaw: -45, pose: 'plead' })
  const crow = fig({
    name: 'Поднимающий меч',
    at: [1710, 428],
    size: 2.02,
    yaw: 58,
    pose: 'reach',
    demon: 'bird',
    cloth: red,
    skin: 0x575244,
  })
  const sword = new Model(w, 1710, 428, 'Клинок перед фонарём')
  sword.rod([-0.195, 0, 0], [0.154, 0, 0], 0.023, 0.026, ink)
  sword.rod([0.141, 0, -0.154], [0.141, 0, 0.154], 0.021, 0.021, gold)
  sword.rod([0.151, 0, 0], [1.15, 0, 0], 0.067, 0.029, 0xa1aba4, 4)
  sword.rod([1.15, 0, 0], [1.295, 0, 0], 0.029, 0.001, ivory, 4)
  sword.oval([-0.192, 0, 0], [0.026, 0.038, 0.038], gold)
  const blade = sword.place(1, 0, 0, 0)
  blade.position.set(0, -0.091, 0.012)
  crow.userData.attach('LeftHand', blade)
}

// The lines of the masts converge above the right boat. A single
// reaching figure clings to the nearest line below the burning cup.
function mast(w, fig) {
  const m = new Model(w, 1655, 496, 'Костёр в чаше на мачте')
  const peak = [0.3, 6.43, -0.81]
  for (const start of [
    [0, 0, 0],
    [1.31, 0, -0.29],
    [-1.86, 0, 0.45],
    [-0.69, 0, 1.52],
  ]) {
    m.rod(start, peak, start[0] === 0 ? 0.069 : 0.016, 0.013, 0x292925, 7)
  }
  m.lathe(
    peak,
    [
      [0.013, 0],
      [0.198, 0.041],
      [0.421, 0.21],
      [0.432, 0.257],
      [0.38, 0.251],
      [0.18, 0.103],
      [0.01, 0.092],
    ],
    0x373332,
    24
  )
  m.place(1, 0, 0.183, 0)
  const glow = new Model(w, 1655, 496, 'Уголья над водой')
  for (let i = 0; i < 11; i++) {
    const a = i * 2.39
    glow.luminous(
      glow.rod(
        [0.227 * Math.cos(a), 0.146, 0.22 * Math.sin(a)],
        [0.126 * Math.cos(a) - 0.13, 0.45 + 0.27 * Math.sin(6.9 * i), 0.14 * Math.sin(a)],
        0.096,
        0.005,
        i % 3 ? 0x9f3619 : 0xf58327,
        7
      )
    )
  }
  const fire = glow.place(1, 0, 0, peak[1])
  fire.position.x += peak[0]
  fire.position.z += peak[2]
  w.animate.push((t) => {
    fire.scale.y = 1 + 0.149 * Math.sin(17 * t) + 0.088 * Math.sin(9.1 * t)
  })
  const line = (h) => [X(1655) - 1.86 + (2.16 * h) / 6.43, h, Z(496) + 0.45 - (1.26 * h) / 6.43]
  const torso = line(4.49)
  fig({
    name: 'Под чашей с углями',
    xyz: [torso[0] - 0.077, 4.49, torso[2] + 0.047],
    pelvis: true,
    size: 1.92,
    pose: 'hang',
    armL: { target: line(5.28), curl: 0.81 },
    armR: { target: line(5.31), curl: 0.77 },
    yaw: 94,
    roll: -16,
    legL: [41, 4, 67, 4, 28],
    legR: [-4, 7, 16, 4, 29],
    block: false,
  })
}

export function judgment(w, fig) {
  knight(w, fig)
  jar(w, fig)
  lamp(w, fig)
  mast(w, fig)
}
