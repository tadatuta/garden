import { BufferAttribute, BufferGeometry, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { surfaceSampler } from '../sculpt.js'
import { pivot } from '../rig.js'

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
    if (!o.actor.carry) {
      if (o === people[0]) brace(o.actor)
      else flank(o.actor)
    }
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

// The passenger's lower hand would otherwise point straight into the
// leader's back. Open the forearm at the elbow so the fingers stay on
// the same side as the two torsos counter-rotate during a stride.
function flank(a) {
  const act = a.update
  const { id, elbow, finger } = a.body.arms.find(({ d }) => d < 0)
  const turn = new Matrix4()
  const joint = new Vector3()
  const centre = []
  a.update = (actor, t, eye, distance) => {
    act(actor, t, eye, distance)
    const { b } = actor
    joint
      .fromArray(elbow)
      .applyMatrix4(b[id + 1])
      .toArray(centre)
    pivot(turn, b[0], centre, -0.15, -0.78)
    b[id + 1].premultiply(turn)
    b[id + 2].premultiply(turn)
    b[finger].premultiply(turn)
  }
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
  // The individual seated portraits have already been fitted to
  // their mounts. Give the remaining riders room for the animal's
  // moving shoulder, turning thigh, shin and foot around one hip.
  if (!a.character) {
    const spread = a.body.legs.map(({ hip, d }) => pivot(new Matrix4(), a.b[0], hip, 0, d * 0.046))
    const act = a.update
    a.update = (actor, t, eye, distance) => {
      act(actor, t, eye, distance)
      for (const [i, { thigh }] of actor.body.legs.entries())
        for (let j = thigh; j < thigh + 3; j++) actor.b[j].premultiply(spread[i])
    }
  }
  // Deeply inclined riders pass further down the neck. Let the
  // two hands separate as the shoulders move forward.
  const width = 0.266 + 0.119 * Math.max(0, a.o.rotation.x)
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

// Bareback contact is distributed between both sit bones and the inside
// of each thigh. At the original seat height the two knees could touch
// the barrel while the pelvis still hovered above it.
export function bareback(rider, mount, coat, depth = 0.055) {
  const { smoothstep } = MathUtils
  const v = new Vector3()
  const { geometry: g } = rider
  const { position: p, joints: j, color, normal } = g.attributes
  const inverse = rider.matrix.clone().invert()
  const saved = normal.array.slice()
  for (let i = 0; i < p.count; i++) {
    const id = j.getX(i)
    if (id !== 1 && id !== 19 && id !== 22) continue
    v.fromBufferAttribute(p, i).applyMatrix4(rider.matrix)
    const { x, y, z } = v
    const load =
      (1 - smoothstep(Math.abs(z), 0.156, 0.275)) *
      smoothstep(x, -0.402, -0.248) *
      (1 - smoothstep(x, -0.055, 0.16))
    if (!load) continue
    const gap = y - coat(x, -z, -Infinity)
    if (gap > 0.23) continue
    // Drop the underside in a soft arc. Keep the back above the
    // iliac crest untouched, and a sliver of air between the meshes.
    const press = load * (1 - smoothstep(gap, depth - 0.003, 0.219))
    const drop = press * MathUtils.clamp(gap - 0.004, 0, depth)
    v.y -= drop
    v.applyMatrix4(inverse)
    p.setXYZ(i, v.x, v.y, v.z)
    const occlusion = press * (1 - smoothstep(gap - drop, 0.012, 0.116))
    color.setXYZ(
      i,
      color.getX(i) * (1 - 0.18 * occlusion),
      color.getY(i) * (1 - 0.27 * occlusion),
      color.getZ(i) * (1 - 0.32 * occlusion)
    )
  }
  g.computeVertexNormals()
  for (let i = 0; i < p.count; i++) {
    const id = j.getX(i)
    if (id !== 1 && id !== 19 && id !== 22)
      normal.setXYZ(i, saved[i * 3], saved[i * 3 + 1], saved[i * 3 + 2])
  }
  const fur = mount.geometry.attributes
  for (let i = 0; i < fur.position.count; i++) {
    if (fur.joints.getX(i) !== 1) continue
    const { x, y, z } = v.fromBufferAttribute(fur.position, i)
    const shade =
      0.24 *
      smoothstep(y, 1.3, 1.58) *
      Math.exp(-(((x + 0.073 - 0.43 * Math.abs(z)) / 0.253) ** 2 + (z / 0.403) ** 4))
    const c = fur.color
    c.setXYZ(i, c.getX(i) * (1 - shade), c.getY(i) * (1 - shade * 1.12), c.getZ(i) * (1 - shade * 1.18))
  }
}
