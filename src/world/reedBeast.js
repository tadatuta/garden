import { Group } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { Model } from './art.js'
import { mount, resonator } from './chorus.js'
import { blink, pulse } from './rig.js'
import { rings, sweep } from './sculpt.js'

const period = 9.6
const raspAt = 8.24
const drumCycle = 4.8
const blows = [1.185, 2.386, 4.797]

export function reedBeast(w, parent) {
  const part = (name) => new Model(w, 1593, 760, name)
  const sides = w.cpu ? 14 : 28
  const black = color(0x201c16)
  const umber = color(0x514534)
  const olive = color(0x555644)
  const amber = color(0xb48c43)
  const straw = color(0xf0cf72)
  const pelt = (x, y, z) => {
    const stroke = 0.15 * Math.sin(39 * x + 6 * y + 12 * z + Math.sin(19 * z))
    const streak = Math.max(0, Math.sin(82 * x - 8 * y + 19 * z)) ** 6
    const light = clamp(0.24 + 0.19 * Math.sin(8 * x + 6 * z) + stroke + 0.09 * streak)
    return black
      .clone()
      .lerp(umber, light)
      .lerp(olive, 0.21 * clamp(3 * y))
  }
  const muzzle = (x, y, z) => {
    const lip = clamp(4.1 * (z - 0.086))
    const light = 0.36 + 0.29 * Math.cos(34 * y + 8 * x) + 0.13 * Math.sin(86 * x + 24 * y)
    return pelt(x, y, z).lerp(amber, lip * light)
  }
  const horn = (x, y, z) =>
    amber.clone().lerp(straw, clamp(0.46 + 0.22 * Math.cos(83 * x + 53 * y + 13 * z)))

  // Curved belly tracks the crown of the barrel. The shoulders stay behind
  // the blue lid and the neck continues along its far side.
  const trunk = part('Спина зверя на барабане')
  const back = [
    [-0.645, 0.09, 0.09, 0.001, 0.001],
    [-0.61, 0.09, 0.126, 0.155, 0.077],
    [-0.52, 0.025, 0.157, 0.28, 0.138],
    [-0.416, -0.066, 0.151, 0.296, 0.153],
    [-0.31, -0.144, 0.127, 0.263, 0.139],
    [-0.207, -0.211, 0.127, 0.226, 0.14],
    [-0.089, -0.248, 0.121, 0.181, 0.134],
    [0.045, -0.286, 0.141, 0.163, 0.153],
    [0.18, -0.296, 0.142, 0.157, 0.143],
    [0.324, -0.28, 0.14, 0.142, 0.129],
    [0.48, -0.272, 0.191, 0.129, 0.125],
    [0.641, -0.287, 0.207, 0.105, 0.096],
    [0.7, -0.287, 0.211, 0.024, 0.04],
  ]
  rings(
    trunk,
    back.length,
    sides,
    (j, a) => {
      const [z, x, y, r, h] = back[j]
      const round = 1 + 0.05 * Math.cos(3 * a + z * 7) + 0.022 * Math.sin(9 * a - 12 * z)
      const px = x - r * Math.sin(a) * round
      return [px, y + h * Math.cos(a) * round - 0.025 * px, z]
    },
    pelt
  )
  // Sharp, low relief continues the broken ochre marks on the dark back.
  for (let i = 0; i < 14; i += w.cpu ? 2 : 1) {
    const t = i / 14
    const z = -0.535 + 0.665 * t
    const x = 0.021 - 0.466 * t + 0.15 * t * t
    const y = 0.269 + 0.022 * Math.sin(i * 0.73)
    const lean = 0.052 + 0.036 * Math.sin(i * 1.37)
    trunk.curl(
      [
        [x + 0.039, y - 0.027, z + 0.087],
        [x, y, z + 0.047],
        [x - 0.024, y + 0.016, z],
        [x - 0.043, y + lean, z - 0.054],
      ],
      [0.021, 0.018, 0.012, 0.001],
      (px, py, pz) => pelt(px, py, pz).lerp(amber, 0.22 * clamp((py - y + 0.008) * 27)),
      w.cpu ? 7 : 11,
      6
    )
  }
  const chest = mount(trunk, parent, [0, 2, 0])

  const legs = part('Лапы зверя на барабане')
  const joints = [
    [0.028, 2.178, -0.49, 0.116, 0.112],
    [0.174, 2.225, -0.557, 0.116, 0.1],
    [0.337, 2.241, -0.565, 0.093, 0.072],
    [0.479, 2.223, -0.548, 0.074, 0.064],
    [0.541, 2.16, -0.532, 0.066, 0.066],
    [0.574, 2.052, -0.519, 0.06, 0.058],
    [0.621, 1.926, -0.51, 0.047, 0.048],
    [0.704, 1.789, -0.49, 0.033, 0.035],
    [0.735, 1.718, -0.476, 0.024, 0.032],
  ]
  const legDye = (x, y, z) =>
    pelt(x, y - 2, z)
      .lerp(olive, 0.33)
      .lerp(amber, 0.83 * clamp((1.94 - y) * 3.5))
  sweep(legs, joints, legDye, sides)
  sweep(
    legs,
    [
      [-0.307, 2.13, 0.063, 0.096, 0.085],
      [-0.403, 2.112, 0.125, 0.091, 0.081],
      [-0.525, 2.056, 0.11, 0.064, 0.058],
      [-0.624, 1.962, 0.037, 0.046, 0.041],
      [-0.672, 1.843, 0.018, 0.029, 0.027],
      [-0.681, 1.762, 0.067, 0.018, 0.02],
      [-0.683, 1.741, 0.087, 0.002, 0.003],
    ],
    legDye,
    sides
  )
  // Splayed toes follow the circular shell rather than a flat tangent.
  const fingers = [
    [
      [0.735, 1.727, -0.478],
      [0.763, 1.663, -0.53],
      [0.84, 1.558, -0.638],
      [0.89, 1.481, -0.622],
    ],
    [
      [0.733, 1.729, -0.476],
      [0.788, 1.636, -0.445],
      [0.849, 1.542, -0.388],
      [0.932, 1.379, -0.424],
    ],
    [
      [0.735, 1.727, -0.473],
      [0.765, 1.651, -0.406],
      [0.812, 1.595, -0.324],
      [0.849, 1.546, -0.357],
    ],
  ]
  for (let i = 0; i < fingers.length; i++) {
    const digit = fingers[i]
    legs.curl(digit, [0.022, 0.019, 0.012, 0.004], horn, w.cpu ? 12 : 22, 8)
    const [x, y, z] = digit[3]
    legs.curl(
      [
        [x - 0.005, y + 0.011, z + 0.008],
        [x + 0.012, y - 0.023, z - 0.014],
        [x + 0.017, y - 0.041, z - 0.008],
      ],
      [0.008, 0.006, 0.001],
      0xc7ad6b,
      9,
      6
    )
  }
  mount(legs, parent, [0, 0, 0])

  const skull = new Group()
  skull.name = 'Морда зверя на барабане'
  parent.add(skull)
  const head = part('Голова и оскал')
  const profile = [
    [-0.239, 0.015, 0.048, 0.05],
    [-0.191, 0.019, 0.126, 0.097],
    [-0.127, 0.045, 0.177, 0.132],
    [-0.034, 0.053, 0.201, 0.146],
    [0.05, 0.043, 0.194, 0.139],
    [0.118, 0.043, 0.163, 0.112],
    [0.16, 0.027, 0.142, 0.081],
    [0.184, 0.014, 0.107, 0.054],
    [0.198, 0.009, 0.057, 0.021],
    [0.204, 0.005, 0.002, 0.003],
  ]
  rings(
    head,
    profile.length,
    sides,
    (j, a) => {
      const [z, y, r, h] = profile[j]
      const scallop = 1 + 0.052 * Math.cos(5 * a) + 0.029 * Math.sin(3 * a + z * 16)
      return [-r * Math.sin(a) * scallop, y + h * Math.cos(a) * scallop, z]
    },
    pelt
  )
  const lids = []
  for (const d of [-1, 1]) {
    sweep(
      head,
      [
        [d * 0.17, 0.056, 0.07, 0.039, 0.04],
        [d * 0.129, 0.031, 0.137, 0.058, 0.048],
        [d * 0.087, 0.014, 0.181, 0.058, 0.038],
        [d * 0.038, 0.005, 0.208, 0.039, 0.024],
        [d * 0.008, -0.003, 0.213, 0.005, 0.007],
      ],
      muzzle,
      sides,
      [0, 1, 0]
    )
    head.oval([d * 0.105, 0.084, 0.136], [0.056, 0.037, 0.032], 0x1c1a15, [0, 0, d * -0.21], sides)
    head.curl(
      [
        [d * 0.043, 0.11, 0.155],
        [d * 0.084, 0.122, 0.157],
        [d * 0.133, 0.114, 0.145],
        [d * 0.172, 0.092, 0.115],
      ],
      [0.012, 0.017, 0.02, 0.003],
      (x, y, z) => pelt(x, y, z).lerp(amber, 0.19),
      15,
      8
    )
    const eye = part('Глаз зверя')
    eye.oval([0, 0, 0], [0.026, 0.019, 0.009], 0xe6c66f, [0, 0, d * -0.16], sides)
    eye.oval([-0.004 + d * 0.002, -0.001, 0.007], [0.006, 0.014, 0.004], 0x231b12, [0, 0, 0.13], 12)
    eye.oval([0.005, 0.008, 0.009], [0.004, 0.004, 0.002], 0xf1e1a3, [], 9)
    lids.push(mount(eye, skull, [d * 0.105, 0.085 - 0.005 * d, 0.169]))
    head.oval([d * 0.03, 0.005, 0.22], [0.031, 0.019, 0.024], muzzle, [0, d * -0.18, d * 0.19], sides)
    head.oval([d * 0.027, 0.003, 0.241], [0.013, 0.008, 0.005], 0x241d15, [0, d * 0.25, d * 0.24], 14)
    head.curl(
      [
        [d * 0.061, -0.007, 0.218],
        [d * 0.066, -0.038, 0.223],
        [d * 0.054, -0.069, 0.217],
        [d * 0.049, -0.077, 0.21],
      ],
      [0.014, 0.012, 0.006, 0.001],
      horn,
      16,
      9
    )
    head.curl(
      [
        [d * 0.023, -0.004, 0.23],
        [d * 0.022, -0.029, 0.234],
        [d * 0.018, -0.043, 0.226],
      ],
      [0.008, 0.007, 0.001],
      0xd2ae60,
      11,
      8
    )
  }
  mount(head, skull, [0, 0, 0])

  const mouth = part('Нёбо и нижняя челюсть')
  const rim = [
    [0.071, 0.074, -0.025, 0x221b17],
    [0.132, 0.111, 0.033, 0x352820],
    [0.118, 0.111, 0.072, 0x635030],
    [0.109, 0.107, 0.086, 0xb6964f],
    [0.097, 0.089, 0.082, 0x675030],
    [0.084, 0.076, 0.048, 0x31191a],
    [0.059, 0.052, 0.009, 0x1f1012],
    [0.001, 0.001, -0.008, 0x100b0c],
  ]
  rings(
    mouth,
    rim.length,
    sides,
    (j, a) => {
      const [r, h, z] = rim[j]
      const c = Math.cos(a)
      const x = -r * Math.sin(a) * (1 + 0.17 * c)
      return [x, -0.102 + h * c - 0.07 * x, z - 1.8 * x * x + 0.009 * c]
    },
    (x, y, z, i) => {
      const dye = color(rim[Math.floor(i / sides)][3])
      return dye.multiplyScalar(0.9 + 0.13 * Math.sin(44 * x - 18 * y) + 0.12 * clamp(-8 * y))
    }
  )
  mouth.oval([-0.008, -0.151, 0.038], [0.048, 0.019, 0.033], 0x613527, [0, 0, -0.19], 15)
  for (const [x, h] of [
    [-0.073, 0.036],
    [-0.043, 0.028],
    [0.025, 0.02],
    [0.066, 0.032],
  ]) {
    const y = -0.185 + 0.31 * Math.abs(x)
    mouth.curl(
      [
        [x, y, 0.072],
        [x + 0.004, y + h * 0.6, 0.078],
        [x + 0.007, y + h, 0.072],
      ],
      [0.011, 0.007, 0.001],
      horn,
      10,
      7
    )
  }
  const jaw = mount(mouth, skull, [0, 0.008, 0.128])

  const whiskers = []
  for (const d of [-1, 1]) {
    const hairs = part('Жёлтые усы')
    for (const i of w.cpu ? [0, 2, 3, 5] : [0, 1, 2, 3, 4, 5]) {
      const dy = i * 0.012 - 0.032
      const length = 0.203 + 0.067 * Math.sin(i * 1.27 + 1 + d * 0.21)
      const swing = (i - 2.7) * 0.029
      // The near fan comes forward over the rim of the hatch.
      const forward = d > 0 ? 0.167 : 0
      hairs.curl(
        [
          [0, dy * 0.35, 0],
          [d * 0.062, dy * 0.57 + swing * 0.13, 0.013],
          [d * length * 0.66, dy * 0.82 + swing * 0.7, 0.013 + 0.043 * Math.sin(i + d) + 0.44 * forward],
          [d * length, dy + swing, -0.014 + 0.054 * Math.sin(i + d) + forward],
        ],
        [0.004, 0.0042, 0.0028, 0.00055],
        (x, y, z) => horn(x, y, z).multiplyScalar(0.98 - 1.13 * Math.abs(x)),
        w.cpu ? 12 : 22,
        6
      )
    }
    whiskers.push(mount(hairs, skull, [d * 0.08, 0.014, 0.19]))
  }

  const source = resonator(w, 'drumBeast', skull, [0, -0.067, 0.222])
  source.voiceCue = [period, raspAt]
  function animate(t) {
    const beat = t % drumCycle
    let flinch = 0
    for (const at of blows) {
      const since = ((beat - at + drumCycle + 0.09) % drumCycle) - 0.09
      flinch += pulse(since, -0.025, 0.063, 0.078, 0.33)
    }
    const dt = (t % period) - raspAt
    const rasp = pulse(dt, -0.19, 0.03, 0.27, 0.77)
    const inhale = pulse(dt, -0.69, -0.35, -0.18, 0.02)
    const rumble = rasp * Math.sin(t * 47)
    const breath = Math.sin(t * 2.71 + 0.6)
    const peek = pulse(t % 13.3, 4.52, 5.22, 5.63, 6.24)
    chest.scale.y = 1 + 0.019 * breath + 0.087 * inhale - 0.056 * flinch
    skull.position.set(
      -0.291 - 0.012 * flinch,
      2.231 + 0.01 * breath + 0.015 * inhale - 0.025 * flinch,
      0.711 - 0.011 * flinch
    )
    skull.rotation.set(
      0.016 + 0.079 * flinch - 0.081 * rasp,
      0.105 - 0.107 * peek,
      -0.043 - 0.026 * rasp + 0.057 * flinch
    )
    // Swing the lip and lower teeth together about a fixed hinge behind
    // the cheek. The upper rim tucks into the muzzle as the jaw closes.
    const shut = 0.17 * (1 - rasp) + 0.22 * flinch - 0.019 * rumble - 0.037 * breath
    jaw.rotation.x = -0.81 * shut
    const c = Math.cos(jaw.rotation.x) - 1,
      s = Math.sin(jaw.rotation.x)
    jaw.position.y = 0.008 + 0.18 * c - 0.19 * s
    jaw.position.z = 0.128 + 0.18 * s + 0.19 * c
    const close = Math.max(blink(t, 1593), 0.71 * flinch)
    for (let i = 0; i < lids.length; i++) {
      lids[i].scale.y = 1 - 0.91 * close
      whiskers[i].rotation.x = 0.052 * breath + 0.095 * rumble + 0.12 * flinch
      whiskers[i].rotation.z = (2 * i - 1) * (0.067 * rasp + 0.05 * flinch)
    }
  }
  animate(0)
  w.animate.push(animate)
  return skull
}
