import { fitProfile } from '../cast.js'
import { modelTrunk } from '../figurePlanes.js'
import { DynamicDrawUsage, Group, Object3D } from 'three'
import { TAU, clamp, color } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { join, rings, surfaceSampler, sweep } from '../sculpt.js'

const period = 21.8
const hip = [0.176, 0.518, -0.009]
const skull = [-0.068, 1.035, 0.011]
const elbow = [-0.134, 0.65, 0.131]
const wrist = [-0.24, 0.756, 0.133]
const rearWrist = [0.01, 0.544, -0.154]
const shoulder = [-0.037, 0.851, 0.079]
const shoulderBlend = [0.108, 0.147, 0.126]
const shadow = color(0x27271c)
const olive = color(0x64603b)
const ochre = color(0xb4a34f)
const straw = color(0xe6d17b)
const ivory = color(0xdce1c4)
const spot = (v, c, width) => Math.exp(-(((v - c) / width) ** 2))
const relative = (p, origin) => p.map((value, i) => value - origin[i])

function earth(x, y, z, light = 0) {
  const grain = 0.082 * Math.sin(87 * x - 57 * y + 32 * z) + 0.034 * Math.cos(131 * z + 65 * y)
  return shadow
    .clone()
    .lerp(olive, clamp(0.45 + grain + 0.43 * light))
    .lerp(ochre, clamp(light * 0.86))
    .lerp(straw, clamp(light - 0.64) * 0.8)
}

function back(form, sides) {
  // The pelvis stays back as the shoulders roll over the chest. On the
  // unlit side the blade and the hollow of the waist continue the bend.
  const contour = [
    [0.422, 0.169, 0.173, 0.004, -0.008],
    [0.45, 0.111, 0.254, 0.084, -0.009],
    [0.483, 0.087, 0.299, 0.108, -0.011],
    [0.522, 0.066, 0.304, 0.122, -0.013],
    [0.559, 0.062, 0.291, 0.11, -0.013],
    [0.589, 0.063, 0.267, 0.098, -0.014],
    [0.621, 0.043, 0.246, 0.092, -0.011],
    [0.662, 0.02, 0.236, 0.094, -0.008],
    [0.703, -0.004, 0.215, 0.104, -0.006],
    [0.748, -0.033, 0.195, 0.116, -0.002],
    [0.792, -0.061, 0.173, 0.12, 0.002],
    [0.836, -0.079, 0.147, 0.121, 0.008],
    [0.872, -0.087, 0.125, 0.108, 0.015],
    [0.909, -0.082, 0.093, 0.083, 0.016],
    [0.934, -0.068, 0.065, 0.056, 0.009],
    [0.963, -0.092, 0.039, 0.04, 0.009],
    [0.998, -0.104, 0.003, 0.037, 0.01],
    [1.027, -0.084, -0.041, 0.013, 0.011],
  ]
  const surface = rings(
    form,
    contour.length,
    sides,
    (j, angle) => {
      const [y, left, right, depth, centre] = contour[j]
      const c = Math.cos(angle)
      const s = -Math.sin(angle)
      const blade = spot(y, 0.824, 0.078) * spot(Math.abs(s), 0.65, 0.26) * Math.max(0, c)
      const furrow = 0.009 * spot(s, 0, 0.22) * spot(y, 0.718, 0.18) * Math.max(0, c)
      const chest = 0.021 * spot(y, 0.822, 0.065) * spot(Math.abs(s), 0.47, 0.33) * Math.max(0, -c)
      const x = (left + right + (right - left) * c) / 2 + 0.024 * blade - furrow - chest
      return relative(
        [x, y + 0.013 * s * spot(y, 0.875, 0.074), centre + s * (depth + 0.018 * blade)],
        hip
      )
    },
    (x, y, z) => {
      const blade = spot(y, 0.295, 0.143) * spot(x, -0.038 - 0.44 * (y - 0.3), 0.019)
      const nape = spot(y, 0.424, 0.075) * spot(x, -0.103 - 0.95 * (y - 0.424), 0.031)
      const sacrum = spot(y, 0.043, 0.053) * spot(x, 0.102 - 0.37 * y, 0.022)
      const strokes = 0.63 + 0.19 * Math.cos(127 * (x + y * 0.43)) + 0.07 * Math.sin(39 * y)
      return earth(x, y, z, (0.65 * blade + 0.95 * nape) * strokes + 0.24 * sacrum)
    }
  )
  modelTrunk(surface, sides, { hip: 3, chest: 11, reach: 0.077, strength: 0.63, front: Math.PI })
  join(surface, relative(shoulder, hip), shoulderBlend, 1)
  join(surface, [0, -0.017, 0.015], [0.166, 0.141, 0.17], 1)
}

