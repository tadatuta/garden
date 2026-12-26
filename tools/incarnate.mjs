// Skin on the open wings. Recover the original red-yellow variations
// and the narrow network of cracks without projecting faces or limbs.
// Coordinates refer to the same 1800 x 1024 atlas as the model studies.
import sharp from 'sharp'
import assert from 'node:assert/strict'
sharp.cache(false)
const source = sharp('research/bosch.jpg', { limitInputPixels: 880000000, sequentialRead: true })
const { width, height } = await source.metadata()
const n = 256,
  seam = 48,
  side = n + seam
const top = Math.round((height * 748) / 1024) - side / 2,
  left = Math.round((width * 140) / 1800) - side / 2
const band = await source
  .extract({
    left,
    top,
    width: Math.round((width * 168) / 1800) + side,
    height: Math.round((height * 10) / 1024) + side,
  })
  .raw()
  .toBuffer({ resolveWithObject: true })
const bytes = Buffer.alloc(n * n * 3)
const sample = async (u, v) => {
  const rgb = await sharp(band.data, { raw: band.info })
    .extract({
      left: Math.round(((u - 140) * width) / 1800),
      top: Math.round(((v - 748) * height) / 1024),
      width: side,
      height: side,
    })
    .removeAlpha()
    .raw()
    .toBuffer()
  assert.equal(rgb.length, 3 * side * side)
  const blur = (r) =>
    sharp(rgb, { raw: { width: side, height: side, channels: 3 } })
      .blur(r)
      .raw()
      .toBuffer()
  const [soft, broad] = await Promise.all([blur(2.7), blur(24)])
  return (x, y) => {
    const i = 3 * (x + y * side)
    const value = (a) => (a[i] + a[i + 1] * 2 + a[i + 2]) / 4
    const red = soft[i] - broad[i],
      blue = soft[i + 2] - broad[i + 2]
    return [value(rgb) - value(soft), value(soft) - value(broad), red - blue]
  }
}
const adam = await sample(140, 758),
  eve = await sample(308, 748)
const lerp = (a, b, k) => a.map((f, i) => f + (b[i] - f) * k)
const smooth = (x) => x * x * (3 - 2 * x)
const get = (x, y) => lerp(adam(x, y), eve(x, y), 0.5 + 0.45 * Math.sin((y + x * 0.36) * 0.023))
const field = []
for (let y = 0; y < n; y++)
  for (let x = 0; x < n; x++) {
    const row = (r) => (x >= seam ? get(x, r) : lerp(get(x + n, r), get(x, r), smooth(x / seam)))
    field.push(y >= seam ? row(y) : lerp(row(y + n), row(y), smooth(y / seam)))
  }
for (let channel = 0; channel < 3; channel++) {
  const mean = field.reduce((sum, p) => sum + p[channel], 0) / field.length
  const sd = Math.sqrt(field.reduce((sum, p) => sum + (p[channel] - mean) ** 2, 0) / field.length)
  assert(sd > 0.15)
  field.forEach(
    (p, i) =>
      (bytes[i * 3 + channel] = Math.round(128 + 126 * Math.tanh((p[channel] - mean) / (2.34 * sd))))
  )
  console.log(channel, mean, sd)
}
// A smaller, closer network of fissures on the bent figure under
// the jackdaws. Keep the paint grain, discard the actual silhouette.
// Two periods fit beside the larger Eden samples in the alpha channel.
const step = n / 2,
  overlap = 24,
  w = step + overlap
const original = await sharp('research/bosch.jpg', { limitInputPixels: 880000000, sequentialRead: true })
  .extract({
    left: Math.round((width * 1311.4) / 1800) - w / 2,
    top: Math.round((height * 445.2) / 1024) - w / 2,
    width: w,
    height: w,
  })
  .greyscale()
  .raw()
  .toBuffer()
const smoothPaint = async (r) =>
  sharp(original, { raw: { width: w, height: w, channels: 1 } })
    .blur(r)
    .greyscale()
    .raw()
    .toBuffer()
const fine = await smoothPaint(2.1),
  wide = await smoothPaint(12)
const marks = []
function grain(x, y) {
  const i = x + y * w
  return original[i] - fine[i] + 0.37 * (fine[i] - wide[i])
}
function tile(p, f) {
  if (p >= overlap) return f(p)
  const a = smooth(p / overlap)
  return f(p) * a + f(p + step) * (1 - a)
}
for (let y = 0; y < step; y++)
  for (let x = 0; x < step; x++) marks.push(tile(y, (j) => tile(x, (i) => grain(i, j))))
const avg = marks.reduce((s, v) => s + v, 0) / marks.length
const deviation = Math.sqrt(marks.reduce((s, v) => s + (v - avg) ** 2, 0) / marks.length)
assert(deviation > 1)
const rgba = Buffer.alloc(n * n * 4)
for (let i = 0; i < n * n; i++) {
  bytes.copy(rgba, i * 4, i * 3, i * 3 + 3)
  const sample = marks[(Math.floor(i / n) % step) * step + (i % step)]
  // Keep alpha away from zero to preserve RGB through browser decode.
  rgba[i * 4 + 3] = Math.round(128 + 96 * Math.tanh((sample - avg) / (2.05 * deviation)))
}
console.log('fold', avg, deviation)
await sharp(rgba, { raw: { width: n, height: n, channels: 4 } })
  .webp({ lossless: true, effort: 5 })
  .toFile('public/world/skin.webp')
