import { supporting } from './cast.js'
import { tubeDigit } from './nativeSpan.js'
import { nativePalm } from './nativeHand.js'
import { modelJoint } from './figurePlanes.js'
import { wheelScale } from './stature.js'
// The coif, two hands and the little iron triangle emerge from opposite
// sides of the key chest. The upper hand suspends the instrument by a loop.
import { MathUtils } from 'three'
import { color, TAU } from '../paint.js'
import { Model, brown } from './art.js'
import { sitter as studyHead } from './sitter.js'
import { rings, sweep, placeParts } from './sculpt.js'
import { assign, attach, bind, blink, drift, pivot, pulse } from './rig.js'
import { expression } from './acting.js'
import { accents, mount } from './chorus.js'

const period = 2.4,
  strike = 0.075
const { sin, cos, exp } = Math
const hangerWrist = [1.535, 7.26, 1.539],
  beaterWrist = [1.02, 6.38, 1.54],
  crown = [1.785, 6.854, 1.55]
const neckJoint = [-0.861, 7.387, 1.372]

// A folded linen edge returning inside the opening round the cheeks.
function coif(m, face) {
  const start = m.shapes.length
  const folds = [
    // half width, height, centre, depth, forward sweep at the brow
    [0.58, 0.73, -0.19, 0.26, 0.38],
    [0.66, 0.83, -0.21, 0.49, 0.33],
    [0.72, 0.9, -0.21, 0.52, 0.35],
    [0.79, 0.96, -0.2, 0.465, 0.34],
    [0.8, 0.98, -0.18, 0.407, 0.34],
    [0.87, 1.065, -0.096, 0.36, 0.31],
    [0.948, 1.124, 0.021, 0.18, 0.21],
    [0.975, 1.105, 0.104, -0.09, 0.075],
    [0.96, 1.068, 0.121, -0.38, 0.035],
    [0.886, 0.991, 0.1, -0.68, 0],
    [0.674, 0.697, 0.065, -0.946, 0],
    [0.427, 0.404, 0.013, -1.079, 0],
    [0.001, 0.001, 0, -1.105, 0],
  ]
  function point(j, a) {
    const [rx, ry, y, z, tilt] = folds[j]
    const drape = sin(a * 5 + j * 0.31) + 0.56 * cos(a * 9 - j * 0.64)
    const tuck = 1 + (j < 5 ? 0.01 : 0.027) * drape
    const x = rx * sin(a) * tuck
    return [x, y + ry * cos(a) * tuck - 0.046 * x, z + tilt * cos(a) + 0.026 * x * cos(a)]
  }
  const sides = m.world.cpu ? 56 : 88
  rings(m, folds.length, sides, point, (x, y, z, i) => {
    const j = Math.floor(i / sides),
      a = (TAU * (i % sides)) / sides
    return color(j === 2 ? 0xe9e4ce : j === 4 ? 0x8e9490 : 0xc9cdca).multiplyScalar(
      (j === 0 ? 0.43 : 0.86) +
        0.086 * y +
        0.063 * sin(a * 5 + j * 0.31) +
        0.034 * cos(a * 9 - j * 0.64) +
        0.031 * sin(31 * x + 18 * z) * cos(29 * y + 8 * z)
    )
  })
  const tape = (x, y, z) => color(0xd8d3bf).multiplyScalar(0.89 + 0.093 * sin(32 * y - 15 * x) + 0.11 * z)
  for (const d of [-1, 1]) {
    m.curl(
      [
        [d * 0.49, -0.873, 0.225],
        [d * 0.328, -1.07, 0.281],
        [0, -1.152, 0.336],
        [d * 0.163, -1.205 + 0.036 * d, 0.237],
        [d * 0.237, -1.267 + 0.058 * d, 0.135],
      ],
      [0.052, 0.064, 0.045, 0.039, 0.007],
      tape,
      23,
      8
    )
  }
  m.oval([0, -1.156, 0.336], [0.074, 0.051, 0.04], 0xc4bdab, [], 14)
  assign(m, start, face.slot)
  placeParts(m, start, face.origin, face.angles, [face.h, face.h, face.h])
}

