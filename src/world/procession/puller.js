import { nativeSpan, tubeDigit } from '../nativeSpan.js'
import { nativePad } from '../nativeHand.js'
import { nativeHead } from '../nativeHead.js'
import { supporting } from '../cast.js'
// The small crouching silhouette at the west bridge approach. The visible
// hand and the dark button are separate from the creature's body.
import { Group, Object3D, Vector3 } from 'three'
import { TAU, color } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { sweep } from '../sculpt.js'

const period = 21.8
const skin = (x, y, z) => {
  const broken = Math.sin(79 * x - 91 * y + 28 * z) * Math.cos(45 * y + 44 * z)
  return color(0x252321)
    .lerp(color(0x48453a), 0.23 + 0.15 * Math.sin(35 * x + 23 * y) + 0.11 * broken)
    .multiplyScalar(0.81 + 0.21 * Math.cos(14 * z - 5 * y))
}
const rim = (x, y, z) =>
  color(0x1c1b17).lerp(color(0x554a34), 0.15 + 0.12 * Math.sin(154 * y + 67 * x + 27 * z))
const fur = (x, y, z) =>
  color(0x1e1d19).lerp(color(0x373931), 0.16 + 0.12 * Math.sin(63 * y - 83 * x) * Math.cos(138 * z))
const fold = 0x26231e
const nail = 0x302a21

function anchor(parent, name, point) {
  const o = new Object3D()
  o.name = name
  o.position.set(...point)
  parent.add(o)
  return o
}

function hindlegs(m, n) {
  // The pitch of the crouch leaves the far shin almost underneath the rump.
  for (const side of [-1, 1]) {
    const near = side === 1
    const x = near ? 0.033 : 0.183
    const z = near ? 0.091 : -0.111
    sweep(
      m,
      [
        [0.209, 0.154, side * 0.055, 0.026, 0.028],
        [0.177, 0.117, side * 0.075, 0.062, 0.064],
        [near ? 0.127 : 0.208, 0.082, z, 0.046, 0.055],
        [x + 0.025, near ? 0.059 : 0.046, z, 0.029, 0.038],
        [x + 0.018, 0.04, z - 0.008, 0.025, 0.025],
        [x + 0.044, 0.022, z - 0.016, 0.019, 0.021],
      ],
      skin,
      n
    )
    nativeSpan(m.shapes.at(-1), supporting(), 2, n, 0, 5, 3)
    m.oval([x + 0.022, 0.026, z - 0.011], [0.062, 0.024, 0.031], skin, [0, side * 0.18, 0], n)
    for (let i = 0; i < 3; i++) {
      const tip = x - 0.064 + 0.006 * (i - 1) ** 2
      const toeZ = z - 0.023 + 0.015 * i
      m.curl(
        [
          [x - 0.003, 0.027, toeZ],
          [x - 0.035, 0.02, toeZ],
          [tip, 0.011, toeZ - 0.002],
        ],
        [0.012, 0.01, 0.004],
        skin,
        9,
        7
      )
      m.oval([tip + 0.003, 0.009, toeZ - 0.002], [0.01, 0.009, 0.005], nail, [0, 0, 0], 9)
    }
  }
}

function back(m, n) {
  // Rounded scapulae narrow into a waist and spread out over the haunches.
  sweep(
    m,
    [
      [0.075, -0.009, 0.008, 0.006, 0.026],
      [0.051, 0.008, 0.009, 0.055, 0.075],
      [0.02, 0.036, 0.005, 0.065, 0.099],
      [-0.027, 0.074, 0.002, 0.058, 0.095],
      [-0.067, 0.109, 0.002, 0.052, 0.097],
      [-0.112, 0.143, 0.004, 0.069, 0.111],
      [-0.16, 0.161, 0.006, 0.065, 0.123],
      [-0.183, 0.18, 0.004, 0.045, 0.097],
      [-0.153, 0.211, 0.003, 0.034, 0.052],
      [-0.162, 0.277, 0.007, 0.029, 0.04],
    ],
    skin,
    n
  )
  nativeSpan(m.shapes[0], supporting(), 4, n)
  for (const side of [-1, 1]) {
    m.oval([-0.119, 0.161, side * 0.076], [0.082, 0.042, 0.037], fur, [0, side * 0.22, -0.46], n)
    m.oval([-0.189, 0.153, side * 0.087], [0.049, 0.043, 0.048], skin, [0, 0, -0.41], n)
  }
}

