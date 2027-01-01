import { deferSpan } from './nativeSpan.js'
import { articulated, relaxed } from './somaHand.js'
import { nativeDigit } from './nativeHand.js'
import { casting, phalanx } from './cast.js'
import * as T from 'three'
import { color, clamp } from '../paint.js'
import { sweep } from './sculpt.js'

const rose = 0xbb664a
const bell = (x) => Math.exp(-x * x)

// Folds, pads and nails belong to the same cross-sections as the digit.
// Their orientation follows the last phalanx, including a closed grip.
export function digit(m, path, radius, skin, back, depth = 0.86, root = 1, index = 2) {
  const form = depth > 1 || index === null || m.classic ? null : (m.form ?? casting(m))
  const [pip, dip] = phalanx(form, index)
  const nail = color(skin).lerp(color(0xffdfbe), 0.46)
  const skinTone = color(skin),
    warm = skinTone.clone().lerp(color(rose), 0.25)
  const sizes = [root, 0.9, 0.86, 0.93, 0.79, 0.84, 0.72, 0.75, 0.73, 0.62, 0.4, 0.004]
  const at = [0, 0.17, 0.37, 0.44, 0.54, 0.68, 0.77, 0.84, 0.9, 0.955, 0.988, 1]
  const stations = at.map((t, i) => {
    if (form)
      t =
        t <= 0.44
          ? (t * pip) / 0.44
          : t <= 0.68
            ? pip + ((t - 0.44) * (dip - pip)) / 0.24
            : dip + ((t - 0.68) * (1 - dip)) / 0.32
    const r = radius * sizes[i]
    return [...path(t), r, depth * r]
  })
  const n = m.world?.cpu ? 9 : 12
  const mesh = sweep(
    m,
    stations,
    (x, y, z, i) => {
      const row = Math.floor(i / n),
        u = Math.cos((i * 2 * Math.PI) / n)
      // The crease crosses the pad. On the opposite side the same
      // joint catches light above the extensor tendon.
      const fold = row === 3 || row === 5
      const tone = skinTone.clone().lerp(warm, fold ? 0.74 - u * 0.23 : clamp(row / 11 + 0.19 - u * 0.32))
      if (row >= 6 && row < 10 && u > 0.66)
        return tone.lerp(nail, row === 6 ? 0.31 : row === 9 ? 1 : 0.81)
      return tone.multiplyScalar(1 + (u - 0.6) * 0.049 + (fold ? 0.061 * u : 0))
    },
    n,
    back
  )
  return form ? nativeDigit(mesh, form, n, index, at) : mesh
}

export function hand(m, elbow, wrist, sign, skin, bent, spread = 1, roll = 0, point = false) {
  const form = m.form ?? casting(m)
  const p = new T.Vector3(...wrist)
  const dir = p
    .clone()
    .sub(new T.Vector3(...elbow))
    .normalize()
  const planted = wrist[1] < 0.095
  if (planted) dir.set(m.berry ? -0.89 : 0.26, -0.172, m.berry ? 0.51 : 0.95).normalize()
  const inward = planted ? new T.Vector3(0, -1, 0) : new T.Vector3(-sign, 0, 0.18)
  inward
    .addScaledVector(dir, -dir.dot(inward))
    .normalize()
    .applyAxisAngle(dir, roll * sign)
  const across = new T.Vector3().crossVectors(inward, dir).multiplyScalar(-sign)
  // X points towards the thumb. Along the negative X arm the palm
  // faces inwards and the thumb leads as the arm swings forwards.
  const pose = relaxed(bent ? 1 : point ? 0.65 : 0, Math.max(0.23, Math.min(1.9, spread)), point)
  if (planted) {
    pose[0] = [
      [38, 3],
      [33, 2],
      [35, 0],
    ]
    for (let i = 1; i <= 4; i++) pose[i].splice(1, 3, -3, 7, 4)
  }
  m.shapes.push(
    articulated({
      high: !!form.hero && !m.world?.cpu,
      pose,
      origin: wrist,
      along: dir.toArray(),
      radial: across.negate().toArray(),
      side: -sign,
      scale: 0.00091,
      tint: color(skin),
      feminine: form.feminine,
    })
  )
}

