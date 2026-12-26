// Distil three kinds of brushwork from unscaled fragments of the painting.
// Keep the pigment variation, without baking in the sitter's outline or
// the direction of the old light. Each field wraps in both directions.
import sharp from 'sharp'
import assert from 'node:assert/strict'
sharp.cache(false)
sharp.concurrency(2)
const read = () => sharp('research/bosch.jpg', { limitInputPixels: 880000000, sequentialRead: true })
const { width, height } = await read().metadata()
const n = 256,
  margin = 48,
  side = n + margin
const bytes = Buffer.alloc(n * n * 3)
function blend(a, b, t) {
  const f = t * t * (3 - 2 * t)
  return (a * f + b * (1 - f)) / Math.hypot(f, 1 - f)
}
for (const [channel, u, v] of [
  [0, 140, 758], // Adam's torso
  [1, 308, 738], // Eve's waist
  [2, 142, 383], // white unicorn at the water
]) {
  const pixels = await read()
    .extract({
      left: Math.round((width * u) / 1800 - side / 2),
      top: Math.round((height * v) / 1024 - side / 2),
      width: side,
      height: side,
    })
    .greyscale()
    .raw()
    .toBuffer()
  const blur = async (radius) =>
    sharp(pixels, { raw: { width: side, height: side, channels: 1 } })
      .greyscale()
      .blur(radius)
      .raw()
      .toBuffer()
  const [fine, ground] = await Promise.all([blur(1.22), blur(13)])
  const relief = (x, y) => {
    const j = x + side * y
    return (pixels[j] - fine[j]) * 0.54 + (fine[j] - ground[j]) * 0.82
  }
  const field = []
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const at = (r) => (x < margin ? blend(relief(x, r), relief(x + n, r), x / margin) : relief(x, r))
      field.push(y < margin ? blend(at(y), at(y + n), y / margin) : at(y))
    }
  const mean = field.reduce((s, q) => s + q, 0) / field.length
  const sd = Math.sqrt(field.reduce((s, q) => s + (q - mean) ** 2, 0) / field.length)
  assert(sd > 1)
  field.forEach((q, i) => {
    bytes[3 * i + channel] = Math.round(128 + 126 * Math.tanh((q - mean) / (2.18 * sd)))
  })
  console.log(channel, mean, sd)
}
await sharp(bytes, { raw: { width: n, height: n, channels: 3 } })
  .webp({ lossless: true, effort: 5 })
  .toFile('public/world/glazes.webp')
