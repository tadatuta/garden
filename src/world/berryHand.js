import { Vector3 } from 'three'
import { color } from '../paint.js'
import { articulated } from './somaHand.js'

// The small fruit at the lips moves with the head. The wrist follows
// from the socket at the ends of the two opposing distal phalanges.
function berry(m) {
  const face = m.faces[0]
  return new Vector3(0.255, -0.635, 0.923).multiplyScalar(face.h).applyMatrix4(face.frame)
}
export function berryWrist(m) {
  return berry(m)
    .add(new Vector3(0.08096, -0.10770, 0.04055))
    .toArray()
}

export function berryHand(m, wrist, skin) {
  const fruit = berry(m)
  // Left hand, seen from the radial side. The index rests on the far
  // slope, the thumb bears the fruit underneath. Leave room for the stem.
  const along = [-0.0479, 0.9393, -0.3396]
  const scale = 0.000943
  const hand = articulated({
    origin: wrist,
    high: !m.world?.cpu,
    feminine: true,
    side: -1,
    along,
    radial: [-0.4187, -0.3275, -0.847],
    scale,
    pose: [
      [
        [21, 41],
        [8, 37],
        [0, 16],
      ],
      [8, 12, 47, 27],
      [-7, 54, 75, 36],
      [-11, 61, 75, 37],
      [-15, 62, 74, 30],
    ],
    tint: color(skin).lerp(color(0xb47752), 0.081),
  })
  m.shapes.push(hand)
  m.body.berryKnuckle = new Vector3(...wrist)
    .addScaledVector(new Vector3(...along).normalize(), 90.7255 * scale)
    .toArray()
  const p = (x, y, z) => fruit.clone().add(new Vector3(x, y, z))
  m.oval(
    fruit.toArray(),
    [0.0184, 0.019, 0.0184],
    (x, y, z) =>
      color(0x8d2919).lerp(
        color(0xdd5128),
        Math.min(1, Math.max(0, 0.58 + 18 * (y - fruit.y) - 12 * (x - fruit.x)))
      ),
    [],
    48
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