export function foot(m, ankle, kneel, d, skin, guard) {
  const [x, y, z] = ankle,
    f = kneel ? -1 : 1
  const at = (l, w, h) => [x + d * (w + l * 0.113), y + h, z + l * f]
  const rows = [
    [-0.07, -0.036, 0.004, 0.008],
    [-0.064, -0.035, 0.022, 0.027],
    [-0.05, -0.032, 0.035, 0.041],
    [-0.032, -0.026, 0.039, 0.054],
    [-0.011, -0.021, 0.04, 0.067],
    [0.011, -0.018, 0.039, 0.066],
    [0.039, -0.024, 0.038, 0.056],
    [0.069, -0.035, 0.042, 0.046],
    [0.097, -0.042, 0.048, 0.039],
    [0.122, -0.048, 0.054, 0.034],
    [0.137, -0.052, 0.054, 0.028],
    [0.151, -0.055, 0.045, 0.02],
    [0.162, -0.058, 0.024, 0.011],
    [0.168, -0.059, 0.002, 0.003],
  ]
  const n = m.world?.cpu ? 16 : 24
  const sole = color(skin).lerp(color(rose), guard ? 0 : 0.201)
  const foot = sweep(
    m,
    rows.map(([l, h, r, w]) => [...at(l, 0, h), r, w]),
    (x, y, z, i) => {
      const t = Math.cos((2 * Math.PI * i) / n),
        u = Math.floor(i / n)
      return color(skin).lerp(sole, clamp(0.3 - t * 0.66 + 0.47 * bell((u - 10) / 2)))
    },
    n,
    [0, 1, 0]
  )
  const shape = foot.attributes.position
  // Raise only the medial arch. Keep a line of contact from heel to
  // little toe on the outer edge, with separate instep tendons above.
  for (let i = 0; i < shape.count; i++) {
    const l = f * (shape.getZ(i) - z)
    const a = (shape.getX(i) - x) * d - 0.113 * l
    const top = clamp((shape.getY(i) - y + 0.06) * 19)
    const arch = 0.025 * bell((l - 0.056) / 0.043) * clamp(0.54 - 13 * a)
    const tendon = 0.0031 * bell((l - 0.084) / 0.048) * Math.cos(235 * a)
    // The shin is cut above the ankle. Carry the two malleoli onto
    // the sides of the instep, the outer one lower and farther back.
    if (!guard && !kneel && Math.abs(a) > 0.018) {
      const lateral = a > 0
      const crest = bell((l - (lateral ? -0.012 : 0.008)) / 0.021)
      const height = bell((shape.getY(i) - y - (lateral ? 0.002 : 0.013)) / 0.021)
      const side = clamp((Math.abs(a) - 0.018) / 0.017)
      shape.setX(i, shape.getX(i) + d * (lateral ? 0.005 : -0.004) * crest * height * side)
    }
    const h = shape.getY(i) + arch * (1 - top) + tendon * top
    shape.setY(i, Math.max(y - 0.079, h))
  }
  foot.computeVertexNormals()
  if (!m.classic) deferSpan(foot, m.form ?? casting(m), 6, n)
  if (guard) return
  for (let j = 0; j < 5; j++) {
    const a = [-0.037, -0.012, 0.008, 0.027, 0.043][j]
    const size = [0.0162, 0.0125, 0.0118, 0.0104, 0.0096][j]
    const l = [0.205, 0.202, 0.193, 0.183, 0.17][j]
    // Start inside the ball of the foot, including on the sloping
    // medial edge. Leave the pads and the toe tips on their old arc.
    digit(
      m,
      (t) =>
        at(
          0.122 + (l - 0.122) * t,
          a * (0.85 + 0.21 * t),
          -0.06 + 0.004 * Math.sin(5 * t) - j * 0.0013 + 0.006 * Math.max(0, 1 - t / 0.17)
        ),
      size,
      skin,
      [0, 1, 0],
      1.12,
      0.63,
      null
    )
  }
}
