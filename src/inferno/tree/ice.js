import {
  Vector3,
  InstancedMesh,
  DynamicDrawUsage,
  Matrix4,
  OctahedronGeometry,
  MeshBasicMaterial,
  Sphere,
} from 'three'
import { color } from '../../paint.js'
import { Model, ink, ivory, brown, gold } from '../../world/art.js'
import { X, Z } from '../../world/map.js'
import { sweep } from '../../world/sculpt.js'

// In the middle distance of the panel a single giant skate is used as
// a sledge. The metal runner touches the plane of the ice at both heels.
export function frozenLake(w, fig) {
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

    const local = (x, y, z) => sled.localToWorld(new Vector3(x, y, z)).toArray()
    const hand = (d) => ({
      target: local(0.105, 1.178, 0.338 * d),
      pole: local(0.54, 1.08, 0.718 * d),
      curl: 0.77,
    })
    const rider = fig({
      name: 'На гигантском коньке',
      xyz: local(0.923, 0.376, 0),
      size: 2.37,
      yaw: (yaw * 180) / Math.PI - 90,
      pose: 'skate',
      lean: 72,
      legL: [93, 9, 108, 6],
      legR: [93, 6, 110, 4],
      armL: hand(1),
      armR: hand(-1),
      look: [0, -28],
      hair: 'auburn',
      block: false,
      motion: 0.26,
    })
    const start = rider.position.clone()
    w.animate.push((t) => {
      const drift = 0.31 * Math.sin(t * 0.79)
      const dx = drift * Math.cos(yaw),
        dz = -drift * Math.sin(yaw)
      sled.position.set(X(u) + dx, 0, Z(v) + dz)
      rider.position.set(start.x + dx, start.y, start.z + dz)
    })
  }
  fracture(w, fig)
  glide(w, fig)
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
// The broken skate is seen from the side in the panel. Its toe emerges
// obliquely. Only the head, one shoulder and the two reaching arms clear
// the black water. No second exposed deck or seated passenger.
function fracture(w, fig) {
  const u = 1544,
    v = 591,
    yaw = -1.512,
    s = 1.14
  const m = new Model(w, u, v, 'Нос конька в полынье')
  const sections = [
    [-0.25, -0.36, 0.22, 0.071],
    [0.29, -0.17, 0.286, 0.073],
    [0.54, -0.066, 0.289, 0.064],
    [0.704, 0.047, 0.273, 0.062],
    [0.912, 0.271, 0.246, 0.052],
    [1.081, 0.497, 0.189, 0.041],
    [1.152, 0.608, 0.127, 0.032],
    [1.175, 0.661, 0.04, 0.017],
    [1.176, 0.667, 0.004, 0.003],
  ]
  sweep(
    m,
    sections.map(([z, y, b, h]) => [0, y, z, b, h]),
    0xb38848,
    24,
    [0, 1, 0]
  )
  for (const d of [-1, 1]) {
    m.curl(
      sections.map(([z, y, b]) => [d * b, y, z]),
      sections.map((_, j) => (j === 8 ? 0.002 : 0.015)),
      ivory,
      28,
      7
    )
  }
  m.curl(
    sections.map(([z, y, , h]) => [0, y - h - 0.024, z + 0.026]),
    sections.map((_, j) => (j === 8 ? 0.002 : 0.021)),
    0x798989,
    35,
    8
  )
  m.rod([-0.273, 0.159, 0.599], [0.273, 0.03, 0.599], 0.016, 0.019, ink, 10)
  for (const d of [-1, 1]) {
    m.curl(
      [
        [d * 0.252, 0.017, 0.698],
        [d * 0.273, 0.0945 - d * 0.0645, 0.599],
        [d * 0.244, 0.204 - d * 0.061, 0.61],
        [d * 0.252, 0.012, 0.77],
      ],
      [0.019, 0.015, 0.014, 0.006],
      0x472216,
      16,
      7
    )
    m.oval([d * 0.273, 0.0945 - d * 0.0645, 0.599], [0.026, 0.029, 0.028], 0x33231d, [], 10)
  }
  const nose = m.place(s, yaw, 0.525, 0)
  w.block(X(u) - 0.87, Z(v), 0.529)

  const grip = (d) => ({
    target: nose.localToWorld(new Vector3(0.178 * d, 0.109 - 0.04 * d, 0.551)).toArray(),
    pole: nose.localToWorld(new Vector3(0.78 * d, 0.09, 0.18)).toArray(),
    curl: 0.87,
  })
  const swimmer = fig({
    name: 'На краю полыньи',
    size: 2.16,
    xyz: [X(u), -0.562, Z(v)],
    pelvis: true,
    pose: 'plead',
    lean: 14,
    yaw: (yaw * 180) / Math.PI,
    armL: grip(1),
    armR: grip(-1),
    look: [16, -23],
    motion: 0.22,
    block: false,
  })
  w.animate.push((t) => {
    swimmer.position.y =
      -0.562 +
      0.025 * Math.sin(t * 2.3) -
      0.065 * Math.max(0, Math.cos(((t - 8.7) * Math.PI * 2) / 15.31)) ** 90
  })
  chips(w, nose, 8.54, 15.31)
}
// Tilt alternate slabs into the water. The two larger splashes occur
// on opposite shoulders, with a short delay between individual droplets.
function chips(w, nose, at, period) {
  const m = new Model(w, 1544, 591, 'Сколы льда у проруби')
  for (let i = 0; i < 18; i++) {
    const a = i * 2.39996
    const r = 1.01 - 0.039 * Math.sin(7 * a) - 0.031 * Math.cos(13 * a) - 0.022 * Math.sin(21 * a)
    const x = -0.47 + 1.43 * Math.cos(a) * r,
      z = 0.87 * Math.sin(a) * r
    const tilt = 0.057 + 0.24 * Math.sin(19 * a)
    const g = m.box(
      [x, -0.011, z],
      [0.073 + 0.048 * Math.cos(a * 3), 0.037, 0.185 + 0.095 * Math.cos(17 * a)],
      (u, y, v) =>
        color(0x344351).lerp(
          color(0xb0bcb5),
          Math.min(0.86, Math.max(0.04, 0.21 + 9 * y + 0.176 * Math.cos(83 * u + 73 * v)))
        ),
      [tilt, -a, 0.07]
    )
    const pos = g.attributes.position
    for (let j = 0; j < pos.count; j++) {
      const lift = pos.getZ(j) - z
      pos.setX(j, pos.getX(j) + 0.036 * Math.sin(16 * lift + i))
    }
    g.computeVertexNormals()
  }
  m.place(1, 0, 0, 0)
  const n = w.cpu ? 9 : 19
  const spray = new InstancedMesh(
    new OctahedronGeometry(1),
    new MeshBasicMaterial({ color: 0xa0b8b7, opacity: 0.67, transparent: true, depthWrite: false }),
    n
  )
  spray.name = 'Капли у носа конька'
  spray.instanceMatrix.setUsage(DynamicDrawUsage)
  spray.boundingSphere = new Sphere(new Vector3(), 1.25)
  const transform = new Matrix4()
  spray.position.copy(nose.position)
  w.scene.add(spray)
  function scatter(t) {
    const local = t - at - period * Math.floor((t - at) / period)
    const second = local > 1
    const time = local - (second ? 1.61 : 0.18)
    spray.visible = time >= 0 && time < 0.59
    if (!spray.visible) return
    let count = 0
    for (let j = 0; j < n; j++) {
      const age = time - 0.017 * (j % 7)
      if (age <= 0) continue
      const speed = 1.55 + 0.68 * Math.sin(j * 7.53)
      const y = age * (speed - 4.905 * age)
      if (y <= 0) continue
      const size = 0.007 + 0.003 * Math.cos(j * 15.44)
      const a = 2.39996 * j
      const x = (second ? -0.37 : -0.25) + 0.51 * age * Math.cos(a)
      const z = (second ? -1 : 1) * (0.237 + age * (0.56 + 0.33 * Math.sin(a)))
      transform.makeScale(size, size * (1 + Math.abs(speed - 9.81 * age)), size).setPosition(x, y, z)
      spray.setMatrixAt(count++, transform)
    }
    spray.count = count
    spray.instanceMatrix.needsUpdate = true
  }
  scatter(0)
  w.animate.push(scatter)
}

