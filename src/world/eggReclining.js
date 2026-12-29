import { MathUtils, Matrix4, Sphere, Vector3 } from 'three'
import { terrainY } from './grove.js'
import { sitterPigment } from './people.js'
import { supportedPose } from './supportedPose.js'
import { height } from './map.js'
import { pivot } from './rig.js'

const vector = (xyz) => new Vector3(...xyz)
const vertical = new Vector3(0, 1, 0)
const supported = [1, 2, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26]

function frame(origin, along, side) {
  const y = along.clone().normalize()
  const z = new Vector3().crossVectors(side, y).normalize()
  const x = new Vector3().crossVectors(y, z)
  return new Matrix4().makeBasis(x, y, z).setPosition(origin)
}

function segment(out, from, to, side, start, end, across) {
  out
    .copy(frame(start, end.clone().sub(start), across))
    .multiply(frame(from, to.clone().sub(from), side).invert())
}

function bend(start, end, pole, upper, lower) {
  const axis = end.clone().sub(start)
  const span = axis.length()
  axis.divideScalar(span)
  const along = (upper * upper + span * span - lower * lower) / (2 * span)
  const rise = Math.sqrt(Math.max(0, upper * upper - along * along))
  pole.addScaledVector(axis, -pole.dot(axis)).normalize()
  return start.clone().addScaledVector(axis, along).addScaledVector(pole, rise)
}

// Marker positions in the local frame of the prop. Leave the joints
// free to find their supports on the actual triangulated incline.
const egg = {
  centre: [-0.77, 4.29],
  along: [0.885, -0.465],
  heels: [
    [-1.89, 4.3],
    [-1.32, 4.65],
  ],
  wrists: [
    [-0.76, 0.4, 3.07],
    [1.13, 0.09, 4.62],
  ],
  yaw: 0,
  name: 'Лежащий у яйца',
}

// Tiles 183–184. A pale, upturned profile under the shell, with an
// ochre temple that runs into a much darker patch behind the neck.
function recliningPortrait(w, o, face) {
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const p = new Vector3()
  const contacts = new Map()
  const smooth = MathUtils.smoothstep
  const bell = (u) => Math.exp(-u * u)
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    // The hidden palm turns far away from the elbow plane. Keep the round
    // end of the fixed forearm inside the heel of the hand: blending
    // opposing rotations here would pinch the wrist almost shut.
    if (bone === 14 && joints.getY(i) === bone + 1) joints.setZ(i, 0)
    p.fromBufferAttribute(position, i)
    let light = 0.81 + 0.19 * smooth(p.z, -0.14, 0.08)
    if (bone >= 3 && bone <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      const front = smooth(z, 0.19, 0.59)
      const hair = bone === 3 && joints.getY(i) === 2 && tint.getX(i) < 0.7
      if (hair) {
        const fringe = front * (1 - smooth(y, 0.46, 0.91))
        const wave = Math.sin(13 * x + 6 * y - 3 * z)
        p.y += fringe * (0.18 + 0.035 * wave)
        p.z -= 0.124 * fringe
        // Compress the curls against the grass, letting the tips fan out.
        const nape = smooth(-z, 0.67, 1)
        p.z += 0.046 * nape
        p.x *= 1 + 0.095 * nape
        // Keep the outermost curl per small patch. Only these tips
        // need a terrain sample on each frame of the roll.
        if (p.z < -0.84) {
          const cell = Math.round(16 * p.x) + 64 * Math.round(16 * p.y)
          if (!contacts.has(cell) || contacts.get(cell).z > p.z) contacts.set(cell, { i, z: p.z })
        }
        const ochre = 0.46 + (1.03 + 0.16 * wave) * smooth(y + 0.48 * z, -0.42, 0.7)
        tint.setXYZ(i, tint.getX(i) * ochre, tint.getY(i) * ochre * 1.18, tint.getZ(i) * ochre * 1.015)
      } else {
        const jaw = smooth(-y, 0.28, 0.81)
        const nose = front * bell(x / 0.129) * bell((y + 0.181) / 0.213)
        const chin = front * bell(x / 0.26) * bell((y + 0.75) / 0.14)
        p.x *= 1 - 0.114 * jaw
        p.z += 0.057 * nose + 0.034 * chin
        light += 0.056 * nose - 0.086 * jaw
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
      if (hair) continue
    }
    tint.setXYZ(i, tint.getX(i) * light, tint.getY(i) * light * 1.084, tint.getZ(i) * light * 1.16)
  }
  return Array.from(contacts.values(), ({ i }) => i)
}

