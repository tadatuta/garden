// node tools/eden-pigment.mjs /path/to/The_Garden_of_earthly_delights.jpg
// Public-domain Bosch panel, 39137 × 22279, linked in AGENTS.md.
// Pack three studies of the ground, ridges and lake pigment. Remove the
// light direction and the painted features that have their own moving mesh.
import sharp from 'sharp'
import assert from 'node:assert/strict'

const source = sharp(process.argv[2], { limitInputPixels: false })
const { width, height } = await source.metadata()
assert(width === 39137 && height === 22279)
const fragment = await source
  .extract({ left: 1800, top: 13300, width: 6400, height: 5600 })
  .raw()
  .toBuffer()
const raw = { width: 6400, height: 5600, channels: 3 }
const tiles = []
// Crop in the fragment, masks in that crop (centre and soft half-axes).
for (const [left, top, w, h, features] of [
  [
    2850,
    684,
    720,
    838,
    [
      [358, 328, 71, 53],
      [521, 329, 64, 51],
      [475, 448, 58, 27],
      [470, 512, 73, 34],
    ],
  ],
  [
    796,
    2110,
    610,
    650,
    [
      [418, 238, 45, 44],
      [528, 300, 46, 36],
      [515, 387, 50, 38],
    ],
  ],
  [
    4750,
    1330,
    696,
    742,
    [
      [143, 391, 57, 47],
      [291, 365, 64, 45],
      [218, 484, 49, 29],
      [235, 537, 61, 31],
    ],
  ],
]) {
  const crop = sharp(fragment, { raw }).extract({ left, top, width: w, height: h })
  const [base, soft, ground] = await Promise.all(
    [0, 3, 26].map((sigma) => {
      const image = crop.clone()
      if (sigma) image.blur(sigma)
      return image.raw().toBuffer()
    })
  )
  const data = Buffer.alloc(w * h * 3)
  const byte = (x) => Math.max(0, Math.min(255, Math.round(x)))
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3
      let mask = 1
      for (const [cx, cy, rx, ry] of features)
        mask = Math.min(mask, Math.max(0, Math.hypot((x - cx) / rx, (y - cy) / ry) - 0.78) * 2.5)
      // Neutral grey is zero in all channels. Suppress outlines, retaining
      // the actual fine cracks after the wide wash has been removed.
      const tone = (a) => (a[i] + 2 * a[i + 1] + a[i + 2]) * 0.25
      data[i] = byte(128 + mask * 2.5 * (tone(base) - tone(soft)))
      data[i + 1] = byte(128 + mask * 2 * (tone(soft) - tone(ground)))
      data[i + 2] = byte(128 + mask * 3 * (soft[i] - soft[i + 1] - (ground[i] - ground[i + 1])))
    }
  const input = await sharp(data, { raw: { width: w, height: h, channels: 3 } })
    .resize(576, 672, { fit: 'fill' })
    .png()
    .toBuffer()
  tiles.push({ input, left: tiles.length * 576, top: 0 })
}
await sharp({ create: { width: 1728, height: 672, channels: 3, background: '#808080' } })
  .composite(tiles)
  .webp({ quality: 94, smartSubsample: true })
  .toFile('public/world/incarnation.webp')
