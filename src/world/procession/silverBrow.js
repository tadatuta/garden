import { fitProfile } from '../cast.js'
import { DynamicDrawUsage, Group, Object3D } from 'three'
import { TAU, clamp, color } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { rings, surfaceSampler, sweep } from '../sculpt.js'

const cycle = 21.8
const waist = [0.075, 0.625, 0.017]
const skull = [0.078, 1.124, 0.013]
const elbow = [-0.041, 0.654, 0.146]
const wrist = [-0.152, 0.764, 0.164]
const hiddenWrist = [0.019, 0.78, -0.083]
const soot = color(0x211b19)
const umber = color(0x4d443a)
const tarnish = color(0x878f80)
const white = color(0xe6e4cd)
const spot = (v, c, width) => Math.exp(-(((v - c) / width) ** 2))
const relative = ([x, y, z], [a, b, c]) => [x - a, y - b, z - c]

function glaze(x, y, z, gleam = 0) {
  const grain = 0.28 + 0.12 * Math.sin(52 * x + 23 * y - 76 * z) + 0.085 * Math.sin(109 * y + 19 * x)
  const worn = 0.73 + 0.16 * Math.sin(59 * x + 21 * y + 37 * z)
  return soot
    .clone()
    .lerp(umber, grain)
    .lerp(tarnish, clamp(gleam) * 0.83)
    .lerp(white, clamp(gleam - 0.37) * worn)
    .multiplyScalar(1 + 0.86 * clamp(gleam - 0.53))
}

function contour(form, rows, dye, sides, pivot) {
  return rings(
    form,
    rows.length,
    sides,
    (j, a) => {
      const [y, left, right, d, depth] = rows[j]
      const c = Math.cos(a)
      const s = -Math.sin(a)
      const back = Math.max(0, c)
      const groove = 0.042 * back * spot(s, 0, 0.26)
      return relative([(left + right + (right - left) * c) / 2, y, depth + s * d * (1 - groove)], pivot)
    },
    dye
  )
}

function torso(form, sides) {
  // The pushed-up shoulder cuts across the lit chest. The opposite side
  // continues into the back with a narrow groove between the shoulder blades.
  contour(
    form,
    [
      [0.56, 0.056, 0.058, 0.001, 0.015],
      [0.577, 0.021, 0.125, 0.052, 0.018],
      [0.607, -0.008, 0.166, 0.092, 0.019],
      [0.643, -0.024, 0.186, 0.108, 0.019],
      [0.686, -0.013, 0.172, 0.106, 0.017],
      [0.733, 0.001, 0.175, 0.094, 0.016],
      [0.78, 0.015, 0.184, 0.098, 0.014],
      [0.831, 0.017, 0.195, 0.11, 0.014],
      [0.875, 0.008, 0.212, 0.12, 0.016],
      [0.914, 0.007, 0.212, 0.123, 0.02],
      [0.956, 0.017, 0.201, 0.115, 0.025],
      [0.993, 0.033, 0.178, 0.092, 0.02],
      [1.023, 0.043, 0.146, 0.066, 0.017],
      [1.054, 0.039, 0.125, 0.046, 0.009],
      [1.089, 0.033, 0.119, 0.042, 0.01],
      [1.115, 0.065, 0.088, 0.006, 0.014],
    ],
    (x, y, z) => {
      const collar = spot(y, 0.289, 0.079) * spot(x, -0.048, 0.031)
      const fleck = spot(y, 0.236, 0.024) * spot(x, -0.03, 0.03)
      const scapula = 0.12 * spot(y, 0.303, 0.12) * spot(x, 0.113, 0.035)
      return glaze(x, y, z, (0.72 * collar + 0.27 * fleck) * clamp(z * 14) + scapula)
    },
    sides,
    waist
  )
}

