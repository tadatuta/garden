import { fitProfile } from '../cast.js'
import { modelTrunk } from '../figurePlanes.js'
import { DynamicDrawUsage, Group, Object3D } from 'three'
import { TAU, clamp, color } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { join, rings, surfaceSampler, sweep } from '../sculpt.js'

const period = 21.8
const hips = [0.067, 0.556, 0]
const neck = [-0.058, 1.008, 0]
const shoulder = [-0.003, 0.915, 0.112]
const fastening = [0, 0.91, 0.158]
const elbow = [-0.038, 0.689, 0.137]
const wrist = [-0.132, 0.649, 0.148]
const farWrist = [-0.091, 0.604, -0.13]
const dark = color(0x181815)
const glaze = color(0x494636)
const olive = color(0x9b8d46)
const gold = color(0xe4c968)
const pale = color(0xf4dd91)
const ember = color(0xc56b2e)
const spot = (v, c, width) => Math.exp(-(((v - c) / width) ** 2))
const relative = (p, origin) => p.map((value, i) => value - origin[i])

function pigment(x, y, z, light = 0) {
  const brush = 0.15 * Math.sin(93 * x + 54 * y - 83 * z) + 0.06 * Math.sin(167 * y + 67 * z)
  return dark
    .clone()
    .lerp(glaze, clamp(0.38 + brush + 0.28 * light))
    .lerp(olive, clamp(light * 0.76))
    .lerp(gold, clamp(light - 0.37))
    .lerp(pale, clamp(light - 0.98) * 0.71)
    .multiplyScalar(1 + 0.42 * clamp(light - 0.78))
}

function profile(form, rows, sides, origin, shape, dye) {
  return rings(
    form,
    rows.length,
    sides,
    (j, angle) => {
      const [y, left, right, width, depth] = rows[j]
      const c = Math.cos(angle)
      const s = -Math.sin(angle)
      return relative(shape((left + right + (right - left) * c) / 2, y, depth + s * width, c, s), origin)
    },
    dye
  )
}

function bodyForm(form, sides) {
  const outline = [
    [0.472, 0.054, 0.085, 0.01, 0],
    [0.495, 0.009, 0.145, 0.064, 0],
    [0.528, -0.015, 0.164, 0.091, -0.003],
    [0.568, -0.023, 0.17, 0.104, -0.006],
    [0.609, -0.028, 0.167, 0.101, -0.006],
    [0.65, -0.029, 0.155, 0.093, -0.004],
    [0.69, -0.035, 0.149, 0.088, 0],
    [0.733, -0.043, 0.147, 0.091, 0.002],
    [0.772, -0.062, 0.14, 0.099, 0.003],
    [0.812, -0.077, 0.129, 0.108, 0.003],
    [0.848, -0.074, 0.117, 0.116, 0.004],
    [0.882, -0.072, 0.102, 0.124, 0.004],
    [0.911, -0.074, 0.078, 0.115, 0.004],
    [0.936, -0.079, 0.058, 0.089, 0.004],
    [0.954, -0.086, 0.041, 0.055, 0.004],
    [0.978, -0.102, 0.02, 0.05, 0.003],
    [1.005, -0.117, 0.01, 0.042, 0],
    [1.033, -0.092, -0.038, 0.025, 0],
    [1.045, -0.069, -0.066, 0.001, 0],
  ]
  const surface = profile(
    form,
    outline,
    sides,
    hips,
    (x, y, z, c, s) => {
      const back = Math.max(0, c)
      const shoulderBlade = back * spot(y, 0.866, 0.091) * spot(Math.abs(s), 0.55, 0.29)
      const groove = back * spot(y, 0.771, 0.162) * spot(s, 0, 0.22)
      const ribs = Math.max(0, -c) * spot(y, 0.822, 0.081) * spot(Math.abs(s), 0.42, 0.26)
      const haunch = back * spot(y, 0.547, 0.055) * spot(Math.abs(s), 0.64, 0.35)
      return [
        x + 0.024 * shoulderBlade - 0.007 * groove + 0.012 * haunch - 0.014 * ribs,
        y,
        z + s * (0.013 * shoulderBlade + 0.009 * ribs),
      ]
    },
    (x, y, z) => {
      const fold = spot(y - 0.34 * x, 0.318, 0.019) * spot(x, -0.108, 0.069)
      const blade = spot(y, 0.282, 0.113) * spot(x, 0.059, 0.036)
      const nape = spot(y, 0.411, 0.062) * spot(x, -0.088, 0.045)
      return pigment(x, y, z, 0.13 * blade + 0.17 * nape + 0.58 * fold * clamp(z * 9))
    }
  )
  modelTrunk(surface, sides, { hip: 3.25, chest: 10.45, reach: -0.11, strength: 0.63, front: Math.PI })
  join(surface, relative(shoulder, hips), [0.1, 0.088, 0.094], 0.82)
}

