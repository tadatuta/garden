import * as T from 'three'
import { fitPads } from './footing.js'
import { macaque } from './macaque.js'
import { bind, assign, chain, blink, pivot, pulse, drift } from './rig.js'
import { animateModel, alert } from './wildlife.js'
import { skinCage } from './anatomy.js'
import { rings, sweep, surfaceSampler } from './sculpt.js'
import { Model, ink, ivory } from './art.js'
import { eye } from './fauna.js'
import { color, clamp, TAU } from '../paint.js'

// Sample the ear, skull and flank from inside the elephant on panel 0, away
// from the macaque and the green gaps between the legs.
function elephantWash(m, g, box, opacity) {
  m.wash(g, box, opacity)
  const { art, normal, position } = g.attributes
  for (let i = 0; i < art.count; ++i) {
    const side = clamp(Math.abs(normal.getZ(i)) * 1.4)
    art.setZ(i, opacity * side * T.MathUtils.smoothstep(position.getY(i), 1.6, 2.52))
  }
}

function pinna(m, j) {
  const first = m.shapes.length
  const edge = [
    [1.856, 3.15],
    [1.654, 3.41],
    [1.619, 3.583],
    [1.187, 3.732],
    [0.75, 3.871],
    [0.456, 3.933],
    [0.354, 3.64],
    [0.397, 3.133],
    [0.516, 2.771],
    [0.748, 2.411],
    [1.026, 2.178],
    [1.349, 2.051],
    [1.665, 1.875],
    [1.72, 2.243],
    [1.791, 2.588],
  ]
  const line = new T.CatmullRomCurve3(
    edge.map(([x, y]) => new T.Vector3(x, y, 0)),
    true
  )
  const ear = (t, r, thick = 0) => {
    const e = line.getPoint(t)
    const y = 2.885 + (e.y - 2.885) * r,
      x = 1.684 + (e.x - 1.684) * r
    const fold = 0.028 * Math.sin(10 * x + 4 * y) + 0.015 * Math.sin(23 * x - 6 * y)
    return [x, y, j * (1.013 + 0.32 * (1.71 - x) + 0.14 * r + fold * r + thick)]
  }
  const n = m.world.cpu ? 48 : 68
  const flap = rings(
    m,
    19,
    n,
    (i, t) => ear(t / TAU, i <= 9 ? i / 9 : (18 - i) / 9, i <= 9 ? 0.04 : -0.032),
    (x, y, z, i) =>
      color(i < 10 * n ? 0xc8c7a5 : 0x91816b)
        .lerp(color(0x665445), 0.55 * clamp(1.6 - Math.abs(z)) + 0.18 * clamp(2.87 - y))
        .multiplyScalar(1 + 0.04 * Math.sin(23 * x - 5 * y + Math.cos(12 * y)))
  )
  elephantWash(m, flap, [154.8, 297, 10, 10.8], 0.58)
  const points = Array.from({ length: 49 }, (_, i) => ear(i / 48, 1, 0.004))
  m.curl(
    points,
    points.map((_, i) => 0.022 + 0.006 * Math.cos(0.83 * i)),
    0xa7a68b,
    78,
    7
  )
  for (const t of [0.16, 0.31, 0.45, 0.59, 0.69, 0.794]) {
    const path = [0.127, 0.36, 0.63, 0.89].map((r) => ear(t + 0.018 * Math.sin(4 * r + 17 * t), r, 0.038))
    m.curl(path, [0.012, 0.018, 0.012, 0.001], 0xa8a17f, 11, 5)
  }
  // A flexible trailing edge. The ear root remains buried in the cheek.
  for (const g of m.shapes.slice(first))
    bind(g, 2, j < 0 ? 3 : 4, (x, y) =>
      T.MathUtils.smoothstep(Math.hypot(1.72 - x, 0.61 * (y - 3.02)), 0.04, 1.03)
    )
}

