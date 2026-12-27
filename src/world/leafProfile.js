import { fairShoulders } from './shoulders.js'
import { BufferGeometry, MathUtils, Matrix4, Vector3 } from 'three'
import { expression } from './acting.js'
import { resonator } from './chorus.js'
import { terrainY } from './grove.js'
import { base, height } from './map.js'
import { person } from './people.js'
import { blink, pivot, pulse } from './rig.js'

const period = 7.2
const vec = (p) => new Vector3(...p)
const up = vec([0, 1, 0])
const forward = vec([0, 0, 1])
const { smoothstep, lerp, euclideanModulo } = MathUtils

function frame(out, along, face) {
  const across = new Vector3().crossVectors(along, face).normalize()
  return out.makeBasis(across, along, new Vector3().crossVectors(across, along))
}

function limbMatrix(start, end, normal) {
  const along = end.clone().sub(start)
  const length = along.length()
  const inverse = frame(new Matrix4(), along.normalize(), normal).transpose()
  const offset = new Vector3()
  const scale = vec([1, 1, 1])
  return (out, from, to, facing) => {
    along.subVectors(to, from)
    scale.y = along.length() / length
    frame(out, along.normalize(), facing).scale(scale).multiply(inverse)
    out.setPosition(offset.copy(start).applyMatrix4(out).negate().add(from))
  }
}

function painterlySkin(o, body) {
  const g = o.geometry.clone()
  g.sitter = body
  const { position, joints, color } = g.attributes
  const { face, pelvis } = body
  const inverseFace = face.inverse
  const p = new Vector3()
  const cavity = new Map()
  for (let i = 0; i < position.count; i++) {
    const j = joints.getX(i)
    const k = joints.getY(i)
    p.fromBufferAttribute(position, i)
    const { x, y, z } = p
    const grain = 0.022 * Math.sin(116 * x + 91 * y + 37 * z) * Math.cos(89 * z - 61 * y)
    const wash = 0.023 * Math.sin(21 * y + 12 * x - 16 * z)
    if (j === face.slot && k === 2) {
      // Pale ridges run from the small part above the brow to the nape.
      color.setXYZ(i, color.getX(i) * 1.28, color.getY(i) * 1.14, color.getZ(i) * 0.91)
      p.applyMatrix4(inverseFace).divideScalar(face.h)
      const nape = smoothstep(-p.y, 0.28, 0.64)
      p.y += 0.34 * nape
      p.z += 0.055 * nape
      position.setXYZ(i, ...p.multiplyScalar(face.h).applyMatrix4(face.frame))
    } else if (j <= 3 || j >= 13) {
      const warm = smoothstep(y, pelvis + 0.13, pelvis + 0.48)
      color.setXYZ(
        i,
        color.getX(i) * (1.105 + wash + grain),
        color.getY(i) * (1.046 + 0.6 * wash + grain - 0.025 * warm),
        color.getZ(i) * (0.959 + 0.5 * wash + grain - 0.029 * warm)
      )
    }
    if (j === face.slot && k === face.slot + 7) {
      p.applyMatrix4(inverseFace).divideScalar(face.h)
      p.y += 0.037 * (1 - smoothstep(Math.abs(p.x), 0.11, 0.18))
      position.setXYZ(i, ...p.multiplyScalar(face.h).applyMatrix4(face.frame))
    }
    if (j !== face.slot || k !== face.slot) continue
    p.applyMatrix4(inverseFace).divideScalar(face.h)
    const cheek = smoothstep(p.z, 0.18, 0.59) * (1 - smoothstep(Math.abs(p.x), 0.26, 0.53))
    const jaw = smoothstep(-p.y, 0.51, 0.74) * cheek
    if (jaw > 0) joints.setXYZ(i, face.slot, face.slot + 8, Math.round(225 * jaw))
    if (p.z < 0.48) continue
    const ellipse = Math.hypot(p.x / 0.171, (p.y + 0.524 + 0.055 * p.x) / 0.105)
    const shade = 1 - smoothstep(ellipse, 0.62, 1.18)
    if (shade <= 0) continue
    const hollow = 1 - smoothstep(ellipse, 0.13, 1.04)
    p.z -= 0.112 * hollow
    position.setXYZ(i, ...p.multiplyScalar(face.h).applyMatrix4(face.frame))
    color.setXYZ(
      i,
      lerp(color.getX(i), 0.039, shade),
      lerp(color.getY(i), 0.008, shade),
      lerp(color.getZ(i), 0.006, shade)
    )
    cavity.set(i, shade)
  }
  if (cavity.size) {
    const surface = new BufferGeometry().setIndex(g.index).setAttribute('position', position)
    surface.computeVertexNormals()
    const n = g.attributes.normal
    const q = new Vector3()
    for (const [i, shade] of cavity) {
      q.fromBufferAttribute(surface.attributes.normal, i)
      n.setXYZ(i, ...p.fromBufferAttribute(n, i).lerp(q, shade).normalize())
    }
  }
  o.geometry = g
}

