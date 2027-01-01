import { supporting } from './cast.js'
import { tubeDigit, movingArm } from './nativeSpan.js'
import { nativePad } from './nativeHand.js'
import {
  DynamicDrawUsage,
  CatmullRomCurve3,
  Group,
  MathUtils,
  Object3D,
  Quaternion,
  Vector3,
} from 'three'
import { color } from '../paint.js'
import { Model } from './art.js'
import { mount, resonator } from './chorus.js'
import { terrainY } from './grove.js'
import { pulse } from './rig.js'
import { join, rings, sweep } from './sculpt.js'

const soot = color(0x171719)
const ochre = color(0x55412f)
const ash = color(0x383e42)
const shell = color(0x211d1b)
const glint = color(0x958674)
const whisker = color(0xffebbe)
const up = new Vector3(0, 1, 0)
const sides = [-1, 1]
const period = 7.2

function coat(x, y, z) {
  const strand = Math.sin(117 * x + 24 * y + 79 * z + 3 * Math.sin(27 * y - 29 * z))
  const eddy = Math.sin(34 * x - 4 * y + 62 * z) * Math.sin(36 * y + 8 * z)
  const warm = 0.055 + 0.085 * Math.sin(7 * x + 4 * y + 6 * z) ** 2 + 0.025 * strand
  return soot
    .clone()
    .lerp(ochre, warm)
    .lerp(ash, 0.115 * (1 + eddy))
}

function horn(x, y, z) {
  const groove = 0.13 + 0.13 * Math.sin(113 * x + 34 * z - 89 * y) ** 4
  return shell.clone().lerp(glint, groove)
}

function silhouette(m, stations, detail) {
  return rings(
    m,
    stations.length,
    detail,
    (i, a) => {
      const [y, x, z, rx, rz] = stations[i]
      const s = Math.sin(a)
      const c = Math.cos(a)
      const fur = 1 + 0.02 * (Math.sin(11 * a - 0.46 * i) + 0.59 * Math.cos(19 * a + 0.17 * i))
      return [x + rx * fur * s, y, z + rz * fur * c]
    },
    coat
  )
}

function smoothPath(stations, density) {
  const curve = new CatmullRomCurve3(stations.map(([x, y, z]) => new Vector3(x, y, z)))
  const segments = (stations.length - 1) * density
  return curve.getPoints(segments).map(({ x, y, z }, j) => {
    const i = Math.min(stations.length - 2, Math.floor(j / density))
    const t = j / density - i
    const [, , , r, depth] = stations[i]
    const [, , , nextR, nextDepth] = stations[i + 1]
    return [x, y, z, MathUtils.lerp(r, nextR, t), MathUtils.lerp(depth, nextDepth, t)]
  })
}

