// Offline derivatives. A CSS or GPU downscale still decodes the original
// 4K panels in WebKit, so serve these files directly on touch hardware.
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

await mkdir('public/world/phone', { recursive: true })
for (const [file, limit] of [
  ['world/panel0', 1536],
  ['world/panel1', 1536],
  ['world/panel2', 1536],
  ['plumage', 1536],
  ['world/ewer', 1024],
  ['brushwork', 512],
  ['world/cauldron', 640],
]) {
  await sharp('public/' + file + '.webp')
    .resize(limit, limit, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 89 })
    .toFile('public/world/phone/' + file.split('/').pop() + '.webp')
}