function watch({ b, face, id }, t) {
  // Eyes pick out the lower bar first, then the chin follows the hand.
  const u = ((t + period - strike + 0.8) % period) - 0.8
  const aim = pulse(u, -0.69, -0.514, 0.26, 0.62)
  const lean = pulse(u, -0.472, -0.031, 0.129, 0.834)
  const flinch = pulse(u, 0, 0.062, 0.112, 0.297)
  const breath = pulse(t % 13, 3.36, face.breathAt, 4.73, 5.51)
  const wander = drift(t, id, 7, 2.93)
  pivot(
    b[face.slot],
    b[0],
    neckJoint,
    0.126 * lean - 0.051 * breath - 0.064 * flinch,
    0.227 * lean + 0.047 * wander,
    -0.063 * lean + 0.044 * flinch,
    0,
    0.012 * breath,
    0.013 * lean
  )
  b[2].copy(b[face.slot])
  expression(
    b,
    face,
    blink(t, id),
    0.16 + 0.64 * aim + 0.14 * wander,
    0.13 - 0.867 * aim,
    0.31 * breath - 0.43 * lean + 0.16 * wander + 0.18 * flinch,
    -0.339 - 0.21 * flinch,
    0.09 + 0.53 * breath,
    0.075 * aim + 0.185 * flinch,
    0.24 * lean - 0.29 * flinch
  )
}

const flesh = (x, y, z) =>
  color(0xd5a680).multiplyScalar(
    0.87 + 0.093 * cos(7 * x - 13 * y) + 0.048 * sin(25 * z + 6 * x) + 0.021 * cos(96 * y + 46 * z)
  )
// The lower arm stays under the shadow of the keyboard.
const shade = (x, y, z) => flesh(x, y, z).lerp(color(0x4d3020), 0.47)
const steel = (x, y, z) =>
  color(0x2d241e).lerp(
    color(0xd8c9a8),
    0.064 +
      0.23 * Math.max(0, cos(69 * z + 0.7)) ** 6 +
      0.027 * sin(14 * y + 3 * x) +
      0.024 * cos(119 * y - 75 * x + 8 * z)
  )

function suspension(m) {
  const arm = sweep(
    m,
    [
      [0.383, 7.68, 1.081, 0.158],
      [0.621, 7.622, 1.352, 0.158],
      [0.762, 7.574, 1.432, 0.145],
      [0.962, 7.487, 1.454, 0.122],
      [1.074, 7.45, 1.465, 0.104, 0.119],
      [1.214, 7.407, 1.48, 0.112, 0.105],
      [1.321, 7.362, 1.5, 0.091, 0.101],
      [1.445, 7.306, 1.521, 0.078, 0.077],
      [...hangerWrist, 0.068, 0.073],
      [1.592, 7.233, 1.543, 0.068, 0.079],
      [1.678, 7.209, 1.551, 0.075, 0.095],
      [1.753, 7.185, 1.556, 0.061, 0.083],
      [1.777, 7.166, 1.552, 0.024, 0.046],
    ],
    flesh,
    18
  )
  modelJoint(arm, 18, 4, false, supporting(), 8)
  bind(arm, 0, 1, (x) => MathUtils.smoothstep(x, 0.68, 1.54))
  const grip = m.shapes.length
  // Four fingers hooked over the bail. The thumb closes from below.
  for (let j = 0; j < 4; j++) {
    const z = 1.489 + j * 0.044,
      x = 1.811 + 0.033 * sin(1.22 * j),
      y = 0.01 * cos(1.3 * j)
    m.curl(
      [
        [1.681, 7.216, z],
        [x - 0.045, 7.204, z],
        [x, 7.158, z],
        [x - 0.003, 7.106 + y, z - 0.005],
        [x - 0.032, 7.091 + y, z - 0.009],
        [x - 0.048, 7.098 + y, z - 0.008],
      ],
      [0.036, 0.027, 0.025, 0.024, 0.019, 0.002],
      flesh,
      22,
      9
    )
    tubeDigit(m.shapes.at(-1), supporting(), 4 - j)
  }
  m.curl(
    [
      [1.592, 7.234, 1.562],
      [1.672, 7.164, 1.614],
      [1.738, 7.139, 1.613],
      [1.779, 7.151, 1.608],
      [1.792, 7.158, 1.597],
    ],
    [0.048, 0.042, 0.032, 0.023, 0.002],
    flesh,
    20,
    10
  )
  tubeDigit(m.shapes.at(-1), supporting(), 0)
  m.oval([1.768, 7.157, 1.633], [0.022, 0.012, 0.006], 0xe8c29d, [0, 0, 0.31], 10)
  m.ring([1.785, 7.035, 1.55], 0.113, 0.015, 0x413025, [0, 0, 0], 32)
  m.rod([1.785, 6.936, 1.55], [1.785, 6.844, 1.55], 0.017, 0.018, brown)
  assign(m, grip, 1)
}