function torso(part, figure, cpu, ground) {
  const m = part('Чёрный загривок и корпус')
  // The rising back and tucked haunches continue below the shoulders in shadow.
  silhouette(
    m,
    [
      [0.64, -0.028, -0.18, 0.001, 0.001],
      [0.72, -0.035, -0.206, 0.116, 0.104],
      [0.85, -0.042, -0.215, 0.176, 0.166],
      [1.04, -0.049, -0.223, 0.177, 0.169],
      [1.23, -0.051, -0.205, 0.158, 0.132],
      [1.4, -0.051, -0.185, 0.153, 0.136],
      [1.54, -0.038, -0.152, 0.185, 0.155],
      [1.66, -0.027, -0.132, 0.212, 0.172],
      [1.75, -0.017, -0.11, 0.196, 0.165],
      [1.83, -0.014, -0.071, 0.159, 0.141],
      [1.93, -0.006, -0.052, 0.146, 0.139],
      [2.02, 0, -0.02, 0.133, 0.123],
      [2.09, 0.016, -0.01, 0.002, 0.002],
    ],
    cpu ? 27 : 45
  )
  const fleck = (x, y, z) => coat(x, y, z).lerp(ochre, 0.09)
  // Swept ridges from the nape to the shoulder blades break the surface at a grazing view.
  for (const d of sides) {
    const tufts = cpu ? 4 : 8
    for (let i = 0; i < tufts; i++) {
      const a = (i + 0.4) / tufts
      const x = 0.028 + 0.14 * a
      const z = -0.205 - 0.081 * Math.sqrt(1 - a * a)
      m.curl(
        [
          [d * (x * 0.54) - 0.011, 1.9 - 0.078 * a, z + 0.1],
          [d * x - 0.026, 1.759 - 0.082 * a, z],
          [d * (x + 0.012) - 0.035, 1.644 - 0.103 * a, z - 0.03],
          [d * (x + 0.019) - 0.035, 1.624 - 0.11 * a, z + 0.016],
        ],
        [0.002, 0.014, 0.01, 0.001],
        fleck,
        12,
        6
      )
    }
  }
  mount(m, figure, [0, 0, 0])

  for (const d of sides) {
    const leg = part(d < 0 ? 'Правая задняя лапа' : 'Левая задняя лапа')
    const x = -0.048 + d * 0.124
    const z = -0.19 - d * 0.127
    const floor = ground(x, z + 0.077)
    sweep(
      leg,
      smoothPath(
        [
          [x - d * 0.083, 0.999, -0.219, 0.001, 0.001],
          [x - d * 0.058, 0.947, MathUtils.lerp(-0.219, z, 0.77), 0.043, 0.052],
          [x, 0.865, z, 0.087, 0.114],
          [x + d * 0.044, 0.728, z + 0.078, 0.095, 0.114],
          [x + d * 0.045, 0.567, z + 0.091, 0.075, 0.097],
          [x + d * 0.036, 0.405, z + 0.028, 0.045, 0.06],
          [x + d * 0.024, MathUtils.lerp(0.138, 0.405, 0.39) + floor * 0.61, z - 0.019, 0.042, 0.05],
          [x + d * 0.018, floor + 0.087, z + 0.015, 0.046, 0.049],
          [x + d * 0.014, floor + 0.043, z + 0.087, 0.023, 0.033],
        ],
        cpu ? 2 : 3
      ),
      coat,
      cpu ? 13 : 23
    )
    leg.oval(
      [x + d * 0.014, floor + 0.047, z + 0.083],
      [0.063, 0.044, 0.086],
      coat,
      [0.12, d * 0.1, 0],
      22
    )
    for (let i = 0; i < 3; i++) {
      const a = x + (i - 1) * 0.034
      const b = z + 0.151 - 0.013 * Math.abs(i - 1)
      const y = ground(a, b)
      leg.curl(
        [
          [a, floor + 0.052, b - 0.059],
          [a, y + 0.042, b - 0.024],
          [a, y + 0.027, b + 0.015],
        ],
        [0.024, 0.022, 0.012],
        coat,
        12,
        7
      )
      leg.curl(
        [
          [a, y + 0.033, b + 0.006],
          [a + d * 0.004, y + 0.025, b + 0.032],
          [a + d * 0.006, y + 0.006, b + 0.046],
        ],
        [0.012, 0.008, 0.001],
        horn,
        11,
        6
      )
    }
    mount(leg, figure, [0, d < 0 ? 0.0035 : 0, 0])
  }
}

