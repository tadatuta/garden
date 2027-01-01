import { X, Z } from '../../world/map.js'
import { bone } from './pigments.js'

const origin = [X(907), Z(313)]
const to = (x, y, z) => [origin[0] + x, y, origin[1] + z]
const rim = (x, height = 2.137, radius = 4.27) => to(x, height, Math.sqrt(radius * radius - x * x))
const elbow = (x, y, z, px, py, pz) => ({ target: to(x, y, z), pole: to(px, py, pz), curl: 0.11 })

export function globe({ fig, view }) {
  // The bronze ledge on the glass globe runs from r=3.70 to 4.18
  // before the palace's 1.06 world scale. Feet turn along its tangent.
  fig({
    name: 'В струе левого источника',
    xyz: rim(-3.48),
    size: 2.12,
    yaw: -21,
    lean: 4,
    tilt: -11,
    look: [18, 16],
    armR: [57, 68, 19, -20],
    armL: [3, 35, 53, 56],
    legL: [3, 6, 6, 12],
    legR: [3, 6, 6, 12],
    hair: 'dark',
    skin: 0xe3c190,
    block: false,
  })
  fig({
    name: 'Разговор на золотом ободе',
    xyz: rim(-2.46),
    size: 2.08,
    pose: 'ground',
    yaw: -118,
    tilt: -9,
    twist: 46,
    lean: -7,
    look: [14, -14],
    armL: [-8, 21, 9, 5],
    armR: [-4, 18, 113, 11],
    legL: [98, 7, 28, 4, 17],
    legR: [102, 9, 13, 9, 14],
    hair: 'gold',
    skin: 0xf1d7ac,
    block: false,
  })
  // Two flared elbows frame the inverted head. The feet nearly
  // touch and the legs cross above the knees.
  fig({
    name: 'Стойка на сфере',
    xyz: rim(-0.4),
    size: 2.49,
    roll: 180,
    yaw: -3,
    lean: 0,
    tilt: 2,
    armL: { elbow: [0.92, 0.38, -0.07], fore: [-0.55, 0.82, 0.19], curl: 0.1 },
    armR: { elbow: [-0.91, 0.39, -0.08], fore: [0.54, 0.84, 0.13], curl: 0.16 },
    legL: [9, -3, 15, 5, 48],
    legR: [2, -2, 5, 6, 44],
    look: [-13, -5, 5],
    hair: 'dark',
    skin: 0xedd7af,
    motion: 0.12,
    block: false,
  })
  // Kneeling, the left arm reaches down over the edge to the swimmer.
  const near = fig({
    name: 'Протянутая с обода рука',
    xyz: rim(1.69, 2.871, 4.385),
    pelvis: true,
    size: 2.06,
    yaw: 104,
    pose: 'crawl',
    pitch: 83,
    lean: 24,
    tilt: 5,
    look: [34, 7],
    hair: 'black',
    skin: 0xf1dcb6,
    motion: 0.18,
    legL: [88, 7, 83, 5, 62],
    legR: [88, 5, 86, 5, 62],
    armL: elbow(2.73, 1.72, 3.86, 2.68, 2.5, 4.6),
    armR: elbow(2.28, 2.37, 3.57, 2.63, 2.1, 3.16),
    block: false,
  })
  const hand = bone(near, 'Left')
  fig({
    name: 'Пловец у обода',
    size: 2.05,
    xyz: to(2.62, 0.432, 4.02),
    pelvis: true,
    lean: -11,
    yaw: 176,
    pose: 'plead',
    look: [-6, -37],
    hair: 'dark',
    armR: {
      target: hand.clone().add({ x: 0.01, y: -0.18, z: 0.036 }).toArray(),
      pole: to(2.96, 0.94, 4.09),
    },
    armL: [138, 17, 16, 48],
    legL: [31, 8, 86, 5],
    legR: [31, 7, 79, 6],
    motion: 0.22,
    block: false,
  })
  // The dark opening continues into the globe horizontally. All three
  // sit on the shallow bed of the recess, behind the projecting lip.
  fig({
    name: 'Указывающая из грота',
    female: true,
    xyz: to(-0.06, -0.479, 3.285),
    size: 1.99,
    hair: 'dark',
    yaw: 7,
    lean: 9,
    look: [-39, 0],
    legL: [54, 6, 129, 5, 34],
    legR: [58, 5, 133, 5, 33],
    armL: [23, 82, 16, -23],
    armR: [5, 14, 25, 23],
    skin: 0xe6bc93,
    block: false,
  })
  fig({
    name: 'Свидетель слева',
    xyz: to(-0.71, -0.478, 2.795),
    size: 1.73,
    hair: 'black',
    yaw: 34,
    pose: 'crouch',
    lean: 30,
    look: [6, -14],
    skin: 0xa97856,
    block: false,
  })
  fig({
    name: 'Свидетель в глубине',
    xyz: to(0.436, -0.478, 2.552),
    size: 1.64,
    hair: 'auburn',
    yaw: -9,
    pose: 'crouch',
    lean: 27,
    look: [-8, -19],
    skin: 0xb38361,
    block: false,
  })
  fig({
    name: 'По ту сторону сферы',
    xyz: rim(3.81, 2.136, 4.25),
    yaw: 54,
    size: 1.97,
    hair: 'gold',
    lean: 3,
    tilt: 6,
    armR: [34, 62, 12, 18],
    armL: [-8, 11, 29, 9],
    block: false,
  })
  view('acrobat', 'Золотой обод сферы', to(-0.62, 4.14, 8.24), to(-0.37, 3.19, 4.24))
}
