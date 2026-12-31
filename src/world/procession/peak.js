import { fitProfile } from '../cast.js'
import { modelTrunk } from '../figurePlanes.js'
import { DynamicDrawUsage, Group, Object3D } from 'three'
import { TAU, clamp, color } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { join, rings, surfaceSampler, sweep } from '../sculpt.js'

const period = 21.8
const pelvis = [0.045, 0.632, -0.005]
const skull = [0.027, 1.129, 0.009]
const deltoid = [-0.038, 0.963, 0.089]
const elbow = [-0.203, 0.767, 0.132]
const wrist = [-0.126, 0.61, 0.153]
const farWrist = [0.192, 0.756, -0.05]
const coal = color(0x1b1b18)
const olive = color(0x4a4a3e)
const pewter = color(0x9a9f8f)
const silver = color(0xe4e6d5)
const seedGold = color(0x9b743b)
const paleGold = color(0xf4df78)
const patch = (v, c, w) => Math.exp(-(((v - c) / w) ** 2))
const local = ([x, y, z], [a, b, c]) => [x - a, y - b, z - c]
const stations = (rows, pivot) => rows.map(([x, y, z, r, d]) => [...local([x, y, z], pivot), r, d])

function glaze(x, y, z, light = 0) {
  const brush =
    0.24 + 0.115 * Math.sin(67 * x - 34 * y + 198 * z) + 0.05 * Math.cos(173 * x + 63 * y + 28 * z)
  return coal
    .clone()
    .lerp(olive, brush)
    .lerp(pewter, clamp(light * 0.96))
    .lerp(silver, clamp(light - 0.28) * (0.79 + brush * 0.62))
    .multiplyScalar(1 + 0.33 * clamp(light - 0.55))
}

const dark = (x, y, z) => glaze(x, y, z)

function torso(form, sides) {
  const profile = [
    [0.527, 0.035, 0.039, 0.001, -0.006],
    [0.552, -0.052, 0.116, 0.085, -0.007],
    [0.586, -0.065, 0.156, 0.121, -0.006],
    [0.631, -0.06, 0.169, 0.126, -0.006],
    [0.677, -0.052, 0.16, 0.113, -0.004],
    [0.722, -0.046, 0.155, 0.106, -0.003],
    [0.773, -0.061, 0.161, 0.1, -0.002],
    [0.82, -0.073, 0.173, 0.108, 0.001],
    [0.866, -0.076, 0.178, 0.122, 0.003],
    [0.913, -0.071, 0.174, 0.133, 0.008],
    [0.946, -0.064, 0.156, 0.125, 0.009],
    [0.977, -0.063, 0.133, 0.112, 0.012],
    [1.001, -0.061, 0.098, 0.081, 0.009],
    [1.024, -0.069, 0.074, 0.061, 0.008],
    [1.064, -0.066, 0.072, 0.056, 0.006],
    [1.1, -0.06, 0.057, 0.045, 0.005],
    [1.122, -0.002, 0.002, 0.001, 0.005],
  ]
  const trunk = rings(
    form,
    profile.length,
    sides,
    (row, angle) => {
      const [y, front, back, depth, z] = profile[row]
      const c = Math.cos(angle)
      const s = -Math.sin(angle)
      const rear = Math.max(0, c)
      const shoulder = patch(y, 0.925, 0.069) * patch(Math.abs(s), 0.57, 0.32) * rear
      const spine = patch(s, 0, 0.24) * patch(y, 0.869, 0.18) * rear
      const flank = patch(y, 0.738, 0.098) * Math.abs(s)
      return local(
        [
          (front + back + (back - front) * c) / 2 + 0.018 * shoulder - 0.011 * spine,
          y + 0.011 * s * patch(y, 0.966, 0.056),
          z + s * (depth + 0.019 * shoulder - 0.009 * flank),
        ],
        pelvis
      )
    },
    (x, y, z) => {
      const scapula = patch(x, 0.091 + 0.27 * (0.267 - y), 0.032) * patch(y, 0.267, 0.079)
      const chest = patch(x + y * 0.27, -0.061, 0.029) * patch(y, 0.289, 0.066)
      const grain = 0.65 + 0.3 * Math.sin(145 * x + 29 * y + 73 * z)
      return glaze(x, y, z, grain * (0.14 * scapula + 0.19 * chest))
    }
  )
  modelTrunk(trunk, sides, { hip: 2.5, chest: 9, reach: 0.105, strength: 0.63, front: Math.PI })
  join(trunk, local(deltoid, pelvis), [0.085, 0.104, 0.105])
}

