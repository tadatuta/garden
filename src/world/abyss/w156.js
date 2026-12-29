import { MathUtils, Vector3 } from 'three'
import { clamp, color, fb } from '../../paint.js'

const { smoothstep } = MathUtils
const bell = (x, r) => Math.exp(-((x / r) ** 2))
const linen = color(0xe4ce9b)
const flax = color(0x9a8054)
const ash = color(0x705741)
const ochre = color(0xbb865e)
const pewter = color(0xb5aea0)
const oxide = color(0x6d6954)

function rolledLinen(x, y, z) {
  const thread = fb(23 * x + 8 * z, 12 * y - 5 * z)
  return flax.clone().lerp(linen, clamp(0.51 + 0.15 * y + 0.24 * thread))
}

function tarnish(x, y) {
  const speckle = fb(36 * (x - 1.25), 41 * (y - 0.24))
  const wear = Math.hypot(x - 1.25, y - 0.24)
  return pewter.clone().lerp(oxide, clamp(0.32 + 0.21 * speckle + 0.24 * smoothstep(wear, 0.045, 0.104)))
}

export default {
  modelling: { tension: 0.39, lean: -0.73, flush: 0.48 },
  name: 'Счётчица монет',
  shade: 0xe3cd9b,
  wig: 0x4b392b,
  skin: 0xc8a27d,
  length: 0.41,
  beard: false,
  profile: 4,
  voice: ['sigh', 7.4, 0.083, 32, 0.91, 'silk'],
  at: 21.9,
  lip: 0.38,
  shock: 0.49,
  glance: [-0.71, -0.94],
  ornament(m) {
    // The pale fold turns through the brow and tapers on the side where she leans.
    const rim = Array.from({ length: 23 }, (_, i) => {
      const a = -2.25 + (4.19 * i) / 22
      const s = Math.sin(a),
        c = Math.cos(a)
      return [
        1.31 * s * (1 + 0.036 * Math.sin(8 * a)),
        0.19 + c * 1.31 * (c < 0 ? 1.55 : 1.17),
        1.08 - 0.33 * s ** 2 - 0.42 * Math.max(0, -c),
      ]
    })
    m.curl(rim, [0.001, 0.021, 0.022, 0.035, 0.041, 0.019, 0.001], rolledLinen, 39, 7)

    // A worn penny sewn flat into the linen at the temple.
    m.oval([1.25, 0.24, 0.739], [0.118, 0.118, 0.035], 0x7b6340, [], 18)
    m.oval([1.25, 0.24, 0.759], [0.103, 0.103, 0.019], tarnish, [], 18)
    for (const angle of [0.24, 0.24 + Math.PI / 2]) {
      m.oval([1.25, 0.24, 0.775], [0.087, 0.008, 0.005], 0x76715e, [0, 0, angle], 10)
    }
    for (const side of [-1, 1])
      m.oval(
        [1.25 - side * 0.028, 0.24 + side * 0.108, 0.754],
        [0.012, 0.033, 0.01],
        rolledLinen,
        [0, 0, 0.24],
        9
      )
  },
  finishFace(m, first) {
    const face = m.faces.at(-1)
    const head = m.shapes[first]
    const { position, color: dyes } = head.attributes
    const p = new Vector3(),
      tint = color(0)
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      const front = smoothstep(z, 0.22, 0.6)
      const u = Math.abs(x)
      const cheek = front * bell(u - 0.366, 0.142) * bell(y + 0.224 - 0.3 * (u - 0.36), 0.13)
      const temple = front * bell(u - 0.538, 0.108) * bell(y - 0.089, 0.245)
      const bridge = front * bell(x, 0.086) * bell(y + 0.13, 0.167)
      const hollow = front * bell(u - 0.242, 0.155) * bell(y + 0.042, 0.106)
      const jaw = front * bell(u - 0.243, 0.114) * bell(y + 0.71, 0.077)
      // Carry the long bridge into the cheek planes, clear of the lids and nostrils.
      p.z += 0.023 * cheek + 0.02 * bridge * smoothstep(y, -0.245, -0.18) - 0.013 * temple + 0.011 * jaw
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
      const light = 0.25 + 0.75 * (1 - smoothstep(x, -0.21, 0.31))
      const scumble = fb(14 * x + 7 * y, 8 * y + 9 * z)
      tint
        .fromBufferAttribute(dyes, i)
        .lerp(ochre, 0.16 * cheek)
        .lerp(ash, 0.25 * hollow + 0.17 * temple)
        .lerp(linen, light * (0.3 * bridge + 0.22 * cheek + 0.19 * jaw))
        .multiplyScalar(1 + 0.075 * front * scumble)
      dyes.setXYZ(i, tint.r, tint.g, tint.b)
    }
    head.computeVertexNormals()
  },
}
