import { X, Z, base } from '../world/map.js'
import { bird, shape, cherry } from './tokens.js'
import { color } from '../paint.js'
import * as T from 'three'

// The pink husk in the right clearing tapers into a hooked stem.
// The little procession is separate from the riders on the outer track.
function litter({ w, root, fig }) {
  const team = []
  for (const d of [-1, 1])
    for (const i of [-1, 0, 1]) {
      const body = fig({
        name: 'Под розовым плодом · ' + (team.length + 1),
        at: [1230 + 13 * i + 2 * d, 456 + 5 * d],
        size: 1.84 + 0.05 * i,
        pose: 'walk',
        lean: 41 + 7 * i,
        yaw: -89 + 9 * d,
        twist: 0,
        look: [13 * d, -18],
        motion: 0.19,
        armL: [94, 28, 57, 13],
        armR: [101, 31, 47, 14],
        skin: d < 0 ? 0xb3845a : 0xd5a178,
      })
      team.push(body)
    }
  const lift = Math.max(...team.map((a) => a.userData.joint('Head').y))
  const shell = shape('Раковина с загнутым хвостом', (m) => {
    const rose = (x, y, z) =>
      color(0xc87d67).multiplyScalar(
        0.88 + 0.22 * y + 0.086 * Math.sin(8 * x + y * 3) + 0.068 * Math.cos(81 * z - 14 * x)
      )
    m.oval([0, 0, 0], [1.99, 0.852, 1.11], rose, [0, 0, -0.08], 36)
    m.curl(
      [
        [0.36, 0, 0],
        [1.88, -0.14, 0],
        [2.53, 0.21, 0],
        [3.06, 1.41, 0],
        [2.71, 1.98, 0],
        [2.23, 1.87, 0],
      ],
      [0.784, 0.57, 0.36, 0.24, 0.11, 0.018],
      rose,
      52,
      17
    )
    for (let j = 0; j < 11; j++) {
      const t = j / 10
      m.oval(
        [2.46 + 0.56 * Math.sin(t * 2), 0.42 + 1.51 * t, 0.13],
        [0.09, 0.056, 0.17],
        0x953530,
        [],
        10
      )
    }
    m.oval([-1.44, 0.155, 0.26], [0.73, 0.83, 0.941], 0xae654b, [], 32)
    m.oval([-1.73, 0.163, 0.33], [0.54, 0.734, 0.84], 0x632e26, [], 28)
    m.ring([-1.762, 0.17, 0.38], 0.844, 0.058, 0xe4ab80, [0, -1.136, 0], 40)
    // The miniature quadruped on the back of the fruit.
    m.oval([-0.55, 0.965, 0], [0.465, 0.205, 0.17], 0x4b3c2a)
    m.oval([-0.929, 1.08, 0], [0.194, 0.17, 0.133], 0x392d24)
    for (const d of [-1, 1]) {
      m.rod([-0.99, 1.16, 0.09 * d], [-1.02, 1.304, 0.108 * d], 0.065, 0.014, 0x302818)
      for (const s of [-1, 1])
        m.rod(
          [-0.55 + 0.255 * s, 1, 0.092 * d],
          [-0.57 + 0.33 * s, 0.702, 0.134 * d],
          0.08,
          0.04,
          0x493327
        )
    }
    bird(m, -0.55, 1.135, 0, 0.26)
  })
  shell.position.set(X(1230), lift + 0.987, Z(456))
  root.add(shell)
  const passenger = fig({
    name: 'Верхом на хвосте',
    xyz: [shell.position.x + 1.604, shell.position.y + 0.636, shell.position.z],
    pelvis: true,
    block: false,
    size: 1.64,
    pose: 'ground',
    yaw: 91,
    lean: -31,
    look: [-31, 15],
    legL: [126, 19, 29, 4, 12],
    legR: [119, 26, 23, 8, 19],
    armL: [92, 14, 24, 5],
    armR: [109, 23, 28, 6],
  })
  shell.attach(passenger)
  const y = shell.position.y
  w.animate.push((t) => {
    shell.position.y = y + 0.006 * Math.sin(t * 2.8)
  })
}

function tumblers({ fig, root }) {
  const hub = 1319,
    v = 447
  for (const [i, [dx, dz, yaw]] of [
    [-14, 0, 66],
    [16, 2, -58],
    [-5, -10, 11],
    [8, 12, -138],
    [-8, 11, 143],
    [10, -9, -46],
  ].entries()) {
    const b = fig({
      name: 'Вокруг перевёрнутого · ' + (i + 1),
      at: [hub + dx, v + dz],
      pose: 'crawl',
      size: 1.74,
      yaw,
      lean: -8,
      hair: 'dark',
      motion: 0.25,
      skin: i % 2 ? 0xd4ae80 : 0xe5c79c,
    })
    if (i % 2 === 0) {
      const crow = shape('Чёрная птица на спине', (m) => bird(m, 0, 0, 0, 0.37, false, i === 0 ? 1 : -1))
      crow.rotation.x = -1.24
      crow.position.z = -0.105
      b.userData.attach('Chest', crow)
    }
  }
  const centre = fig({
    name: 'Перевёрнутый с обручем',
    at: [hub, v],
    roll: 180,
    yaw: 9,
    size: 2.43,
    pose: 'hang',
    legL: [10, 21, 6, 7, 8],
    legR: [4, 19, 3, 2, 14],
    armL: [151, 22, 12, -15],
    armR: [146, 27, 16, -10],
    look: [26, -19],
    motion: 0.125,
  })
  const wheel = shape('Синий обруч', (m) => {
    m.ring([0, 0, 0], 0.568, 0.057, 0x32687d, [0, 0, 0], 52)
    m.ring([0, 0, 0.032], 0.55, 0.014, 0xd9c187, [0, 0, 0], 42)
    cherry(m, 0, 0.52, 0, 0.111)
  })
  const foot = centre.userData.joint('LeftFoot').lerp(centre.userData.joint('RightFoot'), 0.5)
  wheel.position.copy(foot).add(new T.Vector3(0, 0.476, 0.207))
  root.add(wheel)
}

export function procession(scene) {
  litter(scene)
  tumblers(scene)
  const { fig, view } = scene
  const poses = [
    [562, 440, 64, 'run'],
    [551, 431, -51, 'walk'],
    [608, 438, 27, 'reach'],
    [599, 455, 58, 'lunge'],
    [571, 456, -101, 'walk'],
    [1273, 418, 101, 'kneel'],
  ]
  for (const [i, [u, v, yaw, pose]] of poses.entries()) {
    fig({
      name: 'На опушке · ' + (i + 1),
      at: [u, v],
      size: 1.84,
      yaw,
      pose,
      lean: pose === 'run' ? 28 : 11,
    })
  }
  view('litter', 'Розовая процессия', [X(1221), 3.43, Z(502)], [X(1227), base(1230, 456) + 2.08, Z(456)])
  view('hoop', 'Синий обруч', [X(1337), 3.44, Z(477)], [X(1319), base(1319, 447) + 1.34, Z(447)])
}
