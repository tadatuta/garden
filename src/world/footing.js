import * as T from 'three'
import { terrainY } from './grove.js'
import { pivot } from './rig.js'

const point = new T.Vector3()
const transform = new T.Matrix4()

// Non-walking limbs can conform vertex by vertex. Taper the displacement
// through the leg and leave the rest of the sculpture in its bind pose.
export function fitPads(ground, mesh, pad, knee, floor, limit = Infinity) {
  mesh.updateWorldMatrix(true, false)
  const matrix = mesh.matrixWorld,
    scale = matrix.elements[5]
  const p = mesh.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    if (y >= knee || Math.abs(p.getX(i)) > limit) continue
    point.fromBufferAttribute(p, i).applyMatrix4(matrix)
    const dy = (terrainY(ground, point.x, point.z) - matrix.elements[13]) / scale
    p.setY(i, y + (dy - floor) * (1 - T.MathUtils.smoothstep(y, pad, knee)))
  }
  mesh.geometry.computeVertexNormals()
}

// Extremal points of a rigid part give a compact set of contact probes
// for all head angles. The muzzle, jaw and tail turn independently.
function support(g, bone) {
  const { position: p, joints: j } = g.attributes
  const indices = []
  for (let i = 0; i < p.count; i++)
    if ((j.getZ(i) > 127 ? j.getY(i) : j.getX(i)) === bone) indices.push(i)
  const points = new Set()
  for (const x of [-1, 0, 1])
    for (const y of [-1, 0, 1])
      for (const z of [-1, 0, 1]) {
        if (!x && !y && !z) continue
        let best = -Infinity,
          index
        for (const i of indices) {
          const dot = x * p.getX(i) + y * p.getY(i) + z * p.getZ(i)
          if (dot > best) {
            best = dot
            index = i
          }
        }
        if (index !== undefined) points.add(index)
      }
  return Array.from(points, (i) => new T.Vector3().fromBufferAttribute(p, i))
}

function soles(g, beast) {
  const { position: p, joints: j } = g.attributes
  for (const foot of beast.feet) {
    foot.sole = []
    const bounds = new T.Box3()
    let edge = -Infinity
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > 0.15 || (j.getZ(i) > 127 ? j.getY(i) : j.getX(i)) !== foot.i + 2) continue
      edge = Math.max(edge, foot.hind ? p.getX(i) : -p.getX(i))
      if (p.getY(i) > 0.035) continue
      const v = new T.Vector3().fromBufferAttribute(p, i)
      bounds.expandByPoint(v)
      foot.sole.push(v)
    }
    foot.centre = bounds.getCenter(new T.Vector3())
    foot.edge = edge
  }
  // Painted feet are staggered in the rest pose. Measure the usable
  // space from the rear toes to the front heel on each side separately.
  for (const foot of beast.feet) {
    const other = beast.feet.find((f) => f.d === foot.d && f.hind !== foot.hind)
    // The crouching cat and dog articulate their forelegs separately.
    if (other) foot.room = -foot.edge - other.edge
  }
  beast.muzzle = support(g, 4)
  beast.jaw = support(g, 5)
  beast.tail = support(g, 11)
}

export function groundAnimals(w) {
  if (!w.ground) return
  const eye = new T.Vector3(0, 100, 0)
  const bills = new Map()
  for (const a of w.cast) {
    if (!a.beast || a.ground) continue
    const { o, beast } = a
    if (!a.pace) {
      if (o.parent !== w.scene) continue
      const { x, y, z } = o.position
      const floor = terrainY(w.ground, x, z)
      // Keep perched creatures and birds afloat in deep water.
      if (Math.abs(y - floor) > 0.17) continue
      if (beast.kind === 'bird') {
        if (beast.eye < 0) continue
        fitPads(w.ground, o, 0.078, 0.34, 0.012)
        // Hand-modelled mandibles can share a pivot with the flock but
        // differ in length and curvature. Never reuse another bird's tip.
        const beak = beast.portrait ?? beast.eye + '/' + beast.reach
        if (!bills.has(beak)) bills.set(beak, support(o.geometry, 3))
        beast.bill = bills.get(beak)
      } else if (beast.kind === 'rabbit' || beast.kind === 'porcupine') {
        // These pads already follow the local slope. Remove the extra
        // depth of their rounded toes without applying the slope twice.
        o.updateWorldMatrix(true, false)
        const p = o.geometry.attributes.position
        let lift = 0
        for (let i = 0; i < p.count; i++) {
          if (p.getY(i) > 0.22) continue
          point.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
          lift = Math.max(lift, terrainY(w.ground, point.x, point.z) - point.y)
        }
        o.position.y += lift
      } else if (beast.feet) o.position.y = floor
      else continue
    }
    a.ground = w.ground
    if (beast.feet && !beast.muzzle) soles(o.geometry, beast)
    o.updateWorldMatrix(true, false)
    a.update(a, 0, eye)
  }
}
function gap(a, bone, probes) {
  transform.multiplyMatrices(a.o.matrixWorld, a.b[bone])
  let distance = Infinity
  for (const v of probes) {
    point.copy(v).applyMatrix4(transform)
    distance = Math.min(distance, point.y - terrainY(a.ground, point.x, point.z))
  }
  return distance
}

