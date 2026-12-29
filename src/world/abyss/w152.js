import { MathUtils, Vector3 } from 'three'
import { color, fb } from '../../paint.js'

const { smoothstep } = MathUtils
const bell = (x, w) => Math.exp(-((x / w) ** 2))
const gilt = color(0xc49f55)
const patina = color(0x766442)
const glint = color(0xf0cc86)
const russet = color(0x834b34)

function goldLeaf(x, y, z) {
  const wear = fb(11 * x + 7 * y, 13 * z)
  const edge = smoothstep(z + 0.17 * x, 1.06, 1.107)
  return gilt
    .clone()
    .lerp(patina, 0.26 + 0.24 * wear)
    .lerp(glint, 0.34 * edge)
    .multiplyScalar(1 + 0.09 * wear)
}

export default {
  modelling: { tension: 0.53, lean: -0.65, flush: 0.23 },
  name: 'Златорогий',
  shade: 0x8d7844,
  wig: 0x35281d,
  skin: 0x98643f,
  length: 0.26,
  beard: false,
  profile: 3,
  voice: ['groan', 7.4, 0.085, 32, 0.66, 'silk'],
  at: 6.04,
  lip: 0.33,
  shock: 0.43,
  glance: [-0.88, 0.77],
  ornament(m) {
    // The narrow gilt lip below the horns turns down into the forehead.
    m.curl(
      [
        [-0.26, 1.69, 1.045],
        [-0.17, 1.56, 1.063],
        [0, 1.51, 1.054],
        [0.17, 1.56, 1.063],
        [0.26, 1.69, 1.045],
      ],
      [0.006, 0.024, 0.031, 0.024, 0.006],
      goldLeaf,
      22,
      8
    )
    m.oval([0, 1.606, 1.069], [0.044, 0.09, 0.023], goldLeaf, [0, 0, 0.17], 12)
    for (const d of [-1, 1])
      m.curl(
        [
          [0.271 * d, 1.668, 1.025],
          [0.227 * d, 1.596, 1.039],
          [0.142 * d, 1.535, 1.066],
          [0.061 * d, 1.492, 1.078],
        ],
        [0.001, 0.006, 0.007, 0.001],
        goldLeaf,
        15,
        6
      )
  },
  finishFace(m, first) {
    const face = m.faces.at(-1)
    const cranium = m.shapes[first]
    const { position, color: dyes } = cranium.attributes
    const local = new Vector3(),
      pigment = color(0)
    // Only the narrow planes of the nose and cheeks catch the light
    // under the brim. Keep the dark sockets and the hollow below them.
    for (let i = 0; i < position.count; i++) {
      local.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = local
      const u = Math.abs(x)
      const front = smoothstep(z, 0.22, 0.57)
      const brim = front * bell(y - 0.25, 0.23) * bell(x, 0.66)
      const cheek = front * bell(u - 0.404, 0.14) * bell(y + 0.176 - 0.23 * (u - 0.36), 0.106)
      const hollow = front * bell(u - 0.431, 0.13) * bell(y + 0.362, 0.119)
      const bridge = front * bell(x + 0.018, 0.085) * bell(y + 0.21, 0.192)
      const lit = 1 - 0.76 * smoothstep(x, -0.19, 0.35)
      local.z += 0.015 * cheek - 0.014 * hollow
      local.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, local.x, local.y, local.z)
      pigment
        .fromBufferAttribute(dyes, i)
        .lerp(russet, 0.12 * cheek)
        .lerp(glint, lit * (0.24 * cheek + 0.2 * bridge))
        .multiplyScalar(1 - 0.17 * brim - 0.14 * hollow + 0.055 * fb(17 * x + 8 * y, 5 * y + 8 * z))
      dyes.setXYZ(i, pigment.r, pigment.g, pigment.b)
    }
    cranium.computeVertexNormals()
  },
}
