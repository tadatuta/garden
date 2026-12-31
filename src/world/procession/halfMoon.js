import { fitSkull } from '../cast.js'
import { modelTrunk } from '../figurePlanes.js'
import { DynamicDrawUsage, Group, Object3D } from 'three'
import { TAU, clamp, color } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { join, rings, surfaceSampler, sweep } from '../sculpt.js'

const period = 21.8
const hip = [0.026, 0.54, -0.016]
const neck = [-0.011, 1.093, 0.011]
const elbow = [0.146, 0.723, 0.086]
const wrist = [0.056, 0.857, 0.14]
const shoulders = [
  [-0.119, 0.889, -0.061],
  [0.121, 0.903, 0.049],
].map((point) => from(point, hip))
const shoulderRadius = [0.068, 0.086, 0.078]
const haunches = [
  [0.022, 0.505, 0.064],
  [0.049, 0.505, -0.074],
]
const haunchRadius = [0.091, 0.099, 0.09]
const charcoal = color(0x131411)
const olive = color(0x3d4031)
const silver = color(0x939781)
const cream = color(0xe3e5d0)
const eyeGrey = color(0x4b4d3e)
const eyeGlint = color(0x76766a)
const pupil = color(0x141611)
const spot = (p, centre, width) => Math.exp(-(((p - centre) / width) ** 2))

function from(point, pivot) {
  return point.map((v, i) => v - pivot[i])
}

function shadow(x, y, z, light = 0) {
  const stroke = 0.18 + 0.078 * Math.sin(66 * x + 23 * y - 71 * z) + 0.044 * Math.sin(154 * y + 42 * x)
  return charcoal.clone().lerp(olive, clamp(stroke + light))
}

// The body remains in shadow below the pale chin. Low ridges make the
// collar and shoulder blades readable as the viewer walks past the bridge.
function torso(form, sides) {
  const rows = [
    [0.438, 0.038, 0.013, 0.022, -0.014],
    [0.475, 0.037, 0.087, 0.066, -0.018],
    [0.517, 0.032, 0.115, 0.091, -0.019],
    [0.562, 0.026, 0.115, 0.097, -0.018],
    [0.61, 0.021, 0.103, 0.092, -0.019],
    [0.668, 0.016, 0.106, 0.086, -0.016],
    [0.723, 0.009, 0.122, 0.093, -0.011],
    [0.78, 0.005, 0.137, 0.103, -0.01],
    [0.838, 0.003, 0.146, 0.112, -0.013],
    [0.891, 0.004, 0.151, 0.103, -0.015],
    [0.934, 0.005, 0.128, 0.086, -0.02],
    [0.961, -0.001, 0.093, 0.065, -0.021],
    [0.985, -0.013, 0.054, 0.043, -0.012],
    [1.019, -0.02, 0.046, 0.043, 0.001],
    [1.059, -0.014, 0.045, 0.043, 0.006],
    [1.087, -0.008, 0.011, 0.014, 0.009],
  ]
  const skin = rings(
    form,
    rows.length,
    sides,
    (j, a) => {
      const [y, cx, width, depth, cz] = rows[j]
      const c = Math.cos(a)
      const s = -Math.sin(a)
      const blades = spot(y, 0.873, 0.088) * spot(Math.abs(c), 0.49, 0.26) * Math.max(0, -s)
      const fold = 0.005 * Math.sin(9 * a + 13 * y) * spot(y, 0.706, 0.167)
      return from(
        [
          cx + c * (width + fold),
          y + 0.017 * c * spot(y, 0.91, 0.104),
          cz + s * (depth + 0.024 * blades + fold),
        ],
        hip
      )
    },
    (x, y, z) => {
      const upper = spot(y, 0.34 + 0.28 * x, 0.044) * spot(x, -0.082, 0.058)
      const back = spot(y, 0.328, 0.085) * spot(Math.abs(x), 0.065, 0.035)
      return shadow(x, y, z, 0.43 * upper * clamp(z * 14) + 0.27 * back * clamp(-z * 12))
    }
  )
  modelTrunk(skin, sides, { hip: 2.5, chest: 8.44, reach: -0.131, strength: 0.63, front: -Math.PI / 2 })
  for (const p of shoulders) join(skin, p, shoulderRadius, 0.86)
  for (const p of haunches) join(skin, from(p, hip), haunchRadius, 0.8)
}

