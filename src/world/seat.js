import { MathUtils, Vector3 } from 'three'
import { X, Z, base } from './map.js'
import { terrainY } from './grove.js'

const ease = MathUtils.smoothstep

// The painter gives the two sitters separate ground planes. Fit the skin,
// digits and joined cuffs as a unit, while keeping the upper bodies in
// the shared wrist contact frame. Dimensions here are in the study atlas.
export function seat(f, start, s, kneeling) {
  const ground = f.world.ground
  if (!ground) return
  const x0 = X(f.u),
    z0 = Z(f.v),
    level = base(f.u, f.v)
  // The joined surface is prepended by skinCage. Hands and feet follow
  // the shapes that were already present when the sitter was started.
  const parts = [f.shapes[0], ...f.shapes.slice(start + 1)]
  // Ground the final instep vertices. A resampling after contact would
  // miss the lowest point on Adam's heel where the bank slopes away.
  for (const g of parts) g.finishSkin?.()
  const hairRoot = kneeling ? f.faces.at(-1).slot : -1
  function lower(g, i) {
    const p = g.attributes.position
    const x = p.getX(i) + f.ox,
      y = f.oy - p.getY(i),
      z = p.getZ(i)
    if (y < 756 || g.attributes.joints?.getX(i) === hairRoot) return
    // Eve's far toes turn back under the shin in the panel. The lower
    // part of that fold belongs to the foot even past its heel in X.
    const along = kneeling
      ? g.userData.somaBody || g.userData.nativeHand?.seam
        ? Math.max(ease(x, 311, 345), ease(y, 816, 826))
        : Math.max(ease(x, 324, 340), ease(y, 813, 822))
      : ease(x, 173, 207)
    const near = kneeling ? ease(z, -6, -2) : ease(z, 0, 4)
    const heel = kneeling ? ease(z, -6, -2) : ease(z, 1, 6)
    const palm = kneeling ? 0 : 1 - ease(x, 124, 140)
    const fade = ease(y, 756, kneeling ? 792 : 789)
    const primary = (1 - along) * (1 - palm) * fade
    const ankle = along * fade
    return [primary * (1 - near), primary * near, ankle * (1 - heel), ankle * heel, palm * fade]
  }
  const corrections = [-Infinity, -Infinity, -Infinity, -Infinity, -Infinity]
  for (const g of parts) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const weights = lower(g, i)
      if (!weights) continue
      const k = weights.findIndex((w) => w > 0.991)
      // Use the outer toes for the foot contact. The tucked part of
      // the far foot shares a higher bank with the shin.
      if (k < 0 || (kneeling && k === 2 && p.getX(i) + f.ox < 333)) continue
      const floor = terrainY(ground, x0 + p.getX(i) * s, z0 + p.getZ(i) * s)
      const delta = (floor - level - 0.001) / s - p.getY(i)
      corrections[k] = Math.max(corrections[k], delta)
    }
  }
  for (const g of parts) {
    const p = g.attributes.position
    let moved = false
    for (let i = 0; i < p.count; i++) {
      const weights = lower(g, i)
      if (!weights) continue
      let dy = 0
      for (let j = 0; j < 5; j++) if (Number.isFinite(corrections[j])) dy += weights[j] * corrections[j]
      // At a crease the two supports interpolate across a ridge on
      // different terrain triangles. Keep the underside on that ridge.
      if ((kneeling || g.userData.somaBody || g.userData.nativeHand?.seam) && p.getY(i) + dy < 56) {
        const floor = terrainY(ground, x0 + p.getX(i) * s, z0 + p.getZ(i) * s)
        dy = Math.max(dy, (floor - level - 0.001) / s - p.getY(i))
      }
      if (dy !== 0) {
        p.setY(i, p.getY(i) + dy)
        moved = true
      }
    }
    if (moved) g.computeVertexNormals()
  }
  // Projection on the bank changes the normals on both sides of a
  // wrist. Keep its shared edge smooth after the last terrain sample.
  const skin = parts[0].attributes
  for (const g of parts.slice(1)) {
    const seam = g.userData.nativeHand?.seam
    if (!seam) continue
    const { normal, position } = g.attributes
    const v = new Vector3(),
      q = new Vector3()
    for (const [i, j] of seam.entries()) {
      position.copyAt(i, skin.position, j)
      v.fromBufferAttribute(normal, i).add(q.fromBufferAttribute(skin.normal, j)).normalize()
      v.toArray(normal.array, i * 3)
      v.toArray(skin.normal.array, j * 3)
    }
  }
}

// Lift the cloth on the side that falls over Adam's insteps. Both
// embroidered bands are sewn on the same surface as the hem.
export function drape(f, fold, s) {
  const ground = f.world.ground
  if (!ground) return fold
  const x0 = X(f.u),
    z0 = Z(f.v),
    level = base(f.u, f.v)
  function gather(p, w) {
    const amount = w * ease(-p[0], 0, 29)
    p[0] += 12.6 * amount
    p[2] -= 6.6 * amount * ease(p[2], -13, 13)
    return p
  }
  return (t, a) => {
    const p = fold(t, a)
    if (t < 0.75) return p
    const w = ease(t, 0.75, 1)
    gather(p, w)
    const [x, y, z] = gather(fold(1, a), 1)
    const bed = (terrainY(ground, x0 + x * s, z0 + z * s) - level) / s
    // The dark underside clears both feet. Above the toes the pale
    // front fold turns up, leaving the toes visible below the braid.
    const foot = Math.max(
      ease(-x, 3, 21) * (1 - ease(Math.abs(z - 4), 16, 25)),
      0.57 * ease(-x, -7, 2) * ease(z, 4, 14)
    )
    const lift = 1 + 1.2 * Math.sin(a * 3.5) ** 2
    const step = ease(x, 8, 18) * (1 - ease(Math.abs(z - 13), 5, 13))
    const pickup = ease(z, 4, 19) * (1 - ease(x, 1, 13))
    p[1] += (bed + lift + Math.max(16 * foot, 8.4 * step, 14.5 * pickup) - y) * w
    return p
  }
}
