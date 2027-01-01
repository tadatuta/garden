import { nativeSpan, tubeDigit } from '../nativeSpan.js'
import { nativePad } from '../nativeHand.js'
import { nativeHead } from '../nativeHead.js'
import { supporting } from '../cast.js'
import { Group, MathUtils, Object3D } from 'three'
import { TAU, clamp, color } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const period = 21.8
const saddleY = 0.8
const soot = color(0x202520)
const iron = color(0x59645b)
const silver = color(0xaeb8a4)
const ivory = color(0xd8ddc2)
const brown = color(0x61422a)
const dark = color(0x211b16)
const face = color(0x928368)
const bell = (v) => Math.exp(-v * v)

function steel(x, y, z, glint = 0) {
  const glaze = 0.53 + 0.23 * Math.sin(29 * x - 13 * y + 9 * z) + 0.12 * Math.sin(113 * y + 27 * z)
  const grain = 0.93 + 0.08 * Math.sin(173 * x + 121 * z) * Math.sin(124 * y - 80 * z)
  return soot
    .clone()
    .lerp(iron, glaze)
    .lerp(silver, glint)
    .lerp(ivory, glint ** 4 * 0.45)
    .multiplyScalar(grain)
}

function leather(x, y, z) {
  const scuff = 0.28 + 0.13 * Math.sin(31 * x + 49 * y) + 0.11 * Math.sin(112 * x - 92 * y + 69 * z)
  return dark.clone().lerp(brown, scuff)
}

function armor(m, sides) {
  const profile = [
    [0.006, -0.025, 0.151, 0.006],
    [0.025, -0.032, 0.205, 0.117],
    [0.063, -0.071, 0.204, 0.139],
    [0.109, -0.095, 0.193, 0.13],
    [0.148, -0.108, 0.183, 0.111],
    [0.19, -0.116, 0.17, 0.098],
    [0.23, -0.129, 0.162, 0.105],
    [0.275, -0.132, 0.15, 0.121],
    [0.326, -0.129, 0.134, 0.134],
    [0.377, -0.113, 0.121, 0.145],
    [0.424, -0.092, 0.102, 0.137],
    [0.468, -0.073, 0.084, 0.118],
    [0.512, -0.069, 0.058, 0.079],
    [0.541, -0.077, 0.028, 0.054],
    [0.555, -0.059, -0.001, 0.003],
  ]
  rings(
    m,
    profile.length,
    sides,
    (i, a) => {
      const [y, front, back, depth] = profile[i]
      const c = Math.cos(a),
        s = Math.sin(a)
      const breast = 0.018 * bell((y - 0.347) / 0.082) * bell((c + 0.68) / 0.38)
      const blade = 0.011 * bell((y - 0.403) / 0.091) * bell((c - 0.56) / 0.22)
      const pleat = y < 0.16 ? 1 + (0.16 - y) * 0.31 * Math.cos(11 * a) : 1
      return [
        (front + back + (back - front) * c) / 2 - breast + blade,
        y + (i === 0 ? 0.012 * clamp(c + 0.42) - 0.011 * bell((c + 0.57) / 0.38) : 0),
        -s * (depth * pleat + breast + blade),
      ]
    },
    (x, y, z) => {
      const ridge = bell((x + 0.102 - (y - 0.27) * 0.36) / 0.021)
      const stroke = 0.67 + 0.19 * Math.sin(81 * y + 30 * x) + 0.13 * Math.sin(183 * y)
      const rim = bell((y - 0.208 + 0.047 * z) / 0.007)
      const glint = ridge * bell((y - 0.384) / 0.143) * stroke + 0.16 * rim
      return steel(x, y, z, clamp(glint * (z > 0 ? 1 : 0.56)))
    }
  )
  nativeSpan(m.shapes.at(-1), supporting(), 4, sides, 0, undefined, null, Math.PI)
  for (const side of [-1, 1]) {
    const p = (x, y, z) => [x, y, side * z]
    for (let i = 0; i < 3; i++) {
      const y = 0.201 - i * 0.041
      const depth = 0.104 + 0.015 * i
      m.curl(
        [
          p(-0.104 + 0.012 * i, y + 0.011, 0.046),
          p(-0.048, y - 0.006, depth - 0.001),
          p(0.054, y, depth * 1.02),
          p(0.128, y + 0.01, depth * 0.77),
        ],
        [0.002, 0.004, 0.004, 0.001],
        (x, y, z) => steel(x, y, z, 0.12 + 0.12 * (side > 0)),
        15,
        7
      )
    }
    // The descending grey band is broadest where it meets the rear of the saddle.
    sweep(
      m,
      [
        [...p(0.04, 0.488, 0.054), 0.015, 0.018],
        [...p(0.087, 0.406, 0.09), 0.021, 0.017],
        [...p(0.128, 0.308, 0.102), 0.023, 0.017],
        [...p(0.15, 0.209, 0.092), 0.026, 0.016],
        [...p(0.187, 0.121, 0.098), 0.031, 0.015],
        [...p(0.227, 0.055, 0.107), 0.035, 0.017],
        [...p(0.263, 0.03, 0.093), 0.011, 0.004],
      ],
      (x, y, z) => steel(x, y, z, (0.06 + 0.12 * bell((y - 0.448) / 0.074)) * (side > 0 ? 1 : 0.65)),
      14
    )
  }
}

