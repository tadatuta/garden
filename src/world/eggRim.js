import * as T from 'three'
import { armRoll, fairShoulders } from './fairShoulders.js'
import { sitterPigment } from './people.js'
import { expression } from './acting.js'
import { supportedPose } from './supportedPose.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { pivot, pulse } from './rig.js'

const point = (p) => new T.Vector3(...p)
const up = new T.Vector3(0, 1, 0)
const identity = new T.Matrix4()

// Tiles 167–168. Short chestnut waves above the pale triangular forehead.
// Let the cool half-tone on the lit shoulder run down to the near knee.
function rimPortrait(w, o, face) {
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const p = new T.Vector3()
  const smooth = T.MathUtils.smoothstep
  const bell = (x) => Math.exp(-x * x)
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    const hair = bone === 3 && joints.getY(i) === 2
    p.fromBufferAttribute(position, i)
    const light = smooth(p.z, -0.12, 0.13) * smooth(p.y, 0.03, 0.32)
    let tone = 0.84 + 0.15 * light
    if (bone >= 3 && bone <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      const front = smooth(z, 0.18, 0.57)
      if (hair) {
        const fringe = front * smooth(y, 0.06, 0.29) * (1 - smooth(y, 0.46, 0.89))
        const wave = Math.sin(16 * x + 1.59 * Math.sin(10 * y + 4 * z))
        const ridge = smooth(y, -0.07, 0.65) * (0.051 + 0.048 * wave)
        const hook = bell((x + 0.19) / 0.107)
        p.y += fringe * (0.193 - 0.137 * hook) + ridge * y
        p.z += ridge * z - fringe * (0.118 - 0.084 * hook)
        p.x += ridge * x + 0.029 * fringe * wave
        tone = 0.58 + 0.39 * smooth(y, 0.03, 1) + 0.16 * wave
      } else {
        const jaw = smooth(-y, 0.21, 0.81)
        p.x *= 1 - 0.115 * jaw
        p.z += 0.034 * front * bell(x / 0.16) * bell((y + 0.15) / 0.25)
        tone += 0.044 * front - 0.064 * jaw
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
    }
    tint.setXYZ(
      i,
      tint.getX(i) * tone,
      tint.getY(i) * tone * (hair ? 1.09 : 1.041),
      tint.getZ(i) * tone * (hair ? 0.99 : 1.09)
    )
  }
}

// The arm turns almost a right angle away from the ribs. A normal
// evaluated on the unbent seam would leave a dark cut under the clavicle.
// Recover the lighting of the fitted surface in the two-bone skin.
function shoulderNormals({ geometry, actor: { b, body } }) {
  const { position, normal, joints } = geometry.attributes
  const posed = position.clone()
  const at = new T.Vector3()
  const centres = body.arms.map(({ shoulder }) => point(shoulder))
  const matrix = new T.Matrix4()
  const patch = new Map()
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    if (bone > 2 && (bone < 13 || bone > 18)) continue
    at.fromBufferAttribute(position, i)
    const a = b[bone].elements
    const c = b[joints.getY(i)].elements
    const weight = joints.getZ(i) / 255
    for (let j = 0; j < 16; j++) matrix.elements[j] = T.MathUtils.lerp(a[j], c[j], weight)
    if (centres.some((p) => at.distanceToSquared(p) < 0.27 ** 2)) patch.set(i, matrix.clone().invert())
    at.applyMatrix4(matrix)
    posed.setXYZ(i, at.x, at.y, at.z)
  }
  const surface = new T.BufferGeometry().setIndex(geometry.index).setAttribute('position', posed)
  surface.computeVertexNormals()
  for (const [i, inverse] of patch) {
    at.fromBufferAttribute(surface.attributes.normal, i).transformDirection(inverse)
    normal.setXYZ(i, at.x, at.y, at.z)
  }
}

function landJoint(out, origin, length) {
  const rise = T.MathUtils.clamp(out.y - origin.y, -length + 0.001, length - 0.001)
  const run = Math.sqrt(length ** 2 - rise ** 2)
  const x = out.x - origin.x
  const z = out.z - origin.z
  const ratio = run / Math.hypot(x, z)
  return out.set(origin.x + x * ratio, origin.y + rise, origin.z + z * ratio)
}

