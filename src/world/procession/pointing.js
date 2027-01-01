import { nativeSpan, tubeDigit, spanPlan, spanPositions } from '../nativeSpan.js'
import { nativePad } from '../nativeHand.js'
import { nativeHead } from '../nativeHead.js'
import { supporting } from '../cast.js'
import { modelTrunk } from '../figurePlanes.js'
import { DynamicDrawUsage, Group, MathUtils, Object3D, Vector3 } from 'three'
import { TAU, clamp, color } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const period = 21.8
const saddleY = 0.8
const shade = color(0x171814)
const olive = color(0x454436)
const ochre = color(0x7d6333)
const gold = color(0xe8c964)
const profile = new Vector3(0, 0, 1)
const at = (x, y, z) => [x, y - saddleY, z]

function hide(x, y, z) {
  const grain = Math.sin(195 * x - 117 * y + 72 * z) * Math.sin(92 * y + 161 * z)
  const stroke = Math.sin(19 * y + 6 * Math.sin(12 * x - 7 * z))
  const glaze = clamp(0.18 + 0.15 * stroke + 0.07 * Math.sin(45 * x - 18 * z))
  return shade
    .clone()
    .lerp(olive, glaze)
    .multiplyScalar(0.89 + 0.14 * grain)
}

function blot(x, y, cx, cy, width, height) {
  const radius = ((x - cx) / width) ** 2 + ((y - cy) / height) ** 2
  return 1 - MathUtils.smoothstep(radius, 0.16, 1)
}

function glaze(base, amount, x, y, z) {
  const stroke = 0.73 + 0.17 * Math.sin(88 * x + 33 * y - 5 * z) + 0.09 * Math.sin(221 * y)
  return base.lerp(ochre, amount).lerp(gold, amount * amount * stroke)
}

function trunk(m, sides) {
  // Reading the near contour from the upright neck through the compressed waist.
  const section = [
    [0.798, -0.025, 0.12, 0.002],
    [0.812, -0.042, 0.205, 0.095],
    [0.842, -0.051, 0.256, 0.125],
    [0.875, -0.058, 0.278, 0.121],
    [0.916, -0.064, 0.26, 0.1],
    [0.954, -0.068, 0.244, 0.094],
    [0.987, -0.085, 0.228, 0.103],
    [1.022, -0.091, 0.222, 0.118],
    [1.059, -0.087, 0.214, 0.137],
    [1.096, -0.082, 0.204, 0.151],
    [1.128, -0.072, 0.193, 0.143],
    [1.157, -0.068, 0.178, 0.126],
    [1.183, -0.047, 0.159, 0.096],
    [1.207, -0.014, 0.148, 0.075],
    [1.233, 0.001, 0.127, 0.061],
    [1.252, 0.004, 0.102, 0.008],
    [1.253, 0.039, 0.0395, 0.001],
  ]
  const torso = rings(
    m,
    section.length,
    sides,
    (row, a) => {
      const [y, front, back, depth] = section[row]
      const c = Math.cos(a),
        s = Math.sin(a)
      const loins = blot(c, y, 0.83, 0.931, 0.29, 0.055)
      const scapula = blot(c, y, 0.62, 1.122, 0.37, 0.08) * Math.abs(s)
      const chest = blot(c, y, -0.68, 1.096, 0.38, 0.081)
      const ribs = 0.004 * Math.cos(169 * y + 3 * c) * blot(c, y, -0.12, 1.029, 1, 0.095)
      const x =
        (front + back) / 2 + ((back - front) * c) / 2 + 0.019 * scapula - 0.011 * loins - 0.012 * chest
      return at(x, y, -s * (depth + 0.011 * chest + 0.01 * scapula + ribs))
    },
    (x, h, z) => {
      const y = h + saddleY
      const onNearSide = MathUtils.smoothstep(z, 0.052, 0.118)
      const leaning = x + 0.13 * (y - 1.069)
      const breast = blot(leaning, y, 0.017, 1.075, 0.042, 0.112)
      const ribs = blot(x - 0.14 * (y - 0.986), y, 0.055, 0.978, 0.085, 0.013)
      return glaze(hide(x, h, z), onNearSide * (0.93 * breast + 0.14 * ribs), x, y, z)
    }
  )
  modelTrunk(torso, sides, {
    hip: 2,
    chest: 9.4,
    reach: -0.17,
    support: -1,
    strength: 0.63,
    front: Math.PI,
  })
}

