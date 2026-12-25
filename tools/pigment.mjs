// Tileable brush relief. The two tangent slopes are stored separately
// from pigment density so a glint can travel across the bristle tracks.
import sharp from 'sharp'
import { randomSeed, clamp } from '../src/paint.js'
const n = 512,
  rng = randomSeed(1482)
const h = new Float32Array(n * n),
  wash = new Float32Array(n * n)
const at = (x, y) => (x & 511) + ((y & 511) << 9)
for (const [count, min, max] of [
  [1470, 28, 89],
  [4050, 9, 42],
  [4600, 3, 14],
]) {
  for (let i = 0; i < count; i++) {
    const u = rng(0, n),
      v = rng(0, n),
      r = rng(min, max),
      b = r * rng(0.068, 0.235)
    const a =
      0.28 * Math.sin((u * Math.PI) / 64) + 0.44 * Math.sin((v * Math.PI) / 128) + rng(-0.37, 0.37)
    const c = Math.cos(a),
      s = Math.sin(a),
      turn = rng(-0.81, 0.81),
      phase = rng(-13, 13),
      grain = rng(2.1, 4.8)
    const pigment = rng(-0.42, 0.42),
      lift = rng(0.31, 0.97),
      alpha = rng(0.26, 0.72)
    const w = Math.ceil(r * Math.abs(c) + b * 2),
      d = Math.ceil(r * Math.abs(s) + b * 2)
    for (let y = Math.floor(v) - d; y <= v + d; y++)
      for (let x = Math.floor(u) - w; x <= u + w; x++) {
        const t = ((x - u) * c + (y - v) * s) / r
        if (Math.abs(t) > 1) continue
        const p = ((y - v) * c - (x - u) * s) / b + turn * t * t + 0.045 * Math.sin(phase + t * 8)
        if (Math.abs(p) > 1.1) continue
        const fibre = 0.6 * Math.sin(p * b * grain + phase) + 0.4 * Math.sin(p * (b * 2.3 + 7) - phase)
        const coverage = clamp((1 - t * t - Math.abs(p) ** 2.3 + fibre * 0.067) * 6)
        const index = at(x, y)
        const k = coverage * alpha
        h[index] += k * (lift * (0.59 + 0.14 * fibre + 0.18 * p + 0.09 * t) - h[index])
        wash[index] += k * (pigment + 0.14 * fibre - wash[index])
      }
  }
}
const data = Buffer.alloc(n * n * 3)
for (let i = 0; i < n * n; i++) {
  const x = i % n,
    y = i >> 9
  data[3 * i] = clamp(0.5 + (h[at(x - 1, y)] - h[at(x + 1, y)]) * 1.73) * 255
  data[3 * i + 1] = clamp(0.5 + (h[at(x, y - 1)] - h[at(x, y + 1)]) * 1.43) * 255
  data[3 * i + 2] = clamp(0.5 + wash[i]) * 255
}
await sharp(data, { raw: { width: n, height: n, channels: 3 } })
  .webp({ lossless: true })
  .toFile('public/world/pigment.webp')