function headForm(form, sides) {
  const face = contour(
    form,
    [
      [1.035, 0.017, 0.061, 0.012, 0.01],
      [1.048, -0.024, 0.108, 0.048, 0.009],
      [1.062, -0.107, 0.136, 0.047, 0.009],
      [1.072, -0.118, 0.157, 0.055, 0.01],
      [1.082, -0.099, 0.173, 0.068, 0.014],
      [1.098, -0.074, 0.183, 0.078, 0.021],
      [1.121, -0.056, 0.18, 0.082, 0.024],
      [1.146, -0.042, 0.167, 0.085, 0.022],
      [1.174, -0.037, 0.15, 0.083, 0.02],
      [1.184, -0.031, 0.145, 0.08, 0.019],
      [1.193, -0.026, 0.141, 0.078, 0.017],
      [1.203, -0.024, 0.135, 0.074, 0.015],
      [1.231, -0.023, 0.127, 0.058, 0.009],
      [1.252, -0.007, 0.118, 0.049, 0.007],
      [1.273, 0.02, 0.105, 0.034, 0.002],
      [1.283, 0.047, 0.069, 0.007, 0.002],
      [1.285, 0.059, 0.061, 0.001, 0.002],
    ],
    (x, y, z) => {
      const brow = spot(y, 0.097, 0.03) * spot(x, -0.042, 0.051)
      const bridge = spot(y, 0.031, 0.026) * spot(x, -0.08, 0.033)
      const boundary = 1 - 0.86 * spot(y + x * 0.15, 0.052, 0.009)
      return glaze(x, y, z, boundary * clamp((z + 0.012) * 36) * (1.26 * brow + 1.46 * bridge))
    },
    sides,
    skull
  )
  // The small backward point is visible above the bright brow.
  sweep(
    form,
    [
      [0.07, 1.21, 0.012, 0.026, 0.028],
      [0.107, 1.255, 0.013, 0.031, 0.024],
      [0.13, 1.296, 0.016, 0.023, 0.017],
      [0.147, 1.341, 0.014, 0.014, 0.011],
      [0.156, 1.377, 0.009, 0.007, 0.006],
      [0.169, 1.395, 0.006, 0.001, 0.001],
    ].map(([x, y, z, ...width]) => [...relative([x, y, z], skull), ...width]),
    glazeSkin,
    sides
  )
  fitProfile(face, 0.123, 0.091, -0.023, 0.005)
  const depthAt = surfaceSampler(face, 0.07, 0.118)
  for (const s of [-1, 1]) {
    const p = (x, y, z) => [x, y, s * z + 0.007]
    const eye = (x, y, margin) => p(x, y, depthAt(x, y, 0.055) - 0.007 + margin)
    form.oval(eye(-0.034, 0.093, 0), [0.014, 0.008, 0.0045], 0x24221d, [0, -s * 0.42, 0.2], 14)
    form.oval(eye(-0.037, 0.093, 0.0035), [0.009, 0.005, 0.0024], 0x6c6657, [0, -s * 0.43, 0.2], 13)
    form.oval(eye(-0.04, 0.093, 0.0055), [0.0036, 0.0048, 0.0018], 0x191513, [], 10)
    form.oval(eye(-0.042, 0.096, 0.0065), [0.0014, 0.0018, 0.0011], 0xbab49e, [], 8)
    form.curl(
      [eye(-0.048, 0.093, 0), eye(-0.037, 0.101, 0.003), eye(-0.021, 0.103, 0)],
      [0.001, 0.0035, 0.001],
      s > 0 ? 0xb4ae9c : 0x4c4339,
      11,
      7
    )
    form.oval(p(-0.17, -0.048, 0.022), [0.012, 0.006, 0.003], 0x15120f, [0, s * 0.51, 0.42], 12)
    form.curl(
      [p(-0.153, -0.066, 0.015), p(-0.108, -0.06, 0.046), p(-0.058, -0.049, 0.058)],
      [0.001, 0.004, 0.001],
      0x100d0b,
      13,
      7
    )
  }
}

const glazeSkin = (x, y, z) => glaze(x, y, z)

function leg(form, near, sides) {
  const p = (x, y, z, width, depth) => [
    x + (near ? 0 : 0.045 + 0.115 * clamp((0.64 - y) / 0.43)),
    y - 0.002 * clamp((0.08 - y) / 0.047),
    near ? z : -z - 0.025,
    width,
    depth,
  ]
  sweep(
    form,
    [
      p(0.076, 0.7, 0.034, 0.003, 0.004),
      p(0.072, 0.677, 0.052, 0.043, 0.043),
      p(0.068, 0.651, 0.066, 0.063, 0.063),
      p(0.056, 0.612, 0.073, 0.074, 0.071),
      p(0.034, 0.568, 0.078, 0.065, 0.065),
      p(0.015, 0.533, 0.087, 0.049, 0.05),
      p(0.002, 0.498, 0.093, 0.047, 0.045),
      p(-0.007, 0.468, 0.098, 0.044, 0.044),
      p(-0.027, 0.429, 0.102, 0.041, 0.042),
      p(-0.04, 0.381, 0.105, 0.04, 0.04),
      p(-0.054, 0.317, 0.103, 0.037, 0.036),
      p(-0.07, 0.258, 0.1, 0.032, 0.03),
      p(-0.074, 0.199, 0.098, 0.029, 0.028),
      p(-0.068, 0.135, 0.097, 0.027, 0.027),
      p(-0.064, 0.081, 0.095, 0.032, 0.029),
      p(-0.085, 0.041, 0.091, 0.035, 0.039),
      p(-0.133, 0.025, 0.092, 0.023, 0.042),
      p(-0.169, 0.019, 0.092, 0.017, 0.035),
      p(-0.193, 0.014, 0.093, 0.009, 0.025),
      p(-0.209, 0.013, 0.094, 0.002, 0.005),
    ],
    (x, y, z) => {
      const ridge = spot(x, -0.128 + 0.26 * y, 0.036) * spot(y, 0.384, 0.118)
      const edge = spot(y, 0.492, 0.017) * spot(x, 0.005, 0.038)
      return glaze(x, y, z, near ? (ridge * 1.1 + 0.49 * edge) * clamp((z - 0.037) * 13) : 0.035)
    },
    sides
  )
}

