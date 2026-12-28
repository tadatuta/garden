import { Group } from 'three'
import { X, Z, base } from '../map.js'
import { terrainY } from '../grove.js'

// The courier is 3.1 workshop units tall. Keep the elbows, pen, paper,
// seals and sound emitters in the same local frame as his 1.82 m figure.
export function foreground(w, build) {
  const s = 0.59
  const scene = new Group()
  scene.name = 'Сделка у подножия трона'
  const x = X(1754) - s * X(1742)
  const z = Z(874) - s * Z(949)
  const floor = w.ground ? terrainY(w.ground, X(1754), Z(874)) : base(1754, 874)
  const y = floor - s * base(1742, 949)
  const local = Object.create(w)
  local.scene = scene
  local.cast = w.cast ??= []
  local.accents = w.accents ??= {}
  local.block = (a, b, r) => w.block(x + a * s, z + b * s, s * r)
  // Sample the actual triangles under the moved group, without copying the
  // entire terrain. fitPads reads matrixWorld, so fit before parenting.
  if (w.ground) {
    const {
      parameters,
      attributes: { position: p },
    } = w.ground
    local.ground = {
      parameters: { ...parameters, width: parameters.width / s, height: parameters.height / s },
      attributes: {
        position: {
          getX: (i) => (p.getX(i) - x) / s,
          getY: (i) => (p.getY(i) - y) / s,
          getZ: (i) => (p.getZ(i) - z) / s,
        },
      },
    }
  }
  build(local)
  scene.position.set(x, y, z)
  scene.scale.setScalar(s)
  w.scene.add(scene)
}
