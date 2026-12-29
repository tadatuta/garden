import { Forms } from '../forms.js'
import { color } from '../paint.js'
import { rings } from './sculpt.js'

// In the sky the black and white flights have the same hooked outline.
// The underwing and the far side of the breast are reconstructed. The
// tail stays inside the shader's shoulder hinges at x = ±.038.
export function edenSwift(cpu) {
  const f = new Forms()
  // z, centre height, half width, half depth. One continuous profile
  // runs from the narrow tail through the keel to the short bill.
  const body = [
    [-0.379, -0.017, 0, 0],
    [-0.274, -0.012, 0.018, 0.004],
    [-0.164, -0.006, 0.028, 0.009],
    [-0.107, -0.004, 0.027, 0.023],
    [-0.026, -0.003, 0.037, 0.045],
    [0.048, 0, 0.037, 0.049],
    [0.089, 0.008, 0.032, 0.037],
    [0.118, 0.015, 0.033, 0.035],
    [0.143, 0.015, 0.024, 0.027],
    [0.154, 0.012, 0.014, 0.009],
    [0.187, 0.009, 0, 0],
  ]
  rings(
    f,
    body.length,
    cpu ? 6 : 10,
    (i, a) => {
      const [z, y, r, h] = body[i]
      return [r * Math.cos(a), y + h * Math.sin(a), z]
    },
    (x, y, z) => {
      if (z > 0.15) return color(0x443b30)
      if (z < -0.14) return color(0xe4d9c8).multiplyScalar(1 - 7 * Math.abs(x))
      return color(y < 0 ? 0xfffae9 : 0xdedfe2)
    }
  )

  // Sections from the shoulder to the wrist, then the swept primaries.
  // Sink the fixed root into the breast. The moving rows share all their
  // vertices along the fold, even at maximum flexion on the recovery.
  const wing = [
    [0.018, 0.005, 0.076, -0.058, 0.012],
    [0.065, 0.008, 0.092, -0.081, 0.016],
    [0.151, 0.017, 0.105, -0.071, 0.014],
    [0.235, 0.019, 0.084, -0.063, 0.012],
    [0.311, 0.015, 0.038, -0.092, 0.01],
    [0.378, 0.006, -0.039, -0.139, 0.008],
    [0.429, -0.009, -0.135, -0.191, 0.005],
    [0.455, -0.022, -0.241, -0.241, 0],
  ]
  const sides = cpu ? 6 : 10
  for (const side of [-1, 1]) {
    rings(
      f,
      wing.length,
      sides,
      (i, a) => {
        const [x, y, front, back, h] = wing[i]
        const t = (1 - Math.cos(a)) / 2
        const camber = h * (0.74 - 1.26 * t - 1.9 * (t - 0.4) ** 2)
        return [side * x, y + camber - side * h * Math.sin(a), front + (back - front) * t]
      },
      (_x, _y, _z, i) => {
        const trail = (1 - Math.cos(((i % sides) * 2 * Math.PI) / sides)) / 2
        return color(0xfffef7).lerp(color(0xb8aba0), trail * trail)
      }
    )
    f.oval([side * 0.028, 0.021, 0.128], [0.005, 0.007, 0.007], 0x161713, [], 6)
  }
  return f.mesh().geometry
}

// The blue bird at the right of the pale flock (396,47), the light
// strokes and the yellow bird below the gold ledge (115–134,174–190).
// Match them to nearby existing paths in the opening frame.
export function flightColour(u, i) {
  if (u === 374) return i === 34 ? color(0x154558) : color(0xe7f2ff).multiplyScalar(1.43)
  if (u === 102) {
    if (i === 5 || i === 21 || i === 34) return color(0xf1f2ec).multiplyScalar(1.25)
    if (i === 6) return color(0xe4c76a)
  }
  const shade = Math.sin(2.41 * i + u)
  return color(0x11171d).lerp(color(0x373522), 0.45 + 0.38 * shade)
}