function skull(m, n) {
  const mask = sweep(
    m,
    [
      [-0.106, -0.015, 0, 0.009, 0.014],
      [-0.092, -0.008, 0, 0.025, 0.038],
      [-0.067, 0.01, 0, 0.042, 0.05],
      [-0.04, 0.022, 0.002, 0.056, 0.064],
      [0.003, 0.031, 0.003, 0.062, 0.071],
      [0.041, 0.022, 0.003, 0.051, 0.065],
      [0.071, 0.012, 0.002, 0.034, 0.049],
      [0.084, 0.014, 0.001, 0.004, 0.007],
    ],
    skin,
    n
  )
  nativeHead(mask, supporting(), [0, 0.027, 0.002], -1)
  m.oval([-0.095, -0.009, 0.002], [0.017, 0.013, 0.025], 0x201f19, [0, 0, 0.16], n)
  for (const side of [-1, 1]) {
    m.oval([-0.033, 0.002, side * 0.049], [0.042, 0.022, 0.02], skin, [0, -side * 0.28, 0.38], n)
    m.oval([-0.094, -0.01, side * 0.017], [0.006, 0.003, 0.006], 0x141310, [0, 0, 0], 10)
    m.curl(
      [
        [-0.072, 0.025, side * 0.044],
        [-0.055, 0.041, side * 0.058],
        [-0.027, 0.052, side * 0.065],
        [-0.011, 0.045, side * 0.065],
      ],
      [0.005, 0.01, 0.009, 0.003],
      fur,
      13,
      8
    )
  }
  // The near projection leans towards the wheel. The far one rises out of
  // the opposite side of the skull at a steeper angle.
  for (const [stations, crease] of [
    [
      [
        [-0.042, 0.064, 0.037, 0.035, 0.019],
        [-0.078, 0.089, 0.049, 0.037, 0.017],
        [-0.122, 0.119, 0.055, 0.026, 0.011],
        [-0.166, 0.17, 0.061, 0.012, 0.006],
        [-0.199, 0.215, 0.067, 0.001, 0.001],
      ],
      [
        [-0.075, 0.09, 0.066],
        [-0.115, 0.122, 0.067],
        [-0.151, 0.165, 0.067],
      ],
    ],
    [
      [
        [0.027, 0.059, -0.046, 0.031, 0.019],
        [0.07, 0.089, -0.07, 0.035, 0.014],
        [0.099, 0.132, -0.093, 0.025, 0.012],
        [0.115, 0.179, -0.107, 0.01, 0.006],
        [0.124, 0.226, -0.111, 0.001, 0.001],
      ],
      [
        [0.056, 0.087, -0.058],
        [0.084, 0.126, -0.08],
        [0.112, 0.179, -0.101],
      ],
    ],
  ]) {
    sweep(m, stations, rim, n)
    m.curl(crease, [0.007, 0.006, 0.001], fold, 14, 8)
  }
  for (let i = 0; i < 5; i++) {
    const x = -0.036 + 0.024 * i
    m.curl(
      [
        [x, 0.078, 0],
        [x + 0.004, 0.093, 0.003],
        [x + 0.018, 0.1 - i * 0.003, 0.002],
      ],
      [0.007, 0.005, 0.001],
      fur,
      9,
      7
    )
  }
}

function forelimb(m, length, upper, n) {
  const width = upper ? 0.041 : 0.034
  sweep(
    m,
    [
      [0, -0.02, 0, width * 0.52, width * 0.67],
      [0, 0.017, 0, width, width * 1.08],
      [0.002, length * 0.28, 0.003, width * 0.89, width * 0.98],
      [0.004, length * 0.55, 0.001, width * 0.72, width * 0.82],
      [0, length * 0.84, 0, width * 0.62, width * 0.67],
      [0, length + 0.011, 0, width * 0.48, width * 0.51],
    ],
    skin,
    n
  )
  nativeSpan(m.shapes[0], supporting(), upper ? 7 : 8, n)
}