function profileHead(form, sides) {
  const outline = [
    [1.046, -0.037, 0.078, 0.031, 0.011],
    [1.066, -0.086, 0.113, 0.052, 0.013],
    [1.084, -0.155, 0.134, 0.068, 0.014],
    [1.099, -0.192, 0.147, 0.073, 0.016],
    [1.116, -0.196, 0.155, 0.076, 0.017],
    [1.131, -0.19, 0.157, 0.081, 0.017],
    [1.147, -0.16, 0.159, 0.084, 0.017],
    [1.16, -0.132, 0.157, 0.084, 0.017],
    [1.173, -0.143, 0.156, 0.086, 0.015],
    [1.189, -0.145, 0.157, 0.086, 0.016],
    [1.209, -0.139, 0.159, 0.084, 0.017],
    [1.228, -0.124, 0.16, 0.081, 0.016],
    [1.249, -0.106, 0.164, 0.076, 0.014],
    [1.271, -0.073, 0.167, 0.063, 0.01],
    [1.292, -0.024, 0.172, 0.049, 0.007],
    [1.317, 0.032, 0.18, 0.034, 0.003],
    [1.34, 0.076, 0.185, 0.024, 0.001],
    [1.368, 0.116, 0.19, 0.016, -0.003],
    [1.397, 0.146, 0.196, 0.009, -0.008],
    [1.423, 0.173, 0.207, 0.006, -0.011],
    [1.449, 0.206, 0.208, 0.001, -0.013],
  ]
  const head = rings(
    form,
    outline.length,
    sides,
    (row, angle) => {
      const [y, a, b, d, hz] = outline[row]
      const c = Math.cos(angle)
      const s = -Math.sin(angle)
      const eye = 0.011 * patch(y, 1.159, 0.013) * patch(c, -0.59, 0.23)
      const cheek = 0.013 * patch(y, 1.116, 0.029) * patch(c, -0.36, 0.34)
      const fold = 0.008 * patch(y, 1.279, 0.054) * Math.cos(3 * angle + 1.3)
      const snout = 0.036 * patch(y, 1.112, 0.027) * (Math.max(0, -c) - Math.max(0, -c) ** 6)
      return local([(a + b + (b - a) * c) / 2 + snout, y, hz + s * (d + cheek - eye + fold)], skull)
    },
    (x, y, z) => {
      const glare = patch(x + 0.275 * (y - 0.099), -0.127, 0.033) * patch(y, 0.093, 0.047)
      const grain = 0.82 + 0.12 * Math.sin(195 * x + 28 * y + 43 * z) + 0.08 * Math.cos(118 * x - 163 * y)
      const roll = patch(y, 0.125 + 0.49 * x, 0.014) * patch(x, 0.053, 0.08)
      const cheek = patch(y, -0.027, 0.031) * patch(x, -0.092, 0.057)
      return glaze(x, y, z, glare * grain * clamp((z - 0.003) * 22) * 2.35 + 0.14 * roll + 0.083 * cheek)
    }
  )
  fitProfile(head, 0.121, 0.03, -0.031)
  const near = surfaceSampler(head, -0.065, 0.055)
  // Build the recess, upper lid and iris into the shadow under the pale brow.
  for (const s of [-1, 1]) {
    const point = (x, y, inset = 0) => [x, y, s * (near(x, y, 0.051) - 0.008 + inset) + 0.008]
    const eye = point(-0.118, 0.029, 0.0025)
    form.oval(eye, [0.019, 0.008, 0.0046], 0x110f0b, [0, -s * 0.48, 0.18], 13)
    form.oval(point(-0.122, 0.028, 0.006), [0.007, 0.004, 0.0027], 0x625e45, [0, -s * 0.42, 0.18], 11)
    form.oval(point(-0.125, 0.028, 0.008), [0.003, 0.004, 0.0016], 0x1b1b15, [], 9)
    form.curl(
      [
        point(-0.135, 0.029),
        point(-0.122, 0.035, 0.004),
        point(-0.104, 0.039, 0.003),
        point(-0.092, 0.035),
      ],
      [0.001, 0.0034, 0.0031, 0.001],
      s > 0 ? 0x77796a : 0x484b40,
      12,
      7
    )
    form.oval(point(-0.188, -0.016, 0.002), [0.012, 0.005, 0.0034], 0x151312, [0, -s * 0.58, 0.28], 12)
    form.curl(
      [
        point(-0.18, -0.037, 0.004),
        point(-0.151, -0.039, 0.006),
        point(-0.122, -0.035, 0.005),
        point(-0.094, -0.027),
      ],
      [0.0018, 0.0048, 0.0035, 0.001],
      0x100e0c,
      15,
      8
    )
  }
}