export function fitRecliningFigure(w, o, prop, pose = egg) {
  const a = o.actor
  const { b, body } = a
  const atEgg = pose === egg
  const nape = atEgg && recliningPortrait(w, o, body.face)
  const { position, joints } = o.geometry.attributes
  const pelvis = new Vector3(body.hips, body.pelvis, 0)
  const [fx, fy, fz] = body.face.origin
  const neck = [fx, fy - 0.108, fz - 0.018]
  const inverse = new Matrix4()
  const fixed = b.slice(0, 27).map((m) => m.clone())
  const head = new Matrix4()
  const correction = new Matrix4()
  const sample = new Vector3()
  const temp = new Vector3()
  const localUp = new Vector3()
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const marker = (x, y, z) => {
    const p = prop.localToWorld(new Vector3(x, 0, z))
    p.y = ground(p.x, p.z) + y
    return p
  }
  const direction = (x, y, z) =>
    new Vector3(x, y, z).applyAxisAngle(vertical, pose.yaw).transformDirection(inverse)

  const select = (test) => {
    const indices = []
    for (let i = 0; i < position.count; i++)
      if (test(joints.getX(i), joints.getY(i), sample.fromBufferAttribute(position, i))) indices.push(i)
    return indices
  }
  const lowBack = select((j, k, p) => j === 1 && k <= 2 && p.y < body.pelvis + 0.09)
  const ribs = select((j, k, p) => j <= 2 && k <= 2 && p.y > body.pelvis + 0.29)
  const lowest = (points) => {
    let gap = Infinity
    for (const i of points) {
      const j = joints.getX(i)
      const k = joints.getY(i)
      sample.fromBufferAttribute(position, i)
      temp.copy(sample).applyMatrix4(fixed[k])
      sample
        .applyMatrix4(fixed[j])
        .lerp(temp, joints.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      gap = Math.min(gap, sample.y - ground(sample.x, sample.z))
    }
    return gap
  }

  function fitPose() {
    // Fit the incline along the back before choosing the limb supports.
    const centre = marker(pose.centre[0], 0.26, pose.centre[1])
    let slope = 0
    for (let i = 0; i < 5; i++) {
      const along = new Vector3(pose.along[0], slope, pose.along[1])
      const lateral = new Vector3().crossVectors(along, vertical)
      o.quaternion.setFromRotationMatrix(frame(centre, along, lateral))
      o.position.copy(centre).sub(pelvis.clone().multiply(o.scale).applyQuaternion(o.quaternion))
      pivot(fixed[2], fixed[0], pelvis.toArray(), -0.018, -0.075, 0.018)
      o.updateMatrixWorld(true)
      const hipsGap = lowest(lowBack)
      const backGap = lowest(ribs)
      centre.y += 0.005 - hipsGap
      slope += (hipsGap - backGap) / 0.78
    }
    inverse.copy(o.matrixWorld).invert()
    localUp.copy(vertical).applyMatrix4(inverse).sub(temp.setFromMatrixPosition(inverse))

    for (const { d, hip, knee, ankle, thigh } of body.legs) {
      const near = d > 0
      const top = vector(hip)
      const middle = vector(knee)
      const base = vector(ankle)
      const [x, z] = pose.heels[+near]
      const heel = marker(x, 0.11, z).applyMatrix4(inverse)
      const foot = fixed[thigh + 2]
      const toe = direction(-0.959, -0.041, near ? 0.278 : 0.035)
      foot
        .copy(frame(heel, toe, direction(near ? 0.28 : 0.07, 0, 1)))
        .multiply(frame(base, new Vector3(0, 0, 1), new Vector3(1, 0, 0)).invert())
      const sole = select((j, k, p) => j === thigh + 2 && k === j && p.y < ankle[1] - 0.02)
      // Terrain correction follows world up on the rotated root.
      const raise = localUp.clone().multiplyScalar(0.005 - lowest(sole))
      foot.setPosition(temp.setFromMatrixPosition(foot).add(raise))
      heel.add(raise)
      const raised = bend(
        top,
        heel,
        direction(near ? 0.21 : 0.02, 1, near ? 0.14 : -0.13),
        top.distanceTo(middle),
        middle.distanceTo(base)
      )
      const side = new Vector3(1, 0, 0)
      const axis = raised.clone().sub(top).cross(heel.clone().sub(raised)).normalize()
      if (axis.x < 0) axis.negate()
      segment(fixed[thigh], top, middle, side, top, raised, axis)
      segment(fixed[thigh + 1], middle, base, side, raised, heel, axis)
    }

    for (const { d, shoulder, elbow, wrist, id, finger } of body.arms) {
      const near = d > 0
      const start = vector(shoulder).applyMatrix4(fixed[2])
      const elbowBind = vector(elbow)
      const wristBind = vector(wrist)
      const end = marker(...pose.wrists[+near]).applyMatrix4(inverse)
      const pole = near && atEgg ? [0.31, -0.02, 0.83] : near ? [0.41, 0.61, 0.77] : [-1, 0.39, -0.31]
      const elbowPoint = () =>
        bend(
          start,
          end,
          direction(...pole),
          vector(shoulder).distanceTo(elbowBind),
          elbowBind.distanceTo(wristBind)
        )
      const forearm = wristBind.clone().sub(elbowBind).normalize()
      const reach = end.clone().sub(elbowPoint()).normalize()
      const palmIn = new Vector3(-d, 0, 0.18)
      palmIn
        .addScaledVector(forearm, -palmIn.dot(forearm))
        .normalize()
        .applyAxisAngle(forearm, 0.56 * d)
      // On tile 184 the thumb points back towards the shell. Lay the
      // back of this hand on the grass with the fingers down the slope.
      const fingers = near ? direction(0.77, atEgg ? -0.218 : -0.087, 0.63) : reach
      const palmNormal = near ? direction(0.07, atEgg ? 1 : -1, 0.17) : direction(0.22, -0.17, 0.96)
      fixed[id + 2]
        .copy(frame(end, fingers, palmNormal))
        .multiply(frame(wristBind, forearm, palmIn).invert())
      fixed[finger].copy(fixed[id + 2])
      if (near) {
        const palm = select((j, k) => j === id + 2 && k === finger)
        const raise = localUp.clone().multiplyScalar(0.006 - lowest(palm))
        fixed[id + 2].setPosition(temp.setFromMatrixPosition(fixed[id + 2]).add(raise))
        fixed[finger].copy(fixed[id + 2])
        end.add(raise)
      }
      const joint = elbowPoint()
      const axis = joint.clone().sub(start).cross(end.clone().sub(joint)).normalize()
      const bindAxis = elbowBind
        .clone()
        .sub(vector(shoulder))
        .cross(wristBind.clone().sub(elbowBind))
        .normalize()
      segment(fixed[id], vector(shoulder), elbowBind, bindAxis, start, joint, axis)
      segment(fixed[id + 1], elbowBind, wristBind, bindAxis, joint, end, axis)
    }
    applyPose()
  }

  o.name = pose.name
  // Include the extended hand in the culling and shadow bounds.
  o.boundingSphere = new Sphere(pelvis.clone(), 1.34)
  a.carrier = true
  a.restYaw = -0.3
  a.fitGround = fitPose
  fitPose()
  function applyPose() {
    for (const i of supported) b[i].copy(fixed[i])
  }
  supportedPose(w, a, (_, t) => {
    correction.copy(b[3]).invert()
    const cue = a.study?.(t)
    if (atEgg) {
      // The glance precedes the sigh. Let the head roll on the occiput
      // and the free fingers relax, keeping the nearer hand planted.
      const release = -(cue?.breath ?? 0) / 0.21
      const glance = cue?.yaw ?? 0
      const air = b[31].elements[7]
      pivot(
        head,
        fixed[2],
        neck,
        0.32 + 0.018 * air - 0.071 * release,
        -0.294 + 0.12 * a.yaw + glance,
        0.064 - 0.049 * release
      )
      fixed[3].copy(head)
      const raise = 0.004 - lowest(nape)
      head.setPosition(temp.setFromMatrixPosition(head).addScaledVector(localUp, raise))
    } else
      pivot(
        head,
        fixed[2],
        neck,
        0.29 + 0.032 * Math.sin(0.64 * t + 0.7),
        -0.4 + 0.15 * a.yaw + (cue?.yaw ?? 0) + 0.05 * Math.sin(0.38 * t),
        0.064,
        0,
        0,
        0.047
      )
    correction.premultiply(head)
    for (let i = 3; i <= 12; i++) b[i].premultiply(correction)
    applyPose()
    if (atEgg)
      for (const { d, id, knuckle, finger } of body.arms) {
        const curl = 0.19 + 1.7 * (cue?.yaw ?? 0) + 0.63 * (cue?.breath ?? 0)
        if (d > 0) pivot(b[finger], fixed[id + 2], knuckle, 0.14 * curl, -0.32 * curl, 0.13 * curl)
        else pivot(b[finger], fixed[id + 2], knuckle, 0, 0, curl)
      }
  })
}