// The two uneven lights belong to the surface. The right temple carries
// the wider stroke, with a short detached fleck at the opposite edge.
function facePigment(x, y, z) {
  const ragged = 0.0028 * Math.sin(181 * x + 77 * y) + 0.0014 * Math.sin(365 * x - 151 * y)
  const crown = spot(y + ragged, 0.089 - 5.4 * (x - 0.005) ** 2, 0.011) * spot(x, 0.019, 0.045)
  const temple = spot(x + ragged, 0.061 - 0.09 * y, 0.015) * spot(y, 0.038, 0.034)
  const fleck = spot(x + ragged, -0.071, 0.006) * spot(y, 0.038, 0.02)
  const jaw = spot(y + ragged, -0.097 + 6.8 * (x + 0.004) ** 2, 0.008) * spot(x, -0.005, 0.071)
  const rightTip = spot(y, -0.054, 0.017) * spot(x, 0.073, 0.008)
  const bridge = spot(x, 0.011, 0.011) * spot(y, 0.014, 0.027)
  const cheek = spot(x, 0.043, 0.015) * spot(y, -0.006, 0.013)
  const grain = 0.86 + 0.1 * Math.sin(93 * x - 166 * y) + 0.11 * Math.sin(228 * x + 49 * z)
  const glare = clamp(
    (crown + 0.97 * temple + 0.73 * fleck + 1.08 * jaw + 0.47 * rightTip + 0.43 * bridge + 0.23 * cheek) *
      grain
  )
  const rim = 0.22 * spot(Math.abs(x), 0.083, 0.037) * spot(y, 0.016, 0.079)
  const sockets = spot(Math.abs(x + 0.003), 0.037, 0.019) * spot(y - 0.09 * x, 0.029, 0.014)
  const nostrils = spot(Math.abs(x + 0.005), 0.011, 0.0042) * spot(y, -0.026, 0.0048)
  const upperLip = spot(x, -0.005, 0.026) * spot(y, -0.05, 0.007)
  const mark = clamp(glare * 1.38 - 0.1) * clamp((z - 0.018) * 36)
  return shadow(x, y, z, 0.04 + rim)
    .multiplyScalar(1 + (0.22 * upperLip - 0.46 * sockets - 0.5 * nostrils) * clamp(z * 20))
    .lerp(silver, clamp(mark * 1.3))
    .lerp(cream, clamp((mark - 0.38) * 1.56))
    .multiplyScalar(1 + 1.07 * clamp((mark - 0.54) * 2.2))
}