function legs(m, sides) {
  for (const side of [1, -1]) {
    const back = side > 0 ? 0 : 0.057
    const p = (x, y, z, r, d = r) => [x + back, y, side * z, r, d]
    sweep(
      m,
      [
        p(0.141, 0.894, 0.077, 0.03, 0.028),
        p(0.102, 0.846, 0.158, 0.085, 0.071),
        p(0.041, 0.79, 0.241, 0.077, 0.052),
        p(0.001, 0.732, 0.272, 0.071, 0.047),
        p(-0.042, 0.664, 0.308, 0.059, 0.044),
        p(-0.071, 0.603, 0.311, 0.05, 0.044),
        p(-0.102, 0.55, 0.318, 0.044, 0.043),
        p(-0.109, 0.519, 0.315, 0.05, 0.042),
        p(-0.1, 0.487, 0.314, 0.04, 0.033),
        p(-0.079, 0.427, 0.313, 0.036, 0.031),
        p(-0.056, 0.366, 0.319, 0.035, 0.031),
        p(-0.054, 0.301, 0.322, 0.027, 0.024),
        p(-0.063, 0.232, 0.32, 0.022, 0.02),
        p(-0.074, 0.157, 0.316, 0.02, 0.019),
        p(-0.072, 0.122, 0.314, 0.026, 0.024),
        p(-0.104, 0.099, 0.317, 0.024, 0.028),
        p(-0.146, 0.086, 0.318, 0.014, 0.022),
        p(-0.17, 0.085, 0.321, 0.002, 0.004),
      ],
      (x, y, z) => {
        const thigh = blot(x + (y - 0.733) * -0.17, y, -0.041, 0.684, 0.059, 0.119)
        const knee = blot(x, y, -0.126, 0.526, 0.043, 0.064)
        const shin = blot(x + 0.075 * (y - 0.159), y, -0.059, 0.155, 0.027, 0.055)
        const near = MathUtils.smoothstep(z, 0.275, 0.326)
        return glaze(hide(x, y, z), near * Math.max(thigh * 0.59, knee * 0.96, shin * 0.73), x, y, z)
      },
      sides
    )
    nativeSpan(m.shapes.at(-1), supporting(), 2, sides, 0, 13, 7)
  }
}

function skull(m, sides) {
  const face = (x, y, z) => {
    const temple = blot(x + 0.19 * (y - 0.02), y, -0.036, 0.027, 0.048, 0.061)
    const cheek = blot(x + 0.34 * (y + 0.036), y, -0.052, -0.035, 0.043, 0.047)
    const warm = MathUtils.smoothstep(Math.abs(z), 0.022, 0.061) * (z > 0 ? 1 : 0.38)
    return glaze(hide(x, y, z), warm * Math.max(temple, 0.78 * cheek), x, y, z)
  }
  const skullForm = sweep(
    m,
    [
      [0.044, -0.112, 0, 0.026, 0.026],
      [0.045, -0.099, 0, 0.054, 0.055],
      [0.018, -0.08, 0, 0.078, 0.071],
      [-0.001, -0.055, 0, 0.097, 0.076],
      [-0.007, -0.029, 0, 0.119, 0.076],
      [0.013, -0.007, 0.003, 0.115, 0.08],
      [0.024, 0.016, 0.003, 0.117, 0.085],
      [0.03, 0.042, 0.002, 0.112, 0.079],
      [0.033, 0.069, 0, 0.097, 0.071],
      [0.027, 0.088, 0, 0.062, 0.052],
      [0.021, 0.098, 0, 0.024, 0.03],
      [0.02, 0.1, 0, 0.002, 0.004],
    ],
    face,
    sides
  )
  nativeHead(skullForm, supporting(), [0.013, 0, 0.003], -1)
  const horn = (x, y, z) => glaze(hide(x, y, z), clamp((y - 0.125) * 5 + z * 2), x, y, z)
  sweep(
    m,
    [
      [0.043, 0.06, 0.043, 0.039, 0.033],
      [0.06, 0.1, 0.046, 0.031, 0.025],
      [0.073, 0.145, 0.049, 0.021, 0.017],
      [0.098, 0.193, 0.046, 0.012, 0.011],
      [0.126, 0.239, 0.041, 0.005, 0.006],
      [0.141, 0.261, 0.034, 0.001, 0.001],
    ],
    horn,
    sides
  )
  sweep(
    m,
    [
      [-0.016, 0.059, -0.051, 0.026, 0.023],
      [-0.005, 0.103, -0.057, 0.017, 0.014],
      [0.002, 0.146, -0.062, 0.012, 0.01],
      [0.015, 0.188, -0.066, 0.006, 0.006],
      [0.027, 0.229, -0.069, 0.001, 0.001],
    ],
    hide,
    sides
  )
  for (const side of [1, -1]) {
    const p = (x, y, z) => [x, y, side * z]
    m.oval(p(-0.061, 0.016, 0.066), [0.028, 0.015, 0.018], 0x242019, [0, side * 0.42, 0.06], 16)
    m.oval(p(-0.068, 0.015, 0.08), [0.016, 0.007, 0.007], 0x766237, [0, side * 0.53, 0.07], 14)
    m.oval(p(-0.073, 0.015, 0.085), [0.005, 0.006, 0.004], 0x15120d, [], 10)
    m.oval(p(-0.075, 0.018, 0.087), [0.0025, 0.002, 0.002], 0x9e8a51, [], 8)
    m.curl(
      [p(-0.091, 0.021, 0.067), p(-0.069, 0.033, 0.079), p(-0.046, 0.031, 0.078)],
      [0.002, 0.008, 0.002],
      face,
      12,
      7
    )
    m.curl(
      [p(-0.081, 0.007, 0.076), p(-0.063, 0.003, 0.08), p(-0.045, 0.009, 0.075)],
      [0.001, 0.003, 0.001],
      face,
      12,
      7
    )
    m.oval(p(-0.116, -0.026, 0.034), [0.011, 0.006, 0.009], 0x13110e, [0, side * 0.64, 0], 12)
    m.curl(
      [p(-0.107, -0.056, 0.026), p(-0.085, -0.059, 0.044), p(-0.056, -0.047, 0.059)],
      [0.001, 0.006, 0.001],
      0x171213,
      12,
      7
    )
    m.curl(
      [p(-0.03, -0.045, 0.063), p(0.028, -0.026, 0.078), p(0.069, 0.009, 0.068)],
      [0.001, 0.009, 0.001],
      face,
      15,
      8
    )
  }
}

