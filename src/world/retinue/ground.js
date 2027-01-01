import { MathUtils, BufferGeometry, Vector3, Matrix4, Quaternion } from 'three'
import { terrainY } from '../grove.js'

// A seated figure has four different supports. Fit the slope before
// moving the hand and heels independently. Work after the rows have
// been spaced, but before choosing LODs, while all contact pads exist.
export function seatOnBank(a, ground, settle = false) {
  const { o } = a
  const { x, z } = o.position
  const up = new Vector3(0, 1, 0)
  const level = (x, z) => terrainY(ground, x, z)
  const r = 0.41
  const normal = new Vector3(
    level(x - r, z) - level(x + r, z),
    2 * r,
    level(x, z - r) - level(x, z + r)
  ).normalize()
  o.quaternion.premultiply(new Quaternion().setFromUnitVectors(up, normal))
  o.updateMatrix()
  const { position, joints } = o.geometry.attributes
  const pad = new Vector3()
  // Leave room beside the compressed thigh as the spinner and widow
  // turn towards the pit, so their outer palms stay on the bank.
  const palm = new Vector3(a.choir ? 0.091 : settle ? 0.066 : 0.042, 0, 0.023)
  const gaps = new Map()
  let pelvis = Infinity
  for (let i = 0; i < position.count; i++) {
    const j = joints.getX(i)
    if (position.getY(i) > 0.192 || ![1, 2, 18, 19, 21, 22, 24].includes(j)) continue
    pad.fromBufferAttribute(position, i)
    if (j === 18) pad.add(palm)
    pad.applyMatrix4(o.matrix)
    const id = j === 18 || j === 21 || j === 24 ? j : 1
    const gap = pad.y - level(pad.x, pad.z)
    if (j <= 2) pelvis = Math.min(pelvis, gap)
    gaps.set(id, Math.min(gaps.get(id) ?? Infinity, gap))
  }
  // In the bent female pose the lower thigh projects below the
  // ischium. Distribute the load over a flat patch under both, easing
  // into the original curve above the crease. Keep the soles free.
  if (settle && gaps.get(1) < pelvis) {
    const moved = []
    const rise = up.clone().applyQuaternion(o.quaternion.clone().invert()).divide(o.scale)
    for (let i = 0; i < position.count; i++) {
      const j = joints.getX(i)
      if (![1, 2, 19, 20, 22, 23].includes(j) || position.getY(i) > 0.22) continue
      pad.fromBufferAttribute(position, i).applyMatrix4(o.matrix)
      const delta = pelvis - pad.y + level(pad.x, pad.z)
      if (delta <= -0.008) continue
      const lift = MathUtils.clamp(delta + 0.008, 0, 0.016)
      pad
        .fromBufferAttribute(position, i)
        .addScaledVector(rise, Math.max(0, delta - 0.008) + (lift * lift) / 0.032)
      position.setXYZ(i, pad.x, pad.y, pad.z)
      moved.push(i)
    }
    const surface = new BufferGeometry().setIndex(o.geometry.index).setAttribute('position', position)
    surface.computeVertexNormals()
    for (const i of moved) o.geometry.attributes.normal.copyAt(i, surface.attributes.normal, i)
    gaps.set(1, pelvis + 0.003)
  }
  const seat = gaps.get(1)
  o.position.y += 0.003 - seat
  const axis = up.applyQuaternion(o.quaternion.clone().invert()).divide(o.scale)
  const support = (j) => {
    pad.copy(axis).multiplyScalar(seat - gaps.get(j) - 0.002)
    if (j === 18) pad.add(palm)
    return new Matrix4().setPosition(pad)
  }
  a.support = { 18: support(18), 21: support(21), 24: support(24) }
}

// The centre of a bent knee is above its contact patch. Sample the
// actual blended patella and shin on each side of the ridge. Retain
// only the lower cage, once per sitter, even when LODs change.
export function kneePads(a, ground) {
  const { position, joints } = a.o.geometry.attributes
  const samples = { 19: [], 22: [] }
  for (let i = 0; i < position.count; i++) {
    const j = joints.getX(i)
    if (position.getY(i) > 0.084 || j < 19 || j > 23 || j === 21) continue
    const p = new Vector3().fromBufferAttribute(position, i)
    samples[j < 21 ? 19 : 22].push([p, a.b[j], a.b[joints.getY(i)], joints.getZ(i) / 255])
  }
  const q = new Vector3(),
    r = new Vector3()
  a.kneeGap = (thigh) => {
    let gap = Infinity
    for (const [p, left, right, w] of samples[thigh]) {
      q.copy(p).applyMatrix4(left).lerp(r.copy(p).applyMatrix4(right), w).applyMatrix4(a.o.matrixWorld)
      gap = Math.min(gap, q.y - terrainY(ground, q.x, q.z))
    }
    return (gap - 0.002) / a.o.scale.y
  }
}