function head(m, sides) {
  sweep(
    m,
    [
      [-0.005, -0.095, 0, 0.016, 0.022],
      [-0.011, -0.077, 0, 0.038, 0.041],
      [-0.027, -0.057, 0, 0.058, 0.054],
      [-0.019, -0.033, 0, 0.075, 0.065],
      [-0.008, -0.001, 0, 0.086, 0.073],
      [0.004, 0.031, 0, 0.082, 0.074],
      [0.012, 0.06, 0, 0.07, 0.062],
      [0.017, 0.084, 0, 0.046, 0.046],
      [0.02, 0.104, 0, 0.018, 0.023],
      [0.02, 0.107, 0, 0.002, 0.002],
    ],
    (x, y, z) => steel(x, y, z, 0.51 * bell((x + 0.052) / 0.037) * bell((y - 0.032) / 0.042)),
    sides
  )

  const flesh = (x, y, z) =>
    dark
      .clone()
      .lerp(
        face,
        0.18 +
          0.32 * bell((y + 0.043) / 0.041) +
          0.09 * Math.sin(147 * y + 62 * z) +
          0.16 * bell((x + 0.079) / 0.013) * bell((y + 0.032) / 0.012) -
          0.15 * bell((x + 0.081) / 0.013) * bell((y + 0.052) / 0.004)
      )
  const cheek = sweep(
    m,
    [
      [-0.1, -0.035, 0, 0.001, 0.005],
      [-0.093, -0.034, 0, 0.017, 0.016],
      [-0.087, -0.037, 0, 0.022, 0.021],
      [-0.081, -0.039, 0, 0.026, 0.032],
      [-0.074, -0.037, 0, 0.029, 0.042],
      [-0.062, -0.039, 0, 0.032, 0.052],
      [-0.038, -0.033, 0, 0.018, 0.039],
    ],
    flesh,
    sides
  )
  nativeHead(cheek, supporting(), [-0.07, -0.037, 0], -1)
  for (const side of [-1, 1]) {
    const p = (x, y, z) => [x, y, z * side]
    const rim = (x, y, z) =>
      steel(x, y, z, (side > 0 ? 0.88 : 0.53) * (0.79 + 0.19 * Math.sin(x * 112 - y * 47)))
    m.curl(
      [
        p(-0.073, 0.076, 0.025),
        p(-0.086, 0.042, 0.036),
        p(-0.088, 0.017, 0.042),
        p(-0.068, 0.012, 0.058),
        p(-0.061, -0.008, 0.052),
      ],
      [0.002, 0.009, 0.012, 0.008, 0.003],
      rim,
      18,
      10
    )
    m.curl(
      [
        p(-0.043, 0.013, 0.06),
        p(-0.012, 0.015, 0.075),
        p(0.046, 0.009, 0.076),
        p(0.078, 0.001, 0.061),
        p(0.101, -0.003, 0.038),
      ],
      [0.001, 0.007, 0.007, 0.006, 0.002],
      rim,
      16,
      8
    )
    m.oval(p(-0.069, -0.014, 0.052), [0.019, 0.006, 0.004], 0x1b1b16, [0, side * 0.26, 0.18], 14)
    m.oval(p(-0.077, -0.014, 0.056), [0.003, 0.002, 0.002], 0x9e8c68)
    m.curl(
      [p(-0.101, -0.049, 0.013), p(-0.087, -0.053, 0.031), p(-0.068, -0.05, 0.044)],
      [0.001, 0.0024, 0.001],
      0x2a231f,
      10,
      6
    )
    m.curl(
      [
        p(-0.028, -0.009, 0.07),
        p(-0.045, -0.038, 0.063),
        p(-0.043, -0.067, 0.042),
        p(-0.028, -0.076, 0.036),
      ],
      [0.002, 0.01, 0.009, 0.002],
      (x, y, z) => steel(x, y, z, 0.18),
      16,
      8
    )
  }
}

