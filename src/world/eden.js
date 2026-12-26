import { ringTail } from './pond/ringTail.js'
import { darkHeron } from './pond/darkHeron.js'
import { goldFan, goldFanTail } from './pond/goldFan.js'
import { fitPads } from './footing.js'
import { herd } from './pasture.js'
import { macaque, rabbits, porcupine, reader, flyingFish } from './bestiary.js'
import { attach, bind, assign, chain, blink, pivot, pulse, drift } from './rig.js'
import { animateModel, alert } from './wildlife.js'
import * as T from 'three'
import { skinCage } from './anatomy.js'
import { rings, sweep, surfaceSampler } from './sculpt.js'
import { Model, transplant, ink, gold, brown, cream, ivory, teal, blue } from './art.js'
import { X, base } from './map.js'
import { bird, birdRig, placeAnimal, flock, eye } from './fauna.js'
import { color, clamp, TAU } from '../paint.js'
import { giraffe } from '../wings.js'
import { lamina } from './botany.js'
import { Forms, radial } from '../forms.js'

// Sample the ear, skull and flank from inside the elephant on panel 0, away
// from the rider and the green gaps between the legs.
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
    points.map((_, i) => 0.032 + 0.008 * Math.cos(0.83 * i)),
    0x96876d,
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
      [2.334, 2.226, j * 0.56, 0.186],
      [2.408, 2.191, j * 0.573, 0.143],
      [2.441, 2.178, j * 0.578, 0.101],
      [2.449, 2.174, j * 0.581, 0.064],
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
    [0.082, 0.068, 0.038, 0.002],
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