function upperFace(part, head, cpu) {
  const m = part('Тёмная морда с белыми усами')
  const profile = [
    [-0.139, 0, -0.025, 0.001, 0.001],
    [-0.115, -0.002, -0.039, 0.099, 0.097],
    [-0.08, -0.004, -0.027, 0.148, 0.136],
    [-0.034, -0.005, -0.011, 0.169, 0.154],
    [0.009, -0.004, 0, 0.178, 0.177],
    [0.053, -0.005, 0.004, 0.191, 0.187],
    [0.095, -0.002, 0, 0.196, 0.194],
    [0.135, 0, -0.008, 0.193, 0.192],
    [0.174, 0.002, -0.018, 0.173, 0.175],
    [0.205, 0.003, -0.026, 0.138, 0.151],
    [0.225, 0.002, -0.034, 0.086, 0.112],
    [0.23, -0.002, -0.032, 0.001, 0.001],
  ]
  rings(
    m,
    profile.length,
    cpu ? 37 : 60,
    (i, a) => {
      const [y, x, z, rx, rz] = profile[i]
      const s = Math.sin(a)
      const c = Math.cos(a)
      const waviness = 1 + 0.013 * Math.sin(13 * a + i * 0.23) + 0.011 * Math.cos(17 * a - i * 0.46)
      const px = x + rx * s * waviness
      const socket =
        0.021 * Math.exp(-(((Math.abs(px) - 0.088) / 0.04) ** 2 + ((y - 0.105) / 0.038) ** 2))
      return [px, y + 0.007 * s, z + rz * waviness * c - Math.max(0, c) * socket]
    },
    coat
  )

  const muzzle = (x, y, z) => {
    const rim = 0.46 * Math.exp(-(((y + 0.036 + 0.43 * Math.abs(x + 0.018)) / 0.025) ** 2))
    return coat(x, y, z).lerp(ochre, rim)
  }
  m.oval([-0.018, -0.034, 0.173], [0.114, 0.027, 0.041], 0x120b0a, [0, -0.045, -0.03], 25)
  for (const d of sides) {
    const x = d * 0.087 - 0.004
    const y = d === -1 ? 0.087 : 0.102
    m.oval([x, y, 0.154], [0.03, 0.024, 0.021], 0x110e0d, [0, d * 0.42, -d * 0.14], 20)
    m.oval([x - 0.002, y - 0.002, 0.173], [0.013, 0.01, 0.006], 0x3a2d20, [0, d * 0.28, 0], 20)
    m.oval([x - 0.004, y - 0.001, 0.178], [0.006, 0.007, 0.003], 0x1b1513, [], 15)
    m.oval([x - 0.008, y + 0.003, 0.181], [0.0064, 0.0066, 0.0042], 0xe6d5af, [], 12)
    m.curl(
      [
        [x - d * 0.03, y + 0.007, 0.173],
        [x - d * 0.013, y + 0.021, 0.172],
        [x + d * 0.014, y + 0.022, 0.166],
        [x + d * 0.036, y + 0.009, 0.145],
      ],
      [0.004, 0.009, 0.01, 0.004],
      coat,
      15,
      7
    )
    m.curl(
      [
        [x - d * 0.024, y - 0.009, 0.173],
        [x, y - 0.016, 0.168],
        [x + d * 0.028, y - 0.011, 0.149],
      ],
      [0.003, 0.005, 0.002],
      (a, b, c) => coat(a, b, c).lerp(ochre, 0.2),
      12,
      6
    )

    // Low, rounded ears lie flat under the binding and fold into the ruff.
    m.oval([d * 0.155, 0.132, -0.09], [0.051, 0.063, 0.05], coat, [0.12, -d * 0.34, -d * 0.42], 22)
    m.oval([d * 0.182, 0.142, -0.065], [0.025, 0.042, 0.014], 0x30221d, [0.17, d * 0.48, -d * 0.42], 21)
    m.curl(
      [
        [d * 0.168, 0.107, -0.056],
        [d * 0.199, 0.138, -0.048],
        [d * 0.198, 0.163, -0.068],
        [d * 0.166, 0.178, -0.074],
      ],
      [0.007, 0.01, 0.009, 0.005],
      coat,
      14,
      7
    )
    const ruff = cpu ? 4 : 8
    for (let i = 0; i < ruff; i++) {
      const a = i / (ruff - 1)
      const px = 0.152 + 0.026 * Math.sin(Math.PI * a)
      m.curl(
        [
          [d * (px - 0.032), 0.105 - 0.11 * a, 0.107 - 0.036 * a],
          [d * px, 0.077 - 0.118 * a, 0.088 - 0.05 * a],
          [d * (px + 0.017), 0.042 - 0.111 * a, 0.037 - 0.072 * a],
          [d * (px + 0.012), 0.024 - 0.132 * a, 0.002 - 0.071 * a],
        ],
        [0.006, 0.014, 0.008, 0.001],
        coat,
        11,
        6
      )
    }

    const bx = -0.018 + d * 0.052
    m.oval([bx, -0.024, 0.185], [0.068, 0.041, 0.065], muzzle, [-0.075, d * 0.37, -d * 0.2], 26)
    m.curl(
      [
        [-0.018 + d * 0.008, -0.031, 0.248],
        [bx, -0.037, 0.235],
        [bx + d * 0.036, -0.056, 0.208],
        [bx + d * 0.052, -0.072, 0.186],
      ],
      [0.003, 0.009, 0.007, 0.002],
      (a, b, c) => muzzle(a, b, c).lerp(whisker, 0.27),
      15,
      7
    )
    for (let i = 0; i < 4; i++) {
      const sx = bx + d * (i % 2) * 0.018 - d * 0.025
      const sy = -0.018 - 0.014 * (i >> 1) - 0.005 * (i % 2)
      m.oval([sx, sy, 0.246 - 0.009 * (i % 2)], [0.004, 0.003, 0.002], 0x24201b, [], 8)
    }
    const whiskers = cpu ? 3 : 5
    for (let i = 0; i < whiskers; i++) {
      const a = i / (whiskers - 1)
      const fx = -0.016 + d * (0.205 + 0.046 * Math.sin(1.1 + 2.35 * a))
      const fy = d < 0 ? -0.079 - 0.05 * a : -0.025 - 0.052 * a
      const w = i === 1 ? 0.0046 : 0.0034
      m.curl(
        [
          [-0.016 + d * (0.039 + 0.012 * a), -0.013 - 0.019 * a, 0.247 - 0.004 * a],
          [d * 0.11 - 0.012, -0.021 - 0.022 * a + d * 0.006, 0.254],
          [d * 0.171 - 0.01, MathUtils.lerp(-0.021 - 0.022 * a, fy, 0.48), 0.26 - 0.013 * a],
          [fx, fy, 0.247 - 0.023 * a],
        ],
        [w * 0.8, w, w * 0.57, 0.00035],
        (x, y, z) =>
          whisker.clone().multiplyScalar(0.81 + 0.23 * (i % 2) + 0.16 * Math.sin(17 * x + 8 * y) ** 2),
        15,
        6
      )
    }
    m.curl(
      [
        [-0.017 + d * 0.049, -0.04, 0.222],
        [-0.019 + d * 0.051, -0.063, 0.23],
        [-0.023 + d * 0.044, -0.086 - 0.004 * d, 0.225],
      ],
      [0.009, 0.0066, 0.0007],
      0xffebbe,
      12,
      7
    )
  }
  const nose = (x, y, z) =>
    color(0x2b211b).lerp(color(0x987b53), MathUtils.smoothstep(y, -0.007, 0.019) * 0.48)
  m.oval([-0.019, 0.001, 0.241], [0.041, 0.021, 0.021], nose, [0.27, 0.01, -0.09], 26)
  m.oval([-0.039, -0.004, 0.257], [0.013, 0.005, 0.004], 0x130d0a, [0, -0.24, 0.31], 13)
  m.oval([0, -0.007, 0.257], [0.012, 0.005, 0.004], 0x110c09, [0, 0.21, -0.29], 13)
  m.curl(
    [
      [-0.019, -0.008, 0.258],
      [-0.021, -0.022, 0.252],
      [-0.021, -0.034, 0.242],
    ],
    [0.003, 0.0031, 0.0012],
    0x1c1110,
    10,
    5
  )
  mount(m, head, [0, 0, 0])
}