function faceForm(form, sides) {
  const outline = [
    [0.984, -0.103, -0.099, 0.002, 0.004],
    [0.996, -0.138, -0.054, 0.03, 0.004],
    [1.008, -0.157, -0.022, 0.044, 0.004],
    [1.019, -0.161, -0.016, 0.058, 0.005],
    [1.033, -0.169, -0.012, 0.066, 0.004],
    [1.044, -0.183, -0.013, 0.072, 0.004],
    [1.055, -0.196, -0.014, 0.075, 0.004],
    [1.068, -0.182, -0.012, 0.076, 0.003],
    [1.082, -0.171, -0.011, 0.077, 0.002],
    [1.096, -0.174, -0.014, 0.078, 0.002],
    [1.111, -0.177, -0.02, 0.077, 0.001],
    [1.127, -0.171, -0.026, 0.07, 0],
    [1.148, -0.155, -0.04, 0.061, -0.003],
    [1.163, -0.138, -0.06, 0.047, -0.005],
    [1.174, -0.12, -0.086, 0.024, -0.005],
    [1.179, -0.105, -0.103, 0.001, -0.006],
  ]
  const surface = profile(
    form,
    outline,
    sides,
    neck,
    (x, y, z, c, s) => {
      const orbital = spot(c, -0.61, 0.24)
      const socket = orbital * spot(y, 1.078, 0.011)
      const brow = orbital * spot(y, 1.098, 0.012)
      const cheek = spot(c, -0.44, 0.32) * spot(y, 1.051, 0.016)
      const occiput = spot(y, 1.117, 0.053) * spot(c, 0.75, 0.39)
      return [
        x + 0.009 * socket - 0.006 * brow + 0.005 * occiput,
        y,
        z + s * (0.009 * cheek - 0.012 * socket),
      ]
    },
    (x, y, z) => {
      const diagonal = y - 0.44 * (x + 0.082) + 0.002 * Math.sin(184 * x)
      const broad = spot(x, -0.086, 0.027) * spot(diagonal, 0.039, 0.011)
      const tip = spot(x, -0.107, 0.014) * spot(y, 0.037, 0.014)
      const skullRim = spot(y, 0.137, 0.037) * spot(x, -0.049, 0.066)
      return pigment(x, y, z, (1.24 * broad + 0.47 * tip) * clamp(z * 24) + 0.12 * skullRim)
    }
  )
  fitProfile(surface, 0.104, 0.07, -0.033)
  const depth = surfaceSampler(surface, -0.02, 0.13)
  for (const side of [-1, 1]) {
    const at = (x, y, above = 0) => [x, y, side * (depth(x, y, 0.046) + above)]
    form.oval(at(-0.087, 0.071, 0.001), [0.014, 0.0051, 0.0031], 0x171712, [0, side * 0.53, 0.17], 14)
    form.oval(at(-0.092, 0.071, 0.0032), [0.004, 0.0035, 0.0016], 0x4e4831, [], 10)
    form.oval(at(-0.093, 0.072, 0.0044), [0.0014, 0.0015, 0.0008], 0x9f905c, [], 8)
    form.curl(
      [at(-0.102, 0.074, 0.0005), at(-0.087, 0.08, 0.0023), at(-0.07, 0.079)],
      [0.0012, 0.0034, 0.0009],
      0x534a34,
      12,
      8
    )
    form.oval(
      at(0.013, 0.039),
      [0.013, 0.023, 0.006],
      (x, y, z) => pigment(x, y, z),
      [0, -side * 0.25, -0.2],
      15
    )
    form.oval(at(0.012, 0.04, 0.005), [0.006, 0.012, 0.0024], 0x25251a, [], 11)
    form.oval(at(-0.12, 0.035), [0.005, 0.0025, 0.0018], 0x211f14, [0, side * 0.55, 0.23], 10)
    form.curl(
      [at(-0.1, 0.011, 0.001), at(-0.086, 0.012, 0.002), at(-0.069, 0.015, 0.001)],
      [0.001, 0.0026, 0.001],
      0x191510,
      11,
      7
    )
  }
  return depth
}