function clenchedHand(m, n) {
  m.oval([-0.028, 0.002, 0], [0.046, 0.028, 0.037], skin, [0, 0, 0.03], n)
  nativePad(m.shapes[0], supporting())
  for (let i = 0; i < 4; i++) {
    const z = -0.029 + 0.018 * i
    const tip = -0.073 - 0.004 * Math.sin((i * Math.PI) / 3)
    m.curl(
      [
        [-0.029, 0.012, z],
        [-0.058, 0.017, z],
        [tip, 0.005, z],
        [tip - 0.001, -0.014, z],
        [-0.058, -0.017, z],
      ],
      [0.012, 0.011, 0.009, 0.008, 0.006],
      skin,
      14,
      8
    )
    tubeDigit(m.shapes.at(-1), supporting(), 4 - i)
    m.oval([tip + 0.01, -0.018, z], [0.01, 0.005, 0.006], nail, [0, 0, -0.25], 8)
  }
  m.curl(
    [
      [-0.012, 0.01, 0.026],
      [-0.026, 0.021, 0.043],
      [-0.047, 0.022, 0.044],
      [-0.053, 0.012, 0.026],
    ],
    [0.015, 0.013, 0.009, 0.006],
    skin,
    14,
    8
  )
  tubeDigit(m.shapes.at(-1), supporting(), 0)
}

