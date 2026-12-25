import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

// Capture the same idle cameras at 1024 × 666 for each release. No grading
// happens here. The right-hand image is also the live entry's thumbnail.
await mkdir('public/daylight', { recursive: true })
for (const place of ['world', 'circle', 'strawberry-portrait', 'animals-stag', 'blue', 'fire']) {
  for (const [tag, version] of [
    ['old', 45],
    ['new', place === 'world' ? 49 : 48],
  ]) {
    const shot = sharp('research/a' + version + '-' + place + '.jpg')
    const { width, height } = await shot.metadata()
    assert.equal(width, 1024)
    assert.equal(height, 666)
    await shot.webp({ quality: 94 }).toFile('public/daylight/' + place + '-' + tag + '.webp')
    if (version === 48 && place.includes('-'))
      await shot
        .resize(480, 330)
        .webp({ quality: 91 })
        .toFile('public/details/' + place + '.webp')
  }
}
