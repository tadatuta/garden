import { Curve, Vector3 } from 'three'

// Short, immutable, open centripetal splines for quills, hair and pen lines.
// A stroke is sampled hundreds of times for arc length and transported frames.
// Compute its Hermite polynomials once. Keep the same order of operations as
// Three.js r188 so generated meshes and the precomputed LODs still agree.
function channel(out, i, a, b, c, d, left, span, right) {
  const start = ((b - a) / left - (c - a) / (left + span) + (c - b) / span) * span
  const end = ((c - b) / span - (d - b) / (span + right) + (d - c) / right) * span
  out[i] = b
  out[i + 1] = start
  out[i + 2] = -3 * b + 3 * c - 2 * start - end
  out[i + 3] = 2 * b - 2 * c + start + end
}
function cubic(values, i, u, sq, cube) {
  return values[i] + values[i + 1] * u + values[i + 2] * sq + values[i + 3] * cube
}
export class StrokePath extends Curve {
  constructor(points) {
    super()
    this.count = points.length - 1
    this.terms = new Float64Array(this.count * 12)
    const before = points[0].clone().sub(points[1]).add(points[0])
    const after = points[this.count]
      .clone()
      .sub(points[this.count - 1])
      .add(points[this.count])
    for (let k = 0; k < this.count; k++) {
      const a = points[k - 1] ?? before,
        b = points[k],
        c = points[k + 1],
        d = points[k + 2] ?? after
      let left = a.distanceToSquared(b) ** 0.25
      let span = b.distanceToSquared(c) ** 0.25
      let right = c.distanceToSquared(d) ** 0.25
      if (span < 1e-4) span = 1
      if (left < 1e-4) left = span
      if (right < 1e-4) right = span
      channel(this.terms, 12 * k, a.x, b.x, c.x, d.x, left, span, right)
      channel(this.terms, 12 * k + 4, a.y, b.y, c.y, d.y, left, span, right)
      channel(this.terms, 12 * k + 8, a.z, b.z, c.z, d.z, left, span, right)
    }
  }
  getPoint(t, target = new Vector3()) {
    const f = t * this.count,
      k = Math.min(this.count - 1, Math.floor(f))
    const u = f - k,
      sq = u * u,
      cube = sq * u,
      i = k * 12
    return target.set(
      cubic(this.terms, i, u, sq, cube),
      cubic(this.terms, i + 4, u, sq, cube),
      cubic(this.terms, i + 8, u, sq, cube)
    )
  }
  getLengths(divisions = this.arcLengthDivisions) {
    if (this.lengths?.length === divisions + 1) return this.lengths
    const sums = new Float64Array(divisions + 1)
    let previous = this.getPoint(0),
      next = new Vector3()
    for (let i = 1; i <= divisions; i++) {
      this.getPoint(i / divisions, next)
      sums[i] = sums[i - 1] + next.distanceTo(previous)
      const save = previous
      previous = next
      next = save
    }
    this.lengths = sums
    return sums
  }
}