function arms(form, sides, near) {
  const rows = near
    ? [
        [0.006, 0.955, 0.069, 0.017, 0.014],
        [-0.001, 0.935, 0.099, 0.038, 0.032],
        [...shoulder, 0.046, 0.039],
        [-0.01, 0.891, 0.123, 0.047, 0.042],
        [-0.021, 0.858, 0.13, 0.043, 0.04],
        [-0.027, 0.82, 0.135, 0.037, 0.035],
        [-0.027, 0.771, 0.139, 0.031, 0.03],
        [-0.027, 0.726, 0.138, 0.026, 0.024],
        [...elbow, 0.025, 0.025],
        [-0.069, 0.678, 0.145, 0.026, 0.024],
        [-0.096, 0.669, 0.148, 0.022, 0.021],
        [...wrist, 0.014, 0.015],
        [-0.141, 0.643, 0.149, 0.013, 0.014],
      ]
    : [
        [-0.009, 0.927, -0.065, 0.026, 0.024],
        [-0.018, 0.896, -0.095, 0.044, 0.038],
        [-0.027, 0.848, -0.116, 0.039, 0.034],
        [-0.034, 0.79, -0.133, 0.033, 0.028],
        [-0.047, 0.731, -0.148, 0.026, 0.025],
        [-0.038, 0.683, -0.152, 0.024, 0.025],
        [-0.044, 0.649, -0.147, 0.025, 0.025],
        [-0.068, 0.62, -0.139, 0.02, 0.021],
        [...farWrist, 0.015, 0.015],
      ]
  const surface = sweep(
    form,
    rows.map(([x, y, z, ...width]) => [...relative([x, y, z], hips), ...width]),
    (x, y, z) => {
      const bar = spot(y - 0.05 * x, 0.357, 0.014) * spot(x, -0.087, 0.045)
      const chip = spot(y, 0.334, 0.015) * spot(x, -0.043, 0.027)
      const wristRim = spot(y - 0.72 * x, 0.207, 0.008) * spot(x, -0.19, 0.025)
      const rim = clamp((z - 0.107) * 32)
      return pigment(x, y, z, near ? (1.67 * bar + 0.43 * chip + 0.42 * wristRim) * rim : 0.035)
    },
    sides
  )
  join(surface, relative(shoulder, hips), [0.1, 0.088, 0.094], 0.82)
}

function fingers(form, sides, near) {
  const dye = (x, y, z) => {
    const ridge = spot(y - 0.66 * x, 0.002, 0.008) * spot(x, -0.047, 0.032)
    const ragged = 0.72 + 0.28 * Math.sin(123 * y - 74 * x + 66 * z)
    return pigment(x, y, z, near ? 0.17 + 1.04 * ridge * clamp((z + 0.01) * 56) * ragged : 0.05)
  }
  sweep(
    form,
    [
      [0.011, 0.007, 0, 0.011, 0.012],
      [0, 0, 0, 0.014, 0.015],
      [-0.018, -0.01, 0.001, 0.018, 0.015],
      [-0.035, -0.02, 0.002, 0.018, 0.013],
      [-0.049, -0.027, 0.002, 0.014, 0.01],
    ],
    dye,
    sides
  )
  for (let i = 0; i < 4; i++) {
    const x = -0.046 + 0.0045 * i
    const y = -0.018 - 0.0065 * i
    const reach = [0.024, 0.027, 0.024, 0.017][i]
    form.curl(
      [
        [x, y, 0.006],
        [x - reach * 0.57, y - 0.008, 0.009],
        [x - reach, y - 0.016, 0.004],
        [x - reach + 0.006, y - 0.021, -0.003],
      ],
      [0.006, 0.0056, 0.0042, 0.0014],
      dye,
      12,
      8
    )
  }
  form.curl(
    [
      [-0.014, -0.006, 0.01],
      [-0.023, 0.004, 0.015],
      [-0.039, 0, 0.017],
      [-0.048, -0.008, 0.013],
    ],
    [0.008, 0.0067, 0.0054, 0.0018],
    dye,
    12,
    8
  )
}