function legs(form, sides) {
  const contour = [
    [0.043, 0.666, 0.042, 0.026, 0.035],
    [0.039, 0.625, 0.062, 0.061, 0.061],
    [0.032, 0.582, 0.074, 0.076, 0.068],
    [0.007, 0.523, 0.082, 0.063, 0.06],
    [-0.018, 0.465, 0.091, 0.05, 0.048],
    [-0.053, 0.407, 0.098, 0.042, 0.041],
    [-0.058, 0.357, 0.098, 0.039, 0.041],
    [-0.054, 0.306, 0.101, 0.04, 0.037],
    [-0.039, 0.254, 0.098, 0.035, 0.034],
    [-0.024, 0.185, 0.099, 0.028, 0.028],
    [-0.021, 0.108, 0.099, 0.023, 0.024],
    [-0.023, 0.064, 0.1, 0.024, 0.026],
    [-0.044, 0.036, 0.101, 0.03, 0.033],
    [-0.083, 0.021, 0.103, 0.022, 0.038],
    [-0.13, 0.02, 0.105, 0.018, 0.038],
    [-0.165, 0.013, 0.111, 0.012, 0.028],
    [-0.184, 0.012, 0.115, 0.002, 0.005],
  ]
  for (const side of [-1, 1]) {
    const shift = side > 0 ? 0 : 1
    const leg = sweep(
      form,
      contour.map(([x, y, z, r, d]) => [
        x + shift * (0.04 + 0.12 * clamp((0.6 - y) * 2.1)),
        y,
        side * z - shift * 0.015,
        r,
        d,
      ]),
      (x, y, z) => {
        const tendon = patch(x - 0.12 * y, -0.061, 0.022) * patch(y, 0.163, 0.1)
        const knee = patch(y, 0.384, 0.044) * patch(x, -0.063, 0.028)
        return glaze(x, y, z, side > 0 ? 0.16 * tendon + 0.13 * knee : 0.027).multiplyScalar(
          0.63 + 0.35 * clamp(y * 2)
        )
      },
      sides
    )
    // Flatten the underside without changing the visible arch of the foot.
    const position = leg.attributes.position
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i)
      if (y < 0.036) position.setY(i, Math.max(0, y - 0.004 * (1 - clamp((y - 0.008) / 0.028))))
    }
    leg.computeVertexNormals()
  }
}

function arms(form, far, sides) {
  const rows = far
    ? [
        [0.057, 0.963, -0.061, 0.023, 0.025],
        [0.08, 0.938, -0.087, 0.044, 0.038],
        [0.096, 0.886, -0.101, 0.042, 0.038],
        [0.107, 0.832, -0.126, 0.035, 0.032],
        [0.122, 0.786, -0.134, 0.03, 0.027],
        [0.144, 0.744, -0.132, 0.027, 0.024],
        [0.166, 0.72, -0.113, 0.026, 0.024],
        [0.178, 0.723, -0.089, 0.022, 0.022],
        [0.189, 0.74, -0.067, 0.018, 0.018],
        [...farWrist, 0.016, 0.014],
      ]
    : [
        [-0.021, 0.984, 0.065, 0.016, 0.019],
        [...deltoid, 0.046, 0.042],
        [-0.071, 0.931, 0.11, 0.051, 0.041],
        [-0.105, 0.895, 0.123, 0.045, 0.036],
        [-0.138, 0.851, 0.129, 0.037, 0.031],
        [-0.169, 0.812, 0.131, 0.031, 0.027],
        [-0.192, 0.786, 0.132, 0.026, 0.023],
        [...elbow, 0.026, 0.024],
        [-0.196, 0.735, 0.139, 0.027, 0.025],
        [-0.175, 0.707, 0.148, 0.025, 0.024],
        [-0.152, 0.677, 0.152, 0.021, 0.022],
        [-0.131, 0.641, 0.154, 0.019, 0.019],
        [...wrist, 0.016, 0.016],
      ]
  const arm = sweep(
    form,
    stations(rows, pelvis),
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      const edge = patch(z - (0.136 + 0.042 * clamp((row - 3) / 7)), 0, 0.023)
      const swath = patch(row, 3.8, 2.43) * patch(x + 0.79 * (0.264 - y), -0.141, 0.027)
      const fleck = patch(row, 9.65, 2.01) * patch(x - 0.72 * (0.064 - y), -0.218, 0.03)
      const brush = 0.87 + 0.13 * Math.cos(126 * y - 80 * x + 50 * z)
      return glaze(x, y, z, far ? 0.053 : edge * brush * (2.4 * swath + 0.85 * fleck))
    },
    sides
  )
  if (!far) join(arm, local(deltoid, pelvis), [0.085, 0.104, 0.105])
}

