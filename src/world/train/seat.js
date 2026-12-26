import { BufferAttribute, BufferGeometry, Quaternion, Vector3 } from 'three'
import { surfaceSampler } from '../sculpt.js'

// The riders are bareback. Measure the animal under both thighs and
// the pelvis, which occupy very different heights at the withers and rump.
// Rotate a copy of the points, not the rendered skinned mesh.
export function fitRiders(mount, people, contact) {
  const g = mount.geometry
  const rotated = new BufferGeometry()
    .setAttribute('position', g.attributes.position.clone())
    .setIndex(g.index)
  // A projected antler may cross a thigh in plan view. Only the back
  // beneath the rider can give support, never branches overhead.
  const cap = mount.actor.beast.h + 0.68
  const idx = g.index.array,
    height = g.attributes.position
  const support = new idx.constructor(idx.length)
  let n = 0
  for (let i = 0; i < idx.length; i += 3) {
    if (height.getY(idx[i]) > cap || height.getY(idx[i + 1]) > cap || height.getY(idx[i + 2]) > cap)
      continue
    if (
      height.getY(idx[i]) < cap - 0.68 &&
      height.getY(idx[i + 1]) < cap - 0.68 &&
      height.getY(idx[i + 2]) < cap - 0.68
    )
      continue
    if (height.getX(idx[i]) > 0.38 && height.getX(idx[i + 1]) > 0.38 && height.getX(idx[i + 2]) > 0.38)
      continue
    support[n++] = idx[i]
    support[n++] = idx[i + 1]
    support[n++] = idx[i + 2]
  }
  rotated.setIndex(new BufferAttribute(support.subarray(0, n), 1)).rotateX(Math.PI / 2)
  const coat = surfaceSampler(rotated, -0.535, 0.535)
  const point = new Vector3()
  for (const o of people) {
    const { position: p, joints: j } = o.geometry.attributes
    o.position.y = 0
    o.updateMatrix()
    let rest = -Infinity
    for (let k = 0; k < p.count; k++) {
      if (p.getY(k) > 0.16 || p.getY(k) < -0.31) continue
      const joint = j.getX(k)
      if (joint !== 1 && joint !== 19 && joint !== 22) continue
      point.fromBufferAttribute(p, k).applyMatrix4(o.matrix)
      if (Math.abs(point.z) > 0.48 || point.x > 0.38) continue
      const y = coat(point.x, -point.z, -Infinity)
      rest = Math.max(rest, y - point.y)
    }
    o.position.y = rest + 0.004
    if (contact) {
      o.updateMatrix()
      contact(o, mount, coat)
    }
    if (o === people[0] && !o.actor.carry) brace(o.actor)
    o.actor.seat = o.position.clone()
    // Let the neck compensate for a forward riding posture, especially
    // when the rider balances a live bird on a reed mat.
    o.actor.seatPitch = o.rotation.x
    o.actor.lean = o.quaternion.clone()
    o.updateMatrix()
  }
  rotated.dispose()
  const roll = new Quaternion()
  const move = () => {
    // Bone 1 carries the barrel, including its vertical spring. The
    // front and back riders inherit it together even when the gait stops.
    roll.setFromRotationMatrix(mount.actor.b[1])
    for (const o of people) {
      o.quaternion.copy(roll).multiply(o.actor.lean)
      o.position.copy(o.actor.seat).applyMatrix4(mount.actor.b[1])
      o.updateWorldMatrix(false, false)
    }
  }
  return move
}

// Keep the hands either side of the moving neck. Elbows absorb the
// stride. A two-handed offering can replace this grip after fitting.
function brace(a) {
  const offset = new Vector3(),
    aim = new Vector3(),
    turn = new Quaternion()
  const hands = a.body.arms.map(({ wrist, elbow }) =>
    new Vector3().fromArray(wrist).sub(new Vector3().fromArray(elbow)).normalize()
  )
  // Deeply inclined riders pass further down the neck. Let the
  // two hands separate as the shoulders move forward.
  const width = 0.242 + 0.119 * Math.max(0, a.o.rotation.x)
  a.carry = (d, wrist, target) => {
    const gait = a.mount.phase + (a.mount.rideTime ?? 0) * a.mount.pace
    const spring = Math.sin(gait + 0.73 * d)
    const weight = a.character?.braced ?? 0
    aim.set(0.019 * d, -0.263 + 0.1 * spring, 1).normalize()
    turn.setFromUnitVectors(hands[d < 0 ? 0 : 1], aim)
    offset.fromArray(wrist).applyQuaternion(turn)
    aim.set(
      d * (width + 0.009 * spring),
      0.345 + 0.023 * spring + 0.039 * weight,
      0.373 + 0.013 * d - 0.026 * weight
    )
    target.makeRotationFromQuaternion(turn).setPosition(aim.sub(offset))
  }
}
