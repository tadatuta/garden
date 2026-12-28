import { clamp, fb } from '../paint.js'

// Beyond the bottom of the panel. The sides of the spur rise from the
// same datum as the two ridges that close the view when turning around.
export const bank = (z) => 41.3 * clamp((z - 50) / 57)
const ease = (v) => v * v * (3 - 2 * v)
const smooth = (v) => ease(clamp(v))
const bell = (q) => Math.exp(-q * q)

export function trail(z) {
  const t = z - 103.8
  return 1.68 * Math.sin(t * 0.195) + 0.54 * Math.sin(t * 0.34)
}

// Integral of a smooth step in the grade. Short shelves allow a pause
// without breaking the downhill sight line or introducing a stair edge.
function roll(z, a, span) {
  if (z < a) return 0
  if (z >= a + span) return z - a - span / 2
  const u = (z - a) / span
  return span * u ** 3 * (1 - u * 0.5)
}
export function descent(x, z, rough) {
  const d = x - trail(z)
  const far = smooth((Math.abs(x) - 2.4) / 16) * smooth((z - 52) / 12)
  const ledge =
    1.24 +
    0.88 * (roll(z, 52, 3) - roll(z, 100, 4.8)) -
    1.83 * smooth((z - 64) / 5.8) -
    1.89 * smooth((z - 85) / 6.4)
  const core = ledge + smooth((z - 52) / 6) * (0.13 * smooth(Math.abs(d) / 2.55) + 0.065 * rough)
  const draw = 2.5 * Math.sin(0.11 * z) + 0.081 * (z - 80)
  // A succession of lopsided, overlapping grass lobes. The two hollows
  // thread between them instead of repeating the same contour uphill.
  const west = x + 10.4 + draw,
    east = x - 9.7 + 2.3 * Math.sin(0.174 * z)
  const folds =
    5.8 * bell(west / 6.2) * bell((z - 87) / 10.2) +
    3.4 * bell((west - 1.1) / 5.1) * bell((z - 60) / 7.2) +
    5.4 * bell(east / 6.4) * bell((z - 72) / 10.8) +
    3.85 * bell((east + 2) / 5.5) * bell((z - 98) / 7.8) -
    3.6 * bell((x + 19 - draw) / 4.7) -
    3.2 * bell((x - 15 - draw) / 4.3)
  const shoulder = smooth((Math.abs(d) - 2.1) / 5.8) * smooth((z - 52) / 8)
  const outer =
    1.3 +
    bank(z) +
    7.8 * fb(x * 0.032, z * 0.029) +
    1.27 * rough -
    4.9 * bell((x + 34 + 0.27 * (z - 76)) / 6) -
    6.4 * bell((x - 39 + draw) / 7)
  return core + (outer - core) * far + folds * shoulder + shoulder * rough * 0.54
}
