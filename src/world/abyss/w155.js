import { MathUtils, Vector3 } from 'three'
import { color, fb } from '../../paint.js'

const { smoothstep } = MathUtils
const bell = (x, w) => Math.exp(-((x / w) ** 2))
const tin = color(0x8b9388)
const oxide = color(0x63574a)
const reflectedGold = color(0xd8ba86)
const ochre = color(0xaa6941)
const shadow = color(0x775742)

function wornTin(x, y, z) {
  const mottling = fb(29 * x - 18 * y, 12 * z + 14 * y)
  const edge = smoothstep(z - 0.27 * (x - 1.28), 0.736, 0.808)
  return tin
    .clone()
    .lerp(oxide, 0.29 + 0.23 * mottling)
    .lerp(reflectedGold, 0.36 * edge)
}

export default {
  modelling: { tension: 0.94, lean: 0.66, flush: 0.22 },
  name: 'Оловянная слеза',
  shade: 0x554638,
  wig: 0x291f1b,
  skin: 0xba885d,
  length: 0.29,
  beard: false,
  profile: 5,
  voice: ['sigh', 7.4, 0.096, 32, 0.92, 'silk'],
  at: 16.2,
  lip: 0.65,
  shock: 0.91,
  glance: [-0.87, -0.86],
  ornament(m) {
    // A pewter drop on the turned edge, held by two copper stitches.
    m.curl(
      [
        [1.25, 0.43, 0.746],
        [1.27, 0.33, 0.755],
        [1.3, 0.22, 0.75],
        [1.32, 0.14, 0.742],
        [1.33, 0.07, 0.72],
      ],
      [0.009, 0.033, 0.075, 0.081, 0.012],
      wornTin,
      20,
      9
    )
    m.oval([1.267, 0.201, 0.816], [0.009, 0.032, 0.009], wornTin, [0, 0, 0.23], 8)
    for (const y of [0.34, 0.39])
      m.curl(
        [
          [1.202, y - 0.009, 0.753],
          [1.236, y + 0.008, 0.777],
          [1.28, y + 0.007, 0.779],
          [1.324, y - 0.003, 0.755],
        ],
        [0.004, 0.012, 0.011, 0.004],
        0x94643c,
        10,
        6
      )
  },
  finishFace(m, first) {
    const face = m.faces.at(-1)
    const head = m.shapes[first]
    const { position, color: dyes } = head.attributes
    const local = new Vector3(),
      pigment = color(0)
    for (let i = 0; i < position.count; i++) {
      local.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = local
      const front = smoothstep(z, 0.27, 0.67)
      const brim = front * bell(y - 0.14 + 0.19 * x, 0.122) * bell(x, 0.57)
      const bridge = front * bell(x - 0.014, 0.088) * bell(y + 0.15, 0.155)
      const cheek = front * bell(x + 0.339, 0.161) * bell(y + 0.137, 0.11)
      const hollow = front * bell(Math.abs(x) - 0.44, 0.132) * bell(y + 0.359, 0.133)
      const temple = bell(x + 0.53, 0.143) * bell(y - 0.067, 0.15) * bell(z - 0.29, 0.241)
      // The warm strip below the hood gives way to the hollow of the cheek.
      local.z += 0.016 * cheek + 0.019 * bridge - 0.017 * hollow
      local.x -= 0.011 * temple
      local.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, local.x, local.y, local.z)
      pigment
        .fromBufferAttribute(dyes, i)
        .lerp(shadow, 0.23 * brim + 0.19 * hollow)
        .lerp(ochre, 0.082 * cheek)
        .lerp(reflectedGold, 0.27 * bridge + 0.21 * cheek)
        .multiplyScalar(1 - 0.17 * brim + 0.058 * fb(25 * x + 9 * y, 6 * y - 7 * z))
      dyes.setXYZ(i, pigment.r, pigment.g, pigment.b)
    }
    head.computeVertexNormals()
  },
}
