import { MathUtils, Vector3 } from 'three'
import { color, fb } from '../../paint.js'

const { smoothstep } = MathUtils
const shade = 0xdbc699
const linen = color(0xf2dbad)
const soil = color(0x716248)
const rose = color(0xb0755f)
const bell = (x) => Math.exp(-x * x)
const weave = (x, y, z) => fb(8 * x - 3.2 * z, 3.1 * y + 4.5 * z)

function capPaint(x, y, z) {
  const nap = weave(x, y, z)
  const fold = bell((x + 0.59 + 0.14 * y) / 0.19) + 0.43 * bell((x - 0.62 - 0.17 * y) / 0.26)
  const hem = bell((x + 0.37 + 0.16 * y) / 0.105)
  return color(shade)
    .lerp(soil, 0.26 * fold + 0.12 * smoothstep(-y, 0.08, 1.01))
    .lerp(linen, 0.28 * hem + 0.15 * smoothstep(y, 0.38, 1.35))
    .multiplyScalar(0.88 + 0.19 * nap)
}

function finish(m, skull) {
  const { frame, inverse, h } = m.faces[0]
  const q = new Vector3()
  const cap = m.shapes[0].attributes
  for (let i = 0; i < cap.position.count; i++) {
    q.fromBufferAttribute(cap.position, i).applyMatrix4(inverse).divideScalar(h)
    const { x, y, z } = q
    const light = capPaint(x, y, z)
      .lerp(
        linen,
        0.24 * bell((Math.hypot(x, (y - 0.19) / 1.17) - 1.29) / 0.067) * smoothstep(z, 0.36, 0.98)
      )
      .lerp(soil, 0.48 * smoothstep(z, 0.52, 0.94) * bell((x - 0.23) / 0.79) * smoothstep(-y, 0.13, 1.52))
    cap.color.setXYZ(i, light.r, light.g, light.b)
  }
  const { position, color: tint } = skull.attributes
  const pigment = color(0)
  for (let i = 0; i < position.count; i++) {
    q.fromBufferAttribute(position, i).applyMatrix4(inverse).divideScalar(h)
    const { x, y, z } = q
    const u = Math.abs(x)
    const front = smoothstep(z, 0.04, 0.51)
    const socket = front * bell((u - 0.26) / 0.19) * bell((y - 0.077 + 0.17 * x) / 0.114)
    const cheek = front * bell((u - 0.379) / 0.15) * bell((y + 0.204 - 0.16 * x) / 0.091)
    const hollow = front * bell((u - 0.428) / 0.13) * bell((y + 0.398) / 0.128)
    const nose = front * bell((x + 0.018) / 0.047) * bell((y + 0.097) / 0.224)
    q.z += 0.018 * cheek + 0.015 * nose - 0.024 * hollow
    q.x *= 1 - 0.044 * smoothstep(-y, 0.46, 0.88)
    q.multiplyScalar(h).applyMatrix4(frame)
    position.setXYZ(i, q.x, q.y, q.z)
    pigment
      .fromBufferAttribute(tint, i)
      .lerp(rose, 0.22 * cheek + 0.13 * socket)
      .lerp(soil, 0.31 * socket + 0.2 * hollow + 0.17 * smoothstep(y, 0.26, 0.76))
      .lerp(linen, 0.22 * nose + 0.11 * cheek)
      .multiplyScalar(0.96 + 0.12 * weave(x, y, z))
    tint.setXYZ(i, pigment.r, pigment.g, pigment.b)
  }
  skull.computeVertexNormals()
}

export default {
  modelling: { tension: 0.82, lean: -0.42, flush: 0.36 },
  name: 'Плакальщица',
  shade,
  wig: 0x493424,
  skin: 0xbe906d,
  length: 0.29,
  beard: false,
  profile: 2,
  voice: ['sigh', 7.4, 0.089, 32, 1.157, 'silk'],
  at: 14.5,
  lip: 0.48,
  shock: 0.66,
  glance: [-0.91, 0.28],
  ornament(m) {
    // The plain bonnet closes over the nape. Two cloth turns continue
    // down from the crown behind the pale face opening.
    m.oval(
      [-0.028, 0.14, -0.42],
      [1.03, 1.24, 0.73],
      capPaint,
      [0, 0.117, -0.068],
      m.world?.cpu ? 22 : 32
    )
    m.curl(
      [
        [-0.46, 1.547, 0.76],
        [-0.81, 1.24, 0.79],
        [-1.06, 0.74, 0.71],
        [-1.12, 0.15, 0.56],
        [-0.96, -0.55, 0.36],
        [-0.69, -1.174, 0.2],
      ],
      [0.018, 0.041, 0.052, 0.046, 0.037, 0.013],
      (x, y, z) => capPaint(x, y, z).lerp(linen, 0.19),
      22,
      8
    )
    m.curl(
      [
        [0.5, 1.37, 0.59],
        [0.82, 1.02, 0.56],
        [1.047, 0.42, 0.42],
        [1.02, -0.2, 0.23],
        [0.746, -0.884, 0.011],
      ],
      [0.012, 0.035, 0.041, 0.034, 0.01],
      capPaint,
      18,
      8
    )
    const first = m.shapes.length
    m.beforeMerge = () => finish(m, m.shapes[first])
  },
}
