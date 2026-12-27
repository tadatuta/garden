import { TAU, clamp, color } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const { sin, cos } = Math
const charcoal = color(0x171514),
  backlight = color(0x615a42),
  clay = color(0xd9bc78),
  glaze = color(0x25261a)

function hide(x, y, z) {
  const grain = sin(348 * x + 52 * z) * sin(188 * y - 84 * z)
  const wash = sin(36 * x - 17 * y + 24 * z)
  return charcoal.clone().lerp(backlight, clamp(0.12 + 2.2 * y + 0.082 * wash + 0.047 * grain))
}

function vessel(m, sides) {
  // The band's borders follow the uneven wall; the ochre top is shallowly dished.
  const profile = [
    [0.001, -0.14, 0.8],
    [0.036, -0.135, 0.9],
    [0.05, -0.123, 0.95],
    [0.057, -0.116, 1],
    [0.061, -0.108, 0.83],
    [0.074, -0.084, 0],
    [0.085, -0.057, 0],
    [0.09, -0.041, 0.25],
    [0.091, -0.037, 0.9],
    [0.093, -0.028, 1],
    [0.094, -0.007, 1],
    [0.094, 0.002, 0.82],
    [0.093, 0.007, 0.13],
    [0.092, 0.024, 0],
    [0.089, 0.061, 0],
    [0.084, 0.092, 0],
    [0.081, 0.111, 0.08],
    [0.077, 0.119, 0],
    [0.071, 0.117, 0],
    [0.063, 0.109, 0.08],
    [0.041, 0.103, 0.26],
    [0.001, 0.102, 0.31],
  ]
  rings(
    m,
    profile.length,
    sides,
    (row, a) => {
      const [r, y] = profile[row]
      const wobble = 1 + 0.034 * sin(3 * a + 14 * y) + 0.015 * cos(5 * a - 17 * y)
      return [
        r * wobble * sin(a) + y * 0.11,
        y + r * (0.046 * sin(4 * a + 6 * y) + 0.023 * cos(7 * a - 5 * y)),
        0.86 * r * wobble * cos(a) - 0.015 * sin(11 * y),
      ]
    },
    (x, y, z, i) =>
      clay
        .clone()
        .lerp(glaze, profile[Math.floor(i / sides)][2])
        .multiplyScalar(
          0.85 +
            0.96 * y +
            0.08 * sin(37 * x + 10 * y + 15 * z) +
            0.038 * cos(183 * x - 39 * y + 96 * z) +
            0.025 * sin(170 * y)
        )
  )
}

function back(m, sides) {
  sweep(
    m,
    [
      [0.023, 0.049, -0.061, 0.003],
      [0.029, 0.061, -0.052, 0.025, 0.039],
      [0.031, 0.066, -0.036, 0.048, 0.061],
      [0.023, 0.07, -0.014, 0.058, 0.066],
      [0.014, 0.065, 0.008, 0.056, 0.06],
      [0.004, 0.052, 0.031, 0.048, 0.047],
      [-0.005, 0.041, 0.047, 0.041, 0.033],
      [-0.012, 0.031, 0.061, 0.031, 0.021],
      [-0.013, 0.027, 0.069, 0.013, 0.013],
      [-0.013, 0.027, 0.073, 0.001],
    ],
    (x, y, z) => {
      const shoulder = Math.exp(-(((Math.abs(x - 0.012) - 0.027) / 0.019) ** 2))
      return hide(x, y, z).lerp(backlight, clamp((y - 0.069) * 4.5) * shoulder)
    },
    sides,
    [0, 1, 0]
  )
}

function muzzle(m, sides) {
  // Heavy brow around a wedge-shaped face with the snout lowered to the rim.
  sweep(
    m,
    [
      [0.003, 0.009, -0.019, 0.011],
      [0, 0.013, -0.012, 0.03, 0.021],
      [-0.004, 0.01, 0.004, 0.04, 0.026],
      [-0.009, 0.003, 0.021, 0.042, 0.025],
      [-0.013, -0.005, 0.036, 0.035, 0.019],
      [-0.016, -0.016, 0.048, 0.023, 0.015],
      [-0.017, -0.024, 0.052, 0.012, 0.009],
      [-0.017, -0.027, 0.053, 0.002],
    ],
    hide,
    sides,
    [0, 1, 0]
  )
  for (const d of [-1, 1]) {
    const x = -0.009 + 0.033 * d
    m.oval([x, 0.018, 0.015], [0.015, 0.011, 0.014], hide, [0, 0.34 * d, 0], 13)
    m.oval([x + 0.005 * d, 0.019, 0.023], [0.007, 0.006, 0.007], 0x796045, [], 12)
    m.oval([x + 0.006 * d, 0.019, 0.028], [0.004, 0.0045, 0.004], 0x211911, [], 9)
  }
}