function cheek(m, j, surface) {
  const eyelid = (path, widths, dye) =>
    m.curl(
      path.map(([x, y, r]) => [x, y, j * (surface(x, y, 0.78) + r)]),
      widths,
      dye,
      17,
      6
    )
  eyelid(
    [
      [1.96, 2.86, 0],
      [2.113, 2.96, 0.015],
      [2.245, 2.948, 0.028],
      [2.361, 2.842, 0],
    ],
    [0.008, 0.051, 0.047, 0.009],
    0xadab91
  )
  for (let i = 0; i < 3; ++i) {
    const h = 2.841 - 0.056 * i
    eyelid(
      [
        [1.95, h - 0.026, 0],
        [2.081, h - 0.025 - i * 0.018, 0],
        [2.203, h - 0.047, 0],
        [2.334, h, 0],
      ],
      [0.001, 0.012, 0.015, 0.001],
      i ? 0x7f765e : 0x5e4f3c
    )
  }
  const iris = m.shapes.length
  const z = surface(2.176, 2.877, 0.85)
  m.oval([2.176, 2.877, z * j], [0.112, 0.059, 0.034], 0x573b22, [0, 0.5 * j, -0.074], 16)
  eye(m, 2.191, 2.877, (z + 0.016) * j, 0.049)
  assign(m, iris, 5)
  // The small ivory points in the panel project almost straight from
  // a pair of fleshy sockets. Darken the ivory inside the sheath.
  sweep(
    m,
    [
      [2.037, 2.396, j * 0.49, 0.269],
      [2.214, 2.291, j * 0.521, 0.241],
      [2.334, 2.226, j * 0.56, 0.153],
      [2.408, 2.191, j * 0.573, 0.097],
      [2.441, 2.178, j * 0.578, 0.066],
      [2.449, 2.174, j * 0.581, 0.041],
    ],
    (x, y) => color(0xa3a082).lerp(color(0x736149), 0.73 * clamp((2.289 - y) * 3.3)),
    12
  )
  m.curl(
    [
      [2.362, 2.213, j * 0.574],
      [2.572, 2.105, j * 0.603],
      [2.946, 1.948, j * 0.625],
      [3.201 - 0.051 * j, 1.879 - 0.038 * j, j * 0.619],
    ],
    [0.063, 0.049, 0.026, 0.002],
    (x, y, z) => color(0xa99473).lerp(color(ivory), clamp((x - 2.41) * 3.3 + 0.13 * Math.sin(z * 60))),
    20,
    16
  )
}

function trunk(m) {
  const spline = new T.CatmullRomCurve3(
    [
      [2.136, 3.104, 0],
      [2.512, 2.796, 0],
      [2.718, 2.245, 0],
      [2.827, 1.716, 0.03],
      [2.997, 1.174, 0.063],
      [3.261, 0.857, 0.073],
      [3.553, 0.816, 0.038],
      [3.773, 0.993, 0.012],
      [3.738, 1.207, 0.019],
    ].map((p) => new T.Vector3(...p))
  )
  const sides = m.world.cpu ? 16 : 21
  const ridge = (i, z) => Math.cos(i * 1.83 + 1.52 * Math.sin(i * 0.27) + 4.8 * z)
  const rows = spline.getSpacedPoints(119).map((p, i) => {
    const t = i / 119,
      w =
        0.086 +
        0.49 * (1 - t) ** 2.36 +
        0.017 * clamp((t - 0.92) * 17) +
        (0.006 + 0.002 * Math.sin(i * 0.32)) * ridge(i, p.z)
    return [...p.toArray(), w, w * 0.935]
  })
  const nose = sweep(
    m,
    rows,
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      return color(0x675d4b)
        .lerp(color(0xb8b699), clamp((y - 0.535) * 0.53))
        .multiplyScalar(1 + (0.046 + (0.061 * row) / 119) * ridge(row, z))
    },
    sides
  )
  const links = Array.from({ length: 14 }, (_, i) => i / 13)
  const joints = links.map((t) => spline.getPointAt(t).toArray())
  chain(
    nose,
    sides,
    links.map((_, i) => 6 + i),
    links
  )
  const tip = m.shapes.length
  const [x, y, z] = joints.at(-1)
  m.oval([x, y, z], [0.115, 0.052, 0.115], 0x65533f, [0, 0, 0.53], 16)
  for (const d of [-1, 1])
    m.oval([x - 0.022, y + 0.038, z + 0.045 * d], [0.047, 0.014, 0.028], ink, [0, 0, 0.53], 12)
  m.curl(
    [
      [x - 0.072, y - 0.061, z],
      [x - 0.102, y + 0.015, z],
      [x - 0.137, y + 0.059, z],
    ],
    [0.039, 0.044, 0.015],
    0x71604c,
    10,
    7
  )
  assign(m, tip, 19)
  return joints
}

