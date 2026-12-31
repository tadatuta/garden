import { CatmullRomCurve3, Vector3 } from 'three'
import { color } from '../paint.js'
import { nativePalm, nativePad } from './nativeHand.js'
import { fitSpan } from './cast.js'
import { digit } from './extremities.js'
import { join, sweep } from './sculpt.js'

// In the high-resolution panel a second, much smaller fruit touches
// the lower lip. The index curves behind it and the thumb supports it.
export function berryHand(m, wrist, skin) {
  const face = m.faces[0]
  const fruit = new Vector3(0.255, -0.635, 0.923).multiplyScalar(face.h).applyMatrix4(face.frame)
  // Aim the palm from the pinch towards the wrist. Both contact points
  // then rotate on the same radius as the chin turns away.
  const angle = Math.atan2(wrist[1] - fruit.y, wrist[0] - fruit.x) - Math.atan2(-0.113, 0.14)
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const p = (x, y, z) => fruit.clone().add(new Vector3(x * cos - y * sin, x * sin + y * cos, z))
  const rose = color(skin).lerp(color(0xb47752), 0.081)
  // Overlap the first ring with the radius and roll the thenar pad
  // across the thumb root. The closed back remains visible in profile.
  const heel = m.shapes.length
  m.oval(wrist, [0.024, 0.03, 0.021], rose, [0, 0, 1.01 + angle], 18)
  m.oval(p(0.056, -0.104, 0.051).toArray(), [0.026, 0.035, 0.022], rose, [0, 0.2, 0.65 + angle], 18)
  nativePad(m.shapes.at(-2), m.form)
  nativePad(m.shapes.at(-1), m.form)
  const palm = sweep(
    m,
    [
      [...wrist, 0.018, 0.015],
      [...p(0.116, -0.117, 0.05).toArray(), 0.025, 0.021],
      [...p(0.092, -0.116, 0.053).toArray(), 0.033, 0.02],
      [...p(0.076, -0.105, 0.05).toArray(), 0.039, 0.018],
      [...p(0.067, -0.092, 0.046).toArray(), 0.031, 0.014],
      [...p(0.064, -0.082, 0.044).toArray(), 0.014, 0.003],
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
  nativePalm(palm, m.form, 16)
  m.body.berryKnuckle = p(0.067, -0.092, 0.046).toArray()
  // In the panel the thumb runs nearly vertically under the fruit.
  // Let the index meet its far side while the three free fingers
  // fold progressively lower, clear of the red silhouette.
  const paths = [
    [
      [0.061, -0.112, 0.058],
      [0.021, -0.084, 0.058],
      [0.004, -0.052, 0.029],
      [-0.008, -0.0155, 0.006],
    ],
    [
      [0.038, -0.097, 0.029],
      [0.023, -0.056, 0.025],
      [0.023, -0.027, -0.004],
      [0.0204, 0, -0.01],
    ],
    [
      [0.053, -0.088, 0.046],
      [0.045, -0.055, 0.043],
      [0.042, -0.036, 0.023],
      [0.035, -0.034, 0.002],
    ],
    [
      [0.073, -0.087, 0.045],
      [0.066, -0.061, 0.043],
      [0.059, -0.05, 0.027],
      [0.05, -0.052, 0.008],
    ],
    [
      [0.092, -0.087, 0.046],
      [0.087, -0.069, 0.042],
      [0.08, -0.062, 0.028],
      [0.07, -0.066, 0.012],
    ],
  ]
  for (const [j, row] of paths.entries()) {
    const path = new CatmullRomCurve3(row.map((q) => p(...q)))
    digit(
      m,
      (t) => path.getPointAt(t).toArray(),
      [0.0118, 0.0096, 0.0096, 0.0088, 0.0076][j],
      skin,
      [0.32, 0.09, 1],
      0.86,
      1,
      j
    )
  }
  // The thenar pad, palm and wrist are separate patches. Carry one
  // continuous highlight across the hidden rims where they overlap.
  const thenar = p(0.059, -0.104, 0.043).toArray()
  const carpus = p(0.119, -0.117, 0.046).toArray()
  if (heel) join(m.shapes[heel - 1], carpus, [0.061, 0.063, 0.047], 0.91)
  for (const g of m.shapes.slice(heel)) {
    join(g, thenar, [0.069, 0.063, 0.052], 0.91)
    join(g, carpus, [0.061, 0.063, 0.047], 0.91)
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
  m.curl(
    [
      [0.006, 0.013, 0.009],
      [0.007, 0.021, 0.009],
      [0.005, 0.032, 0.008],
      [0.006, 0.042, 0.004],
    ].map((q) => p(...q).toArray()),
    [0.0017, 0.00115, 0.00089, 0.00042],
    0x88773f,
    10,
    6
  )
  m.oval(p(-0.008, 0.009, 0.0135).toArray(), [0.0028, 0.0036, 0.0024], 0xffe0ba, [0, 0, -0.32], 9)
  m.oval(p(0.001, 0.0095, 0.0153).toArray(), [0.00135, 0.00196, 0.00124], 0xffedcd, [0, 0, 0.4], 8)
}
