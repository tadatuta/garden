import { fb, clamp, color, TAU, randomSeed } from '../paint.js'
import * as T from 'three'
import { rings } from './sculpt.js'
import { Forms } from '../forms.js'

// Build each spur from its own foot to its summit. Erode channels
// longitudinally, exposing warm strata where the crown breaks away.
export function spur(m, x, z, w, h, d, tilt = 0) {
  const q = x * 0.89 - z * 0.62
  const night = x > 37
  const body = color(night ? 0x343039 : x < -38 ? 0x4a777b : 0x507d97),
    cap = color(night ? 0x754139 : 0xabc2bb)
  const ridge = clamp((-z - 72) * 0.021)
  const base = z > 50 ? (z - 50) * 0.59 : 0
  const n = 11
  rings(
    m,
    n,
    19,
    (i, a) => {
      const t = i / (n - 1),
        f = Math.sin(a),
        g = Math.cos(a),
        u = a + t * 0.392 + q
      const wave =
        0.19 * Math.cos(u * 4 + t) +
        0.064 * Math.sin(8 * a + q) +
        0.18 * fb(x + f * 3 + t * 0.5, z + g * 3 - t)
      const s = (0.002 + (1 - t) ** (0.76 + Math.sin(q) * 0.22)) * (1 + wave)
      const y = base - 3 + t * (h + 2.8) * (1 + 0.29 * ridge) + t * (1 - t) * wave * h * 0.74
      return [
        x + w * (s * f + t * tilt + 0.041 * Math.sin(t * 6 + q)),
        y,
        z + d * (s * g + 0.22 * t * Math.sin(q)),
      ]
    },
    (u, y, v) => {
      const t = (y - base) / h,
        grit = fb(u * 0.28, v * 0.21)
      return body
        .clone()
        .lerp(cap, 0.69 * clamp((t - 0.61) * 2.7 + grit * 0.67))
        .multiplyScalar(
          0.877 + 0.126 * grit + 0.114 * Math.sin(1.13 * y + u * 0.41) + 0.089 * Math.sin(q)
        )
    }
  )
}

// Folded blades, sepals and leaves, each side with its own normal and
// value. Batch the vertices of a whole hedgerow into one indexed mesh.
export class Leaves {
  p = []
  index = []
  dye = []
  wind = []
  leaf(x, y, z, a, len, wide, lift, tint, bend = 0, sway = 0.046) {
    const u = Math.cos(a),
      v = Math.sin(a),
      i = this.p.length / 3
    const point = (t, s, h, k) => {
      this.p.push(x + len * u * t - wide * v * s, y + lift * t + h, z + len * v * t + wide * u * s)
      this.dye.push(tint.r * k, tint.g * k, tint.b * k)
      this.wind.push(sway * t * t)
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
export function branch(m, leaves, x, y, z, s, j, rise) {
  const a = j * 2.41 + 0.27 * x,
    tint = color(j % 2 ? 0x617122 : 0x828536)
  const dx = Math.sin(a) * s * 0.638,
    dz = Math.cos(a) * s * 0.673
  const length = s * (0.97 - 0.189 * Math.cos(a * 2))
  const cx = x + dx,
    cy = y + rise * s,
    cz = z + dz
  m.curl(
    [
      [x, y + s * 0.49, z],
      [x + dx * 0.22, y + s * 1.24, z + dz * 0.19],
      [x + dx * 0.828, y + s * 1.48, z + dz * 0.828],
      [cx, cy, cz],
    ],
    [s * 0.065, s * 0.052, s * 0.028, 0.012],
    0x493b21,
    7,
    5
  )
  const r = randomSeed(Math.floor((3 * cx + cz) * 208191))
  const shape = (f, b) => {
    const c = Math.cos(b),
      u = Math.sin(b)
    const w =
      length *
      Math.sqrt(Math.max(0.00001, 1 - f * f)) *
      (0.539 + 0.079 * Math.sin(4 * b + 5 * f) + 0.071 * Math.sin(9 * b - 4 * f))
    return [cx + w * c, cy + length * 0.673 * f, cz + w * u]
  }
  rings(
    m,
    8,
    10,
    (i, t) => shape(i / 3.5 - 1, t),
    (x, h, z) => tint.clone().multiplyScalar(0.646 + (0.332 * (h - cy)) / s + r(-0.076, 0.077))
  )
  const n = s < 0.71 ? 12 : 22
  for (let i = 0; i < n; i++) {
    const f = r(-0.87, 0.967),
      b = TAU * 0.618 * i
    const [px, py, pz] = shape(f, b)
    const shade = tint.clone().multiplyScalar(0.861 + r(-0.22, 0.17) + f * 0.28)
    for (let k = 0; k < 3; k++) {
      const a = b + k * 0.86 - 0.86
      const v = r(0.109, 0.262) * s
      leaves.leaf(
        px,
        py,
        pz,
        a,
        v,
        v * r(0.193, 0.43),
        v * (f + 0.21 - k * 0.167),
        shade,
        0.061 * s,
        0.034
      )
    }
  }
}

// Triangular interpolation on the actual walking mesh, including the
// diagonal edge inside each cell. This keeps the roots on the ground.
function sample(g, x, z) {
  const { width, height, widthSegments: n, heightSegments: h } = g.parameters
  const p = g.attributes.position,
    u = ((x - p.getX(0)) * n) / width,
    v = ((z - p.getZ(0)) * h) / height
  const i = Math.floor(u),
    j = Math.floor(v),
    a = u - i,
    b = v - j,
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
          y = sample(w.ground, x, z)
        if (y < -0.069) continue
        const wet = clamp(1 - y * 4)
        const field = fb(x * 0.18, z * 0.16) + 0.31 * fb(x * 0.948, z * 1.06)
        if (field < -0.11 && !wet && r() < 0.86) continue
        const s = (0.049 + 0.119 * clamp(0.319 + field) + wet * 0.182) * r(0.65, 1.56)
        const type = r() < 0.047 && field > 0.071 && wet < 0.21 ? (r() > 0.31 ? 1 : 2) : 0
        clumps[type].push([x, y, z, s * (type > 0 ? 1.46 : 1), r(0, TAU)])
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
  const detail = w.detailAt,
    dispose = w.dispose
  w.detailAt = (eye, time) => {
    detail?.(eye, time)
    for (const [group, x, z] of rows) group.visible = (eye.x - x) ** 2 + (eye.z - z) ** 2 < 29 * 29
  }
  w.dispose = () => {
    for (const [group] of rows) for (const mesh of group.children) mesh.dispose()
    dispose()
  }
}