function paw(m, stations, reach, spread, toes, sides) {
  sweep(m, stations, hide, sides, [0, 0, 1])
  const [x, y, z, width] = stations.at(-1)
  const [dx, dy, dz] = reach
  for (let i = 0; i < toes; i++) {
    const s = (i - (toes - 1) * 0.5) * spread
    const length = 1 - Math.abs(s / spread) * 0.14
    m.curl(
      [
        [x + s * 0.29, y, z + s * 0.13],
        [x + dx * 0.59 + s * 0.77, y + dy * 0.55, z + dz * 0.57 + s * 0.41],
        [x + dx * length + s, y + dy * length - 0.003, z + dz * length + s * 0.8],
      ],
      [width * 0.49, width * 0.36, 0.0013],
      hide,
      8,
      5
    )
  }
}

export function passenger(w, body) {
  const part = (name) => new Model(w, 1753, 938, name)
  const sides = w.cpu ? 12 : 20

  const pot = part('Полосатый сосуд гонца')
  vessel(pot, w.cpu ? 24 : 48)
  const base = mount(pot, body, [0.305, 2.531, 0.291])
  base.rotation.set(0.032, -0.217, -0.225, 'YXZ')

  // The hips sit on the vessel. The planted feet keep their grip as the
  // animal raises its face and folds back down.
  const feet = part('Лапы спутника гонца')
  paw(
    feet,
    [
      [0.036, 0.183, 0.015, 0.021],
      [0.059, 0.163, 0.025, 0.016],
      [0.065, 0.131, 0.033, 0.01],
      [0.07, 0.117, 0.036, 0.0075],
    ],
    [0.007, -0.02, 0.013],
    0.006,
    3,
    sides
  )
  paw(
    feet,
    [
      [0.061, 0.183, -0.038, 0.023],
      [0.078, 0.173, -0.058, 0.018],
      [0.091, 0.151, -0.057, 0.01],
      [0.082, 0.128, -0.048, 0.006],
    ],
    [0.01, -0.015, -0.003],
    0.006,
    3,
    sides
  )
  paw(
    feet,
    [
      [-0.018, 0.178, -0.044, 0.025],
      [-0.053, 0.198, -0.058, 0.018],
      [-0.068, 0.192, -0.073, 0.008],
      [-0.072, 0.197, -0.08, 0.007],
    ],
    [-0.027, 0.013, -0.001],
    0.008,
    3,
    sides
  )
  mount(feet, base, [0, 0, 0])

  const trunk = part('Спутник гонца')
  back(trunk, sides)
  const crouch = mount(trunk, base, [0, 0.115, -0.021])

  const skull = part('Морда спутника гонца')
  muzzle(skull, sides)
  const face = mount(skull, crouch, [-0.01, 0.043, 0.051])

  const chin = part('Горло спутника гонца')
  chin.oval([-0.004, -0.012, 0.023], [0.028, 0.011, 0.026], hide, [0.72, -0.26, 0], sides)
  const jaw = mount(chin, face, [-0.01, -0.003, 0.007])

  const reach = part('Передняя лапа спутника гонца')
  paw(
    reach,
    [
      [0.006, 0.003, -0.017, 0.018],
      [-0.017, -0.009, -0.001, 0.012],
      [-0.035, -0.016, 0.008, 0.008],
      [-0.048, -0.015, 0.009, 0.0075],
    ],
    [-0.033, -0.009, 0.004],
    0.011,
    3,
    sides
  )
  const forefoot = mount(reach, crouch, [-0.031, 0.047, 0.024])

  const move = (time) => {
    const t = time % 21
    const breath = sin((4 * TAU * t) / 21)
    const flinch = pulse(t, 2.72, 2.99, 3.28, 4.39)
    const look = pulse(t, 6.45, 7.95, 8.59, 10.31)
    const gulp = pulse(t, 16.07, 16.27, 16.33, 16.65)
    crouch.scale.y = 0.865 + 0.029 * breath - 0.088 * flinch + 0.054 * look
    crouch.rotation.x = -0.072 * look + 0.049 * flinch
    face.rotation.set(-0.21 * look + 0.102 * flinch + 0.071 * gulp, 0.315 * look, -0.066 * look, 'YXZ')
    jaw.rotation.x = 0.19 * gulp
    forefoot.rotation.set(0.041 * flinch, -0.101 * flinch + 0.079 * look, -0.088 * flinch)
  }
  move(0)
  w.animate.push(move)
}
