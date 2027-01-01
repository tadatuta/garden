import { trail } from './descent.js'
import { fb, clamp, color, TAU, randomSeed } from '../paint.js'
import * as T from 'three'
import { rings } from './sculpt.js'
import { Forms } from '../forms.js'
import { X, Z, base } from './map.js'

// Folded blades, sepals and leaves, each side with its own normal and
// value. Batch the vertices of a whole hedgerow into one indexed mesh.
export class Leaves {
  p = []
  index = []
  dye = []
  wind = []
  leaf(x, y, z, a, len, wide, lift, tint, bend = 0, sway = 0.046, attachment = 0) {
    const u = Math.cos(a),
      v = Math.sin(a),
      i = this.p.length / 3
    const point = (t, s, h, k) => {
      this.p.push(x + len * u * t - wide * v * s, y + lift * t + h, z + len * v * t + wide * u * s)
      this.dye.push(tint.r * k, tint.g * k, tint.b * k)
      this.wind.push(attachment + sway * t * t)
    }
    point(0, 0, 0, 0.63)
    point(0.54, -1, bend, 0.941)
    point(0.48, 0, bend + wide * 0.44, 1.067)
    point(0.55, 1, bend, 0.851)
    point(1, 0, 0, 1.12)
    this.index.push(i, i + 1, i + 2, i, i + 2, i + 3, i + 1, i + 4, i + 2, i + 2, i + 4, i + 3)
  }
  mesh(m) {
    if (!this.p.length) return
    const g = new T.BufferGeometry()
    g.setIndex(this.index)
    for (const [name, data, k] of [
      ['position', this.p, 3],
      ['color', this.dye, 3],
      ['wind', this.wind, 1],
    ]) {
      g.setAttribute(name, new T.Float32BufferAttribute(data, k))
    }
    g.computeVertexNormals()
    m.shapes.push(g)
    return g
  }
}
// A row of trees shares one mesh, but every trunk has its own proportions,
// twisting leader, bark furrows, pattern of forks and local palette.
export function treeCrown(m, leaves, x, y, z, s, rises, ground) {
  // The olive screen breaks into a lower, cooler copse in front of
  // the split blue rock. Fade it out before the cypress on the gold ledge.
  const cool =
    T.MathUtils.smoothstep(x, X(137), X(160)) *
    (1 - T.MathUtils.smoothstep(x, X(246), X(269))) *
    (1 - T.MathUtils.smoothstep(Math.abs(z - Z(218)), 1.82, 3.64))
  s *= 1 - 0.27 * cool
  const r = randomSeed(Math.floor(x * 428733 + z * 13713))
  const type = Math.floor(r(0, 5))
  const spear = type === 1,
    willow = type === 2,
    fruit = type === 3,
    pine = type === 4
  const [deep, lit] = [
    [0x3a512f, 0x909437],
    [0x214435, 0x67783e],
    [0x405d3b, 0x9d9e4f],
    [0x46502b, 0xa49b34],
    [0x2a503f, 0x5d803b],
  ][type]
  const shadeLeaf = color(deep).lerp(color(0x0f2837), 0.92 * cool)
  const lightLeaf = color(lit).lerp(color(0x427070), 0.87 * cool)
  const bark = color(willow ? 0x745d47 : fruit ? 0x665029 : 0x57422f)
  const tilt = r(-0.16, 0.16),
    turn = r(0, TAU),
    tall = s * (spear ? 1.32 : pine ? 1.23 : r(0.86, 1.07))
  const stem = (t) => [
    x + s * (tilt * t + 0.061 * Math.sin(3.78 * t)),
    y + t * tall,
    z + s * 0.114 * (Math.sin(turn + 1.65 * t) - Math.sin(turn)),
  ]
  const heights = [-0.214, 0.04, 0.21, 0.51, 0.8, 1.27, 1.76, 2.18, 2.62, 3.01]
  const radii = [0.243, 0.193, 0.14, 0.115, 0.102, 0.086, 0.061, 0.038, 0.026, 0.004]
  rings(
    m,
    heights.length,
    14,
    (j, a) => {
      const t = heights[j],
        [cx, cy, cz] = stem(t)
      const d = s * radii[j] * (1 + 0.121 * Math.cos(6 * a + t) + 0.083 * Math.sin(3 * a - 2 * t))
      return [cx + d * Math.cos(a), cy, cz + d * Math.sin(a)]
    },
    (x, y, z, i) =>
      bark.clone().multiplyScalar(0.95 + 0.232 * Math.cos(3.28 * (i % 14)) + r(-0.131, 0.12))
  )
  for (let j = 0; j < 4; j++) {
    const a = turn + j * 1.57,
      u = Math.cos(a) * s,
      v = Math.sin(a) * s
    m.curl(
      [
        stem(0.45),
        [x + 0.102 * u, y + 0.106 * s, z + 0.102 * v],
        [x + 0.31 * u, terrainY(ground, x + 0.31 * u, z + 0.31 * v) + 0.024 * s, z + 0.31 * v],
        [x + 0.61 * u, terrainY(ground, x + 0.61 * u, z + 0.61 * v) - 0.143 * s, z + 0.61 * v],
      ],
      [s * 0.06, s * 0.1, s * 0.066, s * 0.006],
      () => bark,
      5,
      5
    )
  }
  for (let j = 0; j < 8; j++) {
    const a = j * 2.399 + turn,
      progress = j / 7
    const b =
      (spear ? 1.16 : pine ? 1.39 : 1.51) +
      progress * (spear ? 2.19 : pine ? 1.72 : 1.23) +
      0.31 * (rises[j] - 2.29)
    const [sx, sy, sz] = stem(b)
    const d =
      s *
      r(0.78, 1.04) *
      (spear ? 0.37 : willow ? 1.124 : pine ? 1.16 : 0.94) *
      (1 - Math.pow(progress, spear ? 1.61 : 2.78))
    const u = Math.cos(a),
      v = Math.sin(a),
      cx = sx + d * u,
      cy = sy,
      cz = sz + d * v
    const joint = [cx - 0.31 * d * u + 0.12 * v * s, cy - s * 0.34, cz - 0.31 * d * v - 0.12 * s * u]
    const tuft = [cx, cy, cz]
    m.curl(
      [stem(0.52 + 0.97 * progress), stem(b * 0.65), joint, tuft],
      [s * 0.072, s * 0.052, s * 0.035, s * 0.009],
      () => bark,
      9,
      6
    )
    const width =
      (spear ? 0.342 : willow ? 0.617 : pine ? 0.741 : 0.54) *
      s *
      r(0.79, 1.11) *
      (1 - (spear ? 0.48 : 0.17) * progress)
    const height = (spear ? 0.78 : willow ? 0.452 : pine ? 0.312 : 0.626) * s * r(0.81, 1.23)
    const tint = shadeLeaf.clone().lerp(lightLeaf, r(0.3, 0.66) + 0.239 * progress)
    const shape = (h, t) => {
      const p =
        1 +
        0.183 * Math.sin(t * 4 + 3 * h + a) +
        0.134 * Math.cos(t * 7 - 5 * h) +
        0.091 * Math.cos(11 * t + h)
      const w = width * Math.sqrt(Math.max(0.0001, 1 - h * h)) * p * (spear ? 1 - h * 0.36 : 1)
      return [
        cx + w * Math.cos(t) + 0.075 * h * u * s,
        cy + height * h + 0.29 * (p - 1) * s,
        cz + w * Math.sin(t) + 0.075 * h * v * s,
      ]
    }
    rings(
      m,
      7,
      11,
      (i, t) => shape(i / 3 - 1, t),
      (_, h) => tint.clone().multiplyScalar(0.691 + (0.29 * (h - cy)) / height + r(-0.101, 0.114))
    )
    const n = s < 0.7 ? 12 : 20
    for (let i = 0; i < n; i++) {
      const h = r(-0.93, 0.974),
        b = i * 2.399 + turn
      const [px, py, pz] = shape(h, b)
      const shade = tint
        .clone()
        .lerp(lightLeaf, r(0.19, 0.58))
        .multiplyScalar(0.97 + r(-0.122, 0.176) + h * 0.203)
      if (i < 2) m.rod(joint, [px, py, pz], 0.021 * s, 0.006 * s, () => bark, 5)
      if (fruit && i < 3 && h < 0.12) {
        m.oval(
          [px, py - 0.049 * s, pz],
          [0.061 * s, 0.073 * s, 0.061 * s],
          i === 0 ? 0xdd992e : 0xaf4430,
          [],
          8
        )
      }
      if (willow && h < 0.32 && i % 2 === 0) {
        const len = r(0.46, 1.119) * s,
          ex = px + 0.172 * Math.cos(b) * s,
          ez = pz + 0.172 * Math.sin(b) * s
        m.rod([px, py, pz], [ex, py - len, ez], 0.012 * s, 0.004 * s, 0x656738, 4)
        for (let k = 0; k < 8; k++) {
          const t = k / 8
          leaves.leaf(
            px + (ex - px) * t,
            py - len * t,
            pz + (ez - pz) * t,
            b + (k % 2 ? 1 : -1),
            0.114 * s,
            0.037 * s,
            -0.318 * s,
            shade,
            0.051 * s,
            0.066
          )
        }
      }
      for (let k = -1; k <= 1; k++) {
        const len = r(0.124, 0.254) * s
        leaves.leaf(
          px,
          py,
          pz,
          b + k * 0.827,
          len * (spear ? 0.63 : 1),
          len * (pine ? 0.22 : r(0.24, 0.416)),
          len * (h + 0.16 + (spear ? 0.92 : 0) + k * 0.23),
          shade,
          0.052 * s,
          0.041
        )
      }
    }
  }
}

