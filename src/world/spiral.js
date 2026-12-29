import { MathUtils, Vector3 } from 'three'
import { X, Z, base } from './map.js'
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
    if (u === 102 && [0, 2, 4, 40, 44, 47].includes(i)) {
      const low = i < 5
      p.passage = passage(p, low)
      // The lower trio enters from the front, the upper trio exits there.
      p.lip = p.passage[low ? 2 : 3].a
    }
  }
}

// Parameterise the climb and the change of curvature together. Sample
// the tangent on either side of each bird to align the bill with travel.
export function course(p, u, turn, out) {
  if (p.passage) {
    const rows = p.passage
    const a = MathUtils.euclideanModulo(turn - rows[0].a, tau) + rows[0].a
    for (let i = 1; i < rows.length; i++) if (a < rows[i].a) return between(rows[i - 1], rows[i], a, out)
  }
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

const tau = Math.PI * 2
// A short line threads each opening. Match both position and tangent at
// the two joins to the original orbit. Distances on the inside are in
// local metres of the rock, angles follow the flock's original clock.
function passage(p, low) {
  const origin = new Vector3(X(100) - X(102), base(100, 202) - 4, Z(202) - Z(205))
  const outer = (a) => {
    const sample = (t) => course(p, 102, t, new Vector3())
    return {
      a,
      point: sample(a),
      tangent: sample(a + 0.001)
        .sub(sample(a - 0.001))
        .multiplyScalar(500),
    }
  }
  // Remove the slow vertical sway that fly() adds back after computing
  // the tangent. The individual wing beat and smaller bob remain.
  function bore(a, x, y, z, dx, dy, dz) {
    return {
      a,
      point: new Vector3(x, y - 0.103 * Math.sin(a * 2), z).add(origin),
      tangent: new Vector3(dx, dy - 0.206 * Math.cos(a * 2), dz),
    }
  }
  return low
    ? [
        outer(0.976),
        bore(1.36, 1.41, 4.42, 5.24, -3.52, 0.4, -1.25),
        bore(1.98, 0.93, 4.53, 3.74, -0.15, 0, -3.28),
        bore(4.33, 0.72, 4.44, -3.09, 0.1, 0, -3.6),
        bore(4.7, 0.77, 4.42, -4.04, 1.71, -0.73, -3.01),
        outer(tau - 1.204),
      ]
    : [
        outer(4.08),
        bore(4.71, -0.79, 8.41, -3.85, 2.38, -0.35, 2.84),
        bore(5.65, 0.2, 8.31, -0.5, -0.65, -0.41, 3.46),
        bore(6.99, -0.49, 8.04, 3.1, -0.71, -0.13, 2.72),
        bore(7.81, -0.92, 7.88, 4.71, -2.22, 1.65, 1.35),
        outer(tau + 2.23),
      ]
}

function between(from, to, a, out) {
  const span = to.a - from.a
  const t = (a - from.a) / span
  return out
    .copy(from.point)
    .lerp(to.point, t * t * (3 - 2 * t))
    .addScaledVector(from.tangent, span * t * (1 - t) * (1 - t))
    .addScaledVector(to.tangent, span * t * t * (t - 1))
}