// Transport the limb's flexion plane with the bones. This keeps the
// kneecap and the elbow crease on their respective sides of the hinge.
function basis(axis, normal) {
  return new T.Matrix4().makeBasis(axis, new T.Vector3().crossVectors(normal, axis), normal)
}
function segment(matrix, from, to, direction, normal, bind) {
  matrix.copy(basis(direction, normal)).multiply(bind)
  matrix.setPosition(to.clone().sub(from.clone().applyMatrix4(matrix)))
}
function chain(landmarks) {
  const [start, joint, end] = landmarks.map(point)
  const upper = joint.clone().sub(start)
  const lower = end.clone().sub(joint)
  const length = upper.length()
  const reach = lower.length()
  upper.normalize()
  lower.normalize()
  const plane = new T.Vector3().crossVectors(upper, lower).normalize()
  const upperLine = upper.clone()
  const lowerLine = lower.clone()
  const swing = new T.Quaternion()
  const rotation = new T.Quaternion()
  const line = new T.Vector3()
  const hinge = new T.Quaternion()
  const frame = new T.Matrix4()
  const upperBind = basis(upper, plane).invert()
  const lowerBind = basis(lower, plane).invert()
  return {
    length,
    reach,
    place(first, second, a, b, c, parent) {
      upper.subVectors(b, a).normalize()
      lower.subVectors(c, b).normalize()
      plane.crossVectors(upper, lower).normalize()
      if (parent) {
        rotation.setFromRotationMatrix(parent)
        swing.setFromUnitVectors(line.copy(upperLine).applyQuaternion(rotation), upper)
        rotation.premultiply(swing)
        hinge.setFromRotationMatrix(frame.copy(basis(upper, plane)).multiply(upperBind))
        rotation.slerp(hinge, 0.27)
        first.makeRotationFromQuaternion(rotation)
        first.setPosition(a.clone().sub(start.clone().applyMatrix4(first)))
        swing.setFromUnitVectors(line.copy(lowerLine).applyQuaternion(rotation), lower)
        rotation.premultiply(swing)
        hinge.setFromRotationMatrix(frame.copy(basis(lower, plane)).multiply(lowerBind))
        second.makeRotationFromQuaternion(rotation.slerp(hinge, 0.54))
        second.setPosition(b.clone().sub(joint.clone().applyMatrix4(second)))
        return
      }
      segment(first, start, a, upper, plane, upperBind)
      segment(second, joint, b, lower, plane, lowerBind)
    },
    elbow(a, c, pole) {
      const axis = c.clone().sub(a)
      const distance = axis.length()
      axis.divideScalar(distance)
      const along = (length ** 2 - reach ** 2 + distance ** 2) / (2 * distance)
      const side = Math.sqrt(Math.max(0, length ** 2 - along ** 2))
      return a
        .clone()
        .addScaledVector(axis, along)
        .addScaledVector(pole.clone().addScaledVector(axis, -pole.dot(axis)).normalize(), side)
    },
  }
}

function palm(arm) {
  const wrist = point(arm.wrist)
  const line = wrist.clone().sub(point(arm.elbow)).normalize()
  const inside = new T.Vector3(-arm.d, 0, 0.18)
  inside
    .addScaledVector(line, -inside.dot(line))
    .normalize()
    .applyAxisAngle(line, 0.23 * arm.d)
  const back = new T.Vector3().crossVectors(line, inside)
  const bind = basis(line, back).invert()
  return (out, at, fingers, toward) => {
    const side = new T.Vector3().crossVectors(fingers, toward).normalize()
    segment(out, wrist, at, fingers, side, bind)
  }
}

// Interpolate before merging the lining with the two rolled rims.
// The number of vertices in the tubes depends on the detail setting.
function upperLip(lining) {
  const stride = lining.parameters.widthSegments + 1
  const p = lining.attributes.position
  const edge = new T.Vector3().fromBufferAttribute(p, 68)
  const next = new T.Vector3().fromBufferAttribute(p, 69)
  const under = new T.Vector3().fromBufferAttribute(p, 68 + stride)
  const point = edge.clone().lerp(next, 0.27).lerp(under, 0.05)
  const normal = next.sub(edge).cross(under.sub(edge)).normalize()
  if (normal.y > 0) normal.negate()
  return { point, normal }
}

