import { PlaneGeometry } from 'three'
import { height } from '../../src/world/map.js'

// Fresh per workshop. Some scenes rescale or displace their own ground.
export function terrain() {
  const g = new PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
  return g
}