function face(form, sides) {
  const outline = [
    [0.936, -0.108, -0.104, 0.003, 0.006],
    [0.947, -0.151, -0.066, 0.031, 0.007],
    [0.962, -0.186, -0.02, 0.051, 0.009],
    [0.979, -0.192, 0.027, 0.062, 0.012],
    [0.994, -0.191, 0.048, 0.07, 0.013],
    [1.008, -0.207, 0.06, 0.074, 0.014],
    [1.022, -0.229, 0.063, 0.079, 0.013],
    [1.034, -0.221, 0.057, 0.084, 0.011],
    [1.047, -0.196, 0.051, 0.087, 0.009],
    [1.061, -0.217, 0.043, 0.09, 0.009],
    [1.079, -0.22, 0.027, 0.084, 0.008],
    [1.095, -0.206, 0.01, 0.075, 0.007],
    [1.111, -0.176, -0.01, 0.063, 0.004],
    [1.125, -0.144, -0.031, 0.041, 0.002],
    [1.134, -0.109, -0.066, 0.023, 0.002],
    [1.137, -0.088, -0.086, 0.001, 0.002],
  ]
  const skullForm = rings(
    form,
    outline.length,
    sides,
    (j, a) => {
      const [y, left, right, depth, centre] = outline[j]
      const c = Math.cos(a)
      const s = -Math.sin(a)
      const eyeSocket = 0.012 * spot(y, 1.05, 0.013) * spot(c, -0.71, 0.21)
      const cheek = 0.009 * spot(y, 1.021, 0.022) * spot(c, -0.36, 0.37)
      const feature = Math.max(0, -left - 0.186) * spot(y, 1.039, 0.054)
      const muzzle =
        (left + right + (right - left) * c) / 2 + feature * ((1 - c) / 2 - Math.max(0, -c) ** 7)
      return relative([muzzle, y, centre + s * (depth + cheek - eyeSocket)], skull)
    },
    (x, y, z) => {
      const dome = spot(y, 0.07, 0.063) * (0.79 + 0.21 * spot(x, -0.024, 0.109))
      const brow = spot(x, -0.139, 0.026) * spot(y, 0.048, 0.018)
      const cheek = spot(x, -0.053, 0.046) * spot(y, -0.008, 0.021)
      const lay = 0.85 + 0.19 * Math.sin(119 * x - 21 * y + 55 * z) + 0.07 * Math.cos(134 * z + 83 * y)
      return earth(x, y, z, lay * (1.19 * dome + 0.43 * cheek)).lerp(ivory, brow * 0.93)
    }
  )
  fitProfile(skullForm, 0.112, 0.015, -0.036, -0.01)
  const depth = surfaceSampler(skullForm, -0.08, 0.074)
  const skin = (x, y, z) => earth(x, y, z, 0.22)
  for (const side of [-1, 1]) {
    const surface = (x, y, gap = 0) => [x, y, side * (depth(x, y, 0.048) + gap)]
    form.oval(surface(-0.12, 0.02, 0.001), [0.012, 0.0045, 0.0035], 0x2c2b1e, [0, side * 0.44, -0.19], 12)
    form.oval(surface(-0.125, 0.02, 0.004), [0.0036, 0.0026, 0.0015], 0x89805a, [], 9)
    form.curl(
      [surface(-0.131, 0.022), surface(-0.122, 0.026, 0.003), surface(-0.11, 0.026)],
      [0.001, 0.0029, 0.001],
      0x9f9361,
      9,
      6
    )
    form.oval(surface(0.035, -0.017, 0.001), [0.013, 0.025, 0.0064], skin, [0, side * 0.18, -0.23], 15)
    form.oval(surface(0.032, -0.016, 0.006), [0.006, 0.013, 0.0028], 0x363324, [0, 0, -0.24], 11)
    form.oval(
      surface(-0.145, -0.019, 0.001),
      [0.0064, 0.0034, 0.0025],
      0x29271e,
      [0, side * 0.42, 0.21],
      11
    )
    form.curl(
      [surface(-0.123, -0.047), surface(-0.111, -0.045, 0.0018), surface(-0.086, -0.043)],
      [0.001, 0.0027, 0.0008],
      0x29251b,
      10,
      7
    )
  }
}