function lowerFace(part, head, cpu) {
  // Extend the throat into the neck, so the dark cavity remains closed at full gape.
  const throat = part('Глубина пасти')
  throat.oval([-0.017, -0.101, 0.111], [0.118, 0.125, 0.067], 0x130c0b, [0.04, 0, -0.11], 28)
  mount(throat, head, [0, 0, 0])
  const jaw = part('Нижняя челюсть')
  const hinge = [-0.009, -0.056, 0.036]
  const rim = [
    [-0.113, -0.042, 0.139],
    [-0.104, -0.105, 0.169],
    [-0.082, -0.154, 0.184],
    [-0.043, -0.176, 0.198],
    [0.001, -0.173, 0.203],
    [0.047, -0.152, 0.19],
    [0.087, -0.113, 0.164],
    [0.114, -0.064, 0.14],
  ]
  sweep(
    jaw,
    [
      [-0.027, -0.072, 0.015, 0.111, 0.047],
      [-0.025, -0.107, 0.081, 0.119, 0.057],
      [-0.021, -0.138, 0.126, 0.098, 0.045],
      [-0.021, -0.164, 0.156, 0.073, 0.035],
      [-0.021, -0.174, 0.187, 0.045, 0.023],
      [-0.024, -0.172, 0.204, 0.006, 0.009],
    ],
    coat,
    cpu ? 21 : 35,
    [0, 1, 0]
  )
  const belly = (x, y, z) => coat(x, y, z).lerp(whisker, MathUtils.smoothstep(z, 0.148, 0.201) * 0.94)
  jaw.curl(rim, [0.006, 0.007, 0.007, 0.0072, 0.0072, 0.006, 0.004, 0.002], belly, 28, 8)
  jaw.curl(
    rim.map(([x, y, z]) => [x * 0.84, y + 0.013, z - 0.009]),
    [0.002, 0.007, 0.009, 0.012, 0.012, 0.009, 0.005, 0.001],
    0x33221f,
    22,
    8
  )
  jaw.oval([-0.017, -0.155, 0.122], [0.049, 0.021, 0.057], 0x463130, [-0.13, 0.04, 0], 20)
  jaw.curl(
    [
      [-0.026, -0.137, 0.085],
      [-0.02, -0.135, 0.122],
      [-0.019, -0.142, 0.166],
    ],
    [0.001, 0.002, 0.001],
    0x261818,
    11,
    6
  )
  for (const d of sides) {
    jaw.curl(
      [
        [-0.016 + d * 0.057, -0.158, 0.183],
        [-0.02 + d * 0.054, -0.143, 0.181],
        [-0.023 + d * 0.049, -0.127 - 0.006 * d, 0.174],
      ],
      [0.007, 0.0045, 0.0007],
      0xffe7b5,
      12,
      6
    )
  }
  // The temple hinge keeps the lower fangs, lip and tongue on the same bone.
  const pivot = new Group()
  pivot.position.set(...hinge)
  head.add(pivot)
  mount(
    jaw,
    pivot,
    hinge.map((n) => -n)
  )
  return pivot
}