function face(form, sides, cpu) {
  const outline = [
    [-0.116, 0.017, 0.019, 0.022],
    [-0.109, 0.036, 0.039, 0.026],
    [-0.098, 0.052, 0.053, 0.024],
    [-0.081, 0.068, 0.06, 0.021],
    [-0.061, 0.078, 0.066, 0.017],
    [-0.042, 0.087, 0.07, 0.013],
    [-0.018, 0.097, 0.075, 0.009],
    [0.007, 0.103, 0.081, 0.006],
    [0.032, 0.103, 0.085, 0.003],
    [0.055, 0.102, 0.086, -0.002],
    [0.079, 0.098, 0.083, -0.004],
    [0.101, 0.087, 0.076, -0.009],
    [0.119, 0.069, 0.061, -0.011],
    [0.135, 0.032, 0.033, -0.011],
    [0.139, 0.002, 0.003, -0.01],
  ]
  const stations = outline.flatMap((row, i) => {
    if (!i || (cpu && (row[0] < -0.081 || row[0] > 0.101))) return [row]
    return [row.map((v, j) => (v + outline[i - 1][j]) / 2), row]
  })
  const shape = rings(
    form,
    stations.length,
    sides,
    (j, a) => {
      const [y, width, depth, cz] = stations[j]
      const c = Math.cos(a)
      const s = -Math.sin(a)
      const x = c * width - 0.004 * spot(y, -0.079, 0.039)
      const front = Math.max(0, s)
      const pair = Math.abs(x + 0.003)
      const cheeks = 0.023 * spot(pair, 0.06, 0.024) * spot(y - 0.18 * pair, -0.014, 0.025)
      const hollows = 0.012 * spot(pair, 0.058, 0.024) * spot(y, -0.042, 0.019)
      const sockets = 0.022 * spot(pair, 0.036, 0.021) * spot(y - 0.09 * x, 0.029, 0.017)
      const brow = 0.013 * spot(pair, 0.04, 0.035) * spot(y + 0.13 * pair, 0.057, 0.013)
      const bridge = 0.026 * spot(x, -0.005, 0.016) * spot(y, 0.017, 0.037)
      const nose = 0.034 * spot(x, -0.008, 0.018) * spot(y, -0.015, 0.015)
      const wings = 0.013 * spot(Math.abs(x + 0.006), 0.016, 0.009) * spot(y, -0.024, 0.01)
      const lips = 0.009 * spot(x, -0.009, 0.027) * spot(y, -0.049, 0.009)
      const chin = 0.009 * spot(x, -0.008, 0.032) * spot(y, -0.084, 0.013)
      const relief = cheeks - hollows - sockets + brow + bridge + nose + wings + lips + chin
      return [x, y, cz + s * depth + front * relief]
    },
    facePigment
  )
  fitSkull(shape, 0.13)
  const surface = surfaceSampler(shape, -0.079, 0.062)
  const point = (x, y, offset = 0) => [x, y, surface(x, y, 0.07) + offset]
  const eyeSides = cpu ? 16 : 28
  const eyeRadii = [0.005, 0.31, 0.63, 0.84, 1]
  for (const side of [-1, 1]) {
    const x = side * 0.037 - 0.003
    const y = 0.028 + side * 0.004
    rings(
      form,
      eyeRadii.length,
      eyeSides,
      (row, angle) => {
        const radius = eyeRadii[row]
        const dx = 0.015 * radius * Math.cos(angle)
        const dy =
          -0.0055 * radius * Math.sin(angle) * (1 - 0.28 * Math.abs(Math.cos(angle))) - side * 0.08 * dx
        const offset = 0.00065 + 0.002 * (1 - radius * radius)
        return point(x + dx, y + dy, offset)
      },
      (px, py, _z, index) => {
        const radius = eyeRadii[Math.floor(index / eyeSides)]
        const iris = spot(px, x - 0.003, 0.0042)
        const centre = spot(px, x - 0.003, 0.0021) * spot(py, y, 0.004)
        const glint = 0.46 * spot(px, x - 0.004, 0.0017) * spot(py, y + 0.0019, 0.0013)
        return eyeGrey
          .clone()
          .lerp(olive, iris * 0.45)
          .lerp(pupil, clamp(centre + 0.58 * radius ** 3))
          .lerp(eyeGlint, glint)
      }
    )
    form.curl(
      [
        point(x - 0.015, y + side * 0.001, 0.0005),
        point(x, y + 0.0055, 0.0014),
        point(x + 0.015, y - side * 0.001),
      ],
      [0.0006, 0.0018, 0.0007],
      (x, y, z) => shadow(x, y, z, 0.17),
      cpu ? 6 : 10,
      cpu ? 5 : 7
    )
  }
  return point
}

function legs(form, sides) {
  for (const side of [-1, 1]) {
    const x = side < 0 ? 0.136 : -0.083
    const z = side < 0 ? -0.088 : 0.079
    const dye = (x, y, z) => shadow(x, y, z, 0.18 * spot(y, 0.33, 0.19) * clamp((side * z - 0.055) * 10))
    const skin = sweep(
      form,
      [
        [0.027, 0.552, side * 0.046 - 0.018, 0.027, 0.032],
        [0.025, 0.521, side * 0.067 - 0.011, 0.058, 0.056],
        [0.014 + 0.27 * x, 0.464, 0.87 * z, 0.062, 0.052],
        [0.57 * x - 0.014, 0.373, z, 0.047, 0.042],
        [0.8 * x - 0.023, 0.289, z, 0.036, 0.035],
        [0.9 * x - 0.017, 0.223, z, 0.034, 0.032],
        [x - 0.007, 0.147, z, 0.028, 0.027],
        [x, 0.082, z, 0.024, 0.026],
        [x - 0.007, 0.04, z, 0.026, 0.036],
        [x - 0.055, 0.021, z + 0.004, 0.02, 0.04],
        [x - 0.097, 0.015, z + 0.007, 0.014, 0.033],
        [x - 0.124, 0.012, z + 0.008, 0.009, 0.024],
        [x - 0.139, 0.01, z + 0.008, 0.001, 0.006],
      ],
      dye,
      sides
    )
    join(skin, haunches[side > 0 ? 0 : 1], haunchRadius, 0.8)
  }
}

