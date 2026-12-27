import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { color, TAU } from '../paint.js'
import { placeParts } from './sculpt.js'

const toe = [-1.31, 0, 0.31]
const end = [3.15, 6, 0.23]
const length = new Vector3(...toe).distanceTo(new Vector3(...end))
const radius = (y) => 0.084 + (0.194 * y) / length
const roll = -Math.atan2(4.46, Math.hypot(6, 0.08))
const pitch = -Math.atan2(0.08, 6)

// Unroll the taper in angle and axial distance. Each rectangular cell
// has a circular lip, a bevel and a dark well cut into the wood itself.
export function reedWood(m) {
  const start = m.shapes.length
  const n = m.world.cpu ? 4 : 8
  const positions = [],
    indices = [],
    shade = []
  const step = 0.466,
    width = TAU / 8
  function vertex(a, y, gain = 1, depth = 0) {
    const r = radius(y) - depth
    positions.push(r * Math.sin(a), y, r * Math.cos(a))
    return shade.push(gain) - 1
  }
  function bridge(a, b, c, d) {
    indices.push(a, b, c, a, c, d)
  }
  function strip(lo, hi, left, right, cols, rows) {
    for (let j = 0; j <= rows; j++)
      for (let k = 0; k <= cols; k++) {
        const i = vertex(left + ((right - left) * k) / cols, lo + ((hi - lo) * j) / rows)
        if (j && k) bridge(i - cols - 2, i - cols - 1, i, i - 1)
      }
  }
  const bottom = 2.03
  const top = bottom + 7 * step
  const span = 4 * n
  strip(0, bottom, -width, TAU - width, span, 12)
  strip(top, length, -width, TAU - width, span, 14)
  for (let h = 0; h < 7; h++) {
    const y0 = bottom + h * step
    strip(y0, y0 + step, width, TAU - width, 3 * n, n)
    const mid = y0 + 0.5 * step
    const hole = 0.051 + 0.0028 * h
    const square = []
    for (let j = 0; j < n; j++) {
      const q = (2 * j) / n - 1
      square.push([q, -1])
    }
    for (let k = 0; k < 3; k++)
      for (let j = 0; j < n; j++) {
        const [x, y] = square[k * n + j]
        square.push([-y, x])
      }
    let outer = square.map(([x, y]) => vertex(width * x, mid + 0.5 * step * y))
    for (const [size, gain, depth] of [
      [1.38, 1.06, 0],
      [1.11, 1.32, -0.002],
      [1, 0.69, 0.006],
      [0.94, 0.25, 0.017],
      [0.89, 0.07, 0.063],
      [0.8, 0.036, 0.078],
    ]) {
      const inner = square.map(([x, y]) => {
        const r = (size * hole) / Math.hypot(x, y)
        const height = mid + y * r
        return vertex(Math.asin((x * r) / radius(height)), height, gain, depth)
      })
      for (let j = 0; j < span; j++) {
        const k = (j + 1) % span
        bridge(outer[j], outer[k], inner[k], inner[j])
      }
      outer = inner
    }
    const floor = vertex(0, mid, 0.022, 0.081)
    for (let j = 0; j < span; j++) indices.push(outer[j], outer[(j + 1) % span], floor)
  }
  const g = new BufferGeometry()
    .setIndex(indices)
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.computeVertexNormals()
  const normal = g.attributes.normal
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++)
    if (shade[i] === 1) {
      const a = Math.atan2(p.getX(i), p.getZ(i))
      normal.setXYZ(i, Math.sin(a), -0.194 / length, Math.cos(a))
    }
  m.ink(g, (x, y, z, i) => {
    const a = Math.atan2(x, z)
    const stain =
      0.89 +
      0.1 * Math.sin(14 * a + 0.54 * y) +
      0.09 * Math.cos(a * 5 - 0.14 * y) +
      0.055 * Math.sin(7.8 * y + 2 * a) +
      0.04 * Math.cos(53 * y + 3 * a)
    return color(0xd29b36).multiplyScalar(stain * shade[i])
  })
  g.interior = { from: toe, to: end, width: 0.079 }
  const brass = (x, y, z) =>
    color(0xc5943d).multiplyScalar(0.9 + 0.19 * Math.cos(22 * x - 9 * z) + 0.09 * Math.sin(41 * y))
  m.lathe(
    [0, 0, 0],
    [
      [0, -0.072],
      [0.073, -0.064],
      [0.127, -0.036],
      [0.153, 0.021],
      [0.154, 0.066],
      [0.114, 0.113],
      [0.095, 0.126],
      [0.092, 0.27],
      [0.111, 0.29],
      [0.111, 0.33],
      [0.084, 0.362],
    ],
    brass
  )
  for (const y of [0.132, 0.289, 0.339, 6.76, 6.81, 7.31, 7.39])
    m.ring(
      [0, y, 0],
      radius(y) + (y < 1 ? 0.021 : 0.003),
      0.012,
      y === 0.289 || y === 6.81 ? 0x624322 : 0xe9c169,
      undefined,
      36
    )
  placeParts(m, start, toe, [pitch, 0, roll])
}