function pawAndArm(part, figure, anchor, d, cpu) {
  const hand = part(d < 0 ? 'Когти на правом плече певчего' : 'Когти на левом плече певчего')
  hand.oval([-d * 0.007, 0.03, 0.005], [0.046, 0.024, 0.057], coat, [0.11, -d * 0.29, d * 0.1], 24)
  for (let i = 0; i < 4; i++) {
    const x = -0.039 + i * 0.021
    const z = 0.127 - 0.013 * Math.abs(i - (d < 0 ? 2 : 1))
    hand.curl(
      [
        [x * 0.66, 0.039, -0.028],
        [x * 0.93, 0.044, 0.025],
        [x * 1.16 - d * 0.009, 0.022, z - 0.043],
        [x * 1.25 - d * 0.003, -0.019, z - 0.009],
      ],
      [0.016, 0.015, 0.012, 0.009],
      coat,
      17,
      8
    )
    hand.curl(
      [
        [x * 1.22 - d * 0.005, -0.013, z - 0.025],
        [x * 1.26, -0.03, z - 0.006],
        [x * 1.28 + d * 0.004, -0.059, z + 0.003],
      ],
      [0.009, 0.006, 0.0008],
      horn,
      12,
      7
    )
  }
  hand.curl(
    [
      [-d * 0.029, 0.023, -0.021],
      [-d * 0.056, 0.007, 0.011],
      [-d * 0.056, -0.019, 0.048],
      [-d * 0.049, -0.029, 0.064],
    ],
    [0.018, 0.015, 0.012, 0.001],
    horn,
    15,
    7
  )
  // Fold the four fingers down the outside of the deltoid. The thumbs
  // are already seated against the inside edge beside the neck.
  const wraps = d < 0 ? [0.046, 0.068, 0.054, 0.036, 0.01] : [0.029, 0.009, 0.025, 0.043, 0.061]
  const inward = new Vector3(-d * 0.67, -0.83, -0.46).normalize()
  for (let j = 0; j < hand.shapes.length - 1; j++) {
    const shape = hand.shapes[j]
    const index = Math.ceil(j / 2)
    const p = shape.attributes.position
    for (let i = 0; i < p.count; i++) {
      const s = MathUtils.smoothstep(p.getZ(i), -0.04, 0.061)
      const contact = wraps[index]
      const amount = MathUtils.lerp(wraps[0] * 0.48, contact, s)
      p.setXYZ(
        i,
        p.getX(i) + inward.x * amount,
        p.getY(i) + inward.y * amount,
        p.getZ(i) + inward.z * amount
      )
    }
    shape.computeVertexNormals()
  }
  nativePad(hand.shapes[0], supporting())
  for (let i = 0; i < 4; i++) tubeDigit(hand.shapes[1 + i * 2], supporting(), d < 0 ? i + 1 : 4 - i)
  tubeDigit(hand.shapes.at(-1), supporting(), 0)
  const handMesh = mount(hand, figure, [0, 0, 0])
  const world = new Vector3()
  const turn = new Quaternion()
  const bind = new Quaternion()
  const frameTurn = new Quaternion()
  const bindHand = new Quaternion().setFromAxisAngle(up, -d * 0.18)
  const squeeze = new Quaternion()
  const crosswise = new Vector3(1, 0, 0)
  function shoulderRotation() {
    figure.getWorldQuaternion(frameTurn).invert()
    return anchor.getWorldQuaternion(turn).premultiply(frameTurn)
  }
  function putHand(grip) {
    anchor.getWorldPosition(world)
    figure.worldToLocal(world)
    handMesh.position.copy(world)
    handMesh.position.x += d * 0.044
    // Leave room for the paw pads over the singer’s moving deltoids.
    handMesh.position.y += (d < 0 ? 0.014 : -0.008) + 0.003 * grip
    handMesh.quaternion.copy(shoulderRotation()).multiply(bind).multiply(bindHand)
    handMesh.quaternion.multiply(squeeze.setFromAxisAngle(crosswise, grip * 0.09))
  }
  bind.copy(shoulderRotation()).invert()
  putHand(0)
  const wrist = new Vector3(-d * 0.004, 0.029, -0.015)
  const end = wrist.clone().applyQuaternion(handMesh.quaternion).add(handMesh.position)
  const m = part(d < 0 ? 'Правая передняя лапа' : 'Левая передняя лапа')
  const sideCount = cpu ? 15 : 27
  const path = smoothPath(
    [
      [-0.034 + d * 0.075, 1.719, -0.175, 0.001, 0.001],
      [-0.041 + d * 0.107, 1.667, -0.104, 0.072, 0.069],
      [-0.05 + d * 0.125, 1.625, -0.007, 0.091, 0.075],
      [-0.052 + d * 0.142, 1.57, 0.084, 0.087, 0.068],
      [-0.055 + d * 0.148, 1.522, 0.175, 0.069, 0.057],
      [MathUtils.lerp(-0.054 + d * 0.149, end.x, 0.2), 1.52, 0.252, 0.056, 0.046],
      [MathUtils.lerp(-0.055 + d * 0.15, end.x, 0.47), 1.547, 0.36, 0.061, 0.046],
      [MathUtils.lerp(-0.055 + d * 0.15, end.x, 0.73), 1.566, 0.455, 0.05, 0.037],
      [
        MathUtils.lerp(-0.056 + d * 0.151, end.x, 0.89),
        end.y,
        MathUtils.lerp(0.48, end.z, 0.47),
        0.041,
        0.03,
      ],
      [end.x, end.y, end.z, 0.027, 0.019],
    ],
    cpu ? 2 : 3
  )
  const arm = sweep(m, path, coat, sideCount, [0, 1, 0])
  join(arm, [-0.033 + d * 0.066, 1.66, -0.132], [0.19, 0.17, 0.16], 0.69)
  const blend = movingArm(arm, supporting(), sideCount, (i) =>
    MathUtils.smootherstep(i, 1, path.length - 1)
  )
  const mesh = mount(m, figure, [0, 0, 0])
  const p = mesh.geometry.attributes.position
  p.setUsage(DynamicDrawUsage)
  const rest = p.array.slice()
  const previous = new Vector3()
  const shift = new Vector3()
  // The final station is seated in the palm after the singer's pose has settled.
  mesh.frustumCulled = false
  return (grip) => {
    putHand(grip)
    shift.copy(wrist).applyQuaternion(handMesh.quaternion).add(handMesh.position).sub(end)
    if (shift.distanceToSquared(previous) < 1e-10) return
    previous.copy(shift)
    for (let i = 0; i < p.count; i++) {
      const f = blend[i]
      p.setXYZ(i, rest[3 * i] + f * shift.x, rest[3 * i + 1] + f * shift.y, rest[3 * i + 2] + f * shift.z)
    }
    p.needsUpdate = true
    mesh.geometry.computeVertexNormals()
  }
}

