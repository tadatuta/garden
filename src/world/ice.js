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
    for (const x of [-0.846, 0.824]) {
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
      -1.224,
      u === 1668 ? 'bend' : 'sit',
      u === 1668 ? 1 : 4,
      0.378 * s
    )
    // Let the blade run a little in its own groove. Rider and runner
    // share the displacement and stay inside the original collision hull.
    w.animate.push((t) => {
      const slide = 0.123 * s * Math.sin(t * 0.81 + u)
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
  for (const d of [-1, 1])
    for (let j = 0; j < 15; j++) {
      const x = -0.162 + 0.022 * j,
        z = d * (0.148 - 0.004 * Math.abs(j - 9))
      m.curl(
        [
          [0.125, 0.629, 0.066 * d],
          [x + 0.039, 0.481, z],
          [x - 0.057, 0.373, z * 1.195],
          [x - 0.119, 0.164 - 0.006 * j, z * 0.98],
        ],
        [0.021, 0.037, 0.024, 0.001],
        j % 3 ? 0x82644a : 0xbaa07b,
        12,
        5
      )
    }
  const arch = (a) => [1.089 * a - 0.076, 0.659 - 0.261 * a * a - 0.206 * a, -0.177]
  const path = Array.from({ length: 25 }, (_, j) => arch(j / 12 - 1))
  m.curl(
    path,
    path.map((_, j) => 0.023 - 0.0013 * Math.abs(12 - j)),
    cream,
    32,
    7
  )
  for (let j = -8; j <= 8; j += 2) m.oval(arch(j / 9), [0.028, 0.041, 0.028], gold, [], 8)
  m.rod(arch(-1), arch(1), 0.005, 0.005, ivory, 5)
  for (let j = 0; j < 4; j++) {
    const x = -0.614 + j * 0.084
    m.rod([-0.19, 0.03, -0.036], [x, 0.85, -0.137], 0.009, 0.004, cream, 6)
    m.oval([x + 0.024, 0.792, -0.131], [0.018, 0.081, 0.011], ivory, [0, 0, 0.374 - j * 0.065], 9)
  }
  const chest = mount(m, root, [0, 0.741, 0])
  const h = part('Ложковидный клюв')
  h.oval([0.136, 0, 0], [0.257, 0.164, 0.159], black, [0, 0, -0.18], 25)
  h.oval([0.169, -0.057, 0], [0.214, 0.107, 0.147], 0xb6b299, [0, 0, -0.04], 21)
  sweep(
    h,
    [
      [0.126, -0.027, 0, 0.081, 0.133],
      [0.288, -0.029, 0, 0.082, 0.113],
      [0.449, -0.067, 0, 0.04, 0.057],
      [0.684, -0.088, 0, 0.034, 0.047],
      [0.851, -0.106, 0, 0.054, 0.082],
      [1.02, -0.121, 0, 0.076, 0.117],
      [1.101, -0.151, 0, 0.056, 0.093],
      [1.132, -0.162, 0, 0.001, 0.009],
    ],
    black,
    19
  )
  for (const d of [-1, 1]) {
    h.curl(
      [
        [0.216, -0.097, d * 0.132],
        [0.388, -0.096, 0.057 * d],
        [0.688, -0.109, 0.044 * d],
        [0.938, -0.157, 0.11 * d],
        [1.118, -0.171, 0.05 * d],
      ],
      [0.006, 0.011, 0.004, 0.009, 0.003],
      0xc6bea0,
      19,
      6
    )
    h.oval([0.208, 0.041, d * 0.142], [0.036, 0.036, 0.022], 0x967340, [], 12)
    h.oval([0.212, 0.041, d * 0.153], [0.028, 0.028, 0.021], ink, [], 12)
    h.oval([0.225, 0.052, d * 0.172], [0.008, 0.008, 0.005], ivory, [], 8)
  }
  const head = mount(h, chest, [0.187, 0.659, 0])
  const legs = [-1, 1].map((d) => {
    const f = part('Шнурованный конёк')
    f.box([0.057, 0.067, 0], [0.58, 0.049, 0.163], 0xd5a450)
    f.curl(
      [
        [-0.227, 0.045, 0],
        [-0.206, 0.019, 0],
        [0.304, 0.019, 0],
        [0.434, 0.069, 0],
      ],
      [0.014, 0.018, 0.018, 0.002],
      steel,
      19,
      8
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
      const x = kick * 0.397 - 0.12,
        y = 0.206 + 0.102 * lift * lift
      skate.position.set(x, y - 0.206, d * 0.117)
      skate.rotation.y = d * 0.104 * lift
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
    const h = 0.762 - 0.041 * Math.cos(2 * phase)
    chest.position.y = h
    chest.rotation.z = -0.125 + 0.076 * Math.sin(2 * phase)
    head.rotation.y = 0.281 * Math.sin(0.84 * t)
    head.rotation.z = 0.062 * Math.cos(2 * phase - 0.7)
    for (const step of legs) step(phase, h)
  }
  glide(0)
  w.animate.push(glide)
}