function beater(m) {
  // Local origin is the wrist. The shaft slopes back towards the frame
  // so the far rail takes the impact while the near rail clears it.
  sweep(
    m,
    [
      [0, 0, 0, 0.079],
      [0.063, -0.008, 0.026, 0.104, 0.079],
      [0.151, -0.042, 0.032, 0.116, 0.078],
      [0.209, -0.091, 0.05, 0.086, 0.063],
      [0.231, -0.096, 0.054, 0.052, 0.031],
    ],
    shade,
    16
  )
  nativePalm(m.shapes.at(-1), supporting(), 16)
  const shaft = (x) => [x, -0.65 * x, 0.12885 - 0.066 * x]
  m.rod(shaft(-0.173), shaft(1.525), 0.022, 0.015, steel, 14)
  for (let j = 0; j < 4; j++) {
    const [x, y, z] = shaft(0.085 + j * 0.047)
    m.curl(
      [
        [x - 0.033, y - 0.048, z - 0.084],
        [x + 0.006, y - 0.054, z - 0.012],
        [x + 0.031, y - 0.025, z + 0.032],
        [x + 0.025, y + 0.028, z + 0.039],
        [x - 0.002, y + 0.048, z + 0.014],
        [x - 0.008, y + 0.045, z - 0.008],
      ],
      [0.036, 0.032, 0.028, 0.025, 0.021, 0.007],
      shade,
      24,
      9
    )
    tubeDigit(m.shapes.at(-1), supporting(), j + 1)
  }
  m.curl(
    [
      [0.054, 0.032, 0.041],
      [0.098, 0.056, 0.093],
      [0.143, 0.042, 0.127],
      [0.193, -0.023, 0.137],
      [0.206, -0.042, 0.124],
    ],
    [0.051, 0.045, 0.037, 0.026, 0.004],
    shade,
    20,
    10
  )
  tubeDigit(m.shapes.at(-1), supporting(), 0)
  m.oval([0.183, -0.003, 0.162], [0.026, 0.014, 0.005], 0xbd8562, [0, 0, -0.83], 12)
}

