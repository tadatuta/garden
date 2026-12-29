import { penitent } from './costume.js'
import p189 from './skaters/p189.js'
import { fracture } from './skaters/fracture.js'
import { balance, hold, accents } from './skaters/balance.js'
import { Group, Vector3 } from 'three'
import { color } from '../paint.js'
import { mount } from './chorus.js'
import { Model, brown, ivory, gold, ink, cream } from './art.js'
import { person } from './people.js'
import { X, Z } from './map.js'
import { sweep } from './sculpt.js'

// In the middle distance of the panel a single giant skate is used as
// a sledge. The metal runner touches the plane of the ice at both heels.
export function frozenLake(w) {
  const u = 1668,
    v = 589,
    s = 1.18,
    yaw = 0.129
  {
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
    // Two continuous iron runners curl up over the ochre plank.
    // The rear yoke pulls taut in the man's hands, behind his knees.
    for (const d of [-1, 1]) {
      const pts = [
        [-1.24, 0.258, 0.451 * d],
        [-0.901, 0.791, 0.454 * d],
        [-0.692, 0.841, 0.455 * d],
        [1.764, 0.876, 0.455 * d],
        [2.127, 0.789, 0.441 * d],
        [2.032, 0.252, 0.424 * d],
      ]
      m.curl(pts, [0.028, 0.019, 0.014, 0.014, 0.019, 0.026], 0x594f42, 38, 8)
      m.curl(
        pts.map(([x, y, z]) => [x, y + 0.012, z]),
        pts.map(() => 0.006),
        0xc8bd97,
        38,
        6
      )
      m.curl(
        [
          [0.879, 0.214, 0.469 * d],
          [0.929, 0.668, 0.458 * d],
          [0.902, 0.862, 0.454 * d],
        ],
        [0.026, 0.017, 0.012],
        ink,
        12,
        7
      )
      m.oval([0.88, 0.223, 0.475 * d], [0.119, 0.11, 0.022], ivory, [], 13)
      for (const [x, y, z] of [pts[0], pts.at(-1), [0.88, 0.223, 0.503 * d]]) {
        m.oval([x, y, z], [0.041, 0.041, 0.034], ink, [], 9)
        m.oval([x - 0.008, y + 0.007, z + 0.026 * d], [0.023, 0.023, 0.013], gold, [], 9)
      }
      const h = [0.069, 1.124, 0.338 * d]
      m.rod([1.895, 0.866, 0.451 * d], h, 0.011, 0.015, 0x867660, 9)
      m.rod(h, [0.071, 0.298, 0.354 * d], 0.009, 0.007, 0x524938, 8)
      m.rod([0.069, 1.124, 0.263 * d], [0.069, 1.124, 0.419 * d], 0.019, 0.018, brown, 10)
      m.ring(h, 0.035, 0.009, gold, [0, 0, 0], 12)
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
    const rider = person(w, u, v, s * 1.125, yaw - Math.PI / 2, 'bend', 1, 0.372 * s)
    rider.scale.setScalar(s * 1.125)
    penitent(w, rider, p189, 15.31, 4.28)
    const a = rider.actor
    a.sled = true
    a.stride = {
      weight: 0,
      feet: a.body.legs.map(({ d }) => ({ x: 0, y: -0.012, z: d < 0 ? 0.103 : -0.061, pitch: 0 })),
    }
    balance(a, [0.06, 0.15, 1.12])
    const grips = a.body.arms.map((arm) =>
      hold(
        a,
        arm,
        [(0.338 * arm.d) / 1.125, (1.124 - 0.372) / 1.125, -0.069 / 1.125],
        [0, -0.18, -1],
        [arm.d * 0.79, -0.62, 0.64]
      )
    )
    a.ice.grips = grips
    ;(w.afterHands ??= []).push((t) => {
      if (a.last === t) for (const bar of grips) bar.place()
    })
    const sound = accents(w, a, [
      [-0.31, 'skate', sled, [-1.35, 0.011, 0]],
      [-0.072, 'buckle', sled, [0.069, 1.124, 0.338]],
    ])
    // Let the blade run a little in its own groove. Rider and runner
    // share the displacement and stay inside the original collision hull.
    w.animate.push((t) => {
      const slide = 0.123 * s * Math.sin(t * 0.81 + u)
      a.ice.beat = t * 0.81 + u
      a.lurch = Math.sin(a.ice.beat)
      sled.position.x = X(u) + slide * Math.cos(yaw)
      sled.position.z = Z(v) - slide * Math.sin(yaw)
      rider.position.x = sled.position.x
      rider.position.z = sled.position.z
      sound(t)
    })
  }
  fracture(w)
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
      if (points.some(([x, , z]) => Math.hypot((x + 5.18) / 2.01, (z - 4.68) / 1.33) < 1)) continue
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

export function spoonbill(w) {
  const u = 1698,
    v = 603,
    rx = 1.55,
    rz = 0.64,
    dark = 0x221b14,
    horn = 0x191a17
  const part = (name) => new Model(w, u, v, name)
  const sides = w.cpu ? 12 : 24
  const pigment =
    (hex, grain, amplitude = 0.12) =>
    (x, y, z) =>
      color(hex).multiplyScalar(
        1 + amplitude * Math.sin(grain(x, y, z)) + 0.045 * Math.sin(97 * x + 51 * z)
      )
  const plumage = (x, y, z) => {
    const stroke = Math.sin(71 * (x - 0.38 * y) + 32 * z) + 0.32 * Math.sin(132 * x - 20 * y)
    const shoulder = Math.exp(-((x - 0.38 * y + 0.067) ** 2 * 76 + (y - 0.65) ** 2 * 22))
    return color(0x3e2819)
      .lerp(color(0xaaa083), 0.89 * shoulder)
      .multiplyScalar(0.89 + 0.14 * stroke)
  }
  const wingDye = (x, y, z) => plumage(x + 0.17, y + 0.57, z + 0.13)
  const keratin = pigment(horn, (x, y, z) => 9 * x + 83 * z - 36 * y, 0.18)
  const leather = pigment(0x221e18, (x, y, z) => 42 * x + 61 * y + 29 * z)
  const iron = pigment(0x999f8e, (x, y) => 7 * x + 65 * y, 0.19)
  const ash = pigment(0x9a8250, (x, y, z) => 6 * x + 89 * y + 104 * z, 0.2)
  const antler = pigment(0xcac3a1, (x, y, z) => 19 * x + 61 * y + 89 * z)

  const trail = part('Двойной росчерк на льду')
  for (const d of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const angles = Array.from({ length: 7 }, (_, k) => ((j + 0.075 * d) * Math.PI) / 4 + k * 0.105)
      const points = angles.map((a) => [
        (rx + 0.14 * d) * Math.sin(a),
        0.006,
        (rz + 0.14 * d) * Math.cos(a),
      ])
      trail.curl(points, [0.0005, 0.002, 0.004, 0.003, 0.001, 0.0004], 0x5e737c, 10, 4)
    }
  }
  trail.place(1, 0, 0, 0)

  const root = new Group()
  root.name = 'Колпица на коньках'
  w.scene.add(root)
  const body = part('Лучник с колчаном')
  sweep(
    body,
    [
      [-0.194, -0.233, 0, 0.012],
      [-0.188, -0.168, 0, 0.096, 0.1],
      [-0.146, -0.055, 0, 0.156, 0.181],
      [-0.103, 0.128, 0, 0.213, 0.216],
      [-0.065, 0.314, 0, 0.218, 0.207],
      [0.003, 0.478, 0, 0.204, 0.18],
      [0.113, 0.594, 0, 0.178, 0.151],
      [0.242, 0.642, 0, 0.143, 0.129],
      [0.354, 0.681, 0, 0.103, 0.091],
      [0.421, 0.697, 0, 0.029],
    ],
    plumage,
    sides
  )
  const chest = mount(body, root, [0, 0.755, 0])

  const wing = part('Крыло со стрелами')
  const quills = sweep(
    wing,
    [
      [0.089, 0.048, -0.034, 0.012],
      [0.02, 0.016, 0.001, 0.112, 0.074],
      [-0.081, -0.111, 0.049, 0.143, 0.087],
      [-0.172, -0.281, 0.067, 0.157, 0.095],
      [-0.235, -0.429, 0.075, 0.145, 0.089],
      [-0.32, -0.614, 0.091, 0.107, 0.071],
      [-0.467, -0.772, 0.103, 0.066, 0.053],
      [-0.515, -0.821, 0.114, 0.027, 0.033],
    ],
    wingDye,
    sides
  )
  // The mantle fibres follow the folded wing's surface down to the hand.
  const surface = quills.attributes.position
  for (let j = -sides / 4 + 1; j < sides / 4; j++) {
    const stride = j < 0 ? 1 : 0
    const points = Array.from({ length: 5 }, (_, k) => {
      const ring = (j + sides + stride * Math.floor(k / 2)) % sides
      const i = (k + 1) * sides + ring
      return [surface.getX(i), surface.getY(i), surface.getZ(i) + 0.003]
    })
    wing.curl(points, [0.0008, 0.004, 0.003, 0.0017, 0.0005], wingDye, 11, 5)
  }
  wing.oval([-0.512, -0.816, 0.11], [0.067, 0.057, 0.056], dark, [], 13)
  for (let j = 0; j < 4; j++) {
    const x = -0.541 + j * 0.022
    const dx = -0.36 + j * 0.077
    const dy = 0.93 + j * 0.018
    const shaft = (t, r) => [x + t * dx, -0.847 + dy * t, 0.149 + j * 0.013, r, 0.008]
    wing.rod(shaft(-0.026), shaft(1), 0.004, 0.005, 0xb8b39b, 6)
    sweep(
      wing,
      [shaft(0.805, 0.003), shaft(0.879, 0.013), shaft(0.949, 0.015), shaft(0.996, 0.002)],
      j % 2 ? 0xd7cfaf : 0xbcb698,
      8
    )
    const y = -0.781 - j * 0.018
    wing.curl(
      [
        [-0.476, y, 0.122],
        [-0.502, y + 0.006, 0.17],
        [-0.558, y - 0.006, 0.165],
      ],
      [0.016, 0.017, 0.006],
      leather,
      8,
      5
    )
  }
  const arm = mount(wing, chest, [0.081, 0.486, 0.14])

  const bow = part('Костяной лук')
  bow.curl(
    [
      [-0.238, -0.409, 0.148],
      [-0.161, -0.291, 0.082],
      [-0.033, -0.181, 0.036],
      [0.012, -0.112, 0.014],
    ],
    [0.08, 0.073, 0.051, 0.036],
    plumage,
    16,
    9
  )
  const arch = (a) => [1.33 * a - 0.326, -0.365 * a * a - 0.394 * a, 0]
  const path = Array.from({ length: 25 }, (_, j) => arch(j / 12 - 1))
  bow.curl(
    path,
    path.map((_, j) => 0.021 - 0.0012 * Math.abs(12 - j)),
    antler,
    35,
    8
  )
  for (let j = -6; j <= 6; j++) {
    const a = j / 7,
      [x, y] = arch(a)
    bow.rod([x, y, 0], [x + 0.014 * a, y + 0.049 - 0.019 * Math.abs(a), 0], 0.014, 0.004, antler, 6)
  }
  const left = arch(-1),
    right = arch(1)
  for (const [d, [x, y]] of [
    [-1, left],
    [1, right],
  ])
    bow.curl(
      [arch(d * 0.964), [x, y, 0], [x + d * 0.055, y + 0.038, 0]],
      [0.01, 0.009, 0.002],
      antler,
      8,
      5
    )
  bow.rod(left, right, 0.004, 0.004, 0xb3ae94, 5)
  bow.oval([0.02, -0.117, 0.014], [0.062, 0.035, 0.036], dark, [], 11)
  for (let j = 0; j < 4; j++) {
    const x = j * 0.025 - 0.019
    bow.curl(
      [
        [x, -0.127, 0.036],
        [x, -0.086, 0.023],
        [x, -0.087, -0.022],
      ],
      [0.017, 0.016, 0.009],
      leather,
      8,
      6
    )
  }
  const grip = mount(bow, chest, [0.224, 0.868, -0.228])

  const bill = part('Ложковидный клюв')
  bill.oval([0.105, 0.006, 0], [0.287, 0.171, 0.167], keratin, [0, 0, -0.16], 25)
  sweep(
    bill,
    [
      [0.173, -0.026, 0, 0.082, 0.128],
      [0.355, -0.062, 0, 0.062, 0.104],
      [0.502, -0.085, 0, 0.029, 0.065],
      [0.727, -0.091, 0, 0.023, 0.055],
      [0.933, -0.099, 0, 0.031, 0.079],
      [1.115, -0.118, 0, 0.05, 0.142],
      [1.262, -0.132, 0, 0.048, 0.169],
      [1.382, -0.159, 0, 0.036, 0.12],
      [1.44, -0.178, 0, 0.004, 0.018],
    ],
    keratin,
    sides
  )
  for (const d of [-1, 1]) {
    bill.curl(
      [
        [-0.123, -0.059, d * 0.082],
        [-0.057, -0.096, d * 0.116],
        [0.069, -0.119, d * 0.125],
        [0.208, -0.126, d * 0.127],
        [0.36, -0.114, d * 0.087],
        [0.493, -0.105, d * 0.056],
      ],
      [0.002, 0.009, 0.016, 0.009, 0.004, 0.001],
      0xb2ae94,
      17,
      7
    )
    bill.oval([0.342, -0.027, d * 0.09], [0.035, 0.008, 0.009], dark, [0, 0, -0.17], 11)
    bill.oval([0.075, 0.042, d * 0.157], [0.033, 0.03, 0.022], 0x534838, [], 13)
    bill.oval([0.08, 0.043, d * 0.17], [0.023, 0.023, 0.017], 0x100f0c, [], 12)
    bill.oval([0.087, 0.049, d * 0.185], [0.009, 0.005, 0.003], 0xe3dfc7, [], 8)
  }
  const head = mount(bill, chest, [0.373, 0.71, 0])
  const lower = part('Подклювье колпицы')
  sweep(
    lower,
    [
      [0, 0, 0, 0.035, 0.092],
      [0.195, -0.004, 0, 0.022, 0.066],
      [0.412, -0.004, 0, 0.016, 0.052],
      [0.608, -0.015, 0, 0.017, 0.077],
      [0.786, -0.047, 0, 0.026, 0.136],
      [0.942, -0.061, 0, 0.027, 0.16],
      [1.066, -0.098, 0, 0.021, 0.107],
      [1.125, -0.104, 0, 0.003, 0.017],
    ],
    keratin,
    sides
  )
  for (const d of [-1, 1])
    lower.curl(
      [
        [0.406, 0.007, 0.05 * d],
        [0.62, -0.004, 0.081 * d],
        [0.796, -0.032, 0.138 * d],
        [0.936, -0.055, 0.161 * d],
        [1.056, -0.083, 0.116 * d],
        [1.12, -0.092, 0.024 * d],
      ],
      [0.0005, 0.002, 0.006, 0.005, 0.003, 0.001],
      0xa29c80,
      16,
      6
    )
  const jaw = mount(lower, head, [0.309, -0.1, 0])
  // Acoustics adds [0.3, 1.4, 0] in the anchor's local frame.
  const throat = new Group()
  throat.position.set(0, -1.48, 0)
  head.add(throat)
  throat.vibration = 0
  root.voiceAnchor = throat
  w.resonators ??= {}
  w.resonators.spoonbill = throat

  const legs = [-1, 1].map((d) => {
    const shoe = part('Шнурованный конёк')
    sweep(
      shoe,
      [
        [-0.244, 0.061, 0, 0.006, 0.035],
        [-0.217, 0.071, 0, 0.039, 0.071],
        [-0.155, 0.071, 0, 0.048, 0.097],
        [-0.067, 0.069, 0, 0.047, 0.103],
        [0.176, 0.062, 0, 0.041, 0.093],
        [0.314, 0.055, 0, 0.029, 0.072],
        [0.401, 0.07, 0, 0.008, 0.028],
      ],
      ash,
      sides
    )
    const runner = sweep(
      shoe,
      [
        [-0.255, 0.048, 0, 0.005, 0.006],
        [-0.225, 0.026, 0, 0.012, 0.009],
        [-0.175, 0.011, 0, 0.011, 0.01],
        [-0.122, 0.011, 0, 0.011, 0.01],
        [0.209, 0.011, 0, 0.011, 0.009],
        [0.298, 0.014, 0, 0.011, 0.009],
        [0.375, 0.032, 0, 0.012, 0.008],
        [0.421, 0.058, 0, 0.01, 0.007],
        [0.45, 0.109, 0, 0.002],
      ],
      iron,
      12
    )
    runner.computeBoundingBox()
    runner.translate(0, -runner.boundingBox.min.y, 0)
    sweep(
      shoe,
      [
        [-0.217, 0.133, 0, 0.022, 0.034],
        [-0.174, 0.172, 0, 0.066, 0.072],
        [-0.086, 0.188, 0, 0.093, 0.09],
        [0.01, 0.162, 0, 0.079, 0.091],
        [0.156, 0.136, 0, 0.046, 0.087],
        [0.242, 0.127, 0, 0.025, 0.068],
        [0.278, 0.118, 0, 0.005, 0.015],
      ],
      leather,
      sides
    )
    for (let j = 0; j < 3; j++) {
      const x = -0.151 + j * 0.146
      shoe.curl(
        [
          [x, 0.078, -0.089],
          [x + 0.034, 0.169, -0.075],
          [x + 0.027, 0.274 - j * 0.047, 0],
          [x + 0.026, 0.172, 0.076],
          [x + 0.017, 0.076, 0.089],
        ],
        [0.005, 0.008, 0.008, 0.007, 0.004],
        0xbeb59a,
        13,
        5
      )
      for (const side of [-1, 1])
        shoe.oval([x + 0.005, 0.073, side * 0.098], [0.016, 0.012, 0.006], dark, [], 8)
    }
    const skate = mount(shoe, root, [0, 0, 0])
    function segment(name, r, tip) {
      const limb = part(name)
      sweep(
        limb,
        [
          [-0.16, 0, 0, r * 0.23],
          [0.033, 0, 0, r],
          [0.29, 0, 0, r * 1.03],
          [0.57, 0, 0, r * 0.88],
          [0.85, 0, 0, tip],
          [1.05, 0, 0, tip * 0.78],
          [1.17, 0, 0, 0.004],
        ],
        pigment(0x352318, (x, y, z) => 23 * x + 65 * y + 37 * z, 0.19),
        sides
      )
      const mesh = mount(limb, root, [0, 0, 0])
      return (x, y, z, endX, endY, endZ) => {
        const dx = endX - x,
          dy = endY - y,
          dz = endZ - z,
          length = Math.hypot(dx, dy, dz)
        mesh.position.set(x, y, z)
        mesh.scale.x = length
        // Solve the swing in the skating plane first. Heading from (dx,dz)
        // would spin the shin about its long axis as it passes vertical.
        mesh.rotation.set(0, -Math.asin(dz / length), Math.atan2(dy, dx), 'ZYX')
      }
    }
    const thigh = segment('Бедро лучника', 0.138, 0.101),
      shin = segment('Голень лучника', 0.098, 0.071)
    const ankle = new Vector3()
    return (phase, h, lean) => {
      const kick = d * Math.sin(phase),
        swing = Math.max(0, d * Math.cos(phase)),
        lift = swing * swing,
        stride = 0.432,
        x = kick * stride + 0.009,
        z = d * (0.146 + 0.047 * lift)
      skate.position.set(x, 0.119 * lift, z)
      skate.rotation.set(0, d * 0.14 * lift, -0.123 * lift)

      // Follow the cuff even when the free skate pitches and turns out.
      ankle.set(-0.073, 0.211, 0).applyQuaternion(skate.quaternion).add(skate.position)
      const hipX = -0.133,
        hipY = h - 0.059,
        hipZ = d * 0.104 + lean * 0.047,
        dx = ankle.x - hipX,
        dy = ankle.y - hipY,
        dz = ankle.z - hipZ,
        planar = Math.hypot(dx, dy),
        span = Math.hypot(planar, dz),
        upper = 0.359,
        lower = 0.368,
        along = (upper * upper - lower * lower + span * span) / (2 * span),
        reach = Math.sqrt(Math.max(0, upper * upper - along * along)),
        kneeX = hipX + (dx * along) / span - (dy * reach) / planar,
        kneeY = hipY + (dy * along) / span + (dx * reach) / planar,
        kneeZ = hipZ + (dz * along) / span
      thigh(hipX, hipY, hipZ, kneeX, kneeY, kneeZ)
      shin(kneeX, kneeY, kneeZ, ankle.x, ankle.y, ankle.z)
    }
  })

  function glide(t) {
    const a = t * 0.743,
      phase = 6 * a + Math.PI / 2,
      bend = Math.sin(a) ** 4,
      load = -Math.cos(phase),
      h = 0.761 - 0.033 * Math.sin(phase) ** 2 - 0.023 * bend
    root.position.set(X(u) + rx * Math.sin(a), 0, Z(v) + rz * Math.cos(a))
    root.rotation.y = Math.atan2(rz * Math.sin(a), rx * Math.cos(a))
    chest.position.y = h
    chest.rotation.z = -0.153 + 0.025 * Math.cos(2 * phase)
    chest.rotation.x = -0.083 * bend + 0.102 * load
    arm.rotation.z = -0.061 + 0.039 * Math.sin(phase - 0.34)
    grip.rotation.z = 0.024 * Math.sin(phase + 0.61)
    head.rotation.y = 0.112 * Math.sin(0.84 * t) + 0.11 * bend
    head.rotation.z = 0.079 + 0.025 * Math.cos(2 * phase - 0.7) + 0.053 * throat.vibration
    jaw.rotation.z = -0.01 - 0.108 * throat.vibration
    for (const step of legs) step(phase, h, load)
  }
  glide(0)
  w.animate.push(glide)
}