export function puller(w, root) {
  const group = new Group()
  root.add(group)
  group.name = 'Скорчившийся у колеса'
  const n = w.cpu ? 11 : 20
  const part = (name, parent, at, build) => {
    const m = new Model(w, 1404, 222, name)
    build(m)
    return mount(m, parent, at)
  }
  part('Прижатые к земле ноги', group, [0, 0, 0], (m) => hindlegs(m, n))
  const feet = [
    anchor(group, 'Ближняя ступня', [0.021, 0, 0.091]),
    anchor(group, 'Дальняя ступня', [0.171, 0, -0.111]),
  ]
  const torso = part('Сутулая спина', group, [0.169, 0.106, 0], (m) => back(m, n))
  const farArm = part('Отведённая рука', torso, [-0.152, 0.159, -0.099], (m) => {
    sweep(
      m,
      [
        [0, 0, 0, 0.035],
        [0.076, 0.015, -0.023, 0.034],
        [0.174, 0.026, -0.04, 0.028],
        [0.235, 0.047, -0.056, 0.024],
        [0.255, 0.032, -0.075, 0.022],
        [0.254, -0.005, -0.084, 0.02],
        [0.244, -0.046, -0.078, 0.016],
        [0.237, -0.062, -0.069, 0.011],
      ],
      skin,
      n
    )
    nativeSpan(m.shapes[0], supporting(), 0, n, 0, 7, 4)
    m.oval([0.233, -0.063, -0.066], [0.022, 0.018, 0.017], skin, [0, 0, -0.4], n)
    nativePad(m.shapes.at(-1), supporting())
    for (let i = 0; i < 3; i++) {
      const z = -0.079 + i * 0.01
      m.curl(
        [
          [0.237, -0.059, z],
          [0.225, -0.074, z],
          [0.212, -0.07, z],
        ],
        [0.007, 0.006, 0.003],
        skin,
        8,
        6
      )
      tubeDigit(m.shapes.at(-1), supporting(), i + 1)
    }
  })
  const head = part('Остроухая голова', torso, [-0.228, 0.281, 0.011], (m) => skull(m, n))
  const jaw = part('Подбородок', head, [-0.005, -0.013, 0], (m) => {
    sweep(
      m,
      [
        [-0.1, -0.012, 0, 0.003, 0.014],
        [-0.082, -0.02, 0, 0.012, 0.031],
        [-0.057, -0.023, 0, 0.017, 0.047],
        [-0.021, -0.009, 0, 0.029, 0.05],
        [0.018, 0.004, 0, 0.017, 0.029],
      ],
      skin,
      n
    )
    for (const side of [-1, 1]) {
      m.curl(
        [
          [-0.104, -0.01, side * 0.014],
          [-0.08, -0.012, side * 0.031],
          [-0.052, -0.001, side * 0.046],
        ],
        [0.002, 0.003, 0.001],
        0x151411,
        11,
        7
      )
    }
  })
  const mouth = anchor(jaw, 'Выдох у губ', [-0.104, -0.01, 0])
  const eyes = [-1, 1].map((side) =>
    part('Глаз под надбровьем', head, [-0.047, 0.029, side * 0.058], (m) => {
      m.oval([0, 0, 0], [0.018, 0.012, 0.006], 0x191812, [0, -side * 0.25, 0.3], n)
      m.oval([-0.005, 0, side * 0.005], [0.008, 0.006, 0.0025], 0x70604a, [0, -side * 0.25, 0.28], n)
      m.oval([-0.007, 0, side * 0.007], [0.003, 0.005, 0.001], 0x1d1912, [0, -side * 0.3, 0], 10)
    })
  )

  const shoulder = anchor(torso, 'Ближнее плечо', [-0.214, 0.153, 0.087])
  const restWrist = new Vector3(-0.431, 0.131, 0.142)
  const restElbow = new Vector3(-0.285, 0.098, 0.147)
  const upperLength = restElbow.distanceTo(new Vector3(-0.045, 0.259, 0.087))
  const lowerLength = restElbow.distanceTo(restWrist)
  const bicep = part('Вытянутое плечо', group, [0, 0, 0], (m) => forelimb(m, upperLength, true, n))
  const forearm = part('Предплечье', group, [0, 0, 0], (m) => forelimb(m, lowerLength, false, n))
  const hand = part('Сомкнутые пальцы', group, restWrist.toArray(), (m) => clenchedHand(m, n))
  const grip = anchor(hand, 'Шнур между пальцами', [-0.073, 0.004, -0.005])
  const button = part('Тёмная пуговица', group, [-0.633, 0.133, 0.103], (m) => {
    m.oval([0, 0, 0], [0.024, 0.02, 0.014], 0x27251e, [0.16, -0.24, 0.1], n)
    m.oval([0.007, 0.007, 0.011], [0.01, 0.005, 0.003], 0x514534, [0, 0, 0.24], n)
  })
  const cord = part('Тонкий натянутый шнур', group, [0, 0, 0], (m) =>
    m.rod([0, 0, 0], [0, 1, 0], 0.0031, 0.0026, 0x29251d, 7)
  )
  const up = new Vector3(0, 1, 0),
    axis = new Vector3(),
    bend = new Vector3(),
    armStart = new Vector3(),
    elbow = new Vector3(),
    cordStart = new Vector3(),
    direction = new Vector3()
  const aim = (mesh, start, end) => {
    mesh.position.copy(start)
    direction.subVectors(end, start)
    mesh.quaternion.setFromUnitVectors(up, direction.normalize())
  }
  function pose(time) {
    const t = ((time % period) + period) % period
    const brace = pulse(t, 2.65, 4.38, 4.64, 6.3)
    const glance = pulse(t, 10.2, 11.4, 12.4, 14.3)
    const breathe = 0.35 * Math.sin((TAU * t * 5) / period)
    torso.rotation.z = -0.075 * brace + 0.04 * breathe
    torso.rotation.x = 0.028 * brace + 0.018 * breathe
    torso.scale.z = 1 + 0.031 * breathe
    farArm.rotation.y = -0.15 * brace + 0.038 * breathe
    farArm.rotation.z = 0.026 * brace
    head.rotation.y = 0.39 * glance + 0.035 * brace
    head.rotation.z = 0.112 * brace - 0.105 * glance + 0.03 * breathe
    head.rotation.x = -0.035 * glance
    jaw.rotation.z = 0.21 * pulse(t, 4.2, 4.7, 4.82, 5.42) + 0.028 * Math.max(0, breathe)
    const blink = pulse(t, 8.13, 8.21, 8.25, 8.38) + pulse(t, 12.8, 12.89, 12.93, 13.07)
    for (const eye of eyes) eye.scale.y = 1 - 0.88 * blink

    hand.position.copy(restWrist)
    hand.position.x += 0.017 * brace
    hand.position.y += 0.008 * brace
    hand.rotation.z = -0.105 * brace
    // Fit the two rigid bones to the wrist with the elbow bent below the
    // shoulder. This keeps the palm on the cord as the torso leans.
    armStart
      .copy(shoulder.position)
      .multiply(torso.scale)
      .applyQuaternion(torso.quaternion)
      .add(torso.position)
    const reach = axis.subVectors(hand.position, armStart).length()
    axis.divideScalar(reach)
    const along = (upperLength ** 2 - lowerLength ** 2 + reach ** 2) / (2 * reach)
    const height = Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2))
    bend.subVectors(restElbow, armStart)
    bend.addScaledVector(axis, -bend.dot(axis)).normalize()
    elbow.copy(armStart).addScaledVector(axis, along).addScaledVector(bend, height)
    aim(bicep, armStart, elbow)
    aim(forearm, elbow, hand.position)
    cordStart.copy(grip.position).applyQuaternion(hand.quaternion).add(hand.position)
    aim(cord, cordStart, button.position)
    cord.scale.y = cordStart.distanceTo(button.position)
  }
  pose(0)
  w.animate.push(pose)
  return { group, mouth, grip, button, feet }
}