function arm(form, side, sides) {
  const p = (x, y, z, r, d) => [...relative([x, y, z], waist), r, d]
  if (side < 0) {
    return sweep(
      form,
      [
        p(0.104, 0.969, -0.034, 0.019, 0.016),
        p(0.096, 0.942, -0.063, 0.043, 0.034),
        p(0.104, 0.874, -0.092, 0.039, 0.032),
        p(0.113, 0.822, -0.11, 0.03, 0.028),
        p(0.1, 0.779, -0.119, 0.026, 0.025),
        p(0.074, 0.756, -0.111, 0.027, 0.024),
        p(0.045, 0.76, -0.098, 0.021, 0.021),
        p(...hiddenWrist, 0.018, 0.016),
      ],
      glazeSkin,
      sides
    )
  }
  return sweep(
    form,
    [
      p(0.099, 0.977, 0.091, 0.01, 0.009),
      p(0.077, 0.96, 0.113, 0.041, 0.034),
      p(0.067, 0.928, 0.129, 0.048, 0.042),
      p(0.056, 0.891, 0.14, 0.045, 0.04),
      p(0.04, 0.845, 0.144, 0.04, 0.034),
      p(0.017, 0.785, 0.147, 0.031, 0.028),
      p(-0.008, 0.727, 0.148, 0.028, 0.026),
      p(-0.025, 0.685, 0.147, 0.03, 0.026),
      p(...elbow, 0.026, 0.024),
      p(-0.069, 0.664, 0.148, 0.028, 0.026),
      p(-0.095, 0.689, 0.151, 0.026, 0.022),
      p(-0.121, 0.721, 0.157, 0.02, 0.02),
      p(-0.138, 0.747, 0.16, 0.017, 0.016),
      p(...wrist, 0.017, 0.014),
      p(-0.161, 0.774, 0.164, 0.013, 0.012),
    ],
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      const rim = clamp((z - 0.103) * 35)
      const shoulder = spot(row, 2.8, 2.37) * spot(x, -0.035, 0.049)
      const forearm = spot(row, 10.3, 2.04) * spot(z, 0.148, 0.031)
      return glaze(x, y, z, (shoulder * 1.71 + forearm * 1.37) * rim)
    },
    sides
  )
}

function fingers(form, near, sides) {
  const flip = near ? 1 : -1
  sweep(
    form,
    [
      [0.011, -0.014, 0, 0.011, 0.011],
      [0, 0, 0, 0.017, 0.015],
      [-0.016, 0.015, 0.002 * flip, 0.026, 0.017],
      [-0.035, 0.027, 0.001 * flip, 0.024, 0.016],
      [-0.051, 0.035, 0, 0.016, 0.011],
    ],
    glazeSkin,
    sides
  )
  for (let i = 0; i < 4; i++) {
    const y = 0.017 + i * 0.0115
    const tip = [0.076, 0.087, 0.089, 0.08][i] * (near ? 1 : 0.86)
    const bend = near ? 0.008 : -0.006
    const r = 0.0063 + 0.0004 * i
    form.curl(
      [
        [-0.034, y, 0.005 * flip],
        [-0.054, y + 0.011, 0.007 * flip],
        [-tip + 0.012, y + 0.013, 0.004 * flip],
        [-tip, y + 0.004 + 0.003 * i + bend, -0.003 * flip],
      ],
      [r, r, r * 0.82, 0.002],
      glazeSkin,
      13,
      8
    )
  }
  form.curl(
    [
      [-0.007, 0.003, 0.003 * flip],
      [-0.016, 0.025, 0.015 * flip],
      [-0.026, 0.046, 0.015 * flip],
      [-0.046, 0.053, 0.008 * flip],
    ],
    [0.01, 0.0092, 0.0071, 0.002],
    glazeSkin,
    13,
    9
  )
}

function anchor(parent, name, point) {
  const a = new Object3D()
  a.name = name
  a.position.set(...point)
  parent.add(a)
  return a
}