function hand(form, s, sides, far = false) {
  sweep(
    form,
    [
      [0, 0.017, 0, 0.012, 0.012],
      [0, 0, 0, 0.017, 0.015],
      [-0.006, -0.021, s * 0.001, 0.022, 0.016],
      [-0.013, -0.043, s * 0.002, 0.021, 0.014],
      [-0.016, -0.054, 0, 0.018, 0.011],
    ],
    (x, y, z) =>
      glaze(
        x,
        y,
        z,
        far
          ? 0.08
          : patch(x + 0.29 * (y + 0.022), -0.014, 0.017) * patch(y, -0.035, 0.033) * clamp(z * 135) * 1.47
      ),
    sides
  )
  for (let i = 0; i < 4; i++) {
    const x = -0.03 + i * 0.0107
    const length = [0.021, 0.03, 0.027, 0.019][i]
    form.curl(
      [
        [x, -0.041, s * 0.005],
        [x - 0.004, -0.052, s * 0.006],
        [x - 0.009, -0.049 - length * 0.73, -s * 0.001],
        [x - 0.005, -0.044 - length, -s * 0.009],
      ],
      [0.0058, 0.0064, 0.0048, 0.0012],
      (x, y, z) => glaze(x, y, z, far ? 0.04 : 0.5 * patch(x, -0.024, 0.012) * clamp(z * 135)),
      10,
      7
    )
  }
  form.curl(
    [
      [0.013, -0.012, 0],
      [0.02, -0.026, s * 0.01],
      [0.01, -0.049, s * 0.009],
      [0.002, -0.052, s * 0.005],
    ],
    [0.0083, 0.009, 0.0065, 0.0017],
    dark,
    11,
    8
  )
}

function anchor(parent, name, point) {
  const item = new Object3D()
  item.name = name
  item.position.set(...point)
  parent.add(item)
  return item
}

