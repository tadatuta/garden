import sharp from 'sharp'
sharp.cache(false)
sharp.concurrency(3)
const master = await sharp('research/bosch.jpg', { limitInputPixels: 880000000 })
  .resize(14400, 8192, { fit: 'fill' })
  .raw()
  .toBuffer()
const src = () => sharp(master, { raw: { width: 14400, height: 8192, channels: 3 } })
for (const [plate, left, top, width, height, target] of [
  ['garden', 3856, 152, 4880, 2736, 2560],
  ['eden', 112, 1088, 3200, 3560, 1920],
  ['hell', 11064, 1672, 3200, 3624, 1920],
]) {
  await src()
    .extract({ left, top, width, height })
    .resize(target)
    .webp({ quality: 91 })
    .toFile('public/' + plate + '.webp')
}
for (const n of [2, 4, 8, 16]) {
  const width = 900 * n,
    height = 512 * n
  const data = await src().resize(width, height, { fit: 'fill' }).raw().toBuffer()
  for (let i = 0; i < n * n; i++) {
    await sharp(data, { raw: { width, height, channels: 3 } })
      .extract({ left: (i % n) * 900, top: Math.floor(i / n) * 512, width: 900, height: 512 })
      .webp({ quality: 86 })
      .toFile('public/atlas/' + width + '-' + i + '.webp')
  }
}