const stride = [
  [
    [0.177, 0.573, 0.048, 0.034, 0.038],
    [0.171, 0.528, 0.054, 0.075, 0.052],
    [0.153, 0.489, 0.066, 0.084, 0.067],
    [0.121, 0.443, 0.082, 0.069, 0.058],
    [0.083, 0.391, 0.1, 0.047, 0.044],
    [0.067, 0.349, 0.103, 0.043, 0.039],
    [0.075, 0.309, 0.105, 0.038, 0.036],
    [0.091, 0.255, 0.102, 0.04, 0.036],
    [0.1, 0.197, 0.098, 0.029, 0.028],
    [0.088, 0.132, 0.095, 0.024, 0.026],
    [0.071, 0.062, 0.093, 0.025, 0.027],
  ],
  [
    [0.174, 0.547, -0.052, 0.033, 0.037],
    [0.19, 0.508, -0.071, 0.071, 0.055],
    [0.179, 0.454, -0.083, 0.069, 0.05],
    [0.141, 0.397, -0.098, 0.054, 0.043],
    [0.119, 0.342, -0.104, 0.039, 0.035],
    [0.13, 0.301, -0.108, 0.038, 0.034],
    [0.167, 0.248, -0.107, 0.036, 0.03],
    [0.201, 0.192, -0.105, 0.031, 0.026],
    [0.215, 0.133, -0.106, 0.025, 0.023],
    [0.221, 0.065, -0.108, 0.024, 0.025],
  ],
]

function lowerBody(form, sides) {
  const skin = (x, y, z) => {
    const ridge = spot(x, 0.061 + 0.2 * (y - 0.3), 0.035) * spot(y, 0.375, 0.19)
    return earth(x, y, z, 0.24 * ridge * clamp(z * 8)).multiplyScalar(0.7 + 0.27 * clamp(y * 2.1))
  }
  for (const stations of stride) {
    const [x, , z] = stations.at(-1)
    const thigh = sweep(
      form,
      [
        ...stations,
        [x - 0.01, 0.039, z - 0.001, 0.024, 0.031],
        [x - 0.043, 0.024, z + 0.001, 0.0235, 0.035],
        [x - 0.074, 0.016, z + 0.004, 0.016, 0.032],
        [x - 0.093, 0.011, z + 0.008, 0.01, 0.026],
        [x - 0.111, 0.01, z + 0.014, 0.001, 0.005],
      ],
      skin,
      sides
    )
    join(thigh, [0.176, 0.501, 0.006], [0.166, 0.141, 0.17], 1)
  }
}