export function peak(w, parent) {
  const root = new Group()
  root.name = 'Тёмный профиль с остриём'
  parent.add(root)
  const part = (name) => new Model(w, 1481.4, 210.1, name)
  const sides = w.cpu ? 14 : 28
  const bodyForm = part('Спина, грудь и шея')
  torso(bodyForm, w.cpu ? 22 : 42)
  const body = mount(bodyForm, root, pelvis)
  const legsForm = part('Ноги в тени')
  legs(legsForm, sides)
  mount(legsForm, root, [0, 0, 0])
  const feet = [
    anchor(root, 'Ближняя опора', [-0.103, 0, 0.104]),
    anchor(root, 'Дальняя опора', [0.057, 0, -0.119]),
  ]

  const headForm = part('Профиль с рваным серебряным мазком')
  profileHead(headForm, w.cpu ? 30 : 56)
  const head = mount(headForm, body, local(skull, pelvis))
  const jawForm = part('Подвижная нижняя челюсть')
  sweep(
    jawForm,
    [
      [0.024, -0.018, 0, 0.022, 0.058],
      [-0.021, -0.022, 0.001, 0.026, 0.059],
      [-0.072, -0.028, 0.002, 0.016, 0.052],
      [-0.113, -0.031, 0.002, 0.008, 0.033],
      [-0.14, -0.024, 0.001, 0.004, 0.016],
      [-0.151, -0.022, 0, 0.001, 0.001],
    ],
    dark,
    sides
  )
  const jaw = mount(jawForm, head, [-0.054, -0.032, 0.007])
  const mouth = anchor(jaw, 'Тихий выдох', [-0.137, -0.02, 0])

  const nearArmForm = part('Рука с серебряным бликом')
  arms(nearArmForm, false, sides)
  const nearArm = mount(nearArmForm, body, [0, 0, 0])
  const farArmForm = part('Дальняя рука')
  arms(farArmForm, true, sides)
  mount(farArmForm, body, [0, 0, 0])
  const wristForm = part('Кисть и сухожилия')
  hand(wristForm, 1, sides)
  const nearHand = mount(wristForm, body, local(wrist, pelvis))
  const farHandForm = part('Кисть в тени')
  hand(farHandForm, -1, sides, true)
  const farHand = mount(farHandForm, body, local(farWrist, pelvis))

  // The warm dot is a convex reflection on a dark surface behind the arm.
  const metal = part('Золотистый отблеск справа')
  metal.oval(
    [0, 0, 0],
    [0.03, 0.032, 0.013],
    (x, y, z) => dark(x, y, z).lerp(seedGold, patch(x, 0, 0.027) * clamp((z + 0.004) * 72)),
    [0, 0.12, -0.2],
    20
  )
  metal.oval(
    [0.004, -0.004, 0.011],
    [0.021, 0.022, 0.0075],
    (x, y, z) =>
      seedGold
        .clone()
        .lerp(paleGold, clamp(0.3 + 46 * z - 6 * Math.abs(x) + 0.16 * Math.sin(118 * y + 53 * x))),
    [0, 0.14, -0.33],
    19
  )
  const fitting = mount(metal, farHand, [0.004, -0.015, 0.022])
  const glint = anchor(fitting, 'Шорох металла', [0.004, -0.004, 0.019])

  const positions = nearArm.geometry.attributes.position
  positions.setUsage(DynamicDrawUsage)
  const normals = nearArm.geometry.attributes.normal
  const rest = positions.array.slice()
  const baseNormals = normals.array.slice()
  const pivot = local(elbow, pelvis)
  const end = local(wrist, elbow)
  let lastAngle
  const move = (time) => {
    const t = ((time % period) + period) % period
    const glance = pulse(t, 3.93, 4.95, 5.38, 7.09)
    const answer = pulse(t, 4.84, 5.18, 5.46, 6.33)
    const exhale = pulse(t, 5.31, 5.58, 5.74, 6.29)
    const settle = pulse(t, 10.7, 11.68, 12.24, 14.44)
    const breaths = Math.sin((2 * TAU * t) / period) ** 3
    body.rotation.set(-0.014 * answer + 0.008 * breaths, -0.04 * glance, 0.026 * settle - 0.018 * answer)
    head.rotation.set(-0.056 * glance + 0.024 * settle, -0.074 * glance, 0.06 * glance - 0.097 * exhale)
    jaw.rotation.z = 0.19 * exhale
    farHand.rotation.set(0.085 * answer, -0.09 * answer, 0.063 * answer)
    fitting.rotation.y = 0.08 * answer - 0.048 * breaths
    const lift = 0.19 * answer - 0.038 * settle
    nearHand.rotation.z = lift + 0.1 * answer
    if (lift === lastAngle) return
    lastAngle = lift
    nearHand.position.set(
      pivot[0] + Math.cos(lift) * end[0] - Math.sin(lift) * end[1],
      pivot[1] + Math.sin(lift) * end[0] + Math.cos(lift) * end[1],
      pivot[2] + end[2]
    )
    for (let i = 7 * sides; i < positions.count; i++) {
      const angle = lift * clamp((Math.floor(i / sides) - 7) / 3)
      const c = Math.cos(angle)
      const s = Math.sin(angle)
      const x = rest[3 * i] - pivot[0]
      const y = rest[3 * i + 1] - pivot[1]
      const nx = baseNormals[3 * i]
      const ny = baseNormals[3 * i + 1]
      positions.setXY(i, pivot[0] + c * x - s * y, pivot[1] + s * x + c * y)
      normals.setXY(i, c * nx - s * ny, s * nx + c * ny)
    }
    positions.needsUpdate = true
    normals.needsUpdate = true
  }
  move(0)
  w.animate.push(move)
  return { root, mouth, glint, feet, cue: [period, 5.66], gesture: [period, 5.18] }
}
