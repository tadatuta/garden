// Use actual frames captured by the browser tests. The three archival
// building shots use the new camera coordinates with the v42 renderer.
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
const path = 'public/models'
await mkdir(path, { recursive: true })
for (const [view, version] of Object.entries({
  'strawberry-portrait': 43,
  blue: 43,
  'animals-unicorn': 44,
  'animals-stag': 44,
  'crystal-facade': 45,
  'rivers-facade': 45,
  'source-facade': 45,
})) {
  const [start] = view.split('-')
  const older = version === 45 ? 'base-' + start : 'v42-' + view
  const newer = version === 45 ? 'walk-' + view : 'v' + version + '-' + view
  for (const [tag, sample] of [
    ['old', older],
    ['new', newer],
  ]) {
    const capture = sharp('research/' + sample + '.jpg')
    const { width, height } = await capture.metadata()
    if (width !== 1024 || height !== 666) throw Error('Frame size ' + sample)
    await capture.webp({ quality: 93 }).toFile(path + '/' + view + '-' + tag + '.webp')
    if (tag === 'new' && view.includes('-'))
      await capture
        .resize(480, 330)
        .webp({ quality: 89 })
        .toFile('public/details/' + view + '.webp')
  }
}
await sharp('research/v44-animals-elephant.jpg')
  .resize(480, 330)
  .webp({ quality: 89 })
  .toFile('public/details/animals-elephant.webp')
