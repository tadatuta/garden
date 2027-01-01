import { Forms } from '../../forms.js'
import { color } from '../../paint.js'
import { husk } from '../../world/fruits.js'
import { base } from '../../world/map.js'
import { at, finish, pearl, night, umber, indigo, bone, carry } from './pigments.js'

const { cos, sin, PI } = Math
// A ring of adults bends inwards around the giant fruit, red
// against the ochre flesh. Their shoulders conceal the low calyx.
function harvest({ fig, root, view }) {
  const fruit = new Forms()
  const u = 739,
    v = 286
  const height = base(u, v)
  const r = 1.03
  fruit.oval(
    [0, 1.078, 0],
    [r, 1.15, r],
    (x, y, z) =>
      color(0x9e2712).lerp(
        color(0xf7863c),
        0.22 + 0.18 * y + 0.13 * cos(14 * x + z) + 0.04 * sin(12 * z)
      ),
    [],
    34
  )
  for (let i = 0; i < 186; i++) {
    const y = (1.94 * (i + 0.5)) / 186 - 0.97,
      a = i * 2.39996,
      k = r * Math.sqrt(1 - y * y)
    fruit.oval(
      [k * sin(a), 1.078 + 1.15 * y, k * cos(a)],
      [0.021, 0.048, 0.021],
      i % 3 ? 0xf2bf7e : 0xd79251,
      [0, a, 0.19 * sin(i)],
      7
    )
  }
  for (let i = 0; i < 11; i++) {
    const a = (i * PI * 2) / 11
    fruit.curl(
      [
        [0, 2.19, 0],
        [0.32 * sin(a), 2.319, 0.32 * cos(a)],
        [0.64 * sin(a), 2.31, 0.64 * cos(a)],
        [0.94 * sin(a), 2.05, 0.94 * cos(a)],
      ],
      [0.09, 0.146, 0.103, 0.003],
      i % 2 ? 0x5c5d28 : 0x91863b
    )
  }
  fruit.rod([0, 2.17, 0], [0.145, 2.56, -0.05], 0.067, 0.039, 0x546325)
  finish(fruit, 'Земляника над хороводом', root, at(u, v, height))
  for (let i = 0; i < 12; i++) {
    const a = (i * 2 * PI) / 12
    const h = 1.53 + 0.07 * cos(3 * i)
    fig({
      name: 'Вокруг земляники · ' + (i + 1),
      size: h,
      female: i % 3 !== 2,
      skin: [0xd9a073, 0xefd1a7, 0xd0a279, 0xe3b486][i % 4],
      at: [u + (1.652 * sin(a)) / 0.08, v + (1.652 * cos(a)) / 0.12],
      yaw: 180 + (a * 180) / PI,
      pose: i % 3 ? 'kneel' : 'crouch',
      lean: i % 2 ? 10 : 14,
      look: [11 * cos(3 * i), -26 + 12 * sin(i)],
      armR: [42, 15, 61, 17],
      armL: [26, 11, 68, 16],
      motion: 0.27,
    })
  }
  view('harvest', 'Круг у земляники', at(722, 324, height + 3.18), at(u, v, height + 1.18))
}
// Replace the solid atlas proxy by a real double-skinned broken fruit.
// The same origin, stem, obstruction and outer dimensions are retained.
function rind({ w, fig, root, view }) {
  const closed = w.scene.getObjectByName('Надломленная кожура')
  if (closed) closed.visible = false
  const origin = at(1277, 397, base(1277, 397))
  const p = (x, y, z) => [origin[0] + x, origin[1] + y, origin[2] + z]
  const m = new Forms()
  husk(m, [0, 2.16, 0], [2.77, 2.42, 2.33], 0xb73f23, 1.16, -0.33, undefined, 0.062, true)
  m.curl(
    [
      [1.22, 3.77, 0],
      [3.1, 3.85, 0],
      [4, 2.93, 0],
      [4.28, 1.06, 0],
    ],
    [0.251, 0.151, 0.093, 0.009],
    umber
  )
  m.oval([0, 0.669, 0.14], [1.866, 0.47, 1.39], 0x632820, [], 28)
  m.oval([0.82, 1.177, -0.198], [1.11, 0.487, 0.96], 0x753023, [], 21)
  m.oval([-0.66, 0.715, 1.26], [1.43, 0.38, 0.792], 0xa54424, [], 23)
  finish(m, 'Открытая киноварная кожура', root, origin)
  const seats = [
    [-1.13, 1.051, 0.33, -70],
    [-0.625, 1.116, 0.71, -44],
    [0.038, 1.116, 0.84, -31],
    [0.796, 1.13, 1.164, -32],
    [1.61, 1.506, 0.09, -38],
    [0.957, 1.672, -0.172, -36],
    [0.245, 1.641, -0.28, -41],
    [-0.592, 1.114, -0.59, -64],
  ]
  for (const [i, [x, y, z, yaw]] of seats.entries()) {
    const size = 1.85 + 0.065 * sin(5 * i)
    fig({
      name: 'В надломленном плоде · ' + (i + 1),
      size,
      xyz: p(x, y, z),
      pose: 'ground',
      yaw,
      lean: -7 + 7 * sin(i),
      twist: 11,
      hair: i % 3 === 0 ? 'gold' : 'dark',
      female: i % 2 === 0,
      legL: [107, 4, 40, 2, 13],
      legR: [108, 5, 47, 1, 12],
      armL: [38, 14, 42, 9],
      armR: [21, 13, 61, 16],
      look: [19, -3 + 8 * sin(i)],
      motion: 0.29,
      block: false,
    })
  }
  view('rind', 'В надломленном плоде', p(-0.81, 4.31, 5.55), p(-0.44, 2.018, 0.76))
}
// From the distant paths to the foremost climbing party, the scale
// increases with each ridge. The two lines vanish behind the crowns.
function distant({ fig }) {
  for (const [u, v, count, direction] of [
    [501, 202, 8, 1],
    [550, 193, 4, -1],
    [1262, 209, 9, -1],
    [1131, 199, 3, 1],
  ]) {
    for (let i = 0; i < count; i++) {
      const size = 0.625 + 0.25 * (i / count)
      fig({
        name: 'На гребне · ' + u + ' · ' + (i + 1),
        size,
        at: [u + i * 6.96, v - 0.72 * i + 1.38 * cos(i * 2)],
        yaw: direction * 83 + 8 * sin(i),
        pose: 'walk',
        lean: 5 + 4 * sin(i * 3),
        female: i % 2 === 0,
        look: [17 * cos(i * 3), 6],
        motion: 0.52,
        block: false,
      })
    }
  }
  const groups = [
    [701, 248, 3],
    [732, 251, 1],
    [777, 247, 4],
    [1077, 235, 2],
    [1108, 224, 2],
    [1345, 275, 3],
    [465, 402, 3],
    [1341, 390, 3],
    [1296, 418, 5],
    [1288, 274, 1],
    [531, 279, 1],
    [717, 234, 2],
  ]
  for (const [u, v, n] of groups) {
    for (let i = 0; i < n; i++) {
      const left = i < n / 2
      const size = (v > 350 ? 1.918 : v < 220 ? 0.98 : 1.312) + 0.1 * sin(u + i)
      fig({
        name: 'На берегу · ' + u + ' · ' + (i + 1),
        size,
        at: [u + i * (v > 350 ? 17.91 : 12.91), v + 2.13 * cos(i)],
        yaw: n === 1 ? 82 : left ? 26 : -28,
        pose: n === 1 ? 'bent' : i === 0 && n > 2 ? 'lunge' : i % 2 ? 'ground' : 'kneel',
        skin: u === 1296 ? 0x905839 : undefined,
        look: [left ? 21 : -12, i === 0 ? 13 : -14],
        female: i % 3 !== 0,
        motion: 0.4,
      })
    }
  }
}
function carriers({ fig, root }) {
  // A black long-tailed bird balances above a forked, thorny stem.
  const branch = new Forms()
  const start = at(1282, 246, base(1282, 246) + 0.914)
  const point = (x, y, z) => [x + start[0], y + start[1], z + start[2]]
  const men = []
  for (let i = 0; i < 5; i++) {
    const x = i * 0.668,
      z = 0.051 * sin(i * 3.327)
    const g = fig({
      name: 'Несущие птицу · ' + (i + 1),
      size: 1.389,
      at: [1282 + x / 0.08, 246 + z / 0.12],
      pose: 'walk',
      lean: 17,
      yaw: 77,
      skin: i % 2 ? 0xa26744 : 0xd7a06e,
      look: [-16, -28],
      armR: { target: point(x + 0.17, 0.12 + 0.11 * x, 0.31), pole: point(x, -0.22, 0.55), curl: 0.89 },
      armL: [48, 9, 45, 19, 0.63],
      motion: 0.133,
    })
    men.push(g)
  }
  const grips = men.map((g) =>
    bone(g, 'Right')
      .lerp(g.userData.joint('RightHandMiddleEnd'), 0.5)
      .toArray()
      .map((x, i) => x - start[i])
  )
  const path = [
    [-0.69, -0.41, 0.36],
    ...grips,
    [3.27, 1.06, 0.35],
    [3.86, 1.57, 0.35],
    [4.57, 1.66, 0.22],
    [5.56, 1.56, 0.32],
    [6.12, 1.17, 0.42],
    [6.03, 0.92, 0.44],
  ]
  branch.curl(path, [0.003, 0.018, 0.018, 0.018, 0.031, 0.027, 0.015, 0.002], 0x4d3728, 86, 9)
  for (let i = 0; i < 8; i++) {
    const [x, y, z] = path[6 + (i % 3)]
    branch.rod([x, y, z], [x + 0.08, y + 0.26, z + 0.138 * sin(i)], 0.024, 0.002, umber)
  }
  branch.oval([4.46, 2.166, 0.27], [0.449, 0.49, 0.39], indigo, [], 18)
  branch.oval([4.392, 2.528, 0.31], [0.276, 0.246, 0.247], night)
  branch.rod([4.27, 2.555, 0.29], [3.608, 2.933, 0.27], 0.133, 0.002, night)
  for (const s of [-1, 1]) {
    branch.rod([4.428 + 0.149 * s, 1.895, 0.249], [4.437 + 0.213 * s, 1.625, 0.264], 0.027, 0.019, night)
    branch.curl(
      [
        [4.62, 2.147, 0.15],
        [4.694, 1.579, 0.21 + s * 0.081],
        [4.69, 0.842, 0.31 + s * 0.107],
        [4.82, -0.022, 0.383 + s * 0.171],
        [5.113, -0.467, 0.41 + s * 0.242],
      ],
      [0.082, 0.051, 0.038, 0.015, 0.002],
      night,
      21,
      6
    )
    branch.oval([4.23, 2.61, 0.31 + 0.153 * s], [0.039, 0.039, 0.026], pearl)
  }
  finish(branch, 'Птица над шестом', root, start)
  const pilgrim = fig({
    name: 'Странник с красной ношей',
    at: [1351, 209],
    size: 1.16,
    pose: 'walk',
    yaw: -83,
    lean: 27,
    look: [-8, -2],
    armR: [38, 18, 33, 23],
  })
  const load = new Forms()
  load.oval([0, 0, 0], [0.424, 0.43, 0.391], 0x914127, [], 19)
  load.rod([0, 0.39, 0], [-0.035, 0.62, 0.043], 0.032, 0.011, umber)
  const pack = pilgrim.userData.joint('Chest')
  pack.x += 0.474
  pack.y += 0.161
  carry(pilgrim, 'Chest', finish(load, 'Охристая ноша', root, pack.toArray()))
}
export function banks(ctx) {
  harvest(ctx)
  rind(ctx)
  distant(ctx)
  carriers(ctx)
}