function ridingLegs(m, sides) {
  const knees = [],
    feet = []
  for (const side of [1, -1]) {
    const shift = side > 0 ? 0 : 0.032
    const p = (x, y, z) => [x + shift, y, side * z]
    const legDye = (x, y, z) => {
      const warmth = bell((y - 0.579) / 0.09)
      const ridge = bell((x + 0.085 - shift - 0.2 * (y - 0.43)) / 0.026)
      const value = 0.22 * ridge * (z > 0 ? 1 : 0.51)
      return steel(x, y, z, value).lerp(leather(x, y, z).lerp(brown, 0.42), 0.73 * warmth)
    }
    sweep(
      m,
      [
        [...p(0.104, 0.877, 0.068), 0.024, 0.024],
        [...p(0.089, 0.838, 0.143), 0.063, 0.051],
        [...p(0.049, 0.793, 0.205), 0.067, 0.052],
        [...p(0.007, 0.734, 0.251), 0.068, 0.042],
        [...p(-0.027, 0.669, 0.278), 0.061, 0.04],
        [...p(-0.053, 0.604, 0.306), 0.054, 0.043],
        [...p(-0.075, 0.548, 0.309), 0.049, 0.041],
        [...p(-0.082, 0.516, 0.318), 0.043, 0.043],
        [...p(-0.075, 0.471, 0.323), 0.035, 0.034],
        [...p(-0.067, 0.425, 0.327), 0.033, 0.03],
        [...p(-0.062, 0.381, 0.329), 0.025, 0.024],
        [...p(-0.064, 0.341, 0.332), 0.023, 0.022],
        [...p(-0.071, 0.32, 0.334), 0.023, 0.025],
        [...p(-0.107, 0.303, 0.336), 0.019, 0.028],
        [...p(-0.15, 0.299, 0.337), 0.011, 0.021],
        [...p(-0.168, 0.299, 0.337), 0.001, 0.002],
      ],
      legDye,
      sides
    )
    nativeSpan(m.shapes.at(-1), supporting(), 2, sides, 0, 11, 7)
    m.curl(
      [
        p(-0.001, 0.765, 0.251),
        p(-0.039, 0.674, 0.317),
        p(-0.04, 0.578, 0.352),
        p(-0.029, 0.462, 0.349),
        p(-0.03, 0.355, 0.351),
        p(-0.052, 0.334, 0.353),
      ],
      [0.003, 0.005, 0.005, 0.004, 0.004, 0.002],
      leather,
      20,
      7
    )
    m.curl(
      [
        p(-0.07, 0.343, 0.319),
        p(-0.045, 0.316, 0.326),
        p(-0.05, 0.289, 0.351),
        p(-0.097, 0.285, 0.361),
        p(-0.121, 0.31, 0.353),
        p(-0.092, 0.337, 0.339),
      ],
      [0.003, 0.004, 0.004, 0.005, 0.004, 0.002],
      0x62512f,
      18,
      7
    )
    m.oval(
      p(-0.082, 0.514, 0.351),
      [0.042, 0.029, 0.014],
      (x, y, z) => steel(x, y, z, 0.14),
      [0, 0, 0.25],
      16
    )
    m.oval(p(-0.095, 0.289, 0.356), [0.022, 0.006, 0.006], 0x998452, [0, 0, 0.07], 14)
    knees.push(p(-0.082, 0.516, 0.318))
    feet.push(p(-0.109, 0.289, 0.336))
  }
  return { knees, feet }
}