function arms(form, sides, near) {
  const stations = near
    ? [
        [-0.024, 0.873, 0.066, 0.022, 0.027],
        [-0.042, 0.865, 0.096, 0.041, 0.035],
        [-0.059, 0.842, 0.115, 0.05, 0.043],
        [-0.077, 0.803, 0.128, 0.046, 0.041],
        [-0.094, 0.762, 0.131, 0.038, 0.036],
        [-0.108, 0.718, 0.134, 0.032, 0.03],
        [-0.118, 0.674, 0.135, 0.027, 0.027],
        [...elbow, 0.028, 0.026],
        [-0.155, 0.655, 0.136, 0.028, 0.025],
        [-0.178, 0.678, 0.14, 0.027, 0.026],
        [-0.204, 0.71, 0.138, 0.022, 0.022],
        [-0.227, 0.742, 0.135, 0.018, 0.017],
        [...wrist, 0.015, 0.014],
        [-0.248, 0.767, 0.133, 0.012, 0.013],
      ]
    : [
        [-0.029, 0.855, -0.055, 0.03, 0.026],
        [-0.057, 0.828, -0.081, 0.042, 0.037],
        [-0.088, 0.791, -0.109, 0.041, 0.034],
        [-0.105, 0.744, -0.131, 0.033, 0.029],
        [-0.108, 0.688, -0.139, 0.027, 0.023],
        [-0.097, 0.634, -0.151, 0.025, 0.022],
        [-0.064, 0.599, -0.156, 0.026, 0.025],
        [-0.022, 0.566, -0.155, 0.02, 0.021],
        [...rearWrist, 0.016, 0.016],
        [0.023, 0.535, -0.154, 0.013, 0.013],
      ]
  sweep(
    form,
    stations.map(([x, y, z, r, d]) => [...relative([x, y, z], hip), r, d]),
    (x, y, z) => {
      const shoulder = spot(y, 0.323, 0.064) * spot(x + 0.46 * (0.323 - y), -0.26, 0.038)
      const wristLight = spot(y, 0.193, 0.05) * spot(x, -0.377, 0.06)
      const rim = clamp((z - 0.091) * 17)
      return earth(x, y, z, near ? (1.76 * shoulder + 0.37 * wristLight) * rim : 0.14)
    },
    sides
  )
}

function fingers(form, sides, near) {
  const skin = (x, y, z) => earth(x, y, z, near ? 0.27 : 0.1)
  sweep(
    form,
    [
      [0.008, -0.012, 0, 0.012, 0.011],
      [0, 0, 0, 0.015, 0.013],
      [-0.013, 0.018, 0.001, 0.021, 0.014],
      [-0.024, 0.036, 0.002, 0.022, 0.013],
      [-0.029, 0.049, 0.001, 0.016, 0.01],
    ],
    skin,
    sides
  )
  for (const [i, length] of [0.032, 0.036, 0.031, 0.024].entries()) {
    const x = -0.043 + i * 0.008
    const y = 0.037 + i * 0.0045
    form.curl(
      [
        [x, y, 0.004],
        [x - 0.004, y + 0.014, 0.006],
        [x - 0.005, y + length - 0.004, 0.004],
        [x - 0.001, y + length, -0.003 - i * 0.001],
      ],
      [0.0052, 0.005, 0.0039, 0.0019],
      skin,
      near ? 11 : 8,
      7
    )
  }
  form.curl(
    [
      [-0.005, 0.01, 0.008],
      [0.006, 0.026, 0.01],
      [0.005, 0.04, 0.008],
      [-0.003, 0.051, 0.002],
    ],
    [0.008, 0.0068, 0.0052, 0.002],
    skin,
    10,
    7
  )
}

function anchor(parent, name, point) {
  const a = new Object3D()
  a.name = name
  a.position.set(...point)
  parent.add(a)
  return a
}

