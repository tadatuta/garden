import { Group } from 'three'
import { X, Z, base } from '../map.js'
import { terrainY } from '../grove.js'

// Translate the whole bargain from its original anchor, preserving the
// contact between the pen, the debtor’s hand and the sealed charter.
export function foreground(w, build) {
  const scene = new Group()
  scene.name = 'Сделка у подножия трона'
  const x = X(1770) - X(1742)
  const z = Z(916) - Z(949)
  const floor = w.ground ? terrainY(w.ground, X(1770), Z(916)) : base(1770, 916)
  const y = floor - base(1742, 949)
  const local = Object.create(w)
  local.scene = scene
  local.cast = w.cast ??= []
  local.accents = w.accents ??= {}
  local.block = (a, b, r) => w.block(x + a, z + b, r)
  // Sample the actual triangles under the moved group, without copying the
  // entire terrain. fitPads reads matrixWorld, so fit before parenting.
  if (w.ground) {
    const {
      parameters,
      attributes: { position: p },
    } = w.ground
    local.ground = {
      parameters,
      attributes: {
        position: {
          getX: (i) => p.getX(i) - x,
          getY: (i) => p.getY(i) - y,
          getZ: (i) => p.getZ(i) - z,
        },
      },
    }
  }
  build(local)
  scene.position.set(x, y, z)
  w.scene.add(scene)
}
