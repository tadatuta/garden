import * as T from 'three'
import { currentAt } from './relief.js'
import { U, V } from './map.js'

// The relief grid and the Rapier surface share vertices. Encode submerged
// depth and the soft contact of the static sculptures with the shore.
export function shore(w) {
  const { width, height, widthSegments: n, heightSegments: m } = w.ground.parameters
  const pos = w.ground.attributes.position
  const data = new Uint8Array((n + 1) * (m + 1) * 4)
  for (let i = 0; i < pos.count; i++) {
    data[i * 4] = Math.min(255, Math.max(0, Math.round(127 + pos.getY(i) * 149)))
    // Pack the two signed velocity components into the unused channels.
    const [dx, dz] = currentAt(U(pos.getX(i)), V(pos.getZ(i)))
    data[i * 4 + 2] = 128 + Math.round(127 * dx)
    data[i * 4 + 3] = 128 + Math.round(127 * dz)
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
  const dispose = w.dispose
  w.dispose = () => {
    ground.dispose()
    dispose()
  }
}