function shoulderGuard(m, shoulder, elbow, sides, near) {
  const [x, y, z] = shoulder
  const direction = elbow.map((coordinate, i) => coordinate - shoulder[i])
  const band = (u, r, d) => [x + u * direction[0], y + u * direction[1], z + u * direction[2], r, d]
  sweep(
    m,
    [
      band(-0.16, 0.015, 0.014),
      band(-0.075, 0.049, 0.048),
      band(0.08, 0.063, 0.057),
      band(0.27, 0.055, 0.052),
      band(0.44, 0.048, 0.045),
      band(0.69, 0.044, 0.039),
      band(0.87, 0.037, 0.03),
      band(1.04, 0.029, 0.026),
    ],
    (a, b, c) => {
      const ridge = bell((a - x + 0.046 - 0.23 * (b - y)) / 0.02)
      const layers = 0.56 + 0.38 * Math.sin(97 * b - 37 * a) ** 4
      return steel(a, b, c, ridge * layers * (near ? 0.87 : 0.41))
    },
    sides
  )
  nativeSpan(m.shapes.at(-1), supporting(), 7, sides)
}

function forearm(m, wrist, sides, near) {
  const band = (u, r, d) => [...wrist.map((v) => v * u), r, d]
  sweep(
    m,
    [
      band(-0.21, 0.004, 0.005),
      band(-0.11, 0.024, 0.027),
      band(0.06, 0.042, 0.037),
      band(0.25, 0.041, 0.035),
      band(0.51, 0.032, 0.029),
      band(0.73, 0.029, 0.024),
      band(0.89, 0.027, 0.023),
      band(1.05, 0.024, 0.022),
    ],
    (x, y, z) => {
      const edge = bell((y - 0.029 - 0.085 * x) / 0.015)
      const glaze = 0.49 + 0.27 * Math.sin(57 * x + 43 * z) + 0.21 * Math.sin(92 * x)
      return steel(x, y, z, edge * glaze * (near ? 0.98 : 0.55))
    },
    sides
  )
  nativeSpan(m.shapes.at(-1), supporting(), 8, sides)
}

function glove(m, side) {
  const p = (x, y, z) => [x, y, side * z]
  const dye = (x, y, z) => steel(x, y, z, 0.15 + 0.44 * bell((y - 0.017) / 0.022))
  m.oval(p(-0.027, 0, 0), [0.04, 0.027, 0.021], dye, [0, 0, -0.14], 18)
  nativePad(m.shapes.at(-1), supporting())
  for (let i = 0; i < 4; i++) {
    const y = 0.017 - i * 0.012
    const x = -0.062 + i * 0.003
    m.curl(
      [
        p(-0.04, y, 0.012),
        p(x, y + 0.002, 0.012),
        p(x - 0.007, y - 0.005, -0.003),
        p(x + 0.003, y - 0.009, -0.013),
      ],
      [0.007, 0.008, 0.007, 0.004],
      dye,
      11,
      7
    )
    tubeDigit(m.shapes.at(-1), supporting(), i + 1)
  }
  m.curl(
    [
      p(-0.008, -0.012, 0.012),
      p(-0.028, -0.024, 0.003),
      p(-0.048, -0.018, -0.014),
      p(-0.054, -0.006, -0.019),
    ],
    [0.009, 0.011, 0.009, 0.004],
    dye,
    12,
    7
  )
  tubeDigit(m.shapes.at(-1), supporting(), 0)
}

function bentPiece(m, sides) {
  // The brushwork describes a narrow rising hook, with another light edge below the grip.
  const glint = (x, y, z) => {
    const light = 0.67 + 0.28 * Math.sin(77 * x + 141 * y) ** 2
    return steel(x, y, z, light * (z > -0.012 ? 1 : 0.63))
  }
  sweep(
    m,
    [
      [-0.042, -0.024, -0.014, 0.001, 0.002],
      [-0.052, -0.012, -0.019, 0.008, 0.008],
      [-0.061, 0.006, -0.017, 0.01, 0.007],
      [-0.073, 0.024, -0.015, 0.009, 0.005],
      [-0.092, 0.036, -0.013, 0.006, 0.004],
      [-0.109, 0.054, -0.009, 0.01, 0.005],
      [-0.123, 0.07, -0.008, 0.011, 0.006],
      [-0.141, 0.076, -0.006, 0.007, 0.004],
      [-0.161, 0.078, -0.006, 0.007, 0.004],
      [-0.178, 0.086, -0.004, 0.008, 0.004],
      [-0.187, 0.102, 0.001, 0.005, 0.004],
      [-0.19, 0.12, 0.002, 0.001, 0.002],
    ],
    glint,
    sides
  )
  m.curl(
    [
      [-0.062, 0.009, -0.014],
      [-0.082, -0.005, -0.016],
      [-0.069, -0.023, -0.01],
      [-0.053, -0.035, -0.008],
    ],
    [0.004, 0.006, 0.007, 0.001],
    glint,
    13,
    7
  )
}

