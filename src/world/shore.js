import * as T from 'three'

// The relief grid and the Rapier surface share vertices. Encode submerged
// depth and the soft contact of the static sculptures with the shore.
export function shore(w) {
  const { width, height, widthSegments: n, heightSegments: m } = w.ground.parameters
  const pos = w.ground.attributes.position
  const data = new Uint8Array((n + 1) * (m + 1) * 4)
  for (let i = 0; i < pos.count; i++) {
    data[i * 4] = Math.min(255, Math.max(0, Math.round(127 + pos.getY(i) * 149)))
    data[i * 4 + 3] = 255
  }
  for (const [x, z, r] of w.blocks) {
    const i = ((x - pos.getX(0)) * n) / width,
      j = ((z - pos.getZ(0)) * m) / height
    const radius = (r + 0.58) * 1.55
    for (let b = Math.max(0, Math.floor(j - radius * 2)); b <= Math.min(m, j + radius * 2); b++) {
      for (let a = Math.max(0, Math.floor(i - radius * 2)); a <= Math.min(n, i + radius * 2); a++) {
        const t = ((a - i) ** 2 + (b - j) ** 2) / radius ** 2
        const k = (b * (n + 1) + a) * 4 + 1
        data[k] = Math.max(data[k], Math.floor(253 * Math.exp(-t * 1.65)))
      }
    }
  }
  const ground = new T.DataTexture(data, n + 1, m + 1)
  ground.magFilter = ground.minFilter = T.LinearFilter
  ground.needsUpdate = true
  w.uniforms.bankTexture.value = ground
  w.uniforms.bankCoord.value.set(
    -pos.getX(0) + width / (2 * n),
    -pos.getZ(0) + height / (2 * m),
    1 / (width + width / n),
    1 / (height + height / m)
  )
  const pixels = new Uint8Array(256 * 128)
  const shade = new T.DataTexture(pixels, 256, 128, T.RedFormat)
  shade.minFilter = shade.magFilter = T.LinearFilter
  w.uniforms.riderShadow.value = shade
  const feet = new Uint8Array(304 * 224)
  const walkers = new T.DataTexture(feet, 304, 224, T.RedFormat)
  walkers.magFilter = walkers.minFilter = T.LinearFilter
  w.uniforms.footShadow.value = walkers
  let last = -1
  w.animate.push((t) => {
    if (t - last < 0.04) return
    last = t
    pixels.fill(0)
    for (const mount of w.mounts) {
      const { x, z } = mount.position
      const a = (x + 24.72) * 5,
        b = (z + 29.97) * 5
      const s = Math.sin(mount.rotation.y),
        c = Math.cos(mount.rotation.y)
      for (let j = Math.floor(b) - 6; j <= b + 6; j++)
        for (let i = Math.floor(a) - 8; i <= a + 8; i++) {
          const dx = i - a,
            dz = j - b
          const k = j * 256 + i
          const area = ((dx * c - dz * s) / 4.9) ** 2 + ((dx * s + dz * c) / 2.31) ** 2
          if (area < 3.5) pixels[k] = Math.max(pixels[k], Math.floor(240 * Math.exp(-area)))
        }
    }
    feet.fill(0)
    for (const { o, beast } of w.walkers) {
      const x = (o.position.x + 76) * 2 - 0.5,
        z = (o.position.z + 56) * 2 - 0.5
      const size = (beast ? 2.54 : 0.937) * o.scale.y
      const c = Math.cos(o.rotation.y),
        s = Math.sin(o.rotation.y)
      for (let j = Math.floor(z) - 6; j <= z + 6; j++)
        for (let i = Math.floor(x) - 6; i <= x + 6; i++) {
          const a = (i - x) * c - (j - z) * s,
            b = (i - x) * s + (j - z) * c
          const area = (a * a + b * b * (beast ? 2.72 : 1.14)) / (size * size)
          if (area < 4) feet[304 * j + i] = Math.max(feet[304 * j + i], Math.floor(239 * Math.exp(-area)))
        }
    }
    walkers.needsUpdate = true
    shade.needsUpdate = true
  })
  const dispose = w.dispose
  w.dispose = () => {
    ground.dispose()
    walkers.dispose()
    shade.dispose()
    dispose()
  }
}
