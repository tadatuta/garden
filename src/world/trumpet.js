import { terrainY } from './grove.js'
import { Vector3 } from 'three'
import { color } from '../paint.js'
import { Model } from './art.js'
import { mount, resonator } from './chorus.js'
import { placeParts } from './sculpt.js'

// The two folds of the trumpet carry the two feet. In the lower strip
// of tile 190 the far bend disappears behind the nearer tube.
export function trumpet(w, parent) {
  const m = new Model(w, 1594, 759, 'Дважды изогнутая труба под стопами')
  const light = (x, y, z) =>
    color(0xc3a057).multiplyScalar(
      0.79 + 0.16 * Math.sin(41 * z + 3 * x) + 0.07 * Math.cos(97 * y + 2 * z) + 0.12 * Math.sin(6 * x)
    )
  const oxide = (x, y, z) =>
    color(0x826538).multiplyScalar(0.86 + 0.12 * Math.sin(23 * x + 38 * y) + 0.15 * Math.cos(33 * z))
  const y = 0.033
  const strand = (x, X, z, r, dye) => m.rod([x, y, z], [X, y, z], r, r, dye, 28)
  function turn(x, z, r, side) {
    const path = []
    for (let i = 0; i <= 12; i++)
      path.push([x + side * r * Math.sin((Math.PI * i) / 12), y, z - r * Math.cos((Math.PI * i) / 12)])
    m.curl(path, [0.066, 0.068, 0.066], oxide, 40, 26)
  }
  strand(1.27, 3.06, -0.27, 0.066, light)
  turn(3.054, -0.015, 0.255, 1)
  strand(1.39, 3.06, 0.24, 0.066, light)
  turn(1.396, 0.453, 0.213, -1)
  strand(1.39, 2.81, 0.666, 0.066, oxide)
  strand(1.14, 1.29, -0.27, 0.083, oxide)
  strand(1.12, 1.17, -0.27, 0.103, light)
  for (const [x, z] of [
    [1.42, -0.27],
    [2.95, -0.27],
    [2.91, 0.24],
    [1.54, 0.24],
    [1.54, 0.666],
    [2.69, 0.666],
  ]) {
    strand(x - 0.04, x + 0.04, z, 0.074, oxide)
    for (const d of [-1, 1]) m.ring([x + d * 0.042, y, z], 0.074, 0.009, light, [0, 0, Math.PI / 2], 28)
  }
  const first = m.shapes.length
  m.lathe(
    [0, 0, 0],
    [
      [0.064, 0],
      [0.074, 0.23],
      [0.087, 0.43],
      [0.113, 0.59],
      [0.159, 0.71],
      [0.193, 0.765],
      [0.252, 0.83],
      [0.27, 0.847],
      [0.272, 0.856],
      [0.257, 0.863],
      [0.242, 0.85],
    ],
    light,
    56
  )
  m.lathe(
    [0, 0, 0],
    [
      [0.242, 0.85],
      [0.178, 0.78],
      [0.139, 0.713],
      [0.099, 0.59],
      [0.069, 0.43],
      [0.053, 0.22],
      [0, 0.21],
    ],
    (x, h) => color(0x9a6c2e).multiplyScalar(0.07 + 0.77 * h ** 4),
    54
  )
  m.ring([0, 0.854, 0], 0.266, 0.014, 0xe4c586, undefined, 52)
  placeParts(m, first, [2.795, y, 0.666], [0, 0, -Math.PI / 2])
  // Both the mouthpiece and the flared lip bear on the bank.
  const o = mount(m, parent, [0, -0.0469, 0])
  o.rotation.z = -0.00825
  o.updateMatrix()
  const before = o.matrix.clone().invert()
  // Fit a rigid brass instrument, not two independently sheared ends.
  // A new scale or slope changes which lip vertex meets the ground.
  if (w.ground) {
    const p = o.geometry.attributes.position,
      point = new Vector3()
    for (let k = 0; k < 4; k++) {
      o.updateWorldMatrix(true, false)
      const feet = [
        [Infinity, 0],
        [Infinity, 0],
      ]
      for (let j = 0; j < p.count; j++) {
        const x = p.getX(j)
        if (x >= 1.2 && x <= 3.6) continue
        point.fromBufferAttribute(p, j).applyMatrix4(o.matrixWorld)
        const gap = (point.y - terrainY(w.ground, point.x, point.z) - 0.002) / parent.scale.y
        const foot = feet[x < 1.2 ? 0 : 1]
        if (gap < foot[0]) {
          foot[0] = gap
          foot[1] = x
        }
      }
      const [[a, x], [b, z]] = feet
      const turn = (a - b) / (z - x)
      o.position.y -= a + turn * x
      o.rotation.z += turn
    }
  }
  o.updateMatrix()
  o.userData.footing = o.matrix.clone().multiply(before)
  resonator(w, 'trumpetBow', o, [2.36, 0.074, 0.24])
  parent.updateWorldMatrix(true, false)
  for (const [x, z, r] of [
    [1.53, -0.02, 0.51],
    [2.45, 0.01, 0.65],
    [3.36, 0.41, 0.48],
    [3.42, -1.39, 0.81],
    [1.43, -1.62, 0.54],
  ]) {
    const p = new Vector3(x, 0, z).applyMatrix4(parent.matrixWorld)
    w.block(p.x, p.z, r * parent.scale.x)
  }
  return o
}
