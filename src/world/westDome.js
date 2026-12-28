import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { Model } from './art.js'
import { sceneRandom } from './identity.js'
import { X, Z } from './map.js'
import { terrainY } from './grove.js'
import { rings } from './sculpt.js'

// A long slit descends from the curved point on the right to the hem.
// The hidden lining and the continuation of the drops are reconstructions.
const width = 1.17,
  depth = 0.826,
  rise = 0.986,
  hem = 0.348
export const domeAnchor = [501, 405]
const mouth = (t) => 0.814 - 0.24 * t
const gap = (t) => 0.19 * Math.max(0, 1 - t / 0.59) ** 0.78
export function domePoint(t, a, d = 0) {
  const lat = Math.PI * t * 0.5
  const r = Math.cos(lat)
  const f = r * (1 + 0.018 * Math.sin(3 * a + 2 * t) + 0.009 * Math.cos(7 * a - 3 * t))
  return new Vector3(
    (width + d) * f * Math.sin(a) - 0.093 * Math.sin(lat),
    hem + (rise + d) * Math.sin(lat) - 0.043 * f * Math.sin(a) + 0.016 * r * Math.cos(4 * a),
    (depth + d) * f * Math.cos(a)
  )
}

function casing(m) {
  const rows = m.world.cpu ? 29 : 55,
    cols = m.world.cpu ? 74 : 144
  const vertices = [],
    faces = [],
    dyes = []
  const yellow = color(0xd3ad69),
    oxide = color(0x8b4e25),
    inside = color(0x322215)
  const row = cols + 1,
    layer = (rows + 1) * row
  const quad = (a, b, c, d) => faces.push(a, b, c, c, b, d)
  for (const inner of [false, true]) {
    for (let j = 0; j <= rows; j++) {
      const t = j / rows
      for (let i = 0; i <= cols; i++) {
        const a = mouth(t) + gap(t) + ((TAU - 2 * gap(t)) * i) / cols
        const p = domePoint(t, a, inner ? -0.026 : 0)
        vertices.push(...p.toArray())
        const streak = 0.047 * Math.sin(79 * a - 3 * t) + 0.026 * Math.sin(61 * a + t * 23)
        const shade = clamp(0.29 + 0.52 * t - 0.19 * p.x - 0.165 * p.z)
        const dye = inner
          ? inside.clone().lerp(oxide, 0.16 * (1 - t))
          : yellow
              .clone()
              .lerp(oxide, shade)
              .multiplyScalar(1 + streak * (1 - t))
        dyes.push(dye)
        const k = j * row + i + (inner ? layer : 0)
        if (i < cols && j < rows) {
          if (inner) quad(k, k + row, k + 1, k + row + 1)
          else quad(k, k + 1, k + row, k + row + 1)
        }
        if (inner) continue
        if (!j && i < cols) quad(k, k + layer, k + 1, k + layer + 1)
        if (j < rows && t < 0.59) {
          if (!i) quad(k, k + row, k + layer, k + layer + row)
          if (i === cols) quad(k, k + layer, k + row, k + layer + row)
        }
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  m.ink(g, (x, y, z, i) => dyes[i])
  for (const sign of [-1, 1]) {
    const edge = Array.from({ length: 21 }, (_, i) => {
      const t = (0.59 * i) / 20
      return domePoint(t, mouth(t) + sign * gap(t), -0.002).toArray()
    })
    m.curl(edge, [0.015, 0.009, 0.003], sign === 1 ? 0xeacb80 : 0x87501e, 29, 9)
  }
}

// Paint each scarlet bead on the curve, from its dark footprint to the
// off-centre ivory glint. Its axes follow the two local surface tangents.
function drop(m, t, a, radius) {
  const p = domePoint(t, a)
  const lateral =
    domePoint(t, a + 0.001)
      .sub(p)
      .length() * 1000
  const vertical =
    domePoint(t + 0.001, a)
      .sub(p)
      .length() * 1000
  const point = (x, y, h) =>
    domePoint(t + (radius * y) / vertical, a + (radius * x) / lateral, radius * h)
  const red = color(0xa93717),
    shadow = color(0x63230e),
    light = color(0xe0652f)
  const bands = [
    [1.04, -0.086],
    [1, 0.068],
    [0.87, 0.21],
    [0.58, 0.36],
    [0.25, 0.414],
    [0, 0.428],
  ]
  rings(
    m,
    bands.length,
    m.world.cpu ? 9 : 16,
    (row, angle) => {
      const [r, d] = bands[row]
      return point(r * Math.cos(angle), r * Math.sin(angle), d).toArray()
    },
    (x, y, z) => red.clone().lerp(y > p.y ? light : shadow, clamp((Math.abs(y - p.y) * 0.75) / radius))
  )
  const shine = point(-0.21, 0.26, 0.4)
  m.oval(shine.toArray(), [radius * 0.182, radius * 0.211, radius * 0.132], 0xf8e5b3, [0, a, -0.22], 10)
}
export function spottedShell(w) {
  const [u, v] = domeAnchor
  const m = new Model(w, u, v, 'Охристый панцирь с каплями')
  casing(m)
  branch(m)
  pinkBuds(m)
  const r = sceneRandom('garden/spotted-dome', w.cpu)
  for (const [t, amount] of [
    [0.135, 18],
    [0.31, 15],
    [0.48, 13],
    [0.642, 9],
    [0.785, 5],
  ]) {
    for (let i = 0; i < amount; i++) {
      const theta = (TAU * (i + r(-0.205, 0.205))) / amount + t * 0.47
      const lat = t + r(-0.065, 0.065)
      if (Math.abs(theta - mouth(lat)) < gap(lat) + 0.112) continue
      drop(m, lat, theta, r(0.023, 0.045))
    }
  }
  return m
}

// The black twig curls back through a chain of eight red beads. The
// larger hanging fruits share a fork beyond the two folded knees.
export const twig = [
  [0.089, 1.236, 0.295],
  [0.032, 1.456, 0.202],
  [-0.037, 1.853, 0.133],
  [-0.01, 2.25, 0.09],
  [0.14, 2.571, 0.055],
  [0.343, 2.731, 0.013],
  [0.55, 2.785, 0],
  [0.78, 2.768, -0.034],
  [0.96, 2.732, -0.06],
  [1.18, 2.61, -0.078],
  [1.428, 2.53, -0.066],
]
function branch(m) {
  const bark = color(0x372414)
  const bronze = color(0x82552c)
  const wood = (x, y, z) => bark.clone().lerp(bronze, 0.33 + 0.22 * Math.sin(x * 72 + y * 48 + z * 33))
  m.curl(twig, [0.046, 0.039, 0.034, 0.032, 0.03, 0.024, 0.016, 0.01, 0.006], wood, 64, 18)
  const center = [-0.384, 2.339, 0.231]
  const spiral = (t, r = 1) => {
    const a = -1.019 + 5.2 * t
    return [
      center[0] + Math.cos(a) * r * (0.57 - t * 0.173),
      center[1] + Math.sin(a) * r * (0.47 - 0.092 * t),
      center[2] + 0.048 * Math.sin(a),
    ]
  }
  const curls = Array.from({ length: 39 }, (_, i) => spiral(i / 38))
  curls.unshift([-0.037, 1.853, 0.133])
  m.curl(curls, [0.023, 0.013, 0.008, 0.006, 0.003], wood, 69, 12).name = 'curl'
  for (const [i, t] of [0.405, 0.469, 0.545, 0.624, 0.697, 0.774, 0.853, 0.937].entries()) {
    const stem = spiral(t)
    const end = spiral(t, 0.715)
    const mid = stem.map((x, j) => x * 0.546 + end[j] * 0.454)
    const r = 0.057 + 0.002 * i
    m.oval(mid, [r, r * 0.965, r * 0.914], i % 3 === 0 ? 0xa83416 : 0xaf451e, [], 21).name = 'berry'
    m.oval(end, [0.022, 0.025, 0.021], 0x231911, [], 15)
    m.oval([mid[0] - 0.011, mid[1] + 0.024, mid[2] + 0.83 * r], [0.009, 0.012, 0.009], 0xffdfa2, [], 10)
  }
}

function pinkBuds(m) {
  const wood = 0x3e2e12
  const fork = twig.at(-2)
  const tips = [[1.241, 2.327, 0.054], twig.at(-1)]
  m.curl([fork, [1.26, 2.52, -0.013], tips[0]], [0.012, 0.007], wood, 13, 8)
  for (const sign of [-1, 1]) {
    const root = twig[8]
    m.curl(
      [
        root,
        [1.015, 2.742 + sign * 0.075, -0.061],
        [1.04, 2.72 + sign * 0.157, -0.046],
        [1.083, 2.712 + sign * 0.212, -0.037],
      ],
      [0.006, 0.032, 0.023, 0.001],
      0x534620,
      16,
      10
    )
    const tip = tips[(sign + 1) / 2]
    const rad = sign < 0 ? 0.183 : 0.168
    const end = new Vector3(sign * 0.64, -0.76, sign * 0.06).normalize()
    const cross = new Vector3(-end.y, end.x, 0).normalize()
    const toward = new Vector3().crossVectors(end, cross)
    const at = (t, x = 0, y = 0) =>
      new Vector3(...tip)
        .addScaledVector(end, rad * t)
        .addScaledVector(cross, rad * x)
        .addScaledVector(toward, rad * y)
    const rose = color(sign < 0 ? 0xa26056 : 0xc58b79)
    const dark = color(0x723632)
    const shell = color(0xe7c2a3)
    const count = m.world.cpu ? 16 : 25
    const skin = (t, a) => {
      const radius = (0.68 + 0.063 * Math.cos(a * 5 - 0.33 * t)) * Math.sin(t * Math.PI) ** 0.67
      return at(0.045 + t * 2.29, radius * Math.sin(a), radius * Math.cos(a)).toArray()
    }
    rings(
      m,
      count,
      m.world.cpu ? 16 : 28,
      (row, a) => skin(row / (count - 1), a),
      (x, y, z) => {
        const p = new Vector3(x, y, z).sub(new Vector3(...tip))
        const hue = clamp(0.33 + (p.dot(cross) / rad) * 0.35 + (p.dot(toward) / rad) * 0.48)
        return dark
          .clone()
          .lerp(rose, hue)
          .lerp(shell, clamp(((0.5 + (sign * p.dot(cross)) / rad) * p.dot(toward)) / rad) * 0.51)
      }
    )
    m.oval(at(0.22).toArray(), [0.074, 0.078, 0.069], 0x713432, [], 19)
    m.oval(at(2.31).toArray(), [0.044, 0.048, 0.042], 0x171411, [], 16)
    for (const s of [-1, 1]) {
      m.curl(
        [0.23, 0.31, 0.4, 0.48].map((t) => skin(t, -0.12 + s * 0.065)),
        [0.002, 0.007, 0.001],
        0xe6cfac,
        12,
        7
      )
    }
  }
}

export function westDome(w) {
  const m = spottedShell(w)
  return m.place(1, 0, 1.04, terrainY(w.ground, X(m.u), Z(m.v)))
}