export function leafSable(w, parent, singer) {
  const part = (name) => new Model(w, 1448, 747, name)
  const figure = new Group()
  figure.name = 'Чёрный усатый демон под книгой'
  figure.position.set(2.06, 0, -0.95)
  parent.add(figure)
  const probe = new Vector3()
  const ground = (x, z) => {
    if (!w.ground) return 0
    figure.localToWorld(probe.set(x, 0, z))
    probe.y = terrainY(w.ground, probe.x, probe.z)
    return figure.worldToLocal(probe).y
  }
  torso(part, figure, w.cpu, ground)

  const head = new Group()
  head.position.y = 2.08
  head.rotation.order = 'YXZ'
  figure.add(head)
  upperFace(part, head, w.cpu)
  const jaw = lowerFace(part, head, w.cpu)
  const source = resonator(w, 'sableSnarl', head, [-0.016, -0.105, 0.204])
  const crown = new Object3D()
  crown.name = 'Опора переплёта'
  figure.add(crown)
  const right = pawAndArm(part, figure, singer.getObjectByName('Правое плечо певчего'), -1, w.cpu)
  const left = pawAndArm(part, figure, singer.getObjectByName('Левое плечо певчего'), 1, w.cpu)

  function pose(t) {
    const phase = MathUtils.euclideanModulo(t, period)
    const breath = Math.sin((4 * Math.PI * phase) / period)
    const growl = pulse(phase, 1.41, 1.83, 2.04, 2.53)
    const hold = pulse(phase, 2.32, 2.6, 3.52, 4.19)
    const look = pulse(phase, 4.33, 4.98, 5.34, 6.08)
    head.position.set(-0.005 * look, 2.08 + 0.008 * breath - 0.011 * growl, 0.008 * growl)
    head.rotation.set(0.045 * growl - 0.017 * breath, -0.04 - 0.077 * look, 0.015 * growl)
    jaw.rotation.x = 0.025 * breath + 0.203 * growl - 0.037 * hold
    source.vibration = growl
    crown.position.set(-0.002, 0.237, -0.032).applyQuaternion(head.quaternion).add(head.position)
    crown.rotation.z = 0.013 * growl
    right(hold)
    left(hold)
  }
  pose(0)
  ;(w.afterHands ??= []).push(pose)
  return figure
}
