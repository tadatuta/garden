import sharp from 'sharp'
import { randomSeed, clamp, TAU } from '../src/paint.js'

// A seamless material, independent of the frontal colour. Channels hold
// overlapping contour feathers, fine fibres and a crackle / oil paint relief.
// All three should be filtered in linear space, including on mip levels.
const side = 1024
const bytes = Buffer.alloc(side * side * 3)
const r = randomSeed(133)
const jitter = Array.from({ length: 48 }, () => [
  r(-0.11, 0.11),
  r(-0.13, 0.13),
  r(-0.16, 0.16),
  r(0.8, 1.2),
  r(-13, 13),
])
const crack = await sharp('research/bosch.jpg', { limitInputPixels: 900000000 })
  .extract({
    left: 9600 + Math.round(1590 * 3.6),
    top: 9920 + Math.round(491 * 3.6),
    width: 264,
    height: 176,
  })
  .resize(512, 512, { fit: 'fill' })
  .greyscale()
  .raw()
  .toBuffer()
const mirror = (k) => Math.min(k % 1024, 1023 - (k % 1024))
const sample = (x, y) => crack[mirror(y + 1024) * 512 + mirror(x + 1024)]
for (let j = 0; j < side; j++) {
  for (let i = 0; i < side; i++) {
    const u = i / side,
      v = j / side
    const x =
      8 * u + 0.108 * Math.sin(TAU * 2 * v + Math.sin(TAU * u)) + 0.031 * Math.cos(TAU * (3 * u + 5 * v))
    const y = 6 * v + 0.14 * Math.sin(TAU * 2 * u) + 0.05 * Math.cos(TAU * (u - 2 * v))
    let tone = 112
    for (let b = Math.floor(y) + 1; b >= Math.floor(y) - 1; b--) {
      const base = Math.floor(x - b * 0.5)
      for (let a = base - 1; a <= base + 1; a++) {
        const [sx, sy, k, scale, stain] = jitter[((b + 6) % 6) * 8 + ((a + 8) % 8)]
        const t = (y - b - sy) / scale
        const dx = x - (a + 0.5 + b * 0.5 + sx + k * t + 0.11 * Math.sin(t * 2.1))
        const f = Math.abs(dx)
        const margin = 1.05 - t - 0.93 * f * f - 0.8 * f ** 5
        if (f > 0.75 || t < -0.71 || margin < -0.17) continue
        const vein = t + f * 0.56 + f * f * 0.74 + 0.012 * Math.sin(f * 27 + t * 3)
        const barb = Math.sin(126 * vein + 2.6 * Math.cos(vein * 61)) + Math.sin(214 * vein)
        const tip = margin + 0.019 * barb
        const rib = Math.exp(-f * 122)
        const value =
          124 + stain + 6 * barb + rib * 31 + 22 * t - 32 * f + 28 * Math.exp(-Math.abs(tip - 0.047) * 32)
        const alpha = clamp((tip + 0.024) * 19) * clamp((0.75 - f) * 6.1) * clamp((t + 0.64) * 2)
        tone =
          tone * (1 - alpha) + value * alpha - 33 * Math.exp(-Math.abs(tip + 0.03) * 23) * clamp(t * 2)
      }
    }
    const bend =
      TAU *
      (u + 0.009 * Math.sin(TAU * v + Math.sin(2 * TAU * u)) + 0.002 * Math.cos(TAU * (v * 3 - u * 5)))
    const fibre =
      128 +
      Math.sin(237 * bend + Math.cos(47 * bend) * 1.7) * 17 +
      Math.sin(385 * bend + TAU * v * 2) * 13 +
      9 * Math.cos(69 * bend) +
      5 * Math.sin(44 * bend + v * TAU * 2) +
      r(-13, 13)
    let around = 0
    for (const [dx, dy] of [
      [-7, 3],
      [3, 7],
      [7, -3],
      [-3, -7],
      [5, 2],
      [-5, -2],
    ])
      around += sample(i + dx, j + dy) / 6
    const oil = 128 + 2.34 * (sample(i, j) - around) + r(-6, 6)
    const offset = (j * side + i) * 3
    bytes[offset] = clamp(tone, 0, 255)
    bytes[offset + 1] = clamp(fibre, 0, 255)
    bytes[offset + 2] = clamp(oil, 0, 255)
  }
}
await sharp(bytes, { raw: { width: side, height: side, channels: 3 } })
  .webp({ lossless: true, effort: 5 })
  .toFile('public/brushwork.webp')
