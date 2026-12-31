import { Color, Vector3 } from 'three'
import { color } from '../paint.js'

const spot = (u, v) => Math.exp(-u * u - v * v)

// A pale cheek almost continuous with the forehead, grey-green shadows
// below the eyes and nose, a single warm accent on the upper lip.
// Work in head coordinates so the glaze follows the animated features.
export function berryPortrait(m, first) {
  const { inverse, h, slot } = m.faces[0]
  const point = new Vector3()
  const tint = new Color()
  const ivory = color(0xf6f5e6)
  const grey = color(0xadc0b9)
  const iris = color(0x1d2c24)
  const umber = color(0x88603c)
  const vermilion = color(0xd78060)
  const flax = color(0xe3d09d)
  for (const g of m.shapes.slice(first)) {
    const { position, color: pigment, joints } = g.attributes
    const role = joints.getY(0) - slot
    const lid = role === 4 || role === 5
    const upper = joints.getX(0) === slot
    for (let i = 0; i < position.count; i++) {
      tint.fromBufferAttribute(pigment, i)
      if (g.userData.nativeHead || (lid && g.type === 'PlaneGeometry')) {
        const { x, y, z } = point.fromBufferAttribute(position, i).applyMatrix4(inverse).divideScalar(h)
        const cheek = spot((Math.abs(x) - 0.34) / 0.29, (y + 0.24) / 0.23)
        const orbit = spot((Math.abs(x) - 0.25) / 0.14, (y + 0.024) / 0.097)
        const nose = spot(x / 0.16, (y + 0.345) / 0.08)
        tint.lerp(ivory, 0.4 + 0.43 * cheek)
        if (z > 0) tint.lerp(grey, 0.38 * orbit + 0.24 * nose)
        tint.multiplyScalar(1.07)
      } else if (role === 2 || role === 3) {
        if (tint.r < 0.45) tint.lerp(iris, 0.48)
        else tint.multiplyScalar(0.6)
      } else if (role === 7 && g.type === 'PlaneGeometry' && g.name !== 'Mouth lining') {
        const v = Math.abs(position.count - 1 - 2 * i) / position.count
        tint.lerp(upper ? vermilion : umber, (upper ? 0.32 : 0.57) * (1 - v * v))
      } else if (role === 6) tint.lerp(flax, 0.54)
      else if (role === -1) tint.lerp(flax, 0.18)
      else continue
      pigment.setXYZ(i, tint.r, tint.g, tint.b)
    }
  }
}