export function amberBend(w, parent) {
  const root = new Group()
  root.name = 'Согнутый сопровождающий с золотистым лбом'
  parent.add(root)
  const part = (name) => new Model(w, 1499.3, 215.2, name)
  const sides = w.cpu ? 14 : 26

  const core = part('Согнутый корпус и затылок')
  back(core, w.cpu ? 24 : 48)
  const body = mount(core, root, hip)
  const legs = part('Опоры под согнутым корпусом')
  lowerBody(legs, sides)
  mount(legs, root, [0, 0, 0])

  const gold = part('Золотистый профиль')
  face(gold, w.cpu ? 26 : 52)
  const head = mount(gold, body, relative(skull, hip))
  const jawForm = part('Нижняя губа')
  jawForm.oval([-0.014, -0.002, 0], [0.028, 0.011, 0.031], 0x605439, [0, 0, 0.05], 16)
  const jaw = mount(jawForm, head, [-0.086, -0.053, -0.001])
  const mouth = anchor(jaw, 'Выдох сопровождающего', [-0.035, 0.005, 0])

  const reach = part('Плечо и согнутая ближняя рука')
  arms(reach, sides, true)
  const arm = mount(reach, body, [0, 0, 0])
  const other = part('Дальняя рука у бедра')
  arms(other, sides, false)
  mount(other, body, [0, 0, 0])
  const palm = part('Собирающиеся пальцы')
  fingers(palm, sides, true)
  const palmJoint = mount(palm, body, relative(wrist, hip))
  const hand = anchor(palmJoint, 'Середина ближней кисти', [-0.022, 0.033, 0.006])
  const otherPalm = part('Дальняя кисть')
  fingers(otherPalm, sides, false)
  const otherJoint = mount(otherPalm, body, relative(rearWrist, hip))
  otherJoint.rotation.set(0.12, 0.44, -2.3)
  const farHand = anchor(otherJoint, 'Середина дальней кисти', [-0.022, 0.032, 0])
  const nearElbow = anchor(body, 'Ближний локоть', relative(elbow, hip))
  const feet = [
    anchor(root, 'Ближняя опора', [0.028, 0, 0.096]),
    anchor(root, 'Дальняя опора', [0.178, 0, -0.105]),
  ]

  const positions = arm.geometry.attributes.position
  positions.setUsage(DynamicDrawUsage)
  const rest = positions.array.slice()
  const pivot = relative(elbow, hip)
  const lever = relative(wrist, elbow)
  let previous
  function animate(time) {
    const t = time % period
    const breath = Math.sin((3 * TAU * t) / period) ** 3
    const notice = pulse(t, 18.9, 19.28, 19.67, 20.4)
    const draw = pulse(t, 19.2, 19.65, 19.83, 20.4)
    const exhale = pulse(t, 19.59, 19.81, 20.02, 20.33)
    const fold = 0.19 * draw
    body.rotation.set(0.013 * breath - 0.027 * notice, -0.071 * notice, -0.04 * notice + 0.011 * breath)
    head.rotation.set(-0.045 * notice, 0.12 * notice, -0.1 * notice + 0.061 * draw)
    jaw.rotation.z = 0.17 * exhale
    palmJoint.rotation.set(0.14 * draw, 0.13 * draw, fold - 0.11 * draw)
    if (fold === previous) return
    previous = fold
    palmJoint.position.set(
      pivot[0] + Math.cos(fold) * lever[0] - Math.sin(fold) * lever[1],
      pivot[1] + Math.sin(fold) * lever[0] + Math.cos(fold) * lever[1],
      pivot[2] + lever[2]
    )
    // Keep the elbow continuous while the tendons and wrist turn together.
    for (let i = 7 * sides; i < positions.count; i++) {
      const angle = fold * clamp((Math.floor(i / sides) - 7) / 4)
      const x = rest[i * 3] - pivot[0]
      const y = rest[i * 3 + 1] - pivot[1]
      positions.setXY(
        i,
        pivot[0] + Math.cos(angle) * x - Math.sin(angle) * y,
        pivot[1] + Math.sin(angle) * x + Math.cos(angle) * y
      )
    }
    positions.needsUpdate = true
    arm.geometry.computeVertexNormals()
    join(arm.geometry, relative(shoulder, hip), shoulderBlend, 1)
  }
  animate(0)
  w.animate.push(animate)
  return {
    root,
    body,
    head,
    mouth,
    hand,
    farHand,
    nearElbow,
    feet,
    cue: [period, 19.81],
    gesture: [period, 19.65],
  }
}
