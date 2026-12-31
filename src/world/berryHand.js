import { CatmullRomCurve3, Vector3 } from 'three'
import { color } from '../paint.js'
import { fitSpan } from './cast.js'
import { digit } from './extremities.js'
import { sweep } from './sculpt.js'

// In the high-resolution panel a second, much smaller fruit touches
// the lower lip. The index curves behind it and the thumb supports it.
export function berryHand(m, wrist, skin) {
  const face = m.faces[0]
  const fruit = new Vector3(0.122, -0.635, 0.923).multiplyScalar(face.h).applyMatrix4(face.frame)
  const p = (x, y, z) => fruit.clone().add(new Vector3(x, y, z))
  const rose = color(skin).lerp(color(0xb86348), 0.19)
  // Overlap the first ring with the radius and roll the thenar pad
  // across the thumb root. The closed back remains visible in profile.
  m.oval(wrist, [0.024, 0.023, 0.021], skin, [], 18)
  m.oval(p(0.059, -0.067, 0.037).toArray(), [0.026, 0.032, 0.018], rose, [0, 0.2, 0.65], 18)
  const palm = sweep(
    m,
    [
      [...wrist, 0.021, 0.017],
      [...p(0.102, -0.089, 0.055).toArray(), 0.028, 0.021],
      [...p(0.082, -0.071, 0.044).toArray(), 0.035, 0.02],
      [...p(0.071, -0.056, 0.039).toArray(), 0.039, 0.018],
      [...p(0.068, -0.046, 0.037).toArray(), 0.035, 0.015],
      [...p(0.066, -0.038, 0.034).toArray(), 0.012, 0.006],
    ],
    (x, y, z, i) => {
      const tendon = Math.cos((2 * Math.PI * i) / 4)
      const root = Math.sin((Math.PI * Math.floor(i / 16)) / 5)
      return rose.clone().multiplyScalar(0.98 + root * (0.055 * tendon + 0.023))
    },
    16,
    [0, 0, 1]
  )
  fitSpan(palm, m.form, 5, 16, 0, 5)
  m.body.berryKnuckle = p(0.071, -0.056, 0.039).toArray()
  const paths = [
    [
      [0.075, -0.077, 0.039],
      [0.041, -0.059, 0.038],
      [0.019, -0.036, 0.027],
      [0.002, -0.021, 0.008],
    ],
    [
      [0.046, -0.069, 0.035],
      [0.018, -0.04, 0.012],
      [0.02, -0.013, -0.008],
      [0.016, 0.006, -0.016],
    ],
    [
      [0.055, -0.057, 0.038],
      [0.036, -0.027, 0.034],
      [0.026, -0.007, 0.017],
      [0.017, 0.012, 0.009],
    ],
    [
      [0.068, -0.048, 0.034],
      [0.056, -0.018, 0.035],
      [0.044, -0.005, 0.018],
      [0.032, 0.004, 0.003],
    ],
    [
      [0.083, -0.037, 0.034],
      [0.081, -0.022, 0.031],
      [0.073, -0.012, 0.017],
      [0.061, -0.009, 0.004],
    ],
  ]
  for (const [j, row] of paths.entries()) {
    const path = new CatmullRomCurve3(row.map((q) => p(...q)))
    digit(
      m,
      (t) => path.getPointAt(t).toArray(),
      [0.013, 0.01, 0.0102, 0.0094, 0.0082][j],
      skin,
      [0.32, 0.09, 1],
      0.86,
      1,
      j
    )
  }
  m.oval(
    fruit.toArray(),
    [0.0184, 0.019, 0.0184],
    (x, y, z) =>
      color(0x8d2919).lerp(
        color(0xdd5128),
        Math.min(1, Math.max(0, 0.58 + 18 * (y - fruit.y) - 12 * (x - fruit.x)))
      ),
    [],
    20
  )
  m.oval(p(-0.008, 0.009, 0.0135).toArray(), [0.0031, 0.004, 0.0027], 0xffe0ba, [], 9)
}