function anchor(parent, name, point) {
  const o = new Object3D()
  o.name = name
  o.position.fromArray(point)
  parent.add(o)
  return o
}

function fingers(m, side, pointing) {
  const p = (x, y, z) => [x, y, z * side]
  const nails = (x, y, z) => hide(x, y, z).lerp(ochre, 0.32)
  m.oval(p(-0.031, -0.001, 0.002), [0.046, 0.028, 0.02], hide, [-0.13 * side, 0.11 * side, -0.03], 22)
  nativePad(m.shapes.at(-1), supporting())
  for (let i = 0; i < 4; i++) {
    const y = 0.018 - 0.013 * i
    const ext = pointing && i === 0
    const r = 0.01 - 0.0012 * i
    const tip = ext ? -0.136 : -0.087 + 0.004 * i
    const last = ext ? p(tip, y + 0.011, 0.008) : p(tip + 0.019, y - 0.009, -0.01)
    m.curl(
      [
        p(-0.059 + 0.003 * i, y, 0.014),
        p(ext ? -0.09 : tip + 0.013, y + 0.004, 0.014),
        p(ext ? -0.118 : tip, y + (ext ? 0.008 : -0.001), 0.004),
        last,
      ],
      [r, r * 0.97, r * 0.78, r * 0.43],
      hide,
      14,
      8
    )
    tubeDigit(m.shapes.at(-1), supporting(), i + 1)
    m.oval(
      [last[0] + 0.004, last[1] + 0.002, last[2] + side * r * 0.37],
      [0.01 - 0.001 * i, r * 0.52, 0.0035],
      nails,
      [0, -side * 0.2, 0.08],
      12
    )
  }
  m.curl(
    [
      p(-0.01, -0.017, 0.004),
      p(-0.035, -0.029, -0.013),
      p(-0.06, -0.021, -0.021),
      p(-0.072, -0.007, -0.012),
    ],
    [0.013, 0.012, 0.01, 0.004],
    hide,
    15,
    8
  )
  tubeDigit(m.shapes.at(-1), supporting(), 0)
  for (const y of [0.013, -0.003]) {
    m.curl(
      [p(-0.011, y * 0.6, 0.016), p(-0.038, y, 0.021), p(-0.057, y + 0.003, 0.02)],
      [0.001, 0.003, 0.001],
      hide,
      11,
      6
    )
  }
}

