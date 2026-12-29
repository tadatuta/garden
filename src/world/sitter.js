import { MathUtils, Vector3 } from 'three'
import { fb } from '../paint.js'
import { portrait } from './portrait.js'

const bell = (a, b) => Math.exp(-a * a - b * b)

// The right panel is lit from the left, with a thin brown half-tone from the
// lower lid to the jaw. Work in head space so the stroke follows each
// face even when the body turns upside down. Keep the eye and mouth
// margins free for the moving lids and the lip attachments.
export function sitter(m, origin, k, angles, options, { tension, lean, flush }) {
  const first = m.shapes.length
  portrait(m, origin, k, angles, options)
  const face = m.faces.at(-1)
  const skull = m.shapes[first]
  const { position: p, color: c } = skull.attributes
  const local = new Vector3()
  const dye = new Vector3()
  for (let i = 0; i < p.count; i++) {
    local.fromBufferAttribute(p, i).applyMatrix4(face.inverse).divideScalar(face.h)
    const { x, y, z } = local
    if (z < 0 || y > 0.47) continue
    const front = MathUtils.smoothstep(z, 0, 0.31)
    const u = Math.abs(x)
    const side = 1 + lean * x
    const cheek = y + 0.218 + 0.26 * (u - 0.384) - 0.037 * lean * x
    const arch = bell((u - 0.395) / 0.133, cheek / 0.082)
    const plane = bell((u - 0.45) / 0.125, (cheek + 0.165) / 0.148)
    const lowerLid = bell((u - 0.273) / 0.16, (cheek - 0.072) / 0.035)
    const crease = bell((u - 0.178 + 0.41 * (y + 0.32)) / 0.043, (y + 0.38) / 0.109)
    const jaw = bell((u - 0.505) / 0.093, (y + 0.523 - 0.116 * lean * x) / 0.148)
    const brow = bell((u - 0.14) / 0.125, (y - 0.18 - 0.214 * u) / 0.065)
    const glabella = bell((x + 0.008 * lean) / 0.032, (y - 0.228) / 0.112)
    const pull = tension * side
    const low =
      front * (0.11 * lowerLid + 0.092 * plane + 0.056 * jaw + pull * (0.19 * crease + 0.114 * glabella))
    const high = front * (0.101 * arch + 0.084 * pull * brow)
    const lake = front * flush * (0.18 * arch + 0.118 * plane + 0.07 * lowerLid)
    const scumble = fb(11 * x + 2.8 * y, 24 * cheek + 4 * z)
    dye.fromBufferAttribute(c, i).multiplyScalar(1 + high - low + 0.051 * scumble * front)
    c.setXYZ(
      i,
      dye.x * (1 + lake * 0.24),
      dye.y * (1 - lake * 0.39),
      dye.z * (1 - lake * 0.58 + low * 0.17)
    )
    local.z +=
      front * (0.021 * arch - 0.012 * plane + pull * (0.014 * brow - 0.012 * crease - 0.009 * glabella))
    local.x += front * x * (0.019 * jaw * pull - 0.018 * plane)
    local.multiplyScalar(face.h).applyMatrix4(face.frame)
    p.setXYZ(i, local.x, local.y, local.z)
  }
  skull.computeVertexNormals()
}
