import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'
import { closeUps } from '../src/world/map.js'
await mkdir('public/details', { recursive: true })
for (const [name, variants] of Object.entries(closeUps)) {
  for (const angle of Object.keys(variants)) {
    const id = name + '-' + angle
    await sharp('research/walk-' + id + '.jpg')
      .resize(480, 330)
      .webp({ quality: 88 })
      .toFile('public/details/' + id + '.webp')
  }
}
for (const name of ['circle', 'world']) {
  for (const [source, version] of [
    ['walk', 'new'],
    ['before', 'old'],
  ]) {
    await sharp('research/' + source + '-' + name + '.jpg')
      .webp({ quality: 95 })
      .toFile('public/details/' + name + '-' + version + '.webp')
  }
}