const nearLeg = [
  [0.06, 0.601, 0.051, 0.019, 0.023],
  [0.053, 0.57, 0.06, 0.058, 0.052],
  [0.019, 0.53, 0.069, 0.079, 0.063],
  [-0.025, 0.481, 0.076, 0.063, 0.058],
  [-0.064, 0.43, 0.083, 0.048, 0.044],
  [-0.08, 0.379, 0.09, 0.042, 0.036],
  [-0.08, 0.34, 0.092, 0.039, 0.036],
  [-0.061, 0.288, 0.091, 0.037, 0.035],
  [-0.037, 0.227, 0.086, 0.035, 0.032],
  [-0.04, 0.163, 0.081, 0.028, 0.028],
  [-0.047, 0.096, 0.079, 0.024, 0.027],
  [-0.05, 0.056, 0.078, 0.023, 0.028],
  [-0.074, 0.03, 0.08, 0.026, 0.035],
  [-0.108, 0.021, 0.083, 0.022, 0.039],
  [-0.138, 0.016, 0.088, 0.015, 0.034],
  [-0.163, 0.013, 0.092, 0.01, 0.026],
  [-0.177, 0.009, 0.095, 0.002, 0.006],
]
const farLeg = [
  [0.074, 0.587, -0.054, 0.022, 0.027],
  [0.083, 0.553, -0.066, 0.061, 0.051],
  [0.081, 0.505, -0.072, 0.069, 0.059],
  [0.067, 0.445, -0.081, 0.055, 0.05],
  [0.047, 0.394, -0.087, 0.039, 0.035],
  [0.045, 0.349, -0.096, 0.035, 0.035],
  [0.069, 0.297, -0.103, 0.034, 0.033],
  [0.093, 0.234, -0.105, 0.032, 0.029],
  [0.109, 0.17, -0.105, 0.025, 0.023],
  [0.115, 0.103, -0.106, 0.024, 0.022],
  [0.11, 0.058, -0.109, 0.024, 0.024],
  [0.093, 0.031, -0.11, 0.028, 0.032],
  [0.062, 0.021, -0.113, 0.023, 0.034],
  [0.028, 0.016, -0.118, 0.015, 0.029],
  [0.008, 0.012, -0.121, 0.01, 0.024],
  [-0.007, 0.008, -0.123, 0.002, 0.006],
]

function legs(form, sides) {
  for (const rows of [nearLeg, farLeg]) {
    const skin = (x, y, z) => {
      if (rows === farLeg) return pigment(x, y, z, 0.05)
      const ridge = spot(x, -0.073, 0.039) * spot(y, 0.355, 0.17)
      const edge = -0.106 + 0.16 * (y - 0.42) + 0.003 * Math.cos(49 * y)
      const fire = spot(x, edge, 0.013) * spot(y, 0.439, 0.058) * clamp((z - 0.083) * 34)
      const fleck = spot(x, edge + 0.009, 0.0045) * spot(y, 0.436, 0.039)
      return pigment(x, y, z, 0.19 * ridge * clamp(z * 12))
        .lerp(ember, clamp(fire * 1.63))
        .lerp(gold, clamp(fire * fleck * 0.89))
    }
    const surface = sweep(form, rows, skin, sides)
    const p = surface.attributes.position
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.001) p.setY(i, 0)
    surface.computeVertexNormals()
    join(surface, hips, [0.105, 0.091, 0.119], 0.7)
  }
}

function anchor(parent, name, point) {
  const node = new Object3D()
  node.name = name
  node.position.set(...point)
  parent.add(node)
  return node
}