// Keep the lifted curl inside the grove's 5.38 m clearing. The tip
// turns back first, ahead of the heavier length between the tusks.
function swayElephant(a, t, eye) {
  const {
    b,
    id,
    beast: { trunk, voiceCue },
  } = a
  const u = t % voiceCue[0],
    lift = pulse(u, 2.72, 5.92, 7.36, 10.97)
  const turn = 0.168 * drift(t, id, 42, 6.1) + 0.28 * alert(a, t, eye)
  const breath = Math.sin(t * 1.061 + 0.18 * Math.sin(0.47 * t))
  pivot(b[1], b[0], [0, 2.2, 0], 0.018 * drift(t, id, 13, 5.3), 0, 0, 0, 0.033 * breath)
  pivot(b[2], b[1], [1.281, 2.829, 0], 0.043 * drift(t, id, 23, 6), turn, 0.089 * lift + 0.016 * breath)
  for (const d of [-1, 1]) {
    const fan = pulse((t + 0.144 * d) % 7.19, 0.221, 1.47, 2.13, 3.93)
    pivot(
      b[d < 0 ? 3 : 4],
      b[2],
      [1.743, 3.119, 0.993 * d],
      -0.074 * d * fan,
      d * fan * (0.319 + 0.087 * Math.sin(t * 3.37 + d * 0.31)),
      0.049 * fan
    )
  }
  const shut = blink(t * 0.7, id) * 0.922
  b[5]
    .makeScale(1, 1 - shut, 1)
    .setPosition(0, 2.877 * shut, 0)
    .premultiply(b[2])
  for (let j = 0; j < trunk.length; j++) {
    const f = j / (trunk.length - 1)
    const curl = pulse(u, 3.34 - 1.4 * f, 5.96 - 0.51 * f, 7.12 + 0.83 * f, 10.3 + 0.81 * f)
    const sway = Math.sin(t * 1.19 - f * 3.26)
    pivot(
      b[6 + j],
      b[j === 0 ? 2 : j + 5],
      trunk[j],
      0.019 * sway,
      0.009 * Math.sin(t * 1.38 - f * 4.28),
      (f < 0.4 ? 0.003 : 0.022) * sway + curl * (f < 0.4 ? 0.004 : f < 0.82 ? 0.111 : -0.054)
    )
  }
  const chew = pulse((t + 1.4) % 4.16, 0.1, 0.63, 0.81, 1.59)
  pivot(b[20], b[2], [1.969, 2.165, 0], 0, 0, -0.105 * chew - 0.07 * lift)
  pivot(b[23], b[1], [-1.92, 2.776, 0], 0.33 * Math.sin(t * 1.8), 0, 0.107 * Math.cos(t * 1.315))
}