export function triangle(w) {
  const part = (name) => new Model(w, 1540, 758, name)
  const m = part('Треугольник в колёсной лире')
  const origin = [-0.877, 7.514, 1.508]
  studyHead(
    m,
    origin,
    4,
    [0.062, 0.179, 0.223],
    {
      size: 0.286,
      skin: 0xc4936a,
      wig: 0x392319,
      length: 0.19,
    },
    { tension: 0.31, lean: 0.26, flush: 0.14 }
  )
  const face = m.faces[0]
  face.voice = ['sigh', 6.7, 0.084, 13, 0.769, 'silk']
  face.breathAt = 4.16
  coif(m, face)
  const neck = sweep(
    m,
    [
      [-0.773, 7.441, 0.771, 0.229],
      [-0.812, 7.421, 1.12, 0.204, 0.182],
      [...neckJoint, 0.153, 0.167],
      [...origin, 0.154, 0.167],
    ],
    shade,
    20
  )
  bind(neck, 0, face.slot, (_, y, z) => MathUtils.smoothstep(z, 1.14, 1.47))
  suspension(m)
  const forearm = sweep(
    m,
    [
      [0.331, 6.538, 1.091, 0.153],
      [0.547, 6.499, 1.308, 0.133],
      [0.682, 6.451, 1.415, 0.124, 0.129],
      [0.812, 6.429, 1.472, 0.1, 0.105],
      [0.93, 6.402, 1.516, 0.078, 0.083],
      [...beaterWrist, 0.077, 0.08],
    ],
    shade,
    16
  )
  modelJoint(forearm, 16, 2)
  bind(forearm, 0, 14, (x) => MathUtils.smoothstep(x, 0.49, 0.98))
  bind(m.oval(beaterWrist, [0.059, 0.078, 0.079], shade, [], 16), 14)
  assign(m, 0, 0)
  const chest = m.place(wheelScale, -0.147)
  chest.material = w.flesh
  const { b } = attach(w, chest, watch, { face, u: m.u, v: m.v })

  const frame = part('Звенящие кольца')
  // Bent iron with a short flat crown and a gap at the right-hand foot.
  sweep(
    frame,
    [
      [0.459, -1.616, 0, 0.022],
      [-0.474, -1.616, 0, 0.022],
      [-0.521, -1.607, 0, 0.022],
      [-0.541, -1.579, 0, 0.022],
      [-0.537, -1.53, 0, 0.022],
      [-0.139, -0.041, 0, 0.022],
      [-0.126, -0.011, 0, 0.022],
      [-0.091, 0, 0, 0.022],
      [0.091, 0, 0, 0.022],
      [0.123, -0.012, 0, 0.022],
      [0.135, -0.042, 0, 0.022],
      [0.54, -1.594, 0, 0.022],
    ],
    steel,
    14
  )
  const bell = mount(frame, chest, crown)
  const jingles = [
    [-0.447, -0.381],
    [0.097, 0.159, 0.221, 0.37],
  ].map((xs) => {
    const links = part('Кольца треугольника')
    for (const x of xs) links.ring([x, -0.062, 0], 0.091, 0.014, steel, [0, 1.28, x * 0.6], 28)
    return mount(links, bell, [0, -1.616, 0])
  })
  const striker = part('Палочка треугольника')
  beater(striker)
  const stick = mount(striker, chest, beaterWrist)
  const ring = accents(w, 'triangle', bell, period, [strike], [0.455, -1.267, 0])
  w.animate.push((t) => {
    const u = (t + period - strike) % period
    const hit = pulse((u + 0.4) % period, 0.224, 0.4, 0.404, 0.638)
    const lift = pulse(u, 1.672, 2.126, 2.212, 2.395)
    const give = pulse(u, 0, 0.081, 0.107, 0.564)
    // Both forearms soften into the wrist motion. The loop travels with
    // the upper grip while the triangle swings independently below it.
    pivot(
      b[1],
      b[0],
      hangerWrist,
      0.079 * give,
      -0.048 * lift,
      0.097 * lift - 0.059 * give,
      0,
      0.024 * lift
    )
    bell.position.set(...crown).applyMatrix4(b[1])
    const reach = 1 - hit
    const yaw = -0.157 * reach - 0.044 * lift,
      roll = 0.247 * reach + 0.094 * lift,
      dx = -0.022 * reach,
      dy = 0.018 * lift,
      dz = 0.016 * reach
    stick.rotation.set(0, yaw, roll, 'YXZ')
    stick.position.set(beaterWrist[0] + dx, beaterWrist[1] + dy, beaterWrist[2] + dz)
    pivot(b[14], b[0], beaterWrist, 0, yaw, roll, dx, dy, dz)
    bell.rotation.z = 0.048 * sin(u * 13) * exp(-u * 2.8) + 0.024 * lift
    bell.rotation.x = 0.05 * sin(u * 10) * exp(-u * 3)
    for (let j = 0; j < jingles.length; j++) {
      const vibration = u - 0.009 * j
      jingles[j].rotation.x =
        vibration > 0 ? 0.55 * sin(vibration * (21 + j * 5)) * exp(-vibration * 3.8) : 0
    }
    ring(t)
  })
}