// Triangular interpolation on the actual walking mesh, including the
// diagonal edge inside each cell. This keeps the roots on the ground.
export function terrainY(g, x, z) {
  const { width, height, widthSegments: n, heightSegments: h } = g.parameters
  const p = g.attributes.position,
    u = ((x - p.getX(0)) * n) / width,
    v = ((z - p.getZ(0)) * h) / height
  const i = clamp(Math.floor(u), 0, n - 1),
    j = clamp(Math.floor(v), 0, h - 1),
    a = clamp(u - i),
    b = clamp(v - j),
    k = j * (n + 1) + i
  const side = p.getY(k + 1),
    below = p.getY(k + n + 1)
  return a + b <= 1
    ? p.getY(k) * (1 - a - b) + a * side + b * below
    : p.getY(k + n + 2) * (a + b - 1) + (1 - b) * side + (1 - a) * below
}
function rosette(type) {
  const plants = new Leaves(),
    r = randomSeed(739 + type * 43)
  const green = color(type === 2 ? 0x657439 : 0x939841)
  for (let j = 0; j < 9; j++) {
    const a = j * 2.395 + type * 0.41,
      h = r(0.52, 1.13),
      s = j / 9
    plants.leaf(
      0,
      -0.09,
      0,
      a,
      0.17 + s * 0.83,
      type === 2 ? 0.096 : 0.047,
      h * (1.1 - s * 0.571),
      green.clone().multiplyScalar(r(0.728, 1.091)),
      s * 0.26,
      0.192
    )
  }
  if (type === 1 || type === 2) {
    const c = color(type === 1 ? 0xead9a1 : 0xcf4426)
    plants.leaf(0, -0.07, 0, 1.11, 0.031, 0.021, 1.32, green, 0, 0.11)
    for (let i = 0; i < 6; i++)
      plants.leaf(0.013, 1.242, 0.023, (i * TAU) / 6, 0.184, 0.088, 0.111, c, -0.023, 0.0)
    for (let i = 0; i < 4; i++)
      plants.leaf(0.013, 1.255, 0.023, (i * TAU) / 4, 0.072, 0.049, 0.134, color(0xe7b324), 0.028, 0.0)
  }
  const geo = plants.mesh(new Forms())
  geo.setAttribute('art', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3))
  // Anchor petal vertices to the flexion of the tip of their stem.
  const { position, wind } = geo.attributes
  for (let i = 0; i < position.count; i++) if (position.getY(i) > 1.185) wind.setX(i, 0.11)
  return geo
}
// The foreground shelf is short, painted turf.
export function shortGrass(x, z) {
  return Math.abs(x - X(230)) < 6.9 && Math.abs(z - Z(830)) < 1.8
}

