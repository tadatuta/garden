import { BufferGeometry, MathUtils, Matrix4, Vector3 } from 'three'
import { expression } from './acting.js'
import { resonator } from './chorus.js'
import { terrainY } from './grove.js'
import { base } from './map.js'
import { person } from './people.js'
import { blink, pivot, pulse } from './rig.js'

const point = (p) => new Vector3(...p)
const front = new Vector3(0, 0, 1)
const up = new Vector3(0, 1, 0)
const breathPeriod = 9.6
const breathAt = 6.9

function frame(out, axis, normal) {
  const across = new Vector3().crossVectors(axis, normal).normalize()
  return out.makeBasis(across, axis, new Vector3().crossVectors(across, axis))
}

function segment(from, to, normal) {
  const axis = to.clone().sub(from)
  const length = axis.length()
  const inverse = frame(new Matrix4(), axis.normalize(), normal).transpose()
  const next = new Vector3()
  const offset = new Vector3()
  const stretch = new Vector3(1, 1, 1)
  return (out, start, end, bendNormal) => {
    next.subVectors(end, start)
    stretch.y = next.length() / length
    frame(out, next.normalize(), bendNormal).scale(stretch).multiply(inverse)
    out.setPosition(offset.copy(from).applyMatrix4(out).negate().add(start))
  }
}

// Fair the deltoids and nape in the resting, loaded pose. The clavicle
// stays with the chest while the rim of each socket follows its humerus.
function fitSockets(o, body, bones) {
  const g = o.geometry.clone()
  g.sitter = body
  const { position, normal, joints } = g.attributes
  const posed = position.clone()
  const source = position.clone()
  const points = new Map()
  const shoulders = body.arms.map(({ id, shoulder, elbow }) => ({
    id,
    centre: point(shoulder),
    axis: point(elbow).sub(point(shoulder)).normalize(),
  }))
  const p = new Vector3()
  const delta = new Vector3()
  const matrix = new Matrix4()
  const smooth = MathUtils.smoothstep
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(source, i)
    const lo = Math.min(joints.getX(i), joints.getY(i))
    const hi = Math.max(joints.getX(i), joints.getY(i))
    const h = p.y - body.pelvis
    const trunk = joints.getX(i) <= 2 && hi <= 3
    let influence = 0
    if (trunk && h > 0.52) {
      const collar = 1 - smooth(Math.abs(p.x), 0.054, 0.135)
      joints.setXYZ(i, 2, 3, 255 * collar * smooth(h, 0.545, 0.675))
      influence = 0.74 * collar * smooth(h, 0.524, 0.58)
    }
    for (const { id, centre, axis } of shoulders) {
      if (!trunk && lo !== id && hi !== id) continue
      delta.copy(p).sub(centre)
      const distance = delta.length()
      if (distance > 0.163) continue
      if (hi === id && lo <= 2) {
        const mix = joints.getZ(i) / 255
        const existing = joints.getY(i) === id ? mix : 1 - mix
        const along = delta.dot(axis)
        const pull = smooth(along, -0.045, 0.076) * smooth(Math.abs(p.x), 0.083, 0.159)
        joints.setXYZ(i, 2, id, 255 * MathUtils.lerp(existing, pull, 0.61))
      }
      influence = Math.max(influence, 1 - smooth(distance, 0.073, 0.163))
    }
    const a = bones[joints.getX(i)]
    const b = bones[joints.getY(i)]
    const mix = joints.getZ(i) / 255
    for (let k = 0; k < 16; k++) matrix.elements[k] = MathUtils.lerp(a.elements[k], b.elements[k], mix)
    posed.setXYZ(i, ...p.applyMatrix4(matrix))
    if (influence > 0)
      points.set(i, {
        influence,
        neighbours: new Set(),
        inverse: matrix.clone().invert(),
        average: new Vector3(),
      })
  }
  const triangles = g.index.array
  for (let i = 0; i < triangles.length; i += 3) {
    for (let corner = 0; corner < 3; corner++) {
      const patch = points.get(triangles[i + corner])
      patch?.neighbours.add(triangles[i + ((corner + 1) % 3)]).add(triangles[i + ((corner + 2) % 3)])
    }
  }
  for (const step of [0.66, -0.29, 0.65, -0.27, 0.56, -0.22, 0.48]) {
    for (const [i, { influence, neighbours, average }] of points) {
      average.fromBufferAttribute(posed, i)
      if (!neighbours.size) continue
      delta.set(0, 0, 0)
      for (const j of neighbours) delta.add(p.fromBufferAttribute(posed, j))
      average.lerp(delta.divideScalar(neighbours.size), influence * step)
    }
    for (const [i, { average }] of points) posed.setXYZ(i, ...average)
  }
  const surface = new BufferGeometry().setIndex(g.index).setAttribute('position', posed)
  surface.computeVertexNormals()
  for (const [i, { influence, inverse }] of points) {
    position.setXYZ(i, ...p.fromBufferAttribute(posed, i).applyMatrix4(inverse))
    delta.fromBufferAttribute(surface.attributes.normal, i).transformDirection(inverse)
    normal.setXYZ(
      i,
      ...p
        .fromBufferAttribute(normal, i)
        .lerp(delta, smooth(influence, 0, 0.52))
        .normalize()
    )
  }
  o.geometry = g
}