function elephant(w) {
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
      const x = k * 1.27 + 0.13 * j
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
          [x - k * 0.073, 0.396, j * 0.736, 0.378, 0.392],
          [x - k * 0.066, 0.362, j * 0.736, 0.396, 0.415],
          [x - k * 0.057, 0.329, j * 0.736, 0.381, 0.398],
          [x - 0.013, 0.223, j * 0.735, 0.424, 0.489],
          [x, 0.138, j * 0.729, 0.437, 0.502],
          [x, 0.024, j * 0.729, 0.409, 0.488],
        ],
        skin,
        18,
        [1, 0, 0]
      )
      limbs.push({ g: leg, n: 18, cut: 1, port: ports.length })
      ports.push([j > 0 ? 6 : 15, k < 0 ? 1 : 8, 7, 5])
      for (let toe = -2; toe <= 2; toe++) {
        const a = toe * 0.512 + 0.318 * j
        m.oval(
          [x + 0.439 * Math.cos(a), 0.075, j * 0.729 + 0.369 * Math.sin(a)],
          [0.061, 0.108, 0.095],
          0x978569,
          [0, -a, 0.319],
          14
        )
      }
      m.oval([x, 0.109, j * 0.729], [0.496, 0.147, 0.429], 0x524e3e)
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
function spires(w) {
  const m = new Model(w, 100, 202, 'Золотая скала со стаей птиц')
  m.lathe(
    [0, 0, 0],
    [
      [6.1, -2],
      [5.91, 0],
      [3.1, 4.32],
      [2.35, 6.2],
      [3.06, 6.51],
      [3.06, 6.99],
      [1.4, 7.41],
      [0.43, 10.41],
      [0.11, 15.2],
      [0, 16.3],
    ],
    0xc69843,
    28
  )
  m.ring([0, 6.84, 0], 2.99, 0.34, 0x7f792c)
  m.oval([0, 4.6, 2.55], [1.17, 0.84, 0.21], ink)
  m.oval([0, 2.96, 3.79], [1.02, 1.19, 0.8], ink)
  for (const k of [-1, 1]) {
    m.ring([0.18, 8.9 + k * 1.81, 0.65], 1.61, 0.283, 0xd5a351, [0, 0.28 * k, 0])
    m.rod([0, 7, 1.04], [k * 2.34, 11.6, 0.04], 0.324, 0.016, 0xefce72)
  }
  m.place(1, 0, 5.73)
  for (const [i, u, v, h] of [
    [0, 193, 182, 11],
    [1, 223, 181, 14],
    [2, 315, 187, 16],
    [3, 366, 184, 10],
    [4, 279, 176, 9],
  ]) {
    const t = new Model(w, u, v, 'Синие скалы')
    const g = t.curl(
      [
        [0, -1, 0],
        [-0.9, h * 0.36, 0],
        [1, h * 0.71, 0],
        [i % 2 ? 2 : -0.23, h * 0.946, 0],
        [i % 2 ? 1.73 : -1.84, h, 0],
      ],
      [5.11, 4, 2.11, 0.64, 0.04],
      i % 2 ? 0x3b6373 : 0x254f68,
      29,
      21
    )
    t.wash(g, [u - 31, 98, 61, 81], 0.81)
    t.curl(
      [
        [0, h - 1, 0],
        [2, h + 1, 0],
        [3.16, h + 1.16, 0],
        [3.51, h - 0.18, 0],
      ],
      [0.13, 0.077, 0.06, 0.034],
      teal
    )
    t.oval([3.51, h - 0.33, 0], [0.37, 0.372, 0.37], blue)
    t.rod([3.51, h - 0.33, 0], [3.7, h - 2.36, 0], 0.21, 0.002, blue)
    for (let j = 0; j < 34; j++) {
      const y = w.r(0.18, 0.77),
        a = w.r(0.3, 2.8),
        r = (1 - y) * 5.24
      t.oval(
        [Math.cos(a) * r, y * h, Math.sin(a) * r],
        [0.098, 0.198, 0.103],
        0x8bb9b4,
        [0, 0, w.r(-0.44, 0.44)],
        7
      )
    }
    t.place(1, 0, 4.11)
  }
  flock(w, 102, 205, 4, 102, 5.4)
  flock(w, 104, 204, 11, 73, 6.5)
  flock(w, 374, 176, 14, 52, 8, ivory)
  // Track a real bird near the bottom of each spiral. The instances are
  // added after the depth atlas is baked, before the other two panels' flocks.
  w.after.push(() => {
    for (const flight of w.scene.children) {
      if (flight.name !== 'Кружащая стая' || flight.position.x >= X(432)) continue
      const anchor = new T.Object3D()
      anchor.matrixAutoUpdate = false
      flight.voiceAnchor = anchor
      flight.add(anchor)
      const follow = () => {
        flight.getMatrixAt(Math.floor(flight.count / 5), anchor.matrix)
        anchor.matrixWorldNeedsUpdate = true
      }
      follow()
      w.animate.push(follow)
    }
  })
}
// The fan, magpie streamers and blue fork have different outlines in
// the foreground. Each tail tilts in response to the wing beat.
function pondTail(w, o, u) {
  const f = new Forms()
  if (u === 121) goldFanTail(f)
  const count = u === 121 ? 0 : u === 154 ? 4 : 2
  for (let i = 0; i < count; i++) {
    const k = (2 * i) / (count - 1) - 1
    const length = u === 154 ? 1 - 0.24 * k * k : 1.31
    const sections = [0, 0.28, 0.74, 0.91, 1].map((t) => {
      const a = 0.094
      const width = 0.06 * (0.11 + Math.sin(t * Math.PI) ** 0.44)
      return [
        -0.425 - length * t * Math.cos(a),
        0.672 + length * t * Math.sin(a) - 0.091 * t * t,
        k * ((u === 154 ? 0.103 : 0.36) * t + 0.027),
        width,
        0.013,
      ]
    })
    sweep(
      f,
      sections,
      (_x, _y, _z, j) => {
        const band = Math.floor(j / 5)
        return color(u === 154 ? (i % 2 ? ink : 0x223336) : band > 2 ? ink : 0x1d4b68)
      },
      5
    )
  }
  const tail = f.mesh(w.coat)
  tail.name = 'Рулевые перья'
  bind(tail.geometry, 11)
  tail.onBeforeRender = o.onBeforeRender
  o.add(tail)
  const fly = o.actor.update
  o.actor.update = (a, t, eye) => {
    fly(a, t, eye)
    const sway = 0.121 * Math.sin(t * 3.3 + a.phase)
    const flutter = a.b[4].elements[2] - a.b[1].elements[2]
    pivot(
      a.b[11],
      a.b[1],
      [-0.425, 0.672, 0],
      sway,
      0.7 * sway,
      0.076 * Math.cos(t * 2.5 + a.phase) - 0.38 * flutter
    )
  }
}
const shorePortraits = new Map([
  [54, darkHeron],
  [121, goldFan],
  [166, ringTail],
])
export function pondCreatures(w) {
  const r = w.r
  for (const [u, v, s, kind, c, a] of [
    [54, 981, 1.39, 'heron', ink, 2.84],
    [121, 981, 1.04, 'crane', 0xaa7127, 3],
    [166, 986, 0.84, 'heron', gold, 0],
    [196, 902, 1.47, 'crane', 0x9c6e42, 0.33],
    [154, 876, 1, 'jay', ivory, -0.25],
    [312, 896, 1.1, 'jay', cream, 2.82],
    [378, 886, 0.92, 'crane', ink, -2.93],
    [197, 586, 0.68, 'crane', blue, 0],
    [135, 577, 0.9, 'heron', cream, 2.5],
    [306, 504, 0.83, 'heron', ink, 2.9],
    [332, 524, 0.9, 'crane', ivory, 0],
  ]) {
    const name = {
      54: 'Птица с серповидным клювом',
      166: 'Птица с полосатым пером',
      121: 'Золотистая птица у берега',
      154: 'Сорока у берега',
      312: 'Синяя птица у берега',
    }[u]
    const m = new Model(w, u, v, name ?? 'Птица у берега')
    const wingColor = u === 312 ? blue : kind === 'jay' ? ink : brown
    const portrait = shorePortraits.get(u)
    if (portrait) birdRig(m, kind)
    else bird(m, c, wingColor, kind === 'jay' ? ink : gold, kind)
    if (!portrait && kind === 'jay') {
      const cap = m.shapes[2].attributes
      const tint = color(u === 312 ? blue : ink)
      for (let i = 0; i < cap.position.count; i++) {
        if (cap.position.getY(i) > 0.963) cap.color.setXYZ(i, tint.r, tint.g, tint.b)
      }
    }
    if (u === 196)
      for (const j of [-1, 1]) {
        const wing = m.shapes.length
        m.curl(
          [
            [0.18, 0.74, 0],
            [0.21, 1.03, 0.49 * j],
            [0.26, 1.74, 1.12 * j],
            [0.43, 2.24, 1.92 * j],
          ],
          [0.216, 0.254, 0.16, 0.014],
          brown
        )
        for (let k = 0; k < 10; k++)
          m.oval(
            [0.17, 1 + k * 0.108, (0.86 + 0.12 * k) * j],
            [0.092, 0.033, 0.58],
            k % 2 ? gold : brown,
            [j * 0.47, 0, 0],
            9
          )
        assign(m, wing, j < 0 ? 9 : 10)
      }
    const life = portrait?.(m)
    const o = m.place(s, a, 0, Math.max(-0.22, base(u, v)))
    if ([121, 154, 312].includes(u)) pondTail(w, o, u)
    if (life) {
      const { update, ...voice } = life
      const { actor } = o,
        move = actor.update
      Object.assign(actor.beast, voice, { portrait: u })
      actor.update = (a, t, eye) => {
        move(a, t, eye)
        update(a, t, eye)
      }
    }
    const { reach, eye } = o.actor.beast
    o.actor.beast.voicePoint ??= [reach + 0.156, eye - 0.02, 0]
  }
  reader(w)
  flyingFish(w)
  for (let i = 0; i < 22; i++) {
    const u = r(24, 105),
      v = r(420, 482)
    const f = new Model(w, u, v, 'Белые болотные птицы')
    bird(f, ivory, 0xa9aca2, gold, 'heron')
    const o = f.place(r(0.3, 0.57), r(0, TAU), 0, Math.max(-0.05, base(u, v)))
    o.actor.beast.voicePoint ??= [0.836, 1.4, 0]
  }
}
// Retain the painted neck and mane of the standing sculpture. A bend
// through the long neck carries the skull, including its independent turn.
function spottedGiraffe(w) {
  const local = transplant(w, (t) => giraffe(t, 0, 0, 1.22), 336, 404, 1, 0, 0, base(336, 404))
  const [animal] = local.scene.children
  const [body, head] = animal.children
  animal.name = 'Жираф у источника'
  fitPads(w.ground, body, 0.17, 1.33, -0.038)
  const muzzle = new T.Object3D()
  muzzle.position.set(0.893, -0.079, 0)
  head.add(muzzle)
  animal.voiceAnchor = muzzle
  const neck = new T.Group()
  neck.matrixAutoUpdate = false
  animal.add(neck)
  neck.add(head)
  bind(body.geometry, 0, 1, (_x, y) => T.MathUtils.smoothstep(y, 3.36, 5.92))
  body.material = w.tableau
  // Late registration leaves the existing characters' seeded phases intact.
  w.after.push(() => {
    attach(w, body, ({ b }, t) => {
      const dip = pulse(t % 21, 4, 6.8, 9.64, 12.23)
      pivot(
        b[1],
        b[0],
        [1.41, 3.57, 0],
        0.089 * drift(t, 47, 1, 4.9),
        0,
        -0.218 * dip + 0.022 * Math.sin(t)
      )
      neck.matrix.copy(b[1])
      neck.matrixWorldNeedsUpdate = true
    })
  })
}
function catchOfCat(w, cat) {
  const f = new Forms()
  f.oval([0.029, -0.195, 0], [0.088, 0.167, 0.08], ink, [0, 0, 0.15], 7)
  f.oval([0.017, -0.067, 0.03], [0.089, 0.074, 0.103], 0x392f27, [], 6)
  for (const d of [-1, 1]) {
    f.oval([0.053, -0.037, d * 0.07], [0.04, 0.05, 0.022], brown, [], 5)
    for (const k of [-1, 1]) {
      const y = k < 0 ? -0.117 : -0.288
      f.rod([0.046, y, 0.033 * d], [0.134 + 0.052 * k, y - 0.093, 0.112 * d], 0.035, 0.013, ink, 4)
    }
  }
  f.curl(
    [
      [0.03, -0.31, 0],
      [0.06, -0.448, -0.036],
      [-0.036, -0.524, -0.04],
      [-0.082, -0.49, 0],
    ],
    [0.02, 0.012, 0.007, 0.002],
    ink,
    8,
    4
  )
  const catchMesh = f.mesh(w.paints[0])
  catchMesh.name = 'Добыча кошки'
  cat.add(catchMesh)
  const { actor } = cat
  const move = actor.update
  // Hold the prey at the lower jaw, but let it hang vertically while the
  // cat walks. The hunting cat cannot graze with its mouth full.
  actor.fixed = true
  actor.update = (a, t, ...args) => {
    move(a, t, ...args)
    catchMesh.position.set(1.398, 0.927, 0.058).applyMatrix4(a.b[5])
    catchMesh.rotation.z =
      0.12 * Math.sin(3.61 * t) + (a.stride?.weight ?? 0) * 0.19 * Math.sin(a.stride?.angle ?? 0)
  }
  catchMesh.position.set(1.398, 0.927, 0.058)
}
export function eden(w) {
  spires(w)
  elephant(w)
  spottedGiraffe(w)
  for (const [u, v, s, a, k, c] of herd) {
    const o = placeAnimal(w, u, v, s, a, k, c)
    const beast = o.actor.beast
    const length = { cat: 0.307, dog: 0.47, stag: 0.414, boar: 0.558 }[k] ?? 0.609
    beast.voicePoint ??= [
      beast.reach + length,
      beast.eye - (k === 'cat' ? 0.171 : k === 'boar' ? 0.091 : 0.296),
      0.04,
    ]
    if (u === 59) catchOfCat(w, o)
  }
  rabbits(w)
  porcupine(w)
  pondCreatures(w)
  const m = new Model(w, 391, 472, 'Дерево со змеёй')
  const stem = (h) => [0.217 * Math.sin(h * 0.75), h, 0.136 * Math.sin(h * 0.917)]
  const at = (h, a, r) => {
    const [x, y, z] = stem(h)
    return [x + r * Math.cos(a), y, z + r * Math.sin(a)]
  }
  rings(
    m,
    123,
    28,
    (j, a) => {
      const h = j * 0.069 - 0.22
      return at(
        h,
        a,
        0.348 + 0.14 * Math.exp(-h * 2) + 0.031 * Math.sin(a * 7 + h) + 0.018 * Math.sin(h * 29 + a * 3)
      )
    },
    (x, y, z) =>
      color(0x725233).multiplyScalar(
        0.901 + 0.166 * Math.sin(y * 27 + 3 * z) + 0.122 * Math.sin(39 * x + 16 * z)
      )
  )
  radial(32, (dx, dz, a, i) => {
    const len = w.r(0.86, 3.63),
      rise = w.r(1.17, 3.36),
      tint = w.r() > 0.5 ? 0x58742d : 0x84902b
    lamina(m, ...stem(7.8), a, len, rise, 0.234, 0.63, dx * 0.62, tint, false, 0.117)
    lamina(
      m,
      ...stem(7.67),
      a + 0.131,
      len * 0.893,
      -rise * 0.39,
      0.183,
      0.93,
      dz * 0.76,
      i % 2 ? 0x51742b : 0x65732b,
      false,
      0.161
    )
    if (i % 4 === 1)
      m.curl(
        [stem(0.81), at(0.286, a, 0.261), at(0.044, a, 0.513), at(-0.23, a, 0.983)],
        [0.076, 0.143, 0.082, 0.016],
        0x604534,
        14
      )
  })
  // The fruit hangs in compact red-gold clusters on arching stems.
  radial(7, (_dx, _dz, a, i) => {
    const reach = 2.213 + 0.61 * Math.cos(i * 4)
    const fruit = at(6.58 + 0.508 * Math.sin(i * 3.9), a, reach)
    m.curl(
      [stem(7.63), at(7.842, a, reach * 0.57), at(fruit[1] + 0.47, a, reach - 0.039), fruit],
      [0.061, 0.049, 0.033, 0.021],
      0x896330,
      14
    )
    const [x, y, z] = fruit
    for (let k = 0; k < 26; k++) {
      const t = k / 25,
        b = a + k * 2.39996,
        r = 0.227 * Math.sin(0.354 + t * 2.707)
      m.oval(
        [x + r * Math.cos(b), y - 0.68 * t, z + r * Math.sin(b)],
        [0.092, 0.133, 0.089],
        [0x8d4231, 0xc37546, 0xb55b35, 0xd69957][(k + i) % 4],
        [0.14 * Math.cos(b), 0, 0.26 * Math.sin(b)],
        7
      )
    }
  })
  const coil = Array.from({ length: 65 }, (_, i) => at(0.037 + i * 0.099, i * 0.307, 0.384 + 0.00083 * i))
  const serpent = m.curl(
    coil,
    coil.map((_, i) => 0.017 + i * 0.00143),
    (x, y, z) => color(0x24241d).lerp(color(0x868241), 0.21 + 0.167 * Math.sin(y * 46 + 9 * z)),
    178,
    13
  )
  const [x, y, z] = coil.at(-1)
  bind(serpent, 0, 1, (_x, h) => T.MathUtils.smoothstep(h, y - 0.49, y - 0.056))
  const head = m.shapes.length
  m.oval([x, y, z], [0.236, 0.144, 0.212], 0x575028, [], 26)
  for (const d of [-1, 1]) {
    m.oval([x + d * 0.149, y + 0.032, z + 0.137], [0.041, 0.042, 0.031], 0xc39844, [], 12)
    m.oval([x + d * 0.157, y + 0.032, z + 0.161], [0.012, 0.029, 0.011], ink, [], 10)
  }
  assign(m, head, 1)
  assign(m, 0, 0)
  const tree = m.place(1, 0, 0.49)
  w.trees?.push({ x: tree.position.x, z: tree.position.z, r: 1.03 })
  tree.material = w.tableau
  const snake = new T.Group()
  snake.name = 'Змея на пальме'
  tree.add(snake)
  snake.matrixAutoUpdate = false
  const f = new Forms()
  f.curl(
    [
      [0, 0, 0],
      [0, -0.012, 0.043],
      [0, -0.018, 0.118],
    ],
    [0.009, 0.007, 0.005],
    0x92352b,
    6,
    4
  )
  for (const d of [-1, 1])
    f.rod([0, -0.018, 0.118], [0.034 * d, -0.024, 0.184], 0.006, 0.001, 0xb44d34, 5)
  const tongue = f.mesh(w.paints[0])
  tongue.position.set(x, y - 0.047, z + 0.192)
  tongue.scale.z = 0.01
  snake.add(tongue)
  snake.voiceAnchor = tongue
  w.after.push(() => {
    attach(w, tree, ({ b }, t) => {
      const u = t % 8.43
      const flick = pulse(u, 1.7, 1.81, 1.94, 2.06) + pulse(u, 2.08, 2.17, 2.23, 2.36)
      tongue.scale.z = 0.01 + 0.99 * flick
      pivot(
        b[1],
        b[0],
        coil[62],
        -0.11 * Math.sin(1.32 * t),
        0.36 * drift(t, 82, 3, 3.1),
        0.09 * Math.cos(1.07 * t)
      )
      snake.matrix.copy(b[1])
      snake.matrixWorldNeedsUpdate = true
    })
  })
}
