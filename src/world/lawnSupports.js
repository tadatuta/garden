import { Matrix4, Vector3 } from 'three'
import { height } from './map.js'
import { terrainY } from './grove.js'
import { plant } from './acting.js'
import { pivot } from './rig.js'
import { supportedPose } from './supportedPose.js'

// Work from vertices of the planted parts. The two feet often stand on
// different faces of the bank, with a slope across the sole as well.
export function lawnSupports(w, o, arms, ...planes) {
  const a = o.actor
  const { b, body, pose } = a
  const { position, joints } = o.geometry.attributes
  const p = new Vector3()
  const q = new Vector3()
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const legs = body.legs
  const seat = []
  const soles = [[], []]
  const knees = []
  const rest = new Matrix4()
  const fixed = b.map((m) => m.clone())
  for (let i = 0; i < position.count; i++) {
    const j = joints.getX(i)
    if (j === 1 && position.getY(i) < body.pelvis) seat.push(i)
    if (j === 21 || j === 24) soles[(j - 21) / 3].push(i)
    if (j === 19 || j === 22 || j === 20 || j === 23) knees.push(i)
  }
  function gap(indices) {
    let h = Infinity
    for (const i of indices) {
      p.fromBufferAttribute(position, i)
      q.copy(p).applyMatrix4(fixed[joints.getY(i)])
      p.applyMatrix4(fixed[joints.getX(i)])
        .lerp(q, joints.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      h = Math.min(h, p.y - ground(p.x, p.z))
    }
    return h
  }
  function fitGround() {
    const { x, z } = o.position
    o.position.y = ground(x, z)
    o.updateWorldMatrix(true, false)
    const seated = pose === 'sit'
    const kneeling = pose === 'kneel'
    if (seated) o.position.y += 0.005 - gap(seat)
    if (!seated && !kneeling)
      o.position.y +=
        Math.min(
          ...legs.map(({ ankle }) => {
            p.fromArray(ankle).applyMatrix4(o.matrixWorld)
            return ground(p.x, p.z) - o.position.y
          })
        ) - 0.015
    for (let pass = 0; pass < (kneeling ? 4 : 1); pass++) {
      o.updateWorldMatrix(true, false)
      for (const [i, { hip, knee, ankle, d, thigh }] of legs.entries()) {
        const foot = fixed[thigh + 2]
        const yaw = (seated ? 0.065 : 0.09) * d
        const forward = seated ? (d < 0 ? 0.352 : 0.044) : 0
        pivot(foot, rest, ankle, 0, yaw, 0, 0, 0, forward)
        for (let k = 0; k < 2; k++) foot.elements[13] += (0.004 - gap(soles[i])) / o.scale.y
        const pole = seated ? [0.34 * d, 1, 0.23] : [0.07 * d, 0, 1]
        plant(fixed, thigh, hip, knee, ankle, rest, foot, pole)
      }
      if (kneeling && pass < 3) o.position.y += 0.005 - gap(knees)
    }
  }
  a.fitGround = fitGround
  fitGround()
  supportedPose(
    w,
    a,
    (_, t, eye) => {
      b[1].identity()
      for (let j = 19; j <= 24; j++) b[j].copy(fixed[j])
      arms(a, t, eye)
    },
    ...planes
  )
}

// Align the long axis of the hand independently of the forearm pole.
export function palmTarget({ d, wrist, elbow }, roll, at, forward, normal) {
  const frame = (p, along, inside) => {
    const across = new Vector3().crossVectors(along, inside).normalize()
    inside.crossVectors(across, along)
    return new Matrix4().makeBasis(along, inside, across).setPosition(...p)
  }
  const axis = new Vector3(...wrist).sub(new Vector3(...elbow)).normalize()
  const inward = new Vector3(-d, 0, 0.18).applyAxisAngle(axis, d * roll)
  const target = frame(at, new Vector3(...forward).normalize(), new Vector3(...normal))
  return target.multiply(frame(wrist, axis, inward).invert())
}
