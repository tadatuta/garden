// Three monochrome micro-height fields from the original 39k scan.
// Only the local luminance residual is retained. Colours come from
// the model's own panel. UVs here refer to the 1800 x 1024 atlas.
import sharp from 'sharp'
import assert from 'node:assert/strict'
const source = 'research/bosch.jpg'
sharp.cache(false)
sharp.concurrency(2)
const read = () => sharp(source, { limitInputPixels: 880000000, sequentialRead: true })
const { width, height } = await read().metadata()
const size = 512,
  edge = 96,
  side = size + edge
const result = Buffer.alloc(size * size * 3)
const smooth = (t) => t * t * (3 - 2 * t)
async function plate(channel, x, y, scale) {
  const area = {
    left: Math.round((x * width) / 1800 - side / 2),
    top: Math.round((y * height) / 1024 - side / 2),
    width: side,
    height: side,
  }
  const data = await read().extract(area).greyscale().raw().toBuffer()
  const raw = { width: side, height: side, channels: 1 }
  const blurred = (r) => sharp(data, { raw }).greyscale().blur(r).raw().toBuffer()
  const base = await blurred(10),
    middle = await blurred(1.35)
  const value = (i, j) => {
    const k = i + j * side
    return Math.tanh(((data[k] - middle[k]) * 0.88 + (middle[k] - base[k]) * 0.54) / scale)
  }
  // Crossfade opposite margins in both directions instead of mirroring
  // the painted strokes. Preserve variance across the overlap.
  const cross = (a, b, t) => (a * t + b * (1 - t)) / Math.hypot(t, 1 - t)
  let sum = 0,
    ss = 0
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const row = (k) =>
        i >= edge ? value(i, k) : cross(value(i, k), value(i + size, k), smooth(i / edge))
      const p = j >= edge ? row(j) : cross(row(j), row(j + size), smooth(j / edge))
      const v = Math.round(128 + Math.min(126, Math.max(-126, p * 115)))
      result[3 * (i + j * size) + channel] = v
      sum += v
      ss += v * v
    }
  const mean = sum / size ** 2,
    sd = Math.sqrt(ss / size ** 2 - mean ** 2)
  console.log({ channel, mean, sd })
  assert(sd > 6 && sd < 100 && Math.abs(mean - 128) < 18)
}
await plate(0, 905, 266, 10) // blue sphere over the lake
await plate(1, 704, 720, 9) // shell in the foreground
await plate(2, 366, 692, 13) // turf beside the figures in Eden
await sharp(result, { raw: { width: size, height: size, channels: 3 } })
  .webp({ lossless: true, effort: 5 })
  .toFile('public/world/varnish.webp')