export function reedArms(w, parent) {
  const u = 1590
  const v = 682
  const size = 2.24
  const o = person(w, u, v, size, -0.045, 'reach', 5, base(u, v) + 3, 0.4, 0.19, false, true)
  const actor = o.actor
  const { b, body, id } = actor
  const { hips, pelvis, face } = body
  const chest = [hips - 0.024, pelvis + 0.355, 0.035]
  parent.add(o)
  o.name = 'Грешник в синих когтях у шалмея'
  actor.trackMount = true
  o.scale.set(2.04, size, 1.99)
  o.position.set(-0.74, 3.8, -0.92).sub(point(chest).multiply(o.scale).applyQuaternion(o.quaternion))
  o.updateMatrix()
  parent.updateWorldMatrix(true, false)
  const inverse = o.matrix.clone().invert()
  const parentInverse = parent.matrixWorld.clone().invert()
  const worldMatrix = new Matrix4().multiplyMatrices(parent.matrixWorld, o.matrix)
  const worldUpLocal = new Vector3().setFromMatrixColumn(worldMatrix.clone().invert(), 1)
  const local = (p) => point(p).applyMatrix4(inverse)
  const direction = (p) => point(p).transformDirection(inverse)
  const worldSole = (x, z) => {
    const p = parent.localToWorld(new Vector3(x, 0, z))
    if (w.ground) p.y = terrainY(w.ground, p.x, p.z)
    return p.applyMatrix4(parentInverse).y
  }
  const lips = point([0, -0.51 * face.h, 0.71 * face.h]).applyMatrix4(face.frame)
  const source = resonator(w, 'armsBreath', o, lips.toArray())
  const neck = [face.origin[0], pelvis + 0.596, face.origin[2] - 0.076]

  const arms = body.arms.map(({ shoulder, elbow, wrist, knuckle, id, finger, d }) => {
    const raised = d > 0
    const start = point(shoulder)
    const joint = local(raised ? [-0.025, 4.96, -0.99] : [-1.702, 3.36, -0.824])
    const restWrist = local(raised ? [0.15, 5.754, -0.72] : [-1.8, 2.529, -0.87])
    const upper = segment(start, point(elbow), front)
    const lower = segment(point(elbow), point(wrist), front)
    const restAxis = point(wrist).sub(point(elbow)).normalize()
    const palmNormal = new Vector3(-d, 0, 0.18)
    palmNormal
      .addScaledVector(restAxis, -palmNormal.dot(restAxis))
      .normalize()
      .applyAxisAngle(restAxis, 0.56 * d)
    const fingers = direction(raised ? [0.31, 0.93, 0.23] : [-0.31, -0.93, 0.15])
    const palm = direction(raised ? [0.12, -0.23, 1] : [0.42, -0.09, 0.9])
    const upperNormal = direction(raised ? [0.18, 0.11, 1] : [0.05, 0, 1])
    const lowerNormal = direction(raised ? [0.21, -0.18, 1] : [0.22, -0.04, 1])
    const hand = frame(new Matrix4(), fingers, palm).multiply(
      frame(new Matrix4(), restAxis, palmNormal).transpose()
    )
    const hinge = new Vector3().crossVectors(fingers, palm).normalize()
    const root = new Vector3()
    const end = new Vector3()
    const bend = new Vector3()
    const offset = new Vector3()
    const wristPoint = point(wrist)
    const knucklePoint = point(knuckle)
    return (effort, tremor) => {
      root.copy(start).applyMatrix4(b[2])
      end.copy(restWrist)
      end.y += 0.008 * effort + 0.002 * tremor
      end.z += 0.005 * tremor
      upper(b[id], root, joint, upperNormal)
      lower(b[id + 1], joint, end, lowerNormal)
      hand.setPosition(0, 0, 0)
      hand.setPosition(offset.copy(wristPoint).applyMatrix4(hand).negate().add(end))
      b[id + 2].copy(hand)
      bend.copy(knucklePoint).applyMatrix4(hand)
      b[finger].makeRotationAxis(hinge, (raised ? 0.045 : 0.16) + 0.15 * effort + 0.023 * tremor)
      b[finger].setPosition(offset.copy(bend).applyMatrix4(b[finger]).negate().add(bend)).multiply(hand)
    }
  })

  const legs = body.legs.map(({ thigh, hip, knee, ankle, d }) => {
    const x = d < 0 ? -0.87 : -0.37
    const z = d < 0 ? -2.41 : -2.22
    const sole = worldSole(x, z)
    const root = point(hip)
    const joint = local(d < 0 ? [-0.85, 1.47 + sole * 0.45, -2.1] : [-0.26, 1.51 + sole * 0.45, -2.23])
    const end = local([x, sole + 0.156, z])
    const upper = segment(root, point(knee), front)
    const lower = segment(point(knee), point(ankle), front)
    const toe = direction(d < 0 ? [-0.28, 0, 1] : [0.19, 0, 1])
    const foot = frame(new Matrix4(), toe, direction([0, 1, 0])).multiply(
      frame(new Matrix4(), front, up).transpose()
    )
    const upperNormal = direction([0.07 * d, 0.04, 1])
    const lowerNormal = direction([0.12 * d, 0.08, 1])
    const offset = point(ankle).applyMatrix4(foot).negate().add(end)
    foot.setPosition(offset)
    if (w.ground) {
      const { position, joints } = o.geometry.attributes
      const probe = new Vector3()
      let gap = Infinity
      for (let i = 0; i < position.count; i++) {
        if (joints.getX(i) !== thigh + 2 || joints.getY(i) !== thigh + 2) continue
        probe.fromBufferAttribute(position, i).applyMatrix4(foot).applyMatrix4(worldMatrix)
        gap = Math.min(gap, probe.y - terrainY(w.ground, probe.x, probe.z))
      }
      const lift = 0.003 - gap
      foot.setPosition(offset.addScaledVector(worldUpLocal, lift))
      end.addScaledVector(worldUpLocal, lift)
    }
    const upperPose = new Matrix4()
    const lowerPose = new Matrix4()
    upper(upperPose, root, joint, upperNormal)
    lower(lowerPose, joint, end, lowerNormal)
    return () => {
      b[thigh].copy(upperPose)
      b[thigh + 1].copy(lowerPose)
      b[thigh + 2].copy(foot)
    }
  })

  b[27].elements.splice(0, 4, 0.72, -0.16, -0.42, -0.13)
  b[27].elements[11] = -2
  b[27].elements[12] = 0.63
  b[27].elements[13] = 0.35
  b[27].elements[14] = 0.24
  b[27].elements[15] = 4.18
  b[30].elements.splice(0, 8, -0.16, -0.33, -0.26, 0.19, 0.4, 0.21, -0.31, -0.38)
  b[30].elements[9] = -0.61

  function pose(t) {
    const at = MathUtils.euclideanModulo(t, breathPeriod)
    const inhale = pulse(at, 5.07, 6.51, 6.79, 7.14)
    const exhale = pulse(at, 6.76, 7.02, 7.31, 8.15)
    const tremor = 0.44 * Math.sin(12.2 * t) + 0.36 * exhale * Math.sin(18.8 * t)
    const effort = 0.72 * inhale + 0.35 * exhale
    const air = 0.12 * Math.sin(1.15 * t) + 0.37 * inhale - 0.22 * exhale
    b[31].elements[7] = air
    b[27].elements[10] = effort
    pivot(b[2], b[0], chest, 0.008 * air, 0, -0.006 * air)
    pivot(b[3], b[2], neck, 0.39 + 0.026 * exhale, -0.1 + 0.021 * inhale, 0.42 + 0.017 * exhale, -0.026)
    expression(
      b,
      face,
      Math.max(blink(t, id), 0.22 * exhale),
      -0.22 + 0.18 * inhale,
      -0.53,
      -0.43 - 0.34 * effort,
      -0.55,
      0.13 + 0.17 * inhale + 0.43 * exhale,
      0.32 + 0.27 * effort,
      0.23
    )
    for (const arm of arms) arm(effort, tremor)
    for (const plant of legs) plant()
    source.position.copy(lips).applyMatrix4(b[11])
  }
  actor.update = (_, t) => pose(t)
  w.afterHands ??= []
  w.afterHands.push(pose)
  pose(0)
  const cacheKey = 'reach5m'
  if (w.poses.get(cacheKey) === o) w.poses.set(cacheKey, o.clone(false))
  fitSockets(o, body, b)
  return o
}
