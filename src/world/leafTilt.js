import { fairShoulders } from './shoulders.js'
import { MathUtils, Matrix4, Object3D, Vector3 } from 'three'
import { expression } from './acting.js'
import { resonator } from './chorus.js'
import { terrainY } from './grove.js'
import { base, height } from './map.js'
import { person } from './people.js'
import { blink, pivot, pulse } from './rig.js'

const { euclideanModulo, lerp, smoothstep } = MathUtils
const period = 7.2
const point = (p) => new Vector3(...p)
const front = new Vector3(0, 0, 1)
const crownSeat = new Vector3(1.56, 2.31, -1.096)

function basis(out, along, facing) {
  const across = new Vector3().crossVectors(along, facing).normalize()
  return out.makeBasis(across, along, new Vector3().crossVectors(across, along))
}

function segment(from, to, facing) {
  const direction = to.clone().sub(from)
  const length = direction.length()
  const inverse = basis(new Matrix4(), direction.normalize(), front).transpose()
  const scale = new Vector3(1, 1, 1)
  const offset = new Vector3()
  return (out, start, end) => {
    direction.subVectors(end, start)
    scale.y = direction.length() / length
    basis(out, direction.normalize(), facing).scale(scale).multiply(inverse)
    out.setPosition(offset.copy(from).applyMatrix4(out).negate().add(start))
  }
}

function tintedSkin(o, body) {
  const g = o.geometry.clone()
  g.sitter = body
  const { position, color, joints } = g.attributes
  const { face } = body
  const p = new Vector3()
  const bell = (x) => Math.exp(-x * x)
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    const j = joints.getX(i)
    const k = joints.getY(i)
    const hair = j === face.slot && k === 2
    const facial = j >= face.slot && j <= face.slot + 9
    const brush = 0.022 * Math.sin(p.y * 73 + p.x * 43 + p.z * 52) * Math.sin(p.z * 107 - p.x * 33)
    const umber = 0.024 * Math.cos(13 * p.x - 17 * p.y + 23 * p.z)
    let red = 1.031 + brush + umber
    let green = 0.992 + brush + umber
    let blue = 0.942 + brush + 0.59 * umber
    if (facial) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      const mask = smoothstep(z, 0.18, 0.61)
      if (hair) {
        const streak = 0.052 * Math.sin(35 * x + 9 * z + 2.15 * Math.sin(4.3 * y))
        const light = smoothstep(y, -0.41, 0.99)
        const warm = bell((x + 0.27 + 0.19 * y) / 0.34) * smoothstep(z, -0.5, 0.36)
        red = 0.88 + 0.22 * light + 0.1 * warm + streak
        green = 0.86 + 0.23 * light + 0.095 * warm + streak
        blue = 0.76 + 0.2 * light + 0.06 * warm + streak
      } else if (j === face.slot && k === face.slot) {
        // Asymmetrical ochre across one cheek and umber under the eye sockets.
        const lit = mask * bell((x - 0.27) / 0.28) * bell((y + 0.03) / 0.62)
        const socket = mask * bell((Math.abs(x) - 0.256) / 0.165) * bell((y - 0.046) / 0.145)
        const jaw = bell((Math.abs(x) - 0.45) / 0.12) * bell((y + 0.54) / 0.19)
        const nose = mask * bell(x / 0.075) * bell((y + 0.074) / 0.17)
        red += 0.11 * lit - 0.09 * socket - 0.095 * jaw + 0.039 * nose
        green += 0.081 * lit - 0.115 * socket - 0.11 * jaw + 0.043 * nose
        blue += 0.043 * lit - 0.15 * socket - 0.13 * jaw + 0.022 * nose
        const opening = Math.hypot((x - 0.013) / 0.157, (y + 0.507 + 0.115 * x) / 0.078)
        if (z > 0.5 && opening < 1.12) {
          const cavity = 1 - smoothstep(opening, 0.39, 1.12)
          p.z -= 0.086 * cavity
          red = lerp(red, 0.14, cavity)
          green = lerp(green, 0.09, cavity)
          blue = lerp(blue, 0.1, cavity)
        }
        const mandible = (1 - smoothstep(Math.abs(x), 0.26, 0.57)) * smoothstep(-y, 0.48, 0.79)
        if (mandible > 0) joints.setXYZ(i, face.slot, face.slot + 8, Math.round(210 * mandible))
      }
      p.x *= 1.096
      p.y *= 0.95
      position.setXYZ(i, ...p.multiplyScalar(face.h).applyMatrix4(face.frame))
    }
    color.setXYZ(i, color.getX(i) * red, color.getY(i) * green, color.getZ(i) * blue)
  }
  o.geometry = g
}

