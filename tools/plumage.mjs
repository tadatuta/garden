import sharp from 'sharp'
// The scan used by tools/tiles.sh. Keep the same aspect and pixel origin as the
// drawing coordinates in src/cove. No need to decompress the entire triptych.
await sharp('research/bosch.jpg', { limitInputPixels: 880000000 })
  .extract({ left: 9600, top: 9920, width: 6880, height: 5170 })
  .resize(3440)
  .webp({ quality: 94, effort: 5 })
  .toFile('public/plumage.webp')
