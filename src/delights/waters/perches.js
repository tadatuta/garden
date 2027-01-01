import { Vector3 } from 'three'
import { Forms } from '../../forms.js'
import { X, Z } from '../../world/map.js'
import { finish, carry, straw } from './pigments.js'

const palace =
  (u, v, s = 1, h = 0) =>
  (x, y, z) => [X(u) + x * s, h + y * s, Z(v) + z * s]
function thorn({ w, fig, root }) {
  const local = palace(1206, 313, 0.9, -1.28)
  const balancer = fig({
    name: 'С зелёным шаром на голове',
    xyz: local(0.26, 21.048, 0.041),
    size: 1.925,
    pose: 'spread',
    legR: [1, 3, 7, 2, 3],
    legL: [94, 21, 78, 18, 18],
    yaw: 73,
    look: [-32, 3],
    armR: [112, 54, 14, -34],
    armL: [107, 52, 18, -25],
    lean: -7,
    motion: 0.15,
    block: false,
  })
  const ball = new Forms()
  ball.oval([0, 0, 0], [0.288, 0.285, 0.293], 0x797125, [], 24)
  ball.oval([-0.124, 0.16, 0.191], [0.051, 0.055, 0.021], straw)
  const centre = balancer.userData.joint('Head')
  centre.y += 0.466
  carry(balancer, 'Head', finish(ball, 'Оливковый шар', root, centre.toArray()))
  // Keep the folded figure inside the animated hoop, sharing its actual
  // pivot instead of evaluating the pendulum on a second clock.
  const hoop = w.scene.getObjectByName('Синее кольцо на наклонном древке')
  if (hoop) {
    const point = new Vector3(-0.02, -1.783, 0.014)
    const guest = fig({
      name: 'Качели на игле',
      xyz: hoop.localToWorld(point).toArray(),
      pelvis: true,
      size: 1.862,
      pose: 'ground',
      yaw: -5,
      lean: -43,
      tilt: -12,
      twist: -7,
      roll: 13,
      legL: [126, 12, 99, 17, 19],
      legR: [141, 21, 88, 21, 14],
      armL: [134, 15, 34, 19],
      armR: [124, 27, 28, 7],
      look: [18, 21],
      block: false,
      motion: 0.51,
    })
    hoop.attach(guest)
  }
}
function terraces({ fig, view }) {
  const to = palace(610, 322)
  // The west balcony sits behind the angled mineral plate.
  for (const [i, [x, z, yaw, pose]] of [
    [-1.33, 0.072, 38, 'kneel'],
    [-0.552, 0.428, 68, 'ground'],
    [0.815, 0.307, -41, 'crouch'],
    [1.464, 0.017, -17, 'kneel'],
  ].entries()) {
    fig({
      name: 'На террасе · ' + (i + 1),
      xyz: to(x, 9.086, z),
      size: 1.845,
      pose,
      yaw,
      lean: i % 2 ? 7 : 12,
      female: i === 1 || i === 2,
      look: [-18, -7],
      motion: 0.3,
      block: false,
    })
  }
  fig({
    name: 'В складках дворца',
    xyz: to(-0.357, 11.866, 0.285),
    size: 1.512,
    pose: 'crawl',
    yaw: 11,
    lean: 5,
    armL: [48, 14, 11, 17],
    armR: [56, 12, 23, 16],
    block: false,
  })
  fig({
    name: 'На стеклянной трубе',
    xyz: to(0.15, 5.021, 1.934),
    size: 1.401,
    pose: 'crouch',
    yaw: 89,
    lean: 54,
    armL: [87, 16, 87, 9],
    armR: [96, 18, 92, 8],
    look: [11, -26],
    motion: 0.28,
    block: false,
  })
  // The upright figure and the inverted one balance on the small cap.
  fig({
    name: 'Под перевёрнутым',
    xyz: to(-2.21, 16.621, 0.47),
    pose: 'crouch',
    size: 1.564,
    yaw: 173,
    lean: 15,
    armL: [21, 17, 41, 14],
    armR: [21, 17, 39, 11],
    motion: 0.1,
    block: false,
  })
  fig({
    name: 'На плечах у товарища',
    xyz: to(-2.21, 17.658, 0.47),
    size: 1.684,
    roll: 180,
    lean: 2,
    look: [-21, 4],
    armL: { elbow: [0.82, 0.47, 0.12], fore: [-0.58, 0.73, 0.2] },
    armR: { elbow: [-0.82, 0.47, 0.12], fore: [0.58, 0.73, 0.2] },
    legL: [2, -2, 7, 3, 45],
    legR: [3, -2, 4, 2, 45],
    motion: 0.1,
    block: false,
  })
  fig({
    name: 'На вершине розового шипа',
    xyz: to(-2.84, 21.123, 0),
    size: 1.399,
    yaw: 74,
    pose: 'walk',
    lean: 3,
    armR: [63, 14, 46, 18],
    armL: [44, 12, 55, 19],
    legR: [3, 1, 6, 5, 4],
    legL: [4, 2, 7, 3, 1],
    motion: 0.17,
    block: false,
  })
  view('thornwalk', 'Акробаты над розовым дворцом', to(0.17, 19.8, 8.455), to(-2.207, 18.217, 0.47))
}
function stem({ fig }) {
  const cup = palace(1059, 185)
  fig({
    name: 'В наклонной чаше',
    xyz: cup(-0.37, 12.253, 0.456),
    pose: 'stand',
    size: 1.424,
    yaw: -35,
    lean: 16,
    look: [12, 16],
    armL: [52, 13, 68, 21],
    armR: [58, 19, 44, 21],
    block: false,
  })
  fig({
    name: 'У края чаши',
    xyz: cup(-1.234, 12.65, 0.604),
    pose: 'kneel',
    size: 1.31,
    yaw: 74,
    lean: 21,
    armR: [43, 14, 21, 19],
    block: false,
  })
  // Reach over the two sides of the glass bow. The inner hand bears on
  // the tapering glass, the other retreats towards the lower station.
  const arch = palace(757, 187)
  for (const s of [-1, 1]) {
    const high = { target: arch(1.64 * s, 14.857, 0.956), pole: arch(2.31 * s, 14.63, 1.11), curl: 0.65 }
    const low = { target: arch(1.94 * s, 14.189, 1.184), pole: arch(2.13 * s, 14.42, 1.66), curl: 0.58 }
    fig({
      name: s > 0 ? 'Справа на дуге' : 'Слева на дуге',
      xyz: arch(s * 2.142, 14.119, 1.409),
      pelvis: true,
      size: 1.478,
      lean: 34,
      pose: 'crouch',
      yaw: s > 0 ? -130 : 136,
      look: [0, -26],
      motion: 0.23,
      armL: s > 0 ? low : high,
      armR: s > 0 ? high : low,
      block: false,
    })
  }
}
export function perches(ctx) {
  terraces(ctx)
  stem(ctx)
  thorn(ctx)
}