function rigArm(b, { shoulder, elbow, wrist, id, finger, knuckle, d }) {
  const left = d < 0
  const root = point(shoulder)
  if (!left) root.x += 0.046
  const mid = point(left ? [-0.234, 1.106, 0.104] : [0.302, 1.134, -0.025])
  const end = point(left ? [-0.153, 0.869, 0.183] : [0.284, 0.849, -0.048])
  const facing = point(left ? [-0.13, 0.04, 0.98] : [0.08, 0.03, 1])
  const bindWrist = point(wrist)
  const upper = segment(root, point(elbow), facing)
  const lower = segment(point(elbow), bindWrist, facing)
  const oldHand = basis(new Matrix4(), bindWrist.clone().sub(point(elbow)).normalize(), front).transpose()
  const palm = new Matrix4()
  const handFacing = point(left ? [0.45, 0.08, 0.9] : [-0.31, 0.01, 0.95])
  const start = new Vector3()
  const joint = new Vector3()
  const tip = new Vector3()
  const axis = new Vector3()
  const along = new Vector3()
  const offset = new Vector3()
  const hinge = new Vector3()
  return (inhale, release) => {
    start.copy(root).applyMatrix4(b[2])
    joint.copy(mid)
    joint.y += 0.009 * inhale
    joint.z += left ? 0.008 * inhale : -0.006 * release
    tip.copy(end)
    tip.y += 0.013 * inhale - 0.011 * release
    tip.z += 0.006 * inhale
    upper(b[id], start, joint)
    lower(b[id + 1], joint, tip)
    along.subVectors(tip, joint).normalize()
    basis(palm, along, handFacing).multiply(oldHand)
    palm.setPosition(offset.copy(bindWrist).applyMatrix4(palm).negate().add(tip))
    b[id + 2].copy(palm)
    axis.crossVectors(along, handFacing).normalize()
    hinge.fromArray(knuckle).applyMatrix4(palm)
    b[finger].makeRotationAxis(axis, d * (0.22 + 0.07 * release))
    b[finger].setPosition(offset.copy(hinge).applyMatrix4(b[finger]).negate().add(hinge)).multiply(palm)
  }
}

function plantFeet(o, body, b, floorAt) {
  const { position, joints } = o.geometry.attributes
  const probe = new Vector3()
  const worldUp = new Vector3().setFromMatrixColumn(o.matrixWorld.clone().invert(), 1)
  return body.legs.map(({ hip, knee, ankle, thigh, d }) => {
    const mid = point([d * 0.091, knee[1], 0.025 + 0.023 * d])
    const sole = new Matrix4().makeRotationY(0.11 * d)
    const bindAnkle = point(ankle)
    const end = point([d * 0.099, ankle[1], -0.051 + 0.043 * d])
    const translation = bindAnkle.clone().applyMatrix4(sole).negate()
    sole.setPosition(probe.copy(translation).add(end))
    let gap = Infinity
    for (let i = 0; i < position.count; i++) {
      if (joints.getX(i) !== thigh + 2 || joints.getY(i) !== thigh + 2) continue
      probe.fromBufferAttribute(position, i).applyMatrix4(sole).applyMatrix4(o.matrixWorld)
      gap = Math.min(gap, probe.y - floorAt(probe))
    }
    end.addScaledVector(worldUp, 0.002 - gap)
    sole.setPosition(probe.copy(translation).add(end))
    const root = new Vector3()
    const joint = new Vector3()
    const upper = segment(point(hip), point(knee), front)
    const lower = segment(point(knee), bindAnkle, front)
    return (breath) => {
      root.fromArray(hip).applyMatrix4(b[1])
      joint.copy(mid)
      joint.z += 0.008 * breath
      upper(b[thigh], root, joint)
      lower(b[thigh + 1], joint, end)
      b[thigh + 2].copy(sole)
    }
  })
}