export function silverBrow(w, root) {
  const attendant = new Group()
  attendant.name = 'Демон с серебряным надбровьем'
  root.add(attendant)
  const part = (name) => new Model(w, 1468.26, 218.76, name)
  const sides = w.cpu ? 14 : 24
  const bodyForm = part('Согнутая спина и грудь')
  torso(bodyForm, w.cpu ? 26 : 54)
  const body = mount(bodyForm, attendant, waist)
  const legForm = part('Ноги на мосту')
  leg(legForm, true, sides)
  leg(legForm, false, sides)
  mount(legForm, attendant, [0, 0, 0])
  const nearArm = part('Ближняя рука с серебряным бликом')
  arm(nearArm, 1, sides)
  const continuousArm = mount(nearArm, body, [0, 0, 0])
  const farArm = part('Дальняя рука')
  arm(farArm, -1, sides)
  mount(farArm, body, [0, 0, 0])
  const nearHand = part('Приподнятая кисть')
  fingers(nearHand, true, sides)
  const nearWrist = mount(nearHand, body, relative(wrist, waist))
  const farHand = part('Пальцы дальней руки')
  fingers(farHand, false, sides)
  const farWrist = mount(farHand, body, relative(hiddenWrist, waist))
  farWrist.rotation.z = 0.25

  const face = part('Заострённое лицо с потёртым серебром')
  headForm(face, w.cpu ? 28 : 52)
  const head = mount(face, body, relative(skull, waist))
  const chin = part('Подвижная нижняя губа')
  sweep(
    chin,
    [
      [-0.033, -0.006, 0, 0.025, 0.04],
      [-0.068, -0.015, 0.001, 0.016, 0.037],
      [-0.106, -0.021, 0, 0.007, 0.028],
      [-0.137, -0.022, 0, 0.004, 0.013],
      [-0.15, -0.02, 0, 0.001, 0.003],
    ],
    glazeSkin,
    sides
  )
  const jaw = mount(chin, head, [-0.018, -0.043, 0.005])
  const mouth = anchor(jaw, 'Дыхание демона', [-0.119, -0.016, 0.006])
  const hand = anchor(nearWrist, 'Пальцы ближней руки', [-0.078, 0.056, 0])
  const leftFoot = anchor(attendant, 'Ближняя опора', [-0.138, 0, 0.093])
  const rightFoot = anchor(attendant, 'Дальняя опора', [0.022, 0, -0.118])

  // One surface follows the bend from the shoulder through the forearm.
  // A gradually shifted hinge gives the elbow room to fold without a seam.
  const positions = continuousArm.geometry.attributes.position
  positions.setUsage(DynamicDrawUsage)
  const rest = positions.array.slice()
  const pivot = relative(elbow, waist)
  const end = relative(wrist, elbow)
  let lastAngle
  const move = (time) => {
    const t = time % cycle
    const watch = pulse(t, 9.42, 11.45, 12.46, 14.5)
    const answer = pulse(t, 12.34, 12.91, 13.22, 15.83)
    const exhale = pulse(t, 12.55, 12.8, 13.03, 13.42)
    const settle = pulse(t, 15.32, 16.16, 16.53, 18.86)
    const breath = Math.sin((TAU * t * 3) / cycle) ** 3
    const lift = -0.22 * answer + 0.051 * settle
    body.rotation.set(0.012 * breath - 0.015 * answer, 0.031 * watch, 0.013 * watch - 0.018 * settle)
    head.rotation.set(-0.023 * answer, 0.19 * watch - 0.075 * answer, 0.055 * watch - 0.12 * answer)
    jaw.rotation.z = 0.16 * exhale
    nearWrist.rotation.z = lift - 0.088 * answer
    if (lift === lastAngle) return
    lastAngle = lift
    nearWrist.position.set(
      pivot[0] + Math.cos(lift) * end[0] - Math.sin(lift) * end[1],
      pivot[1] + Math.sin(lift) * end[0] + Math.cos(lift) * end[1],
      pivot[2] + end[2]
    )
    for (let i = 8 * sides; i < positions.count; i++) {
      const row = Math.floor(i / sides)
      const angle = lift * clamp((row - 8) / 3)
      const x = rest[i * 3] - pivot[0]
      const y = rest[i * 3 + 1] - pivot[1]
      positions.setXY(
        i,
        pivot[0] + x * Math.cos(angle) - y * Math.sin(angle),
        pivot[1] + x * Math.sin(angle) + y * Math.cos(angle)
      )
    }
    positions.needsUpdate = true
    continuousArm.geometry.computeVertexNormals()
  }
  move(0)
  w.animate.push(move)
  return { attendant, mouth, hand, leftFoot, rightFoot, sound: mouth }
}
