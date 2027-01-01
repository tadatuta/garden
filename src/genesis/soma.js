import { Bone, Matrix4, Quaternion, Skeleton, Vector3 } from 'three'

export function unpack(buffer) {
  const size = new DataView(buffer).getUint32(0, true)
  const data = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size)))
  let offset = size + 4
  function read(Type, count) {
    const values = new Type(buffer, offset, count)
    offset += values.byteLength
    return values
  }
  const { count, slots } = data
  data.points = read(Float32Array, count * 3)
  data.weights = read(Float32Array, count * slots)
  data.joints = read(Uint8Array, count * slots)
  data.index = read(Uint16Array)
  return data
}

// Bind A-pose is in world space. Do not confuse USD restTransforms (T-pose)
// with the transforms used when attaching the surface to this skeleton.
export function rig(data) {
  const { names, parents, bind, procedure } = data
  const table = {}
  const bones = names.map((name, i) => {
    const matrix = new Matrix4().fromArray(bind, 16 * i)
    const bone = new Bone()
    bone.name = name
    const rest = new Vector3().setFromMatrixPosition(matrix)
    const frame = new Quaternion().setFromRotationMatrix(matrix).normalize()
    table[name] = {
      bone,
      rest,
      frame,
      delta: new Quaternion(),
      point: rest.clone(),
      parent: table[names[parents[i]]],
      axis: new Vector3(1, 0, 0).applyQuaternion(frame),
    }
    return bone
  })
  const joints = Object.values(table)
  for (const j of joints) {
    if (j.parent) j.parent.bone.add(j.bone)
  }
  const skeleton = new Skeleton(
    bones,
    names.map((_, i) => new Matrix4().fromArray(bind, i * 16).invert())
  )
  const main = procedure.public_rig_derivation.main_joint_names.map((n) => table[n])
  const twists = procedure.segments.flatMap((segment) =>
    segment.twist_joints.map((n) => {
      const terms = (kind) =>
        procedure.parameter_matrices[kind].entries
          .filter((v) => v.row === n)
          .map((v) => [table[v.column], v.value])
      return {
        j: table[n],
        rotation: terms('rotation'),
        translation: terms('translation'),
        sign: segment.source_sign,
      }
    })
  )
  const tmp = new Quaternion()
  const pos = new Vector3()
  const dual = new Float64Array(8 * bones.length)

  // Pose controls specify the desired change of a bind frame, in model space.
  // Solve native local rotations in hierarchy order. Positions follow FK.
  function pose(rotations) {
    for (const j of main) {
      const p = j.parent
      j.delta.copy(rotations[j.bone.name] ?? p?.delta ?? identity)
      j.point.copy(j.rest)
      if (p) j.point.sub(p.rest).applyQuaternion(p.delta).add(p.point)
      if (!p) continue
      // aligned_x_swing_twist: parent-relative rotation in the child's bind frame
      tmp.copy(p.delta).invert().multiply(j.delta)
      const x = tmp.x * j.axis.x + tmp.y * j.axis.y + tmp.z * j.axis.z
      j.angle = 2 * Math.atan2(tmp.w < 0 ? -x : x, Math.abs(tmp.w))
    }
    for (const { j, rotation, translation, sign } of twists) {
      let angle = 0
      for (const [source, factor] of rotation) angle += source.angle * factor
      j.delta.setFromAxisAngle(j.axis, angle * sign).premultiply(j.parent.delta)
      j.point.set(0, 0, 0)
      for (const [source, factor] of translation) j.point.addScaledVector(source.point, factor)
    }
    for (const j of joints) {
      const p = j.parent,
        b = j.bone
      b.quaternion.copy(j.delta).multiply(j.frame)
      b.position.copy(j.point)
      if (p) {
        tmp.copy(p.delta).multiply(p.frame).invert()
        b.position.sub(p.point).applyQuaternion(tmp)
        b.quaternion.premultiply(tmp)
      }
    }
    bones[0].updateMatrixWorld(true)
    skeleton.update()
    for (let i = 0; i < bones.length; i++) {
      const m = bones[i].matrixWorld
      const q = tmp.setFromRotationMatrix(m).multiply(inv.copy(joints[i].frame).invert()).normalize()
      pos.copy(joints[i].rest).applyQuaternion(q).negate().add(translation.setFromMatrixPosition(m))
      q.toArray(dual, 8 * i)
      inv
        .set(pos.x * 0.5, pos.y * 0.5, pos.z * 0.5, 0)
        .multiply(q)
        .toArray(dual, 8 * i + 4)
    }
  }
  const identity = new Quaternion(),
    inv = new Quaternion(),
    translation = new Vector3()
  pose({})
  return { table, skeleton, pose, deform: (source, target) => skin(data, dual, source, target) }
}

// Signed dual-quaternion blend. Preserve all USD influences, including those
// below the usual four-slot GPU cutoff. Dual projection cancels in translation.
function skin({ weights, joints, slots }, d, source, target) {
  for (let i = 0, k = 0; i < source.length; i += 3, k += slots) {
    let x = 0,
      y = 0,
      z = 0,
      w = 0,
      a = 0,
      b = 0,
      c = 0,
      h = 0
    const first = joints[k] * 8
    for (let j = k; j < k + slots; j++) {
      let s = weights[j]
      if (!s) continue
      const o = joints[j] * 8
      if (
        d[first] * d[o] + d[first + 1] * d[o + 1] + d[first + 2] * d[o + 2] + d[first + 3] * d[o + 3] <
        0
      )
        s = -s
      x += s * d[o]
      y += s * d[o + 1]
      z += s * d[o + 2]
      w += s * d[o + 3]
      a += s * d[o + 4]
      b += s * d[o + 5]
      c += s * d[o + 6]
      h += s * d[o + 7]
    }
    const scale = 2 / (x * x + y * y + z * z + w * w)
    const u = source[i],
      v = source[i + 1],
      r = source[i + 2]
    const l = y * r - z * v + a,
      m = z * u - x * r + b,
      n = x * v - y * u + c
    target[i] = u + scale * (w * l + y * n - z * m - h * x)
    target[i + 1] = v + scale * (w * m + z * l - x * n - h * y)
    target[i + 2] = r + scale * (w * n + x * m - y * l - h * z)
  }
}