export function elephant(w) {
  const m = new Model(w, 148, 333, 'Слон в роще')
  const stone = 0xb8b89d
  const skin = (x, y, z) =>
    color(stone)
      .lerp(color(0x5a5346), 0.74 * clamp(1.03 - y * 0.394))
      .multiplyScalar(
        0.944 + 0.046 * Math.cos(13 * y + x * 5 + Math.cos(z * 16)) + 0.095 * Math.sin(x * 3 + y * 0.56)
      )
  const hide = sweep(
    m,
    [
      [-2.13, 2.42, 0, 0.031, 0.059],
      [-2.02, 2.51, 0, 0.458, 0.73],
      [-1.73, 2.57, 0, 0.81, 1.015],
      [-1.42, 2.56, 0, 1.087, 1.303],
      [-1.136, 2.47, 0, 1.163, 1.417],
      [-0.763, 2.432, 0, 1.164, 1.456],
      [-0.386, 2.49, 0, 1.189, 1.51],
      [0.046, 2.47, 0, 1.211, 1.522],
      [0.42, 2.491, 0, 1.193, 1.49],
      [0.87, 2.46, 0, 1.171, 1.391],
      [1.14, 2.487, 0, 1.17, 1.312],
      [1.39, 2.49, 0, 1.061, 1.23],
      [1.65, 2.53, 0, 0.934, 1.08],
      [1.852, 2.62, 0, 0.633, 0.831],
      [2.094, 2.72, 0, 0.026, 0.042],
    ],
    skin,
    28,
    [0, 1, 0]
  )
  bind(hide, 1)
  const limbs = [],
    ports = []
  const skull = m.oval([1.694, 2.875, 0], [1.012, 0.946, 1.05], skin, [], 48)
  const skullPoints = skull.attributes.position
  for (let i = 0; i < skullPoints.count; i++) {
    const x = skullPoints.getX(i),
      y = skullPoints.getY(i),
      z = skullPoints.getZ(i)
    const ridge = Math.exp(-(((y - 3.54) / 0.43) ** 2 + ((Math.abs(z) - 0.421) / 0.34) ** 2))
    skullPoints.setXYZ(i, x + 0.078 * ridge, y + 0.027 * ridge, z * (1 - 0.11 * clamp(2.95 - y)))
  }
  skull.computeVertexNormals()
  elephantWash(m, skull, [166.7, 297, 5.14, 6.7], 0.37)
  const surface = surfaceSampler(skull, 2.55, 3.07)
  const jaw = m.shapes.length
  m.oval([2.125, 2.113, 0], [0.398, 0.166, 0.483], 0x817962, [0, 0, 0.123], 18)
  m.oval([2.272, 2.198, 0], [0.296, 0.066, 0.475], 0x403325, [0, 0, 0.092], 14)
  assign(m, jaw, 20)
  for (const j of [-1, 1]) {
    pinna(m, j)
    cheek(m, j, surface)
    assign(m, 1, 2)
    const foot = m.shapes.length
    for (const k of [-1, 1]) {
      const x = k * 1.27 + 0.13 * j,
        ankle = x - k * 0.073,
        z = j * 0.729
      // The rounded pad in the panel rolls out from the ankle. Its lower
      // rings close the same skin and leave a broad sole for fitPads.
      const leg = sweep(
        m,
        [
          [x + k * 0.078, 2.12, j * 0.668, 0.618, 0.696],
          [x + k * 0.106, 1.723, j * 0.654, 0.569, 0.584],
          [x + k * 0.128, 1.391, j * 0.677, 0.489, 0.525],
          [x + k * 0.089, 1.236, j * 0.685, 0.466, 0.487],
          [x + k * 0.038, 1.118, j * 0.698, 0.471, 0.476],
          [x, 0.983, j * 0.708, 0.443, 0.462],
          [x - k * 0.061, 0.603, j * 0.725, 0.394, 0.412],
          [ankle, 0.396, j * 0.736, 0.378, 0.392],
          [ankle + k * 0.006, 0.362, j * 0.736, 0.396, 0.415],
          [ankle + k * 0.015, 0.329, j * 0.736, 0.381, 0.398],
          [x - 0.013, 0.223, j * 0.735, 0.424, 0.469],
          [x, 0.138, z, 0.437, 0.494],
          [x, 0.061, z, 0.435, 0.496],
          [x, 0.003, z, 0.403, 0.459],
          [x, -0.031, z, 0.318, 0.377],
          [x, -0.038, z, 0.155, 0.187],
          [x, -0.039, z, 0, 0],
        ],
        (px, y, pz) => {
          const angle = Math.atan2(pz - z, px - x)
          const crease = Math.exp(-(((y - 0.35 - 0.021 * Math.cos(angle)) / 0.064) ** 2))
          const streak = Math.cos(9 * angle + 0.81 * y) + 0.48 * Math.sin(13 * angle - 1.27 * y)
          return skin(px, y, pz)
            .lerp(color(0x514e3d), 0.23 * (1 - clamp(y / 0.115)))
            .multiplyScalar(1 - 0.13 * crease + 0.064 * streak * (1 - clamp(y / 1.6)))
        },
        18,
        [1, 0, 0]
      )
      limbs.push({ g: leg, n: 18, cut: 1, port: ports.length })
      ports.push([j > 0 ? 6 : 15, k < 0 ? 1 : 8, 7, 5])
      for (let toe = -2; toe <= 2; toe++) {
        const a = toe * 0.512 + 0.318 * j
        m.oval(
          [x + 0.475 * Math.cos(a), 0.088, z + 0.411 * Math.sin(a)],
          [0.031, 0.058, 0.069],
          0x80765e,
          [0, -a, 0.13],
          14
        )
      }
    }
    for (const g of m.shapes.slice(foot)) bind(g, 0, 1, (x, y) => T.MathUtils.smoothstep(y, 0.336, 2.51))
  }
  const elephantSkin = skinCage(m, hide, 28, 0, 14, ports, limbs, (p, c) => {
    const r = 0.012 * Math.sin(p.y * 53 + 1.96 * Math.sin(p.x * 5.34 + p.z * 3.1))
    p.z += r * clamp(p.y * 0.93)
    c.multiplyScalar(0.93 + 0.121 * clamp(p.y * 0.411) + r * 2.95)
  })
  elephantWash(m, elephantSkin, [132.2, 293.9, 18, 21.3], 0.46)
  m.curl(
    [
      [-1.96, 2.71, 0],
      [-2.39, 1.95, 0.1],
      [-2.31, 1.07, 0.07],
    ],
    [0.072, 0.053, 0.031],
    stone
  )
  bind(m.shapes.at(-1), 23)
  const joints = trunk(m)
  animateModel(m, swayElephant, {
    beast: {
      kind: 'elephant',
      eye: 2.877,
      reach: 2.16,
      trunk: joints,
      voice: ['trumpet', 22, 0.212, 14, 0.789, 'bellow'],
      voiceCue: [15.267, 4.7],
      voiceJoint: 19,
      voicePoint: joints.at(-1),
    },
  })
  const o = m.place(1.27, 0.17, 1.78)
  macaque(w, o)
  fitPads(w.ground, o, 0.18, 1.66, -0.034, 2)
}