function arm(part, body, hand, sides, shoulder, elbow, pointing) {
  const top = new Vector3(...shoulder)
  const hinge = new Vector3(...elbow)
  const upper = top.distanceTo(hinge)
  const lower = hinge.distanceTo(hand.position)
  const path = [
    [-0.2, 0.014, 0.018],
    [-0.1, 0.048, 0.04],
    [0.04, 0.06, 0.049],
    [0.22, 0.055, 0.046],
    [0.41, 0.048, 0.038],
    [0.62, 0.04, 0.033],
    [0.82, 0.034, 0.029],
    [0.95, 0.029, 0.026],
    [1, 0.029, 0.027],
    [1.1, 0.031, 0.029],
    [1.25, 0.034, 0.028],
    [1.44, 0.029, 0.026],
    [1.65, 0.023, 0.021],
    [1.83, 0.021, 0.018],
    [2, 0.021, 0.018],
  ]
  const curve = part(pointing ? 'Вытянутая рука' : 'Рука у седла')
  const joint = new Vector3()
  const bend = new Vector3()
  const direction = new Vector3()
  const prev = new Vector3(),
    next = new Vector3(),
    cross = new Vector3(),
    depth = new Vector3()
  const centers = path.map(() => new Vector3())
  const offset = (j, a) =>
    centers[j]
      .clone()
      .addScaledVector(cross, path[j][1] * Math.sin(a))
      .addScaledVector(depth, path[j][2] * Math.cos(a))

  function solve() {
    direction.subVectors(hand.position, top)
    const length = direction.length()
    direction.divideScalar(length)
    bend.subVectors(hinge, top).addScaledVector(direction, -bend.dot(direction)).normalize()
    const distance = Math.min(upper + lower - 0.001, length)
    const reach = (upper * upper - lower * lower + distance * distance) / (2 * distance)
    joint
      .copy(top)
      .addScaledVector(direction, reach)
      .addScaledVector(bend, Math.sqrt(Math.max(0, upper * upper - reach * reach)))
    for (let k = 0; k < path.length; k++) {
      const fraction = path[k][0]
      if (fraction <= 1) centers[k].lerpVectors(top, joint, fraction)
      else centers[k].lerpVectors(joint, hand.position, fraction - 1)
    }
  }

  function axes(j) {
    const center = centers[j]
    prev.subVectors(center, centers[j - 1] ?? center).normalize()
    next
      .subVectors(centers[j + 1] ?? center, center)
      .normalize()
      .add(prev)
      .normalize()
    cross.crossVectors(next, profile).normalize()
    depth.crossVectors(cross, next).normalize()
  }

  solve()
  rings(
    curve,
    path.length,
    sides,
    (j, a) => {
      axes(j)
      return offset(j, a).toArray()
    },
    (x, y, z) => {
      const shoulderGlint = pointing ? 0.82 * blot(x, y, -0.166, 0.386, 0.11, 0.039) : 0
      return glaze(hide(x, y, z), shoulderGlint * MathUtils.smoothstep(z, 0.105, 0.155), x, y, z)
    }
  )
  const arm = curve.shapes[0]
  const guide = arm.attributes.position
  const plan = spanPlan(supporting(), 0, sides, path.length - 1, 8)
  nativeSpan(arm, supporting(), 0, sides, 0, path.length - 1, 8)
  const mesh = mount(curve, body, [0, 0, 0])
  if (!pointing) return
  const geometry = mesh.geometry
  geometry.computeBoundingSphere()
  geometry.boundingSphere.radius += 0.12
  const positions = geometry.attributes.position.setUsage(DynamicDrawUsage)
  const point = new Vector3()
  function follow() {
    solve()
    for (let j = 0; j < path.length; j++) {
      axes(j)
      for (let i = 0; i < sides; i++) {
        const a = (TAU * i) / sides
        point
          .copy(centers[j])
          .addScaledVector(cross, path[j][1] * Math.sin(a))
          .addScaledVector(depth, path[j][2] * Math.cos(a))
        guide.setXYZ(j * sides + i, point.x, point.y, point.z)
      }
    }
    spanPositions(guide, plan, sides, 0, sides, positions.array)
    positions.array.set(guide.array.subarray(0, 3 * sides), 3 * plan.inner)
    positions.array.set(guide.array.subarray(-3 * sides), 3 * (plan.inner + sides))
    positions.needsUpdate = true
    geometry.computeVertexNormals()
  }
  return follow
}