function arms(form, near, sides) {
  const rows = near
    ? [
        [0.104, 0.925, 0.037, 0.019, 0.024],
        [0.135, 0.893, 0.054, 0.043, 0.039],
        [0.162, 0.846, 0.066, 0.042, 0.036],
        [0.171, 0.799, 0.073, 0.032, 0.029],
        [0.169, 0.756, 0.078, 0.026, 0.026],
        [0.157, 0.729, 0.082, 0.028, 0.026],
        [...elbow, 0.028, 0.025],
        [0.123, 0.744, 0.107, 0.028, 0.024],
        [0.094, 0.782, 0.128, 0.024, 0.02],
        [0.071, 0.826, 0.14, 0.019, 0.017],
        [...wrist, 0.015, 0.014],
      ]
    : [
        [-0.105, 0.917, -0.056, 0.018, 0.024],
        [-0.137, 0.875, -0.069, 0.037, 0.036],
        [-0.162, 0.816, -0.071, 0.034, 0.03],
        [-0.174, 0.752, -0.061, 0.03, 0.026],
        [-0.175, 0.698, -0.051, 0.026, 0.023],
        [-0.176, 0.643, -0.038, 0.022, 0.021],
        [-0.171, 0.599, -0.017, 0.016, 0.018],
        [-0.167, 0.567, -0.003, 0.019, 0.013],
        [-0.155, 0.53, 0.008, 0.009, 0.01],
        [-0.149, 0.518, 0.01, 0.001, 0.003],
      ]
  const skin = sweep(
    form,
    rows.map(([x, y, z, r, depth]) => [...from([x, y, z], hip), r, depth]),
    (x, y, z) => shadow(x, y, z, 0.23 * spot(y - 0.4 * x, 0.235, 0.029) * clamp((z + 0.025) * 8)),
    sides
  )
  join(skin, shoulders[near ? 1 : 0], shoulderRadius, 0.86)
}

function guardingHand(form, sides) {
  const skin = (x, y, z) => shadow(x, y, z, 0.29 * clamp(z * 24 + 0.33))
  sweep(
    form,
    [
      [0.001, -0.008, 0, 0.013, 0.013],
      [-0.006, 0.009, 0.002, 0.018, 0.013],
      [-0.014, 0.026, 0.004, 0.024, 0.014],
      [-0.026, 0.039, 0.004, 0.019, 0.012],
      [-0.033, 0.044, 0.002, 0.008, 0.006],
    ],
    skin,
    sides
  )
  for (let i = 0; i < 4; i++) {
    const x = -0.04 + i * 0.011
    const length = [0.024, 0.031, 0.03, 0.021][i]
    const base = 0.045 - i * 0.004
    sweep(
      form,
      [
        [x, base - 0.009, 0.005, 0.0047, 0.005],
        [x - 0.008, base + length * 0.39, 0.009, 0.0043, 0.0044],
        [x - 0.013, base + length * 0.77, 0.005, 0.0033, 0.0038],
        [x - 0.016, base + length, 0.001, 0.001, 0.001],
      ],
      skin,
      sides
    )
  }
  sweep(
    form,
    [
      [0.005, 0.013, 0.005, 0.007, 0.007],
      [0.008, 0.029, 0.01, 0.006, 0.006],
      [0.002, 0.045, 0.013, 0.0045, 0.0045],
      [-0.003, 0.05, 0.012, 0.001, 0.001],
    ],
    skin,
    sides
  )
}

function anchor(parent, name, point) {
  const result = new Object3D()
  result.name = name
  result.position.fromArray(point)
  parent.add(result)
  return result
}