export function fitEggRim(w, o, shell, lining) {
  const a = o.actor
  const { b, body } = a
  const { face, arms, legs, pelvis } = body
  const [raised, hidden] = arms
  rimPortrait(w, o, face)
  const root = new T.Vector3(1.51, 0, 3.93)
  const terrain = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  shell.updateWorldMatrix(true, false)
  o.position.copy(shell.localToWorld(root))
  o.position.y = terrain(o.position.x, o.position.z + 0.39) - 0.101
  o.updateWorldMatrix(true, false)
  w.block(o.position.x, o.position.z, 0.133 * o.scale.y)

  const shellToBody = o.matrixWorld.clone().invert().multiply(shell.matrixWorld)
  const bodyToWorld = o.matrixWorld
  const worldToBody = bodyToWorld.clone().invert()
  const ground = (x, z) => {
    const world = new T.Vector3(x, 0, z).applyMatrix4(bodyToWorld)
    world.y = terrain(world.x, world.z)
    return world.applyMatrix4(worldToBody).y
  }
  const brace = upperLip(lining)
  const atLip = brace.point.applyMatrix4(shellToBody)
  const lipInside = brace.normal.applyMatrix3(new T.Matrix3().getNormalMatrix(shellToBody)).normalize()
  const grip = up.clone().addScaledVector(lipInside, -up.dot(lipInside)).normalize()
  const wristAtLip = atLip.clone().addScaledVector(grip, -0.073).addScaledVector(lipInside, 0.045)
  const palmToward = lipInside.clone().negate()
  const elbowPole = new T.Vector3(-0.72, -1, -1).transformDirection(shellToBody)

  const raisedArm = chain([raised.shoulder, raised.elbow, raised.wrist])
  const roll = armRoll(raised, 0.39)
  const palmAtLip = palm(raised)
  const feet = legs.map(({ hip, knee, ankle, thigh, d }) => {
    const limb = chain([hip, knee, ankle])
    const h = point(hip)
    h.x += d * 0.022
    const k = point(knee)
    const ankleTip = point(ankle)
    const angle = d < 0 ? 0.23 : 0.12
    const forward = new T.Vector3(Math.sin(angle), 0, Math.cos(angle))
    const kneeX = d < 0 ? -0.005 : 0.232
    const kneeZ = d < 0 ? 0.158 : 0.118
    const planted = [new T.Matrix4(), new T.Matrix4(), new T.Matrix4()]
    const { position, joints } = o.geometry.attributes
    const kneecap = []
    const instep = []
    const sample = new T.Vector3()
    const other = new T.Vector3()
    for (let i = 0; i < position.count; i++) {
      const j = joints.getX(i) - thigh
      if (j < 0 || j > 2) continue
      sample.fromBufferAttribute(position, i)
      if (j === 2) instep.push(i)
      else if (sample.y < knee[1] + 0.09) kneecap.push(i)
    }
    const gap = (vertices) => {
      let low = Infinity
      for (const i of vertices) {
        sample.fromBufferAttribute(position, i)
        other.copy(sample).applyMatrix4(planted[joints.getY(i) - thigh])
        sample
          .applyMatrix4(planted[joints.getX(i) - thigh])
          .lerp(other, joints.getZ(i) / 255)
          .applyMatrix4(bodyToWorld)
        low = Math.min(low, sample.y - terrain(sample.x, sample.z))
      }
      return low / o.scale.y
    }
    // Set the kneecap and the instep on the real terrain, allowing for
    // the uneven bank and the different setbacks of the two ankles.
    let kneeY = ground(kneeX, kneeZ) + 0.059
    let footLift = 0.086
    for (let i = 0; i < 4; i++) {
      landJoint(k.set(kneeX, kneeY, kneeZ), h, limb.length)
      ankleTip.copy(k).addScaledVector(forward, -limb.reach)
      ankleTip.y = ground(ankleTip.x, ankleTip.z) + footLift
      landJoint(ankleTip, k, limb.reach)
      limb.place(planted[0], planted[1], h, k, ankleTip)
      pivot(
        planted[2],
        identity,
        ankle,
        0,
        angle,
        0,
        ankleTip.x - ankle[0],
        ankleTip.y - ankle[1],
        ankleTip.z - ankle[2]
      )
      kneeY += 0.002 - gap(kneecap)
      footLift += 0.003 - gap(instep)
    }
    return { thigh, planted }
  })

  const neck = [face.origin[0], face.origin[1] - 0.108, face.origin[2] - 0.018]
  const pelvisPivot = [body.hips, pelvis, 0]

  const viewer = new T.Vector3()
  function pose(_, t, eye) {
    const { breathPeriod = Infinity, breathAt = Infinity } = face
    const phase = t % breathPeriod
    const cue = a.study?.(t)
    const watch = cue?.fix ?? 0
    const follow = a.study?.(t - 0.23)?.fix ?? 0
    const sigh = pulse(phase - breathAt, -0.24, 0.06, 0.35, 1.1)
    const breath =
      0.72 * Math.sin((10 * Math.PI * phase) / breathPeriod) + (cue?.breath ?? 0) - 0.39 * sigh
    b[31].elements[7] = breath
    const notice = pulse(t - (a.noticedAt ?? -10), 0.08, 0.39, 1.14, 2.03)
    let glance = 0
    if (notice) {
      viewer.copy(eye).applyMatrix4(worldToBody).sub(point(face.origin))
      glance = (notice * viewer.x) / Math.max(0.01, Math.hypot(viewer.x, viewer.z))
    }
    const inward = 0.33 + 0.021 * breath
    b[1].identity()
    pivot(b[2], b[1], pelvisPivot, 0.045 + 0.011 * breath, -0.28, inward)
    pivot(
      b[3],
      b[2],
      neck,
      0.395 - face.angles[0] + 0.16 * follow + 0.038 * sigh - 0.09 * notice,
      0.22 - face.angles[1] - 0.17 * follow + 0.15 * glance,
      0.273 + 0.054 * follow - 0.035 * notice
    )
    const blink = (at) => pulse(phase, at, at + 0.069, at + 0.105, at + 0.244)
    expression(
      b,
      face,
      Math.max(blink(breathAt + 0.29), blink(8.32), blink(12.04), blink(15.27), blink(20.41)),
      -0.16 - 0.46 * watch + 0.54 * glance,
      -0.35 - 0.34 * watch + 0.27 * notice,
      cue?.brow ?? 0,
      0.084 + (cue?.smile ?? 0),
      0.028 + 0.012 * breath + 0.29 * sigh,
      cue?.squint ?? 0
    )

    const shoulder = point(raised.shoulder).applyMatrix4(b[2])
    const elbow = raisedArm.elbow(shoulder, wristAtLip, elbowPole)
    raisedArm.place(b[raised.id], b[raised.id + 1], shoulder, elbow, wristAtLip, b[2])
    b[raised.id].multiply(roll)
    palmAtLip(b[raised.id + 2], wristAtLip, grip, palmToward)
    b[raised.finger].copy(b[raised.id + 2])

    // The opposite hand is hidden behind the right edge in the painting.
    // Its lightly bent elbow stays behind the near shoulder.
    pivot(b[hidden.id], b[2], hidden.shoulder, 0.89, 0.02, 0.6)
    pivot(b[hidden.id + 1], b[hidden.id], hidden.elbow, 1.13, -0.16, -0.08)
    pivot(b[hidden.id + 2], b[hidden.id + 1], hidden.wrist, -0.15, 0.09 * breath, 0.21)
    b[hidden.finger].copy(b[hidden.id + 2])

    for (const { thigh, planted } of feet)
      for (let j = 0; j < planted.length; j++) b[thigh + j].copy(planted[j])
  }
  pose(a, 0)
  fairShoulders(o, w.cpu ? 24 : 32)
  shoulderNormals(o)
  supportedPose(w, a, pose)
}
