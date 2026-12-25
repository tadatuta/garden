import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
sharp.cache(false)
sharp.concurrency(3)
// Same coordinates as the smallest atlas level. The decoded 39k scan never
// enters the browser. Read a single pyramid level and extract working studies.
const width = 7200,
  height = 4096
const data = await sharp('research/bosch.jpg', { limitInputPixels: 880000000 })
  .resize(width, height, { fit: 'fill' })
  .raw()
  .toBuffer()
const src = () => sharp(data, { raw: { width, height, channels: 3 } })
await mkdir('research/motifs', { recursive: true })
await mkdir('public/world', { recursive: true })
await src().resize(2160).webp({ quality: 90 }).toFile('public/world/chart.webp')
for (const [name, u, v, w, h] of [
  ['creation', 10, 515, 412, 492],
  ['spring', 10, 186, 412, 390],
  ['rock', 10, 10, 412, 286],
  ['cities', 446, 15, 915, 333],
  ['circle', 527, 336, 749, 248],
  ['birth', 445, 707, 507, 301],
  ['orchard', 926, 553, 438, 454],
  ['boats', 1109, 324, 254, 298],
  ['shell', 659, 562, 367, 245],
  ['city', 1380, 11, 411, 259],
  ['trunk', 1380, 251, 411, 317],
  ['instruments', 1380, 523, 411, 313],
  ['dice', 1380, 769, 411, 239],
]) {
  await src()
    .extract({ left: u * 4, top: v * 4, width: w * 4, height: h * 4 })
    .resize(Math.min(1550, w * 2))
    .jpeg({ quality: 96 })
    .toFile('research/motifs/' + name + '.jpg')
}
for (const [i, u, w] of [
  [0, 0, 432],
  [1, 432, 944],
  [2, 1376, 424],
]) {
  await src()
    .extract({ left: u * 4, top: 0, width: w * 4, height })
    .webp({ quality: 89 })
    .toFile('public/world/panel' + i + '.webp')
}