function speakingArm(b, { shoulder, elbow, wrist, knuckle, id, finger, d }) {
  const near = d < 0
  const root = vec(shoulder)
  if (!near) root.x += 0.028
  const joint = vec(near ? [-0.228, 1.113, 0.113] : [0.277, 1.132, -0.052])
  const end = vec(near ? [0.003, 1.216, 0.212] : [0.293, 0.866, -0.063])
  const bindWrist = vec(wrist)
  const bindForearm = bindWrist.clone().sub(vec(elbow)).normalize()
  const inward = vec([-d, 0, 0.18])
  inward
    .addScaledVector(bindForearm, -inward.dot(bindForearm))
    .normalize()
    .applyAxisAngle(bindForearm, -0.07 * d)
  const palm = vec(near ? [0.78, 0.617, 0.11] : [-0.026, -0.987, 0.15]).normalize()
  const contact = vec(near ? [0.11, 0.04, -1] : [-0.76, 0.06, 0.55])
  const hand = frame(new Matrix4(), palm, contact).multiply(
    frame(new Matrix4(), bindForearm, inward).transpose()
  )
  const axis = new Vector3().crossVectors(palm, contact).normalize()
  const upper = limbMatrix(root, vec(elbow), forward)
  const lower = limbMatrix(vec(elbow), bindWrist, forward)
  const front = vec(near ? [-0.1, -0.14, 1] : [0.14, 0.04, 1])
  const start = new Vector3()
  const elbowAt = new Vector3()
  const wristAt = new Vector3()
  const hinge = new Vector3()
  const offset = new Vector3()
  return (listen, call) => {
    start.copy(root).applyMatrix4(b[2])
    elbowAt.copy(joint)
    elbowAt.z += near ? 0.008 * listen + 0.009 * call : -0.008 * call
    wristAt.copy(end)
    wristAt.y += near ? 0.016 * listen - 0.013 * call : 0.008 * call
    wristAt.x += near ? 0.016 * call : 0
    upper(b[id], start, elbowAt, front)
    lower(b[id + 1], elbowAt, wristAt, front)
    hand.setPosition(0, 0, 0)
    hand.setPosition(offset.copy(bindWrist).applyMatrix4(hand).negate().add(wristAt))
    b[id + 2].copy(hand)
    hinge.fromArray(knuckle).applyMatrix4(hand)
    const curl = near ? 0.21 + 0.17 * listen - 0.11 * call : 0.33 + 0.05 * call
    b[finger].makeRotationAxis(axis, curl)
    b[finger].setPosition(offset.copy(hinge).applyMatrix4(b[finger]).negate().add(hinge)).multiply(hand)
  }
}

function plantFeet(w, o, body, b) {
  const ground = (p) => (w.ground ? terrainY(w.ground, p.x, p.z) : height(p.x, p.z))
  const toWorld = o.matrixWorld
  const worldUp = new Vector3().setFromMatrixColumn(toWorld.clone().invert(), 1)
  const { position, joints } = o.geometry.attributes
  const centre = vec([2.85, 0, -0.68]).applyMatrix4(o.matrix.clone().invert())
  const probe = new Vector3()
  return body.legs.map(({ hip, knee, ankle, thigh, d }) => {
    const start = vec(hip)
    const middle = vec(knee).lerp(vec([d * 0.108, 0.473, 0.061 - d * 0.061]), 0.77)
    const foot = new Matrix4().makeRotationY(0.135 * d)
    const end = vec([centre.x + d * 0.109, ankle[1], centre.z - 0.067 + d * 0.096])
    foot.setPosition(vec(ankle).applyMatrix4(foot).negate().add(end))
    let gap = Infinity
    for (let i = 0; i < position.count; i++) {
      if (joints.getX(i) !== thigh + 2 || joints.getY(i) !== thigh + 2) continue
      probe.fromBufferAttribute(position, i).applyMatrix4(foot).applyMatrix4(toWorld)
      gap = Math.min(gap, probe.y - ground(probe))
    }
    end.addScaledVector(worldUp, 0.0024 - gap)
    foot.setPosition(
      vec(ankle)
        .applyMatrix4(foot.setPosition(0, 0, 0))
        .negate()
        .add(end)
    )
    const upper = limbMatrix(start, vec(knee), forward)
    const lower = limbMatrix(vec(knee), vec(ankle), forward)
    const root = new Vector3()
    const joint = new Vector3()
    return (load) => {
      root.copy(start).applyMatrix4(b[1])
      joint.copy(middle)
      joint.z += 0.013 * load
      upper(b[thigh], root, joint, forward)
      lower(b[thigh + 1], joint, end, forward)
      b[thigh + 2].copy(foot)
    }
  })
}

