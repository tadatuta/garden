import { supporting } from '../cast.js'
import { nativeSpan, movingArm } from '../nativeSpan.js'
import { articulated, relaxed } from '../somaHand.js'

// The bridge figures are mostly silhouettes. Retain the planted heel and
// the timing of each gesture in the local, scaled frame of its walker.
export function bridgeLeg(g, sides, knee, ankle) {
  nativeSpan(g, supporting(), 2, sides, 0, ankle, knee, Math.PI / 2)
}

export function bridgeArm(form, sides, elbow, bend) {
  const g = form.shapes[0]
  if (!bend) return nativeSpan(g, supporting(), 0, sides, 0, undefined, elbow)
  return movingArm(g, supporting(), sides, (row) => Math.min(1, Math.max(0, (row - elbow) / bend)), elbow)
}

// Transfer the authored bend onto the SOMA vertices, including the
// transition over the elbow. There is no row stride after transfer.
export function bendArm(position, rest, weights, pivot, angle, normals, initial) {
  const [ex, ey] = pivot
  for (let i = 0; i < position.count; i++) {
    if (!weights[i]) continue
    const c = Math.cos(angle * weights[i]),
      s = Math.sin(angle * weights[i])
    const x = rest[3 * i] - ex,
      y = rest[3 * i + 1] - ey
    position.setXY(i, ex + x * c - y * s, ey + x * s + y * c)
    if (normals) {
      const nx = initial[3 * i],
        ny = initial[3 * i + 1]
      normals.setXY(i, c * nx - s * ny, s * nx + c * ny)
    }
  }
  position.needsUpdate = true
  if (normals) normals.needsUpdate = true
}

export function bridgeHand(form, dye, near, x, y, length, curl) {
  const skin = articulated({
    high: !form.world.cpu,
    origin: [0, 0, 0],
    along: [x, y, near ? 0.07 : -0.07],
    radial: [y, -x, 0],
    side: near ? -1 : 1,
    tint: dye(0, 0, 0),
    pose: relaxed(curl, 0.81),
    scale: length / 185,
  })
  form.ink(skin, dye)
}