export function gilded(w, parent) {
  const root = new Group()
  root.name = 'Силуэт с золотистым бликом на щеке'
  parent.add(root)
  const part = (name) => new Model(w, 1471.4, 211.1, name)
  const sides = w.cpu ? 14 : 26

  const torso = part('Корпус и затылок')
  bodyForm(torso, w.cpu ? 26 : 48)
  const body = mount(torso, root, hips)
  const lower = part('Опоры на мосту')
  legs(lower, sides)
  mount(lower, root, [0, 0, 0])
  const feet = [
    anchor(root, 'Ближняя опора', [-0.11, 0, 0.083]),
    anchor(root, 'Дальняя опора', [0.06, 0, -0.114]),
  ]

  const profile = part('Золотистый профиль')
  const depth = faceForm(profile, w.cpu ? 30 : 56)
  const head = mount(profile, body, relative(neck, hips))
  const lowerLip = part('Нижняя губа')
  lowerLip.oval([-0.091, 0.004, 0], [0.017, 0.006, 0.026], 0x3a3424, [0, 0, 0.1], 16)
  const jaw = mount(lowerLip, head, [0, 0, 0])
  const mouth = anchor(jaw, 'Выдох на ветру', [-0.104, 0.011, 0.004])
  const lids = part('Прищур')
  for (const side of [-1, 1]) {
    lids.oval(
      [-0.092, 0.077, side * (depth(-0.092, 0.071, 0.04) + 0.0025)],
      [0.012, 0.005, 0.0029],
      0x3b3626,
      [0, side * 0.53, 0.19],
      12
    )
  }
  const blink = mount(lids, head, [0, 0, 0])

  const near = part('Ближнее плечо и предплечье')
  arms(near, sides, true)
  const reach = mount(near, body, [0, 0, 0])
  const clasp = anchor(body, 'Точка крепления на плече', relative(fastening, hips))
  const far = part('Дальняя рука')
  arms(far, sides, false)
  mount(far, body, [0, 0, 0])
  const fist = part('Ближняя кисть')
  fingers(fist, sides, true)
  const palm = mount(fist, body, relative(wrist, hips))
  const hand = anchor(palm, 'Шорох пальцев', [-0.045, -0.021, 0.01])
  const other = part('Дальняя кисть')
  fingers(other, sides, false)
  mount(other, body, relative(farWrist, hips))

  const geometry = reach.geometry
  const positions = geometry.attributes.position
  positions.setUsage(DynamicDrawUsage)
  const rest = positions.array.slice()
  const joint = relative(elbow, hips)
  const lever = relative(wrist, elbow)
  let previous
  function move(time) {
    const t = time % period
    const breath = Math.sin((3 * TAU * t) / period) ** 3
    const gust = pulse(t, 1.92, 2.15, 2.36, 3.41)
    const fingersClose = pulse(t, 2.09, 2.39, 2.53, 3.16)
    const exhale = pulse(t, 2.01, 2.15, 2.25, 2.46)
    const watch = pulse(t, 14.3, 14.69, 15.13, 16.2)
    body.rotation.set(0.008 * breath + 0.034 * gust, 0.026 * gust, -0.023 * gust + 0.008 * breath)
    head.rotation.set(
      0.017 * gust + 0.008 * breath,
      0.122 * watch - 0.045 * gust,
      0.095 * gust - 0.033 * watch
    )
    jaw.position.y = -0.006 * exhale
    blink.position.y = -0.007 * (pulse(t, 2.03, 2.14, 2.24, 2.43) + pulse(t, 14.28, 14.36, 14.44, 14.61))
    const angle = 0.12 * fingersClose
    palm.rotation.set(0.09 * fingersClose, -0.05 * fingersClose, angle + 0.07 * fingersClose)
    if (angle === previous) return
    previous = angle
    palm.position.set(
      joint[0] + Math.cos(angle) * lever[0] - Math.sin(angle) * lever[1],
      joint[1] + Math.sin(angle) * lever[0] + Math.cos(angle) * lever[1],
      joint[2] + lever[2]
    )
    for (let i = 8 * sides; i < positions.count; i++) {
      const fold = angle * clamp((Math.floor(i / sides) - 8) / 2)
      const x = rest[i * 3] - joint[0]
      const y = rest[i * 3 + 1] - joint[1]
      positions.setXY(
        i,
        joint[0] + Math.cos(fold) * x - Math.sin(fold) * y,
        joint[1] + Math.sin(fold) * x + Math.cos(fold) * y
      )
    }
    positions.needsUpdate = true
    geometry.computeVertexNormals()
    join(geometry, relative(shoulder, hips), [0.1, 0.088, 0.094], 0.82)
  }
  move(0)
  w.animate.push(move)
  return { root, mouth, hand, clasp, feet, cue: [period, 2.15], gesture: [period, 2.39] }
}