export function leafTilt(w, parent) {
  const u = 1432
  const v = 748
  const key = 'stand4m'
  const o = person(w, u, v, 1, 0, 'stand', 4, base(u, v) + 1, 0, 0, false, true)
  if (w.poses.get(key) === o) w.poses.set(key, o.clone(false))
  const a = o.actor
  const { b, body } = a
  const { face, hips, pelvis } = body
  o.name = 'Певец с наклонённой головой под книгой'
  a.trackMount = true
  parent.add(o)
  const floorAt = ({ x, z }) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const floor = parent.localToWorld(new Vector3(1.45, 0, -1.17))
  floor.y = floorAt(floor)
  o.position.copy(parent.worldToLocal(floor))
  o.scale.set(0.96, 1, 1.01)
  tintedSkin(o, body)

  // Match the cover to the highest painted lock after the neck has turned.
  // The pigment and skull relief are baked into this figure's own geometry.
  b[31].elements[15] = 1
  const waist = [hips, pelvis + 0.084, 0]
  const neck = [face.origin[0], face.origin[1] - 0.087, face.origin[2] - 0.046]
  const torsoShift = new Vector3(0.052, 0, 0.032)
  const chestLean = -0.116
  pivot(b[2], b[0], waist, -0.046, 0.014, chestLean, ...torsoShift)
  pivot(b[3], b[2], neck, 0.215, 0.16, 0.47)
  const { position, joints } = o.geometry.attributes
  const crown = new Vector3()
  const probe = new Vector3()
  const top = new Vector3(0, -Infinity, 0)
  for (let i = 0; i < position.count; i++) {
    if (joints.getX(i) !== face.slot || joints.getY(i) !== 2 || joints.getZ(i) !== 0) continue
    probe.fromBufferAttribute(position, i).applyMatrix4(b[3])
    if (probe.y <= top.y) continue
    top.copy(probe)
    crown.fromBufferAttribute(position, i)
  }
  o.scale.y = (crownSeat.y - o.position.y) / top.y
  torsoShift.x += (crownSeat.x - o.position.x) / o.scale.x - top.x
  torsoShift.z += (crownSeat.z - o.position.z) / o.scale.z - top.z
  o.updateWorldMatrix(false, false)

  const anchor = new Object3D()
  anchor.name = 'Макушка под книгой'
  o.add(anchor)
  const lips = new Vector3(0.014, -0.477, 0.719).multiplyScalar(face.h).applyMatrix4(face.frame)
  const source = resonator(w, 'tiltBreath', o, lips.toArray())
  const arms = body.arms.map((arm) => rigArm(b, arm))
  const feet = plantFeet(o, body, b, floorAt)
  const frame = new Matrix4()
  const jaw = new Matrix4()
  const mouth = new Matrix4()
  const lowerLip = new Vector3()

  function pose(t) {
    const at = euclideanModulo(t, period)
    const listen = pulse(at, 3.08, 3.47, 3.73, 4.21)
    const inhale = pulse(at, 3.68, 4.02, 4.13, 4.35)
    const release = pulse(at, 4.03, 4.21, 4.53, 5.19)
    const drift = Math.sin((2 * Math.PI * at) / period)
    pivot(b[1], b[0], waist, 0, 0, -0.008 * inhale)
    pivot(
      b[2],
      b[1],
      waist,
      -0.046 - 0.013 * inhale + 0.01 * release,
      0.014 - 0.011 * listen,
      chestLean + 0.012 * release,
      torsoShift.x,
      0.003 * inhale,
      torsoShift.z
    )
    pivot(
      b[3],
      b[2],
      neck,
      0.215 + 0.028 * listen - 0.036 * inhale,
      0.16 - 0.041 * listen - 0.024 * release,
      0.47 + 0.023 * listen - 0.019 * release,
      0.002 * drift
    )
    const opening = 0.38 + 0.43 * release - 0.09 * inhale
    const blinkAmount = Math.max(0.07 * listen, blink(at, a.id) * pulse(at, 0.09, 0.28, 6.94, period))
    expression(
      b,
      face,
      blinkAmount,
      -0.52 - 0.14 * listen,
      -0.19,
      -0.17 + 0.34 * inhale,
      -0.32,
      opening,
      0.14,
      -0.21
    )
    frame.multiplyMatrices(b[3], face.frame)
    jaw.makeRotationX(0.13 * opening).setPosition(0, -0.027 * opening * face.h, -0.014 * opening * face.h)
    b[11].copy(jaw).premultiply(frame).multiply(face.inverse)
    const aperture = 1.53 + 2.6 * opening
    mouth.makeScale(1, aperture, 1).setPosition(0, -0.477 * (1 - aperture) * face.h, -0.017 * face.h)
    b[12].copy(mouth).premultiply(frame).multiply(face.inverse)
    for (const arm of arms) arm(inhale, release)
    for (const foot of feet) foot(inhale - 0.48 * release)
    anchor.position.copy(crown).applyMatrix4(b[3])
    lowerLip.copy(lips).applyMatrix4(b[11])
    source.position.copy(lips).applyMatrix4(b[3]).lerp(lowerLip, 0.44)
  }
  a.update = (_, t) => pose(t)
  ;(w.afterHands ??= []).push(pose)
  pose(0)
  fairShoulders(o, body, b)
  return o
}
