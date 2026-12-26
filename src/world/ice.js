import { costume } from './costume.js'
import p189 from './skaters/p189.js'
import p190 from './skaters/p190.js'
import { Group } from 'three'
import { color } from '../paint.js'
import { mount } from './chorus.js'
import { Model, brown, ivory, gold, ink, cream } from './art.js'
import { person } from './people.js'
import { X, Z } from './map.js'
import { sweep } from './sculpt.js'

// In the middle distance of the panel a single giant skate is used as
// a sledge. The metal runner touches the plane of the ice at both heels.
export function frozenLake(w) {
  for (const [u, v, s, yaw] of [
    [1668, 589, 1.18, 0.129],
    [1544, 591, 0.751, -0.468],
  ]) {
    const m = new Model(w, u, v, 'Конёк на замёрзшем озере')
    sweep(
      m,
      [
        [-2.809, 0.796, 0, 0.008],
        [-2.733, 0.591, 0, 0.078],
        [-2.49, 0.31, 0, 0.131],
        [-2.23, 0.219, 0, 0.153, 0.294],
        [-1.866, 0.221, 0, 0.164, 0.428],
        [0.702, 0.206, 0, 0.164, 0.507],
        [1.791, 0.202, 0, 0.146, 0.464],
        [2.164, 0.261, 0, 0.129, 0.412],
        [2.288, 0.334, 0, 0.071, 0.355],
        [2.301, 0.36, 0, 0.014, 0.077],
      ],
      0xd5a853,
      23
    )
    m.curl(
      [
        [-2.811, 0.768, 0],
        [-2.73, 0.441, 0],
        [-2.431, 0.18, 0],
        [-1.89, 0.071, 0],
        [1.711, 0.071, 0],
        [2.314, 0.196, 0],
      ],
      [0.013, 0.028, 0.05, 0.064, 0.064, 0.018],
      0x9a9987,
      27,
      9
    )
    for (const x of [u === 1544 ? -1.393 : -1.186, 0.824]) {
      m.box([x, 0.38, 0], [0.231, 0.09, 1.14], brown)
      m.curl(
        [
          [x, 0.371, -0.556],
          [x, 0.685, -0.637],
          [x, 0.782, 0],
          [x, 0.691, 0.513],
          [x, 0.372, 0.561],
        ],
        [0.057, 0.048, 0.052, 0.048, 0.06],
        ink,
        24,
        9
      )
      m.ring([x, 0.631, 0.531], 0.083, 0.018, gold, [0, 0, 0])
      for (const d of [-1, 1]) m.oval([x, 0.453, d * 0.56], [0.035, 0.046, 0.031], cream, [], 9)
    }
    for (const d of [-1, 1]) {
      m.curl(
        [
          [-2.609, 0.422, 0.136 * d],
          [-1.685, 0.243, 0.421 * d],
          [0.692, 0.243, 0.491 * d],
          [1.904, 0.242, 0.449 * d],
          [2.246, 0.306, 0.355 * d],
        ],
        [0.021, 0.019, 0.022, 0.025, 0.011],
        ivory,
        24,
        7
      )
      w.block(X(u) + 1.324 * s * d * Math.cos(yaw), Z(v) - 1.324 * s * d * Math.sin(yaw), 0.707 * s)
    }
    const sled = m.place(s, yaw, 0.653, 0)
    const rider = person(
      w,
      u,
      v,
      s * 1.125,
      yaw - Math.PI / 2 + 0.107,
      u === 1668 ? 'bend' : 'sit',
      u === 1668 ? 1 : 4,
      0.372 * s
    )
    const role = u === 1668 ? p189 : p190
    costume(w, rider, role, 15.31, u === 1668 ? 4.28 : 8.54)
    rider.actor.sled = true
    rider.actor.b[27].elements[11] = 3
    // Let the blade run a little in its own groove. Rider and runner
    // share the displacement and stay inside the original collision hull.
    w.animate.push((t) => {
      const slide = 0.123 * s * Math.sin(t * 0.81 + u)
      rider.actor.lurch = Math.sin(t * 0.81 + u)
      sled.position.x = X(u) + slide * Math.cos(yaw)
      sled.position.z = Z(v) - slide * Math.sin(yaw)
      rider.position.x = sled.position.x
      rider.position.z = sled.position.z
    })
  }
  spoonbill(w)
  const m = new Model(w, 1603, 552, 'Следы полозьев')
  // Long cuts with unequal twin tracks. Interrupted chords keep clear
  // of the boats and never climb above the waterline on the banks.
  for (let i = 0; i < 43; i++) {
    const x = Math.sin(18.46 * i) * 14.24,
      z = Math.cos(13.05 * i) * 4.96
    const a = Math.sin(49 * i) * 1.61,
      r = 4.82 + (i % 8) * 1.28
    for (const d of [-1, 1]) {
      const points = []
      for (let j = -6; j <= 6; j++) {
        const t = j * 0.046
        points.push([
          x + r * (Math.sin(a + t) - Math.sin(a)),
          0.011,
          z + (r + 0.082 * d) * (Math.cos(a + t) - Math.cos(a)) + 0.071 * d,
        ])
      }
      m.curl(
        points,
        points.map((p, k) => 0.009 * Math.sin(k * 0.261) + 0.0003),
        i % 3 ? 0x87a1ac : 0xe2d4b6,
        13,
        4
      )
    }
  }
  m.place(1, 0, 0, 0)
}