export function pointing(w, root) {
  const rider = new Group()
  rider.name = 'Всадник с вытянутой рукой'
  root.add(rider)
  const part = (name) => new Model(w, 1463, 219, name)
  const sides = w.cpu ? 12 : 26
  const seat = anchor(rider, 'Точка опоры на осле', [0, saddleY, 0])
  const form = part('Грудь, спина и таз всадника')
  trunk(form, w.cpu ? 30 : 56)
  const body = mount(form, rider, [0, saddleY, 0])
  const legsForm = part('Бёдра, колени и ступни всадника')
  legs(legsForm, sides)
  mount(legsForm, rider, [0, 0, 0])
  const headForm = part('Профиль головы с двумя остриями')
  skull(headForm, sides)
  const head = mount(headForm, body, at(0.02, 1.303, 0.009))
  const jawForm = part('Челюсть всадника')
  sweep(
    jawForm,
    [
      [-0.103, -0.058, 0, 0.008, 0.017],
      [-0.087, -0.068, 0, 0.012, 0.027],
      [-0.062, -0.074, 0, 0.017, 0.045],
      [-0.042, -0.074, 0, 0.013, 0.045],
      [-0.027, -0.068, 0, 0.009, 0.026],
      [-0.02, -0.063, 0, 0.001, 0.003],
    ],
    hide,
    sides
  )
  const jaw = mount(jawForm, head, [0, 0, 0])
  const mouth = anchor(jaw, 'Дыхание всадника', [-0.105, -0.059, 0.005])

  // Only the rising stroke is clear. Its lower end vanishes behind the waist.
  const stroke = part('Тонкая дуга за спиной всадника')
  sweep(
    stroke,
    [
      [0.027, 0.071, 0, 0.002, 0.002],
      [0.054, 0.1, -0.006, 0.02, 0.012],
      [0.085, 0.131, -0.014, 0.022, 0.014],
      [0.129, 0.241, -0.019, 0.018, 0.011],
      [0.186, 0.355, -0.024, 0.015, 0.009],
      [0.259, 0.464, -0.027, 0.012, 0.007],
      [0.352, 0.552, -0.03, 0.009, 0.005],
      [0.444, 0.608, -0.031, 0.005, 0.004],
      [0.489, 0.628, -0.03, 0.001, 0.002],
    ],
    hide,
    sides
  )
  const arc = mount(stroke, body, [0.116, 0, -0.034])
  const gesture = part('Кисть с вытянутым указательным пальцем')
  fingers(gesture, 1, true)
  const rest = new Vector3(...at(-0.691, 1.167, 0.146))
  const hand = mount(gesture, body, rest.toArray())
  const fingertip = anchor(hand, 'Конец указательного пальца', [-0.142, 0.029, 0.008])
  const followPoint = arm(
    part,
    body,
    hand,
    sides,
    at(-0.054, 1.153, 0.103),
    at(-0.354, 1.119, 0.147),
    true
  )
  const relaxed = part('Кисть у дальнего бока осла')
  fingers(relaxed, -1, false)
  const other = mount(relaxed, body, at(-0.167, 0.852, -0.245))
  const rein = anchor(other, 'Повод в дальней кисти', [-0.079, -0.004, 0.003])
  arm(part, body, other, sides, at(0.045, 1.149, -0.104), at(0.051, 0.924, -0.189), false)

  function animate(time) {
    const t = MathUtils.euclideanModulo(time, period)
    const reach = pulse(t, 7.47, 9.1, 9.44, 11.47)
    const release = pulse(t, 12.78, 14.45, 15.22, 17.55)
    const glance = pulse(t, 15.51, 16.99, 17.27, 19.28)
    const air = pulse(t, 8.79, 9.16, 9.33, 10.07)
    const breath = Math.sin((TAU * t * 3) / period)
    body.rotation.set(0.023 * reach + 0.009 * breath, -0.024 * reach, 0.031 * reach - 0.016 * release)
    head.rotation.set(-0.032 * air, 0.2 * glance - 0.039 * reach, 0.042 * reach - 0.026 * glance)
    jaw.position.set(-0.01 * air, 0.011 - 0.006 * air, 0)
    jaw.rotation.z = 0.067 * air
    hand.position.set(
      rest.x + 0.004 * reach + 0.043 * release,
      rest.y + 0.049 * reach - 0.058 * release,
      rest.z + 0.025 * reach + 0.022 * release
    )
    hand.rotation.set(-0.08 * reach + 0.19 * release, -0.04 * reach, -0.04 * reach + 0.23 * release)
    other.rotation.set(0.22 + 0.044 * air, 0.19 * reach, 0.22 - 0.05 * reach)
    arc.rotation.set(0.031 * air, 0.017 * glance, -0.022 * reach)
    followPoint()
  }
  animate(0)
  w.animate.push(animate)
  return { rider, seat, fingertip, mouth, sound: mouth, rein }
}
