import { X, Z } from '../../world/map.js'
import { bone } from './pigments.js'

const origin = [X(907), Z(313)]
const to = (x, y, z) => [origin[0] + x, y, origin[1] + z]
const rim = (x, height = 2.137, radius = 4.27) => to(x, height, Math.sqrt(radius * radius - x * x))
const elbow = (x, y, z, px, py, pz) => ({ target: to(x, y, z), pole: to(px, py, pz), curl: 0.012 })

export function globe({ fig, view }) {
  // The bronze ledge on the glass globe runs from r=3.70 to 4.18
  // before the palace's 1.06 world scale. Feet turn along its tangent.
  fig({
    name: 'В струе левого источника',
    xyz: rim(-3.48, 2.137, 4.218),
    size: 2.12,
    yaw: -21,
    lean: 4,
    tilt: -16,
    look: [35, 34, -6],
    portrait: 'glance',
    armR: [27, 66, 17, -8],
    armL: [-3, 31, 86, 68],
    legL: [3, 6, 6, 12],
    legR: [3, 2, 6, 9],
    hair: 'dark',
    skin: 0xe3c190,
    block: false,
  })
  fig({
    name: 'Разговор на золотом ободе',
    xyz: rim(-2.38, 2.403, 4.205),
    pelvis: true,
    size: 2.08,
    pose: 'ground',
    yaw: -118,
    tilt: -12,
    twist: 46,
    lean: -7,
    look: [8, -24, 7],
    armL: elbow(-2.102, 2.238, 3.666, -2.023, 2.54, 3.61),
    palmL: [0.65, -0.104, -0.75],
    pronationL: 5,
    pronationR: 101,
    armR: [17, 29, 111, 6],
    portrait: 'turn',
    legL: [91, 1, 10, 1, 7],
    legR: [116, 4, 50, 6, 12],
    hair: 'gold',
    skin: 0xf1d7ac,
    block: false,
  })
  // Two flared elbows frame the inverted head. Turn both palms to
  // the ledge and aim the toes inwards above the bent knees.
  fig({
    name: 'Стойка на сфере',
    xyz: rim(-0.4, 3.251, 4.2),
    pelvis: true,
    size: 2.49,
    roll: 180,
    yaw: -3,
    lean: 0,
    tilt: 1,
    armL: elbow(-0.788, 2.238, 4.144, -1.32, 2.56, 4.21),
    armR: elbow(0.015, 2.238, 4.155, 0.43, 2.61, 4.2),
    pronationL: 120,
    pronationR: -116,
    palmL: [-0.58, -0.041, 0.82],
    palmR: [0.58, -0.041, 0.82],
    legL: [9, 1, 15, -34, 30],
    legR: [4, 1, 11, -30, 32],
    look: [36, -20, 7],
    portrait: 'glance',
    hair: 'dark',
    skin: 0xedd7af,
    motion: 0.12,
    block: false,
  })
  // Kneeling, the left arm reaches down over the edge to the swimmer.
  const near = fig({
    name: 'Протянутая с обода рука',
    xyz: rim(1.69, 2.699, 4.274),
    pelvis: true,
    size: 2.06,
    yaw: 104,
    pose: 'crawl',
    pitch: 85,
    lean: 37,
    tilt: 5,
    look: [7, -43],
    portrait: 'sun',
    hair: 'black',
    skin: 0xf1dcb6,
    motion: 0.18,
    legL: [93, 2, 99, 4, 64],
    legR: [93, 2, 99, 4, 64],
    armL: elbow(2.641, 1.76, 4.008, 2.68, 2.5, 4.6),
    armR: elbow(2.29, 2.234, 3.59, 2.63, 2.1, 3.16),
    pronationR: -25,
    palmR: [-0.1, -1, 0.09],
    block: false,
  })
  const hand = bone(near, 'Left')
  fig({
    name: 'Пловец у обода',
    size: 2.05,
    xyz: to(2.49, 0.53, 4.122),
    pelvis: true,
    lean: -11,
    yaw: 176,
    pose: 'plead',
    look: [-6, -57],
    portrait: 'follow',
    hair: 'dark',
    armR: {
      target: hand.clone().add({ x: 0.065, y: -0.14, z: 0.036 }).toArray(),
      pole: to(2.96, 0.94, 4.09),
    },
    armL: [145, 4, 11, 17],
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
    look: [-25, 7, 17],
    portrait: 'glance',
    legL: [54, 6, 129, 5, 34],
    legR: [58, 5, 133, 5, 33],
    armL: [26, 95, 8, -11],
    armR: [-6, 13, 56, 67],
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
    look: [22, -21],
    portrait: 'turn',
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
    portrait: 'glance',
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
  view('reachwater', 'Протянутые руки', to(3.96, 2.39, 6.04), to(2.56, 1.812, 3.921))
  view('acrobat', 'Золотой обод сферы', to(-0.55, 3.59, 7.78), to(-0.38, 2.704, 4.22))
}