// Below the yellow skate, Bosch gives a spoonbill a pair of tied shoes,
// a pale bow and four arrows. One blade stays on the ice during the push.
export function spoonbill(w) {
  const u = 1698,
    v = 603,
    rx = 1.55,
    rz = 0.64
  const part = (name) => new Model(w, u, v, name)
  const feathers = (x, y, z) =>
    color(0x634735).multiplyScalar(0.82 + 0.51 * y + 0.09 * Math.sin(x * 54 + z * 39 - y * 18))
  const black = 0x242328,
    steel = 0xb4c8c7
  const trail = part('Двойной росчерк на льду')
  for (const d of [-1, 1]) {
    const pts = []
    for (let j = 0; j <= 88; j++) {
      const a = (2 * Math.PI * j) / 88
      pts.push([(rx + 0.122 * d) * Math.sin(a), 0.008, (rz + 0.122 * d) * Math.cos(a)])
    }
    trail.curl(
      pts,
      pts.map((_, j) => 0.004 + 0.003 * Math.cos(j * 1.27)),
      0x6e828f,
      88,
      4
    )
  }
  trail.place(1, 0, 0, 0)
  const root = new Group()
  root.name = 'Колпица на коньках'
  w.scene.add(root)
  const m = part('Лучник с колчаном')
  sweep(
    m,
    [
      [-0.128, -0.16, 0, 0.018],
      [-0.128, -0.112, 0, 0.154, 0.149],
      [-0.086, 0.031, 0, 0.221, 0.201],
      [-0.024, 0.247, 0, 0.278, 0.196],
      [0.029, 0.476, 0, 0.26, 0.184],
      [0.128, 0.631, 0, 0.184, 0.144],
      [0.198, 0.668, 0, 0.131, 0.118],
      [0.278, 0.685, 0, 0.06],
    ],
    feathers,
    23
  )
  const chest = mount(m, root, [0, 0.741, 0])
  // The near arm hangs almost to the heel. Keep the shafts in the fist
  // while the shoulder rocks and the other hand steadies the bow.
  const wing = part('Крыло со стрелами')
  sweep(
    wing,
    [
      [0.023, 0.106, -0.021, 0.052],
      [-0.045, 0.023, 0.03, 0.164, 0.105],
      [-0.161, -0.19, 0.066, 0.218, 0.131],
      [-0.224, -0.394, 0.076, 0.182, 0.121],
      [-0.326, -0.619, 0.098, 0.141, 0.108],
      [-0.489, -0.823, 0.13, 0.072],
      [-0.53, -0.851, 0.13, 0.031],
    ],
    feathers,
    17
  )
  // Broad overlapping primaries under two shorter rows of coverts.
  const umber = [0x483126, 0x583a29, 0x62452f, 0x714d36]
  const russet = [0x896747, 0x947052, 0x715039, 0x815a3d]
  const mantle = [0xc1a47b, 0x9c7955, 0xb8936b, 0xad8660]
  for (const [row, palette] of [umber, russet, mantle].entries()) {
    for (let j = 0; j < 8; j++) {
      const fan = (j - 3.5) / 3.5
      const x = -0.232 + row * 0.103 + fan * 0.122
      const y = -0.354 + row * 0.191
      const z = 0.183 - 0.053 * fan ** 2 - 0.012 * row
      const length = 0.437 - 0.076 * row - 0.055 * fan ** 2
      sweep(
        wing,
        [
          [x, y + 0.049, z - 0.078, 0.018, 0.012],
          [x - 0.038, y - 0.052, z, 0.047, 0.026],
          [x - 0.091, y - length * 0.53, z + 0.028, 0.046, 0.025],
          [x - 0.183 + fan * 0.019, y - length * 0.87, z + 0.022, 0.031, 0.015],
          [x - 0.232 + fan * 0.017, y - length, z + 0.008, 0.002, 0.002],
        ],
        palette[(j + row) % 4],
        8
      )
    }
  }
  wing.oval([-0.531, -0.831, 0.14], [0.093, 0.076, 0.072], brown, [], 13)
  for (let j = 0; j < 4; j++) {
    const x = -0.589 + j * 0.026
    const dx = -0.446 + j * 0.078
    const dy = 0.815 + j * 0.026
    const shaft = (t, r) => [x + t * dx, -0.861 + dy * t, 0.179, r, 0.008]
    wing.rod(shaft(-0.056), shaft(1), 0.009, 0.006, j < 2 ? 0xb7b19a : ivory, 6)
    sweep(
      wing,
      [shaft(0.804, 0.005), shaft(0.91, 0.026), shaft(0.976, 0.018), shaft(0.983, 0.003)],
      j % 2 ? ivory : 0xc5b895,
      7
    )
    wing.rod(shaft(0.79), shaft(0.81), 0.01, 0.01, brown, 6)
    const y = -0.794 - j * 0.031
    wing.curl(
      [
        [-0.481, y, 0.143],
        [-0.509, y, 0.204],
        [-0.569, y - 0.009, 0.216],
        [-0.612, y - 0.014, 0.186],
      ],
      [0.023, 0.02, 0.018, 0.012],
      0x976c48,
      9,
      6
    )
  }
  wing.curl(
    [
      [-0.591, -0.837, 0.134],
      [-0.637, -0.78, 0.191],
      [-0.574, -0.79, 0.221],
    ],
    [0.034, 0.026, 0.016],
    0xb38964,
    9,
    7
  )
  const arm = mount(wing, chest, [0.077, 0.525, 0.125])

  const bow = part('Костяной лук')
  bow.curl(
    [
      [0.013, -0.076, 0.186],
      [-0.16, -0.286, 0.099],
      [-0.179, -0.194, 0.017],
      [-0.048, -0.023, 0.002],
    ],
    [0.114, 0.089, 0.075, 0.042],
    feathers,
    17,
    11
  )
  const arch = (a) => [1.164 * a, -0.282 * a * a - 0.164 * a, 0]
  const path = Array.from({ length: 25 }, (_, j) => arch(j / 12 - 1))
  bow.curl(
    path,
    path.map((_, j) => 0.025 - 0.0015 * Math.abs(12 - j)),
    cream,
    32,
    8
  )
  for (let j = -6; j <= 6; j++) {
    if (!j) continue
    const a = j / 7
    const [x, y] = arch(a)
    bow.rod([x, y, 0], [x + 0.022 * a, y + 0.066 - 0.035 * Math.abs(a), 0], 0.019, 0.002, ivory, 6)
  }
  for (const d of [-1, 1]) {
    const [x, y] = arch(d)
    bow.curl(
      [arch(d * 0.974), [x, y, 0], [x + d * 0.046, y - d * 0.046, 0]],
      [0.009, 0.013, 0.002],
      ivory,
      7,
      6
    )
  }
  bow.rod(arch(-1), arch(1), 0.005, 0.005, 0xb9ad90, 5)
  bow.rod(arch(-0.104), arch(0.104), 0.032, 0.032, brown, 10)
  bow.oval([0, -0.03, 0.023], [0.084, 0.051, 0.043], brown, [], 11)
  for (let j = 0; j < 4; j++) {
    const x = j * 0.032 - 0.048
    bow.curl(
      [
        [x, -0.034, 0.034],
        [x, 0.032, 0.019],
        [x, 0.032, -0.028],
        [x, -0.012, -0.038],
      ],
      [0.022, 0.021, 0.017, 0.011],
      0xad815a,
      9,
      6
    )
  }
  const grip = mount(bow, chest, [0.01, 0.684, -0.321])
  const h = part('Ложковидный клюв')
  h.oval([0.136, 0, 0], [0.257, 0.164, 0.159], black, [0, 0, -0.18], 25)
  // The upper mandible narrows to a black ribbon before the spatulate tip.
  sweep(
    h,
    [
      [0.186, -0.022, 0, 0.081, 0.125],
      [0.322, -0.038, 0, 0.069, 0.104],
      [0.447, -0.059, 0, 0.038, 0.061],
      [0.705, -0.063, 0, 0.029, 0.047],
      [0.897, -0.076, 0, 0.043, 0.088],
      [1.092, -0.098, 0, 0.075, 0.152],
      [1.223, -0.126, 0, 0.071, 0.135],
      [1.288, -0.162, 0, 0.047, 0.083],
      [1.302, -0.181, 0, 0.002, 0.006],
    ],
    0x18191c,
    21
  )
  for (const d of [-1, 1]) {
    h.oval([0.163, -0.084, d * 0.114], [0.15, 0.043, 0.034], 0xc9c2a3, [0, 0, -0.226], 16)
    h.oval([0.354, -0.027, d * 0.084], [0.033, 0.009, 0.013], ink, [0, 0, -0.175], 11)
    h.curl(
      [
        [0.109, 0.052, d * 0.146],
        [0.194, 0.092, 0.135 * d],
        [0.269, 0.056, 0.114 * d],
      ],
      [0.004, 0.014, 0.002],
      0x534c40,
      10,
      6
    )
    h.oval([0.208, 0.041, d * 0.142], [0.036, 0.036, 0.022], 0x967340, [], 12)
    h.oval([0.212, 0.041, d * 0.153], [0.028, 0.028, 0.021], ink, [], 12)
    h.oval([0.225, 0.052, d * 0.172], [0.008, 0.008, 0.005], ivory, [], 8)
  }
  const head = mount(h, chest, [0.187, 0.659, 0])
  const lower = part('Подклювье колпицы')
  sweep(
    lower,
    [
      [0, 0, 0, 0.039, 0.09],
      [0.144, -0.012, 0, 0.023, 0.061],
      [0.399, -0.014, 0, 0.019, 0.043],
      [0.585, -0.036, 0, 0.023, 0.079],
      [0.792, -0.094, 0, 0.044, 0.136],
      [0.899, -0.117, 0, 0.043, 0.123],
      [0.982, -0.119, 0, 0.003, 0.012],
    ],
    black,
    17
  )
  for (const d of [-1, 1])
    lower.curl(
      [
        [0.592, -0.043, 0.078 * d],
        [0.795, -0.097, 0.135 * d],
        [0.911, -0.118, 0.114 * d],
        [0.973, -0.12, 0.021 * d],
      ],
      [0.003, 0.008, 0.008, 0.002],
      0xafa88e,
      12,
      6
    )
  const jaw = mount(lower, head, [0.296, -0.089, 0])
  // Acoustics measures this voice at [0.3, 1.4, 0] in the anchor frame.
  const throat = new Group()
  throat.position.set(0, -1.48, 0)
  head.add(throat)
  throat.vibration = 0
  root.voiceAnchor = throat
  w.resonators ??= {}
  w.resonators.spoonbill = throat
  const legs = [-1, 1].map((d) => {
    const f = part('Шнурованный конёк')
    f.box([0.057, 0.067, 0], [0.58, 0.049, 0.163], 0xd5a450)
    sweep(
      f,
      [
        [-0.227, 0.052, 0, 0.005],
        [-0.203, 0.032, 0, 0.017, 0.011],
        [-0.16, 0.024, 0, 0.024, 0.011],
        [-0.128, 0.024, 0, 0.024, 0.011],
        [0.241, 0.024, 0, 0.024, 0.011],
        [0.279, 0.024, 0, 0.024, 0.011],
        [0.349, 0.033, 0, 0.019, 0.011],
        [0.408, 0.061, 0, 0.015, 0.009],
        [0.448, 0.113, 0, 0.002],
      ],
      steel,
      12
    )
    sweep(
      f,
      [
        [-0.213, 0.129, 0, 0.029, 0.036],
        [-0.164, 0.174, 0, 0.084, 0.071],
        [-0.071, 0.192, 0, 0.116, 0.089],
        [0.05, 0.161, 0, 0.088, 0.085],
        [0.223, 0.141, 0, 0.048, 0.079],
        [0.263, 0.129, 0, 0.006, 0.012],
      ],
      black,
      13
    )
    for (let j = 0; j < 3; j++) {
      const x = -0.133 + j * 0.144
      f.curl(
        [
          [x, 0.076, -0.09],
          [x + 0.027, 0.189, -0.076],
          [x + 0.046, 0.309 - j * 0.054, 0],
          [x + 0.027, 0.189, 0.079],
          [x, 0.076, 0.09],
        ],
        [0.006, 0.009, 0.009, 0.008, 0.006],
        ivory,
        13,
        5
      )
      f.oval([x, 0.07, 0.082], [0.018, 0.018, 0.009], ink, [], 7)
    }
    const skate = mount(f, root, [0, 0, 0])
    function segment(name, r) {
      const a = part(name)
      sweep(
        a,
        [
          [0, 0, 0, r],
          [0.25, 0, 0, r * 1.13],
          [0.55, 0, 0, r],
          [0.91, 0, 0, r * 0.743],
          [1, 0, 0, r * 0.68],
        ],
        feathers,
        15
      )
      a.oval([1, 0, 0], [0.137, r * 0.681, r * 0.684], feathers, [], 13)
      const p = mount(a, root, [0, 0, 0])
      return (x, y, x1, y1) => {
        p.position.set(x, y, d * 0.117)
        p.scale.x = Math.hypot(x1 - x, y1 - y)
        p.rotation.z = Math.atan2(y1 - y, x1 - x)
      }
    }
    const thigh = segment('Бедро лучника', 0.127),
      leg = segment('Голень лучника', 0.086)
    return (t, h) => {
      const kick = d * Math.sin(t),
        lift = Math.max(0, d * Math.cos(t))
      const x = kick * (0.368 + 0.042 * Math.cos(t / 3)) - 0.12,
        y = 0.206 + 0.124 * lift * lift
      skate.position.set(x, y - 0.206, d * 0.117)
      skate.rotation.y = d * 0.185 * lift
      skate.rotation.z = -0.148 * lift * lift
      // Two-link inverse kinematics, with the knee on the forward side.
      const dx = x + 0.108,
        dy = y - h,
        len = Math.hypot(dx, dy)
      const reach = Math.sqrt(Math.max(0, 0.409 ** 2 - (len * 0.5) ** 2))
      const kx = (x - 0.108) * 0.5 - (dy * reach) / len,
        ky = (h + y) * 0.5 + (dx * reach) / len
      thigh(-0.108, h, kx, ky)
      leg(kx, ky, x, y)
    }
  })
  function glide(t) {
    const a = t * 0.743,
      phase = a * 6
    root.position.set(X(u) + rx * Math.sin(a), 0, Z(v) + rz * Math.cos(a))
    root.rotation.y = Math.atan2(rz * Math.sin(a), rx * Math.cos(a))
    const bend = Math.sin(a) ** 4
    const h = 0.755 - 0.038 * Math.cos(2 * phase) - 0.032 * bend
    chest.position.y = h
    chest.rotation.z = -0.139 + 0.045 * Math.sin(2 * phase)
    chest.rotation.x = -0.119 * bend - 0.066 * Math.cos(phase)
    arm.rotation.z = -0.084 + 0.109 * Math.sin(phase - 0.34)
    grip.rotation.z = 0.027 * Math.sin(phase + 0.61)
    head.rotation.y = 0.212 * Math.sin(0.84 * t) + 0.16 * bend
    head.rotation.z = 0.036 * Math.cos(2 * phase - 0.7) + 0.064 * throat.vibration
    jaw.rotation.z = -0.009 - 0.143 * throat.vibration
    for (const step of legs) step(phase, h)
  }
  glide(0)
  w.animate.push(glide)
}