// Mount each blade in the foot frame. The little upturned point and
// two straps follow the ankle as the skater leans into the turn.
function blades(w, g, size) {
  for (const foot of ['LeftFoot', 'RightFoot']) {
    const m = new Model(w, 1603, 552, 'Костяной полоз')
    m.curl(
      [
        [0, -0.108, -0.064],
        [0, -0.11, 0.08],
        [0, -0.109, 0.216],
        [0, -0.06, 0.254],
        [0, -0.039, 0.244],
      ],
      [0.009, 0.015, 0.014, 0.01, 0.003],
      ivory,
      14,
      6
    )
    m.box([0, -0.089, 0.081], [0.074, 0.023, 0.268], 0x49301e)
    for (const z of [0.01, 0.137]) m.ring([0, -0.047, z], 0.052, 0.009, 0x9d6938, [Math.PI / 2, 0, 0], 12)
    const o = m.place(size / 2.05, 0, 0, 0)
    o.position.set(0, 0, 0)
    g.userData.attach(foot, o)
  }
}

function glide(w, fig) {
  // The spoonbill carries arrows on its back and a thin naked bough in
  // the long bill. Its ivory skates trace a shallow arc below the sled.
  const size = 2.07
  const bird = fig({
    name: 'Колпица на коньках',
    xyz: [X(1698), 0.061, Z(604)],
    size,
    yaw: 77,
    pose: 'skate',
    lean: 41,
    look: [0, -38],
    skin: 0x432c1e,
    customHead: true,
    armL: [-48, 13, 31, 21],
    armR: [-59, 8, 21, 18],
    legL: [39, 5, 41, 6],
    legR: [-25, 15, 18, 2],
    block: false,
  })
  const h = new Model(w, 1698, 604, 'Зоб и клюв колпицы')
  h.oval([0, 0.07, 0.041], [0.124, 0.132, 0.159], 0x201c18, [], 22)
  h.curl(
    [
      [0, 0.093, 0.101],
      [0, 0.022, 0.223],
      [0, 0.012, 0.465],
      [0, 0.003, 0.688],
    ],
    [0.08, 0.047, 0.028, 0.039],
    0x1b1917,
    21,
    10
  )
  h.oval([0, -0.002, 0.703], [0.081, 0.037, 0.108], 0x211a17, [], 16)
  for (const d of [-1, 1]) {
    h.oval([0.101 * d, 0.09, 0.119], [0.014, 0.031, 0.035], 0xcdb887)
    h.oval([0.114 * d, 0.092, 0.13], [0.008, 0.015, 0.018], ink)
    h.oval([0.12 * d, 0.097, 0.134], [0.004, 0.005, 0.006], ivory)
  }
  h.curl(
    [
      [-0.28, -0.009, 0.29],
      [0.04, 0, 0.25],
      [0.416, -0.12, 0.354],
      [0.56, -0.292, 0.474],
    ],
    [0.004, 0.012, 0.009, 0.003],
    gold,
    19,
    5
  )
  for (let j = 0; j < 5; j++)
    h.rod(
      [0.32 + 0.04 * j, -0.08 - j * 0.033, 0.325 + j * 0.025],
      [0.46 + 0.043 * j, -0.06 - j * 0.037, 0.36 + j * 0.026],
      0.006,
      0.001,
      ivory,
      5
    )
  const head = h.place(1, 0, 0, 0)
  head.position.set(0, 0, 0)
  bird.userData.attach('Head', head)
  const quiver = new Model(w, 1698, 604, 'Колчан')
  quiver.rod([0, -0.18, -0.172], [0, 0.239, -0.256], 0.052, 0.081, ink)
  for (let j = -2; j <= 2; j++) {
    const start = [0.022 * j, 0.196, -0.246],
      end = [j * 0.084, 0.562 - 0.029 * j, -0.436 + 0.042 * j]
    quiver.rod(start, end, 0.007, 0.005, 0xc8af76, 5)
    quiver.oval(end, [0.006, 0.077, 0.017], 0x809580, [-0.36, 0, -j * 0.124], 8)
  }
  const q = quiver.place(1, 0, 0, 0)
  q.position.set(0, 0, 0)
  bird.userData.attach('Chest', q)
  blades(w, bird, size)
  const man = fig({
    name: 'Бегущий по льду',
    xyz: [X(1753), 0.069, Z(586)],
    size: 2.43,
    pose: 'skate',
    hair: 'auburn',
    lean: 30,
    look: [-11, -18, 4],
    legL: [26, 8, 39, 6],
    legR: [-14, 13, 23, 0],
    armL: [-42, 61, 32, 61],
    armR: [31, 67, 92, 76],
    yaw: -42,
    block: false,
  })
  blades(w, man, 2.43)
  for (const [g, phase, r] of [
    [bird, 0, 1.57],
    [man, 3, -1.18],
  ]) {
    const { x, z } = g.position
    const yaw = g.rotation.y
    w.animate.push((t) => {
      const s = Math.sin(0.52 * t + phase)
      g.position.x = x + r * s
      g.position.z = z + r * 0.22 * s * s
      g.rotation.y = yaw - 0.32 * s
    })
  }
}