export function halfMoon(w, parent) {
  const root = new Group()
  root.name = 'Силуэт с двумя белыми мазками'
  parent.add(root)

  const sides = w.cpu ? 10 : 22
  const part = (name) => new Model(w, 1475.54, 210.51, name)
  const lower = part('Скрытые в тени ноги')
  legs(lower, sides)
  mount(lower, root, [0, 0, 0])
  const feet = [
    anchor(root, 'Ближняя опора', [-0.138, 0, 0.083]),
    anchor(root, 'Дальняя опора', [0.082, 0, -0.084]),
  ]
  const trunk = part('Тёмная грудь и спина')
  torso(trunk, sides * 2)
  const body = mount(trunk, root, hip)
  const far = part('Рука вдоль бока')
  arms(far, false, sides)
  mount(far, body, [0, 0, 0])
  const near = part('Рука у груди')
  arms(near, true, sides)
  const arm = mount(near, body, [0, 0, 0])
  const palm = part('Кисть у груди')
  guardingHand(palm, w.cpu ? 6 : 10)
  const grip = mount(palm, body, from(wrist, hip))
  const hand = anchor(grip, 'Шорох пальцев', [-0.028, 0.045, 0.012])

  const skull = part('Лицо с неровным светом на лбу и подбородке')
  const surface = face(skull, w.cpu ? 40 : 72, w.cpu)
  const head = mount(skull, body, from(neck, hip))
  const lips = part('Приоткрытый рот')
  lips.oval([0, 0, 0], [0.025, 0.007, 0.004], 0x211b15, [0, 0, 0.09], w.cpu ? 8 : 14)
  lips.curl(
    [
      [-0.024, -0.002, -0.004],
      [-0.007, -0.005, 0.002],
      [0.009, -0.005, 0.002],
      [0.025, -0.001, -0.004],
    ],
    [0.001, 0.0025, 0.0023, 0.001],
    0x4e4636,
    w.cpu ? 6 : 12,
    w.cpu ? 5 : 8
  )
  const mouthMesh = mount(lips, head, surface(-0.007, -0.059, -0.001))
  const mouth = anchor(mouthMesh, 'Выдох', [0, 0, 0.005])

  // The sleeve and wrist follow the same hinge, with a gradual bend
  // across the elbow rings so that there is no gap at the joint.
  const pos = arm.geometry.attributes.position
  pos.setUsage(DynamicDrawUsage)
  const rest = pos.array.slice()
  const shoulderNormals = arm.geometry.attributes.normal.array.slice(0, 5 * sides * 3)
  const pivot = from(elbow, hip)
  const end = from(wrist, elbow)
  let previous
  const move = (time) => {
    const t = time % period
    const breath = Math.sin((TAU * t * 2) / period)
    const turn = pulse(t, 1.61, 3.02, 3.48, 5.72)
    const guard = pulse(t, 2.14, 3.12, 3.49, 5.5)
    const exhale = pulse(t, 3.04, 3.36, 3.45, 3.92)
    body.rotation.set(0.009 * breath - 0.013 * exhale, -0.027 * turn, 0.009 * breath)
    head.rotation.set(0.021 + 0.043 * exhale, -0.068 - 0.19 * turn, -0.145 + 0.05 * turn)
    mouthMesh.scale.y = 0.32 + 0.68 * exhale
    const bend = 0.139 * guard
    grip.rotation.z = bend + 0.052 * guard
    if (bend === previous) return
    previous = bend
    const c = Math.cos(bend)
    const s = Math.sin(bend)
    grip.position.set(
      pivot[0] + end[0] * c - end[1] * s,
      pivot[1] + end[0] * s + end[1] * c,
      pivot[2] + end[2]
    )
    for (let i = 6 * sides; i < pos.count; i++) {
      const a = bend * clamp((Math.floor(i / sides) - 6) / 3)
      const x = rest[i * 3] - pivot[0]
      const y = rest[i * 3 + 1] - pivot[1]
      pos.setXY(
        i,
        pivot[0] + x * Math.cos(a) - y * Math.sin(a),
        pivot[1] + x * Math.sin(a) + y * Math.cos(a)
      )
    }
    pos.needsUpdate = true
    arm.geometry.computeVertexNormals()
    arm.geometry.attributes.normal.array.set(shoulderNormals)
  }
  move(0)
  w.animate.push(move)
  return { root, mouth, hand, feet, cue: [period, 3.36], gesture: [period, 3.12] }
}
