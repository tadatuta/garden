// Use the five actual entry frames captured by angles.mjs. Only the study
// page loads these thumbnails. Every link opens a live first-person camera.
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'
import { glimpses } from '../src/cove/register.js'
await mkdir('public/views', { recursive: true })
for (const key of Object.keys(glimpses)) {
  await sharp('research/angle-' + key + '.jpg')
    .resize(548)
    .webp({ quality: 88 })
    .toFile('public/views/' + key + '.webp')
}