export function meadow(w) {
  const rows = [],
    matrix = new T.Matrix4()
  const plants = [0, 1, 2].map(rosette)
  const span = 12
  for (let i = -6; i < 3; i++)
    for (let j = -5; j < 9; j++) {
      const r = randomSeed(73653 + i * 42793 + j * 2283),
        clumps = [[], [], []]
      for (let k = 0; k < (w.cpu ? 416 : 825); k++) {
        const x = (i + r()) * span,
          z = (j + r()) * span,
          y = terrainY(w.ground, x, z)
        if (y < -0.069 || (z > 53 && Math.abs(x - trail(z)) < 0.67)) continue
        const wet = clamp(1 - y * 4)
        const field = fb(x * 0.18, z * 0.16) + 0.31 * fb(x * 0.948, z * 1.06)
        if (field < -0.11 && !wet && r() < 0.86) continue
        const s = (0.049 + 0.119 * clamp(0.319 + field) + wet * 0.182) * r(0.65, 1.56)
        const type = r() < 0.047 && field > 0.071 && wet < 0.21 ? (r() > 0.31 ? 1 : 2) : 0
        // The soil inside and just outside the rabbit hole is bare.
        // Draw the azimuth first to preserve all subsequent clumps.
        const angle = r(0, TAU)
        if (Math.abs(x - X(386)) < 0.77 && Math.abs(z - Z(799)) < 0.79) continue
        if (shortGrass(x, z)) continue
        clumps[type].push([x, y, z, s * (type > 0 ? 1.46 : 1), angle])
      }
      const group = new T.Group()
      group.name = 'Луговые травы'
      for (let k = 0; k < 3; k++) {
        if (!clumps[k].length) continue
        const patch = new T.InstancedMesh(plants[k], w.paint, clumps[k].length)
        clumps[k].forEach(([x, y, z, s, a], idx) => {
          matrix
            .makeRotationY(a)
            .scale(new T.Vector3(s, s, s))
            .setPosition(x, y, z)
          patch.setMatrixAt(idx, matrix)
        })
        group.add(patch)
      }
      group.visible = false
      rows.push([group, (i + 0.5) * span, (j + 0.5) * span])
      w.scene.add(group)
    }
  const detail = w.detailAt
  w.detailAt = (eye, time) => {
    detail?.(eye, time)
    for (const [group, x, z] of rows) group.visible = (eye.x - x) ** 2 + (eye.z - z) ** 2 < 29 * 29
  }
}
// Keep the fruit clusters on the original eight boughs. Small leaves and
// shading use a private seed, independent of the other plantings.
export function fruitTree(m, r) {
  // Low forks and exposed roots extend beyond the base of the trunk.
  m.world.trees?.push({ x: X(m.u), z: Z(m.v), r: 1.24 })
  const q = randomSeed(m.u * 1831 + m.v),
    leaves = new Leaves()
  const floor = (x, z) => terrainY(m.world.ground, X(m.u) + x, Z(m.v) + z) - base(m.u, m.v)
  const bark = (x, y, z) =>
    color(0x64482f).multiplyScalar(0.91 + 0.121 * Math.sin(39 * x + 23 * z + y * 0.48) + q(-0.058, 0.081))
  m.curl(
    [
      [0, -0.38, 0],
      [-0.156, 1.29, 0.084],
      [-0.19, 1.97, 0],
      [0.24, 3.36, 0],
      [0.08, 6.34, 0],
    ],
    [0.38, 0.205, 0.176, 0.137, 0.026],
    bark,
    34,
    17
  )
  for (let i = 0; i < 6; i++) {
    const x = Math.cos(i * 2.4),
      z = Math.sin(i * 2.4)
    m.curl(
      [
        [-0.11, 0.77, 0.05],
        [x * 0.231, 0.225, z * 0.212],
        [x * 0.586, floor(x * 0.586, z * 0.557) + 0.041, z * 0.557],
        [x * 0.994, floor(x * 0.994, z * 0.931) - 0.195, z * 0.931],
      ],
      [0.096, 0.136, 0.091, 0.01],
      bark,
      12,
      8
    )
  }
  for (let j = 0; j < 8; j++) {
    // Open two sight lines through the canopy. From the path a second
    // fruit otherwise hides the small apple just above the fingertips.
    const clear = (m.u === 1340 && j >= 1 && j <= 3) || (m.u === 1318 && (j === 0 || j >= 6))
    const a = (j * TAU) / 8,
      y = r(clear ? 5.76 : 3.91, 7.29),
      x = Math.sin(a) * r(1.12, 2.64),
      z = Math.cos(a) * 2.17
    const fork = [x * 0.64, y * 0.786, z * 0.58]
    m.curl(
      [[0, 2.31, 0], [x * 0.29, 2.84, z * 0.31], fork, [x, y, z]],
      [0.178, 0.124, 0.091, 0.026],
      bark,
      17,
      10
    )
    const tint = color(j % 2 ? 0x52632c : 0x687831)
    const leafPoint = (t, b) => {
      const ripple =
        0.149 * Math.cos(b * 5 + 2 * t) + 0.095 * Math.sin(9 * b - 3 * t) + 0.095 * Math.cos(13 * b + t)
      const d = (1.29 + ripple) * Math.sqrt(Math.max(0, 1 - t * t))
      return [x + d * Math.cos(b), y + 1.34 * t + 0.38 * ripple, z + d * Math.sin(b)]
    }
    rings(
      m,
      13,
      23,
      (i, b) => leafPoint(i / 6 - 1, b),
      (x, h) => tint.clone().multiplyScalar(0.689 + 0.225 * (h - y) + q(-0.12, 0.126))
    )
    for (let k = 0; k < 72; k++) {
      const b = k * 2.4,
        t = k < 23 ? r(-0.929, 0.896) : q(-0.971, 0.964)
      const p = leafPoint(t, b)
      const [u, h, v] = p
      if (k % 9 === 0)
        m.curl([fork, [u * 0.84, h - 0.314, v * 0.83], p], [0.061, 0.039, 0.008], bark, 8, 6)
      const shade = tint.clone().multiplyScalar(q(0.79, 1.39) + t * 0.174)
      for (let i = -2; i <= 2; i++)
        leaves.leaf(
          ...p,
          b + i * 0.693,
          q(0.217, 0.456),
          q(0.071, 0.141),
          0.21 * t + q(-0.14, 0.193),
          shade,
          0.105,
          0.06
        )
      if (k % 9 === 3 && t < 0.273) {
        m.rod(p, [u, h - 0.241, v], 0.021, 0.014, 0x4f3821, 7)
        m.oval(
          [u, h - 0.329, v],
          [0.161, 0.188, 0.149],
          (x, y) => color(0x92291b).lerp(color(0xe98931), clamp(2.46 * (y - h + 0.374))),
          [],
          15
        )
        leaves.leaf(u, h - 0.151, v, b, 0.219, 0.083, 0.052, color(0x768634), 0.063)
      }
    }
  }
  leaves.mesh(m)
}