export function leafProfile(w, parent) {
  const u = 1449
  const v = 751
  const o = person(w, u, v, 1, -0.35, 'stand', 5, base(u, v) + 1, 0, 0, false, true)
  if (w.poses.get('stand5m') === o) w.poses.set('stand5m', o.clone(false))
  const a = o.actor
  const { body, b } = a
  const { face, pelvis, hips } = body
  o.name = 'Светловолосый певец у закрытой книги'
  a.trackMount = true
  parent.add(o)
  parent.updateWorldMatrix(true, false)
  const floor = parent.localToWorld(vec([2.85, 0, -0.68]))
  floor.y = w.ground ? terrainY(w.ground, floor.x, floor.z) : height(floor.x, floor.z)
  parent.worldToLocal(floor)
  const neck = [face.origin[0], face.origin[1] - 0.085, face.origin[2] - 0.054]
  const headYaw = -1.29
  const paintedHead = new Matrix4()
  pivot(paintedHead, b[0], neck, 0.225, headYaw, -0.03)
  const anchor = vec(face.origin).applyMatrix4(paintedHead)
  const rise = (2.02 - floor.y) / anchor.y
  o.scale.set(1.08, rise, 1.03)
  const horizontalHead = anchor.multiply(o.scale).applyQuaternion(o.quaternion)
  o.position.set(2.83 - horizontalHead.x, floor.y, -0.59 - horizontalHead.z)
  o.updateWorldMatrix(false, false)

  const waist = [hips, pelvis + 0.082, 0]
  const lips = vec([0, -0.512 * face.h, 0.738 * face.h]).applyMatrix4(face.frame)
  const source = resonator(w, 'profileCry', o, lips.toArray())
  const arms = body.arms.map((arm) => speakingArm(b, arm))
  const feet = plantFeet(w, o, body, b)
  const jaw = new Matrix4()
  const mouth = new Matrix4()
  const frameAt = new Matrix4()
  const sourceAt = new Vector3()

  b[27].elements.splice(0, 8, 0.35, -0.22, -0.39, -0.21, -0.35, 0.35, -0.09, -0.37)
  b[27].elements[11] = -2
  b[30].elements.splice(0, 8, -0.19, -0.1, 0.16, 0.14, -0.16, 0.18, 0.1, -0.1)
  b[30].elements[9] = -0.37
  b[30].elements[12] = 0.2
  b[31].elements[13] = 0.17

  function pose(t) {
    const at = euclideanModulo(t, period)
    const hear = pulse(at, 2.58, 2.82, 3.04, 3.51)
    const inhale = pulse(at, 2.84, 3.2, 3.28, 3.44)
    const call = pulse(at, 3.25, 3.42, 3.68, 4.45)
    const recovery = pulse(at, 4.27, 4.7, 5.17, 5.91)
    const breath = 0.15 * Math.sin((2 * Math.PI * at) / period) + 0.63 * inhale - 0.3 * call
    const opening = 0.56 + 0.43 * call - 0.29 * inhale - 0.19 * recovery

    b[27].elements[10] = 0.22 + 0.42 * call
    b[31].elements[7] = breath
    pivot(b[1], b[0], waist, 0.009 * call, 0, -0.018 * hear, -0.011 * hear)
    pivot(b[2], b[1], waist, -0.027 * inhale + 0.014 * call, -0.046 * hear, 0.018 * call)
    pivot(
      b[3],
      b[2],
      neck,
      0.225 + 0.045 * hear - 0.027 * inhale,
      headYaw + 0.18 * hear - 0.034 * call,
      -0.03 + 0.028 * hear
    )
    expression(
      b,
      face,
      Math.max(blink(at, a.id) * smoothstep(at, 0, 0.3), 0.17 * hear),
      -0.13 - 0.29 * hear,
      -0.63,
      -0.46 + 0.29 * inhale,
      -0.42,
      opening,
      0.22 + 0.22 * call,
      0.21
    )

    // The painted cry has a lowered jaw and a dark, rounded aperture.
    // Keep the bared lip and the acoustic centre on the moving mandible.
    frameAt.multiplyMatrices(b[3], face.frame)
    jaw
      .makeRotationX(opening * 0.179)
      .setPosition(0, opening * -0.026 * face.h, opening * -0.017 * face.h)
    b[11].copy(jaw).premultiply(frameAt).multiply(face.inverse)
    const stretch = 2.65 + 4.2 * opening
    mouth
      .makeScale(1, stretch, 1)
      .setPosition(
        0,
        face.h * (-0.513 * (1 - stretch) - 0.054 * opening),
        face.h * (-0.022 + 0.012 * opening)
      )
    b[12].copy(mouth).premultiply(frameAt).multiply(face.inverse)
    for (const arm of arms) arm(hear, call)
    for (const foot of feet) foot(hear - call * 0.34)
    sourceAt.copy(lips).applyMatrix4(b[3])
    source.position.copy(lips).applyMatrix4(b[11]).lerp(sourceAt, 0.6)
  }

  a.update = (_, t) => pose(t)
  ;(w.afterHands ??= []).push(pose)
  pose(0)
  painterlySkin(o, body)
  fairShoulders(o, body, b)
  return o
}
