import * as T from 'three'
import { color, clamp, fb } from './paint.js'

function shore(x, z) {
  return Math.hypot(x * 0.775, z + 8) + 0.6 * fb(x * 0.16, z * 0.16) - 14
}
export function height(x, z) {
  const base = originalHeight(x, z)
  if (z >= -21.9 || Math.abs(x) > 23) return base
  const valley = clamp((23 - Math.abs(x)) / 8) * clamp((-z - 21.9) / 2.69)
  const h =
    z > -30
      ? 1.24 - 1.72 * clamp((-z - 26.6) / 3.4)
      : -0.48 + clamp((-z - 36.35) / 18) * 14 + 0.18 * fb(x * 0.56, z * 0.36)
  const reeds = clamp(1 - Math.abs(z + 29) / 1.72)
  return base + (h - base + reeds * 0.19 * Math.sin(2.49 * x)) * valley
}
function originalHeight(x, z) {
  const d = shore(x, z),
    h = clamp((d + 2) / 6)
  const hills = clamp((Math.hypot(x, z) - 18) / 26)
  return (
    -0.54 + h * (1.12 + 0.48 * fb(x * 0.11, z * 0.11) + hills * (2.8 + 4.6 * fb(x * 0.047, z * 0.047)))
  )
}
export function blade(f, x, y, z, a, h, width, spread, c, w = 0.06) {
  const g = new T.PlaneGeometry(1, 1, 2, 4),
    p = g.attributes.position
  const dx = Math.sin(a),
    dz = Math.cos(a)
  for (let k = 0; k < 5; k++) {
    const t = k / 4
    for (let j = -1; j <= 1; j++) {
      const u = (0.02 + Math.sin(t * Math.PI) ** 0.75) * width * j,
        v = spread * t ** 1.25
      p.setXYZ(
        k * 3 + j + 1,
        x + dx * v + dz * u,
        y + t * h + 0.38 * spread * Math.sin(t * 3) - Math.abs(u) * 0.38,
        z + dz * v - dx * u
      )
    }
  }
  g.computeVertexNormals()
  f.ink(
    g,
    (_x, _y, _z, i) => color(c).multiplyScalar((i % 3 === 1 ? 1.14 : 0.96) * (0.69 + (0.38 * i) / 15)),
    (py) => (py - y) * w
  )
}
