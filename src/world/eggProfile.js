import { MathUtils, Matrix4, Vector3 } from 'three'
import { armRoll } from './fairShoulders.js'
import { fitEggShoulders } from './eggShoulders.js'
import { sitterPigment } from './people.js'
import { expression, plant } from './acting.js'
import { supportedPose } from './supportedPose.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { pivot, pulse } from './rig.js'

const vector = (p) => new Vector3().fromArray(p)
const identity = new Matrix4()

const across = new Vector3()
const palmNormal = new Vector3()
function palmBasis(out, along, inside) {
  across.crossVectors(along, inside).normalize()
  return out.makeBasis(along, palmNormal.crossVectors(across, along), across)
}

// Tile 167. A broad light forehead and a small projecting nose interrupt
// the dark opening. The hair sweeps back from a single hook at the temple.
function profile(w, o, face) {
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const p = new Vector3()
  const smooth = MathUtils.smoothstep
  const bell = (x) => Math.exp(-x * x)
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    const head = bone >= 3 && bone <= 12
    const hair = bone === 3 && joints.getY(i) === 2
    p.fromBufferAttribute(position, i)
    const height = p.y
    let light = 1
    if (head) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      const front = smooth(z, 0.19, 0.63)
      if (hair) {
        const curl = bell((x - 0.41) / 0.17)
        const lift = front * smooth(y, -0.06, 0.27) * (1 - smooth(y, 0.49, 0.93))
        const wave = Math.sin(8 * x + 4 * y)
        p.y += lift * (0.19 - 0.13 * curl) - 0.1 * smooth(-y, 0.16, 0.87)
        p.z -= lift * (0.135 - 0.105 * curl)
        p.x += lift * (0.043 + 0.041 * wave)
        const shine = 0.65 + 0.69 * smooth(y, -0.46, 0.82) + 0.1 * wave
        tint.setXYZ(i, tint.getX(i) * shine, tint.getY(i) * shine * 1.18, tint.getZ(i) * shine * 1.28)
      } else {
        const bridge = front * bell(x / 0.135) * bell((y + 0.17) / 0.28)
        const jaw = smooth(-y, 0.19, 0.78)
        p.z += 0.053 * bridge + 0.026 * front * smooth(y, 0.1, 0.48)
        p.x *= 1 - 0.086 * jaw
        light += 0.047 * bridge - 0.12 * jaw
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
      if (hair) continue
    }
    // The near arm catches the same cool light as the cheek. The hidden
    // arm and the folded legs recede into the brown lining of the egg.
    const near = (bone >= 16 && bone <= 18) || bone === 26
    const opening = near ? 1 : smooth(height, 0.75, 1.53)
    const shade = (0.39 + 0.61 * opening) * light
    tint.setXYZ(
      i,
      tint.getX(i) * shade,
      tint.getY(i) * shade * (0.91 + 0.19 * opening),
      tint.getZ(i) * shade * (0.84 + 0.36 * opening)
    )
  }
}

