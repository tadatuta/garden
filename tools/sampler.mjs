// Keep the accelerated lookup honest at seams, on folds and just beyond
// the strip. The reference scans every triangle in the band.
import * as T from 'three'
import assert from 'node:assert/strict'
import { surfaceSampler } from '../src/world/sculpt.js'
import { randomSeed } from '../src/paint.js'
function reference(g, low, high, axis, x, y) {
  const h = axis === 0 ? 2 : 0,
    p = g.attributes.position.array,
    I = g.index.array
  let best = -Infinity
  for (let i = 0; i < I.length; i += 3) {
    const a = 3 * I[i],
      b = 3 * I[i + 1],
      c = 3 * I[i + 2]
    if (Math.max(p[a + 1], p[b + 1], p[c + 1]) < low || Math.min(p[a + 1], p[b + 1], p[c + 1]) > high)
      continue
    const u = p[b + 1] - p[a + 1],
      v = p[c + 1] - p[a + 1]
    const s = p[b + h] - p[a + h],
      t = p[c + h] - p[a + h]
    const d = s * v - t * u
    if (Math.abs(d) <= 1e-10) continue
    const dx = x - p[a + h],
      dy = y - p[a + 1]
    const l = (v * dx - t * dy) / d,
      k = (s * dy - u * dx) / d
    if (l < 0 || l > 1 || k < 0 || l + k > 1) continue
    best = Math.max(best, (1 - l - k) * p[a + axis] + l * p[b + axis] + k * p[c + axis])
  }
  return best === -Infinity ? null : best
}
let n = 0
const r = randomSeed(789)
for (const g of [
  new T.SphereGeometry(1, 27, 20),
  new T.TorusGeometry(0.77, 0.32, 18, 32).rotateY(0.37),
  new T.BoxGeometry(0.7, 0.5, 0.6),
]) {
  for (const axis of [0, 2])
    for (const [lo, hi] of [
      [-0.13, 0.42],
      [0.05, 0.05],
      [1.2, 1.3],
    ]) {
      const sample = surfaceSampler(g, lo, hi, axis)
      const p = g.attributes.position
      for (let i = -400; i < p.count; i++) {
        const x = i < 0 ? r(-1.2, 1.2) : axis === 0 ? p.getZ(i) : p.getX(i)
        const y = i < 0 ? r(lo - 0.2, hi + 0.2) : p.getY(i)
        assert.equal(sample(x, y, null), reference(g, lo, hi, axis, x, y))
        n++
      }
    }
}
console.log(n, 'surface projections identical')