// Convert a vertical correction in world metres to a translation in
// skeletal space. The carousel's parent has both a pitch and a scale.
function rise(a, bone, metres) {
  const e = a.o.matrixWorld.elements,
    b = a.b[bone].elements
  const t = metres / (e[1] ** 2 + e[5] ** 2 + e[9] ** 2)
  b[12] += t * e[1]
  b[13] += t * e[5]
  b[14] += t * e[9]
}
export function clearHead(a, snout) {
  if (!a.ground) return
  const { muzzle, jaw, bill, tail } = a.beast
  if (bill) {
    const lift = 0.006 - gap(a, 3, bill)
    if (lift > 0) {
      rise(a, 2, lift * 0.41)
      rise(a, 3, lift)
      rise(a, 6, lift)
    }
    return
  }
  // A rooting boar can touch the slope with its independently flared
  // snout even when both the skull and the lower jaw clear the soil.
  const nose = snout == null ? Infinity : gap(a, snout, (a.beast.snout ??= support(a.o.geometry, snout)))
  const lift = 0.016 - Math.min(gap(a, 4, muzzle), gap(a, 5, jaw), nose)
  if (lift > 0) {
    rise(a, 2, 0.38 * lift)
    rise(a, 3, 0.83 * lift)
    for (let i = 4; i <= 9; i++) rise(a, i, lift)
    if (snout != null) rise(a, snout, lift)
  }
  const swish = 0.049 - gap(a, 11, tail)
  if (swish > 0) rise(a, 11, swish)
}
function slope(g, x, z, u, v) {
  return terrainY(g, x + u, z + v) - terrainY(g, x - u, z - v)
}
export function clearForefoot(a, { i, sole }) {
  if (!a.ground) return
  const lift = -gap(a, i + 2, sole)
  if (lift > 0) raiseLeg(a, i, lift)
}
function raiseLeg(a, i, lift) {
  rise(a, i + 2, lift)
  rise(a, i + 1, lift * 0.61)
  rise(a, i, lift * 0.19)
}
export function plantHoof(a, foot, dx, up) {
  const { i, x, z, centre } = foot
  const { b, ground: g } = a
  let pitch = 0,
    roll = 0
  if (g) {
    const e = a.o.matrixWorld.elements
    point.set(centre.x + dx, 0, centre.z).applyMatrix4(a.o.matrixWorld)
    const span = 0.09
    const fore = slope(g, point.x, point.z, e[0] * span, e[2] * span)
    const side = slope(g, point.x, point.z, e[8] * span, e[10] * span)
    pitch = Math.atan2(fore - 2 * span * e[1], 2 * span * e[5])
    roll = -Math.atan2(side - 2 * span * e[9], 2 * span * e[5])
  }
  pivot(b[i + 2], b[0], [x, 0.119, z], roll, 0, pitch - 0.7 * up, dx, up)
  if (!g) return
  // Correct the lowest point of the actual tilted rim, including across
  // triangle boundaries. Keep the swing height above that same surface.
  const lift = up * a.o.matrixWorld.getMaxScaleOnAxis() - gap(a, i + 2, foot.sole)
  raiseLeg(a, i, lift)
}
