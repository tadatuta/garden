import { MathUtils } from 'three'
const { smoothstep } = MathUtils

// Maintain the order along the two groups over the gold outcrop. The
// angular drift is bounded so the last bird cannot overtake the first.
// The two original instance groups and all their random samples survive.
export function spiral(u, paths) {
  const white = u === 374
  for (const [i, p] of paths.entries()) {
    const k = i + (u === 104 ? 102 : 0)
    p.a = k * (white ? 0.186 : 0.216) + 0.004 * Math.sin(p.phase)
    p.speed = white ? 0.232 : 0.268
    p.y = white ? 0.095 * k : 0.081 * k
    // A stable spread lets the two detail profiles use precisely the
    // same corridor even when upstream vegetation consumes more samples.
    const spread = Math.sin(p.phase * 23.41)
    p.r = white ? 7.21 + 0.52 * spread : 5.76 + 0.21 * spread
  }
}

// Parameterise the climb and the change of curvature together. Sample
// the tangent on either side of each bird to align the bill with travel.
export function course(p, u, turn, out) {
  const x = Math.cos(turn),
    z = Math.sin(turn)
  if (u === 374) {
    out.set(p.r * x, p.y + 1.58 + 4.1 * smoothstep(-x, 0.31, 0.95), p.r * z * 0.78)
  } else {
    const pass = smoothstep(x, 0.24, 0.94) * (1 - smoothstep(z, 0.17, 0.78))
    const upper = smoothstep(p.y, 6.2, 13.6)
    // The tallest cypress on the west shoulder rises through the
    // lowest turn. Both details clear the crown before banking back.
    const rise =
      4.61 * smoothstep(-x, 0.046, 0.851) +
      6.72 * smoothstep(x, 0.21, 0.913) * (1 - smoothstep(z, 0.41, 0.94))
    out.set(
      (p.r - 2.21 * pass + upper * 1.16) * x + (u === 104 ? -0.16 : 0),
      p.y + 1.47 + rise * (1 - 0.29 * upper) + (u === 104 ? -7 : 0),
      (p.r - 1.62 * pass) * z + (u === 104 ? 0.12 : 0)
    )
  }
  return out
}