export function fitEggProfile(w, o, shell) {
  const actor = o.actor
  const { b, body } = actor
  const { face, arms, legs } = body
  const pelvis = [body.hips, body.pelvis, 0]
  const [x, y, z] = face.origin
  const neck = [x, y - 0.108, z - 0.018]
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const inverse = new Matrix4()
  const shellToBody = new Matrix4()
  const sample = new Vector3()
  const facing = o.rotation.y

  o.name = 'Профиль у пролома яйца'
  actor.carrier = true
  profile(w, o, face)
  const { position, joints } = o.geometry.attributes
  const feet = legs.map((leg) => {
    const { thigh, ankle, d } = leg
    const sole = []
    for (let i = 0; i < position.count; i++) {
      if (joints.getX(i) === thigh + 2 && position.getY(i) < ankle[1] - 0.024) sole.push(i)
    }
    return {
      ...leg,
      sole,
      shoe: new Matrix4(),
      x: d > 0 ? 0.11 : 0.77,
      z: d > 0 ? 1.53 : 1.21,
      yaw: d > 0 ? 0.033 : -0.16,
    }
  })
  // Rotate the upper arm out of the axilla without changing the wrist target.
  const roll = armRoll(
    arms.find((arm) => arm.d > 0),
    0.35
  )
  const hands = arms.map(({ d, id, wrist, elbow, finger, shoulder }) => {
    const along = vector(wrist).sub(vector(elbow)).normalize()
    const inside = new Vector3(-d, 0, 0.18)
    inside
      .addScaledVector(along, -inside.dot(along))
      .normalize()
      .applyAxisAngle(along, -0.07 * d)
    return {
      near: d > 0,
      wrist,
      shoulder,
      elbow,
      id,
      finger,
      bind: palmBasis(new Matrix4(), along, inside)
        .setPosition(...wrist)
        .invert(),
    }
  })

  function fitFloor() {
    o.rotation.y = facing
    // The knees and feet are hidden at the bottom of the opening. The
    // stance is staggered with both soles on the ground inside the shell.
    o.position.copy(shell.localToWorld(sample.set(0.74, 0, 1.59)))
    o.position.y = ground(o.position.x, o.position.z) - 0.79
    o.updateWorldMatrix(true, false)
    inverse.copy(o.matrixWorld).invert()
    shellToBody.multiplyMatrices(inverse, shell.matrixWorld)
    for (const { ankle, sole, shoe, x, z, yaw } of feet) {
      const at = shell.localToWorld(sample.set(x, 0, z))
      at.y = ground(at.x, at.z) + 0.17
      at.applyMatrix4(inverse)
      pivot(shoe, identity, ankle, 0, yaw, 0, at.x - ankle[0], at.y - ankle[1], at.z - ankle[2])
      let gap = Infinity
      for (const i of sole) {
        sample.fromBufferAttribute(position, i).applyMatrix4(shoe).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, sample.y - ground(sample.x, sample.z))
      }
      shoe.elements[13] += (0.004 - gap) / o.scale.y
    }
  }
  fitFloor()
  actor.fitGround = fitFloor

  const target = new Vector3()
  const fingers = new Vector3()
  const palms = new Vector3()
  const eyeLocal = new Vector3()
  const frame = new Matrix4()
  const plantFeet = () => {
    for (const { thigh, hip, knee, ankle, d, shoe } of feet) {
      b[thigh + 2].copy(shoe)
      plant(b, thigh, hip, knee, ankle, b[1], b[thigh + 2], [d * 0.31, 0, 1])
    }
  }
  const plantHands = (breath, reach) => {
    for (const { near, id, shoulder, elbow, wrist, finger, bind } of hands) {
      // The near palm follows the forearm and opens towards the person
      // beneath it. The far elbow points out, but the fingers descend
      // beside the thigh. Pointing back at that elbow folds the wrist
      // through the forearm when the torso inclines.
      target.set(
        near ? -1.26 - 0.025 * reach : 0.55,
        near ? 2.0 + 0.013 * breath + 0.063 * reach : 1.46,
        near ? 1.65 : 0.88
      )
      target.applyMatrix4(shellToBody)
      if (near) fingers.set(-0.97, -0.11 + 0.142 * reach, 0.075).transformDirection(shellToBody)
      else fingers.set(0.18, -0.98, 0.16).normalize()
      palms.set(near ? 0.07 : 0.15, near ? -1 : 0.24, near ? 0.25 : 0.96).transformDirection(shellToBody)
      palmBasis(frame, fingers, palms).setPosition(target).multiply(bind)
      b[id + 2].copy(frame)
      b[finger].copy(frame)
      plant(
        b,
        id,
        shoulder,
        elbow,
        wrist,
        b[2],
        b[id + 2],
        near ? [0.23, -0.39, 0.44] : [-1, -0.5, -0.22]
      )
      if (near) b[id].multiply(roll)
    }
  }

  function pose(a, t, eye) {
    // The scene supplies the butterfly cycle and the time of the reply.
    // Lead the sigh with the eyes, then ease the wrist down over the knees.
    const { breathPeriod = Infinity, breathAt = Infinity } = a.body.face
    const phase = t % breathPeriod
    const reply = phase - breathAt
    const cue = a.study?.(t)
    const look = pulse(reply, -1.83, -1.49, -0.72, 0.09)
    const lift = pulse(reply, -1.21, -0.42, -0.19, 0.87)
    const sigh = pulse(reply, -0.29, 0.03, 0.37, 1.08)
    const breath = 0.48 * Math.sin((10 * Math.PI * phase) / breathPeriod) + 0.42 * lift - 0.35 * sigh
    b[31].elements[7] = breath
    const attention = pulse(t - (a.noticedAt ?? -10), 0.12, 0.49, 0.81, 1.64)
    let glance = 0
    if (attention) {
      eyeLocal.copy(eye).applyMatrix4(inverse).sub(target.fromArray(face.origin))
      glance = (eyeLocal.x * attention) / Math.max(0.02, Math.hypot(eyeLocal.x, eyeLocal.z))
    }
    b[1].identity()
    pivot(b[2], b[1], pelvis, 0.35 + 0.01 * breath + 0.013 * sigh, -0.02, -0.013, 0, 0.004 * breath)
    pivot(
      b[3],
      b[2],
      neck,
      -0.21 - face.angles[0] + (cue?.pitch ?? 0) + 0.098 * look + 0.032 * sigh,
      0.222 - face.angles[1] + (cue?.yaw ?? 0) + 0.19 * look + 0.19 * glance,
      -0.035 + 0.023 * look
    )
    const blink = (at) => pulse(phase, at, at + 0.073, at + 0.112, at + 0.26)
    expression(
      b,
      face,
      Math.max(blink(2.1), blink(breathAt + 0.41), blink(9.43), blink(15.81), blink(19.06)),
      -0.11 + 0.51 * look + 0.37 * glance,
      -0.18 - 0.47 * look,
      cue?.brow ?? 0,
      cue?.smile ?? 0,
      0.014 + 0.012 * breath + 0.34 * sigh,
      0.018 + 0.041 * sigh
    )
    plantFeet()
    plantHands(breath, lift)
  }
  pose(actor, 0)
  fitEggShoulders(o, 32)
  supportedPose(w, actor, pose)
}