function anchor(parent, name, point) {
  const child = new Object3D()
  child.position.fromArray(point)
  child.name = name
  parent.add(child)
  return child
}

export function argent(w, parent) {
  const root = new Group()
  root.name = 'Светлый всадник'
  parent.add(root)
  const sides = w.cpu ? 12 : 24
  const part = (name, sculpt, parent, p) => {
    const model = new Model(w, 1490, 210, name)
    sculpt(model)
    return mount(model, parent, p)
  }
  const saddle = [0, saddleY, 0]
  const seat = anchor(root, 'Опора светлого всадника', saddle)
  const body = part('Кираса, спина и набедренные пластины', (m) => armor(m, sides * 2), root, saddle)
  let legMarks
  part(
    'Бёдра, поножи и стремена',
    (m) => {
      legMarks = ridingLegs(m, sides)
    },
    root,
    [0, 0, 0]
  )
  const knees = legMarks.knees.map((p, i) => anchor(root, `Колено ${i + 1}`, p))
  const feet = legMarks.feet.map((p, i) => anchor(root, `Ступня ${i + 1}`, p))
  const skull = part('Наголовье, лицо и горжет', (m) => head(m, sides), body, [-0.061, 0.619, 0.002])
  const mouth = anchor(skull, 'Выдох светлого всадника', [-0.1, -0.05, 0.011])
  const arms = [1, -1].map((side) => {
    const near = side > 0
    const shoulder = [-0.019, 0.456, 0.105 * side]
    const elbow = [near ? -0.067 : -0.021, near ? 0.234 : 0.246, 0.209 * side]
    const wrist = [near ? -0.194 : -0.232, near ? 0.017 : -0.003, 0.018 * side]
    part(
      near ? 'Ближний наплечник' : 'Дальний наплечник',
      (m) => shoulderGuard(m, shoulder, elbow, sides, near),
      body,
      [0, 0, 0]
    )
    const arm = part(
      near ? 'Ближний наруч' : 'Дальний наруч',
      (m) => forearm(m, wrist, sides, near),
      body,
      elbow
    )
    const hand = part(
      near ? 'Ближняя латная кисть' : 'Дальняя латная кисть',
      (m) => glove(m, side),
      arm,
      wrist
    )
    return { arm, hand }
  })
  const hands = arms.map(({ hand }) => hand)
  const rein = anchor(hands[1], 'Повод в дальней кисти', [-0.06, -0.007, 0.007])
  const bent = part('Светлая изогнутая деталь', (m) => bentPiece(m, sides), hands[0], [0, 0, 0])
  const objectTip = anchor(bent, 'Конец светлой дуги', [-0.19, 0.12, 0.002])
  const metal = anchor(arms[0].arm, 'Звон сочленения наруча', [-0.029, 0.035, 0.034])
  const cue = [period, 16.58],
    metalCue = [period, 16.74]

  w.animate.push((time) => {
    const t = MathUtils.euclideanModulo(time, period)
    const breath = 0.73 * Math.sin((TAU * 5 * t) / period) + 0.27 * Math.sin((TAU * 3 * t) / period)
    const notice = pulse(t, 15.68, 16.19, 16.74, 17.92)
    const gesture = pulse(t, 16.08, 16.61, 16.79, 17.48)
    const settle = pulse(t, 16.68, 16.81, 16.95, 17.26)
    const air = pulse(t, 16.4, 16.57, 16.67, 17.02)
    body.rotation.set(0.008 * breath + 0.011 * gesture, -0.015 * notice, 0.012 * breath - 0.017 * gesture)
    skull.rotation.set(-0.016 * air, 0.076 * notice, 0.042 * notice - 0.009 * breath)
    arms[0].arm.rotation.set(-0.059 * gesture, 0.042 * gesture, -0.084 * gesture + 0.022 * settle)
    hands[0].rotation.set(0.052 * settle, -0.024 * gesture, -0.057 * gesture)
    arms[1].arm.rotation.set(0.013 * air, -0.017 * gesture, 0.014 * breath)
  })

  return { root, seat, mouth, rein, metal, hands, knees, feet, objectTip, cue, metalCue }
}
