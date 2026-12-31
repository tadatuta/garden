import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const { clamp, lerp, smoothstep } = MathUtils
const bell = (v) => Math.exp(-v * v)
const period = 23
const breathAt = 11.46

// Tile 186. A long, light nose, a short upper lip and a pale loop of
// exposed ear just in front of the black point on the vessel.
function profile(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 2, true)
  const body = reference.actor.body
  const m = new Model(w, a.u, a.v, 'У сосуда · профиль у чёрного шипа')
  const skin = 0xe2d6b9
  portrait(m, body.face.origin, 2, [-0.032, -0.289, -0.012], {
    skin,
    wig: 0xa4946b,
    size: 0.173,
    length: 0.46,
    sitter: true,
  })
  replacePortrait(w, o, m, body, { reference, skin })
  const { face } = body
  Object.assign(face, { voice: ['sigh', 5.23, 0.038, period, 1.03], breathAt, breathPeriod: period })

  a.b[27].elements.splice(0, 8, 0.13, -0.08, 0.08, 0.03, -0.18, 0.16, -0.21, 0.07)
  a.b[30].fromArray([
    -0.08, 0.13, -0.11, 0.09, -0.18, 0.12, 0.08, 0.04, -0.16, 0.14, 0.13, -0.06, -0.14, 0.09, 0.04, -0.12,
  ])
  a.b[31].elements.splice(0, 7, 0.03, 0.05, -0.07, 0.14, -0.13, 0.08, -0.04)
  const { position, joints, color } = o.geometry.attributes
  const p = new Vector3()
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    p.fromBufferAttribute(position, i)
    let light,
      cool = 0
    if (joint >= 3 && joint <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      const side = smoothstep(Math.abs(x), 0.45, 0.69)
      if (joint === 3 && joints.getY(i) === 2) {
        // Comb the locks back from the temple, leaving a small wave at the nape.
        const sweep = side * bell((z - 0.027) / 0.34) * (1 - smoothstep(y, 0.24, 0.85))
        const curl = Math.sin(27 * z + 8 * y + 1.6 * Math.sin(y * 11))
        const nape = smoothstep(-y, 0.12, 0.66)
        p.z -= 0.266 * sweep + 0.03 * nape * curl
        p.y += 0.083 * sweep + 0.056 * nape
        p.x *= 1 - 0.073 * nape + 0.018 * curl
        const streak = Math.cos(34 * z + 8 * y + 1.04 * Math.sin(7 * y + 3 * x))
        light = 0.72 + 0.24 * smoothstep(y, -0.25, 0.62) + 0.16 * streak + 0.29 * sweep * curl
      } else {
        const front = smoothstep(z, 0.21, 0.57)
        const nose = front * bell(x / 0.118) * bell((y + 0.17) / 0.216)
        const chin = front * bell(x / 0.27) * bell((y + 0.77) / 0.169)
        const ear = side * bell((z + 0.043) / 0.207) * bell((y + 0.08) / 0.289)
        const rim = ear * smoothstep(Math.abs(x), 0.686, 0.739)
        const brow = front * bell((Math.abs(x) - 0.24) / 0.143) * bell((y - 0.081) / 0.105)
        const cheek = bell((z - 0.41) / 0.194) * bell((y + 0.21) / 0.21)
        const lip = front * bell(x / 0.218) * bell((y + 0.489) / 0.078)
        p.z += 0.052 * nose + 0.085 * chin + 0.047 * lip + 0.38 * ear * (z + 0.04)
        p.y += 0.76 * ear * (y + 0.004) - 0.027 * nose
        p.x *= 1 + 0.045 * ear - 0.054 * chin
        light = 1 + 0.24 * nose + 0.21 * cheek + 0.63 * rim - 0.32 * ear - 0.27 * brow
        light -= 0.26 * smoothstep(-y, 0.61, 0.9) + 0.17 * side
        cool = 0.11 * cheek + 0.23 * lip + 0.12 * rim
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
    } else {
      const throat = bell((p.x - 0.059) / 0.079) * smoothstep(p.y, 1.405, 1.53)
      const stroke = Math.sin(91 * p.z - 24 * p.x + 8 * p.y + 2.4 * Math.sin(16 * p.y))
      light = 0.72 + 0.18 * smoothstep(p.x, 0.01, 0.17) + 0.038 * stroke - 0.19 * throat
    }
    color.setXYZ(
      i,
      color.getX(i) * light,
      color.getY(i) * (light + 0.58 * cool),
      color.getZ(i) * (light + cool)
    )
  }
}

// The feet are hidden. Stand a short step apart along the slope.
function stance(w, o) {
  const a = o.actor
  const fixed = a.b.slice(0, 25).map(() => new Matrix4())
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const { position, joints } = o.geometry.attributes
  const soles = [[], []]
  for (let i = 0; i < position.count; i++) {
    const j = joints.getX(i)
    if (j === 21 || j === 24) soles[(j - 21) / 3].push(i)
  }
  const p = new Vector3()
  a.fitGround = () => {
    o.position.y = ground(o.position.x, o.position.z) + 0.025
    o.updateWorldMatrix(true, false)
    for (const [i, { thigh, hip, knee, ankle, d }] of a.body.legs.entries()) {
      const z = -0.077 * d
      const level = (u, v) => {
        p.set(ankle[0] + u, 0, z + v).applyMatrix4(o.matrixWorld)
        return ground(p.x, p.z)
      }
      const pitch = Math.atan2(level(0, -0.044) - level(0, 0.16), 0.204 * o.scale.y)
      const roll = Math.atan2(level(0.041, 0.052) - level(-0.041, 0.052), 0.082 * o.scale.y)
      const foot = pivot(fixed[thigh + 2], fixed[0], ankle, pitch, 0.084 * d, roll, 0, 0, z - ankle[2])
      let gap = Infinity
      for (const k of soles[i]) {
        p.fromBufferAttribute(position, k).applyMatrix4(foot).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, p.y - ground(p.x, p.z))
      }
      foot.elements[13] += (0.003 - gap) / o.scale.y
      plant(fixed, thigh, hip, knee, ankle, fixed[1], foot, [0.084 * d, 0, 1], true)
    }
  }
  a.fitGround()
  return fixed
}

export function jarRight(w, o) {
  profile(w, o)
  const a = o.actor
  const { b, body } = a
  const { face, pelvis, hips, arms } = body
  o.scale.setScalar(1.259)
  o.rotation.set(0, -1.282, 0, 'YXZ')
  o.position.set(19.67, 0, 18.69)
  const fixed = stance(w, o)
  const block = w.blocks?.[a.collider]
  if (block) {
    const hip = new Vector3(hips, pelvis, 0).applyMatrix4(o.matrixWorld)
    block[0] = hip.x
    block[1] = hip.z
    block[2] = 0.15 * o.scale.y
  }
  const waist = [hips, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = [x, y - 0.103, z - 0.043]
  const visitor = new Vector3()
  const inverse = new Matrix4()
  function listen(actor, t, eye) {
    const s = t % period
    const look = pulse(s, 4.06, 4.36, 6.94, 7.41)
    const lift = pulse(s, 4.41, 5.83, 7.15, 9.06)
    const breath = pulse(s, breathAt - 0.35, breathAt + 0.04, breathAt + 0.36, breathAt + 1.25)
    const lower = pulse(s, 15.34, 15.66, 18.13, 18.55)
    const nod = pulse(s, 15.68, 17.41, 18.52, 20.78)
    const air = 0.42 * Math.sin((8 * Math.PI * s) / period) + 0.22 * lift - 0.32 * breath
    b[31].elements[7] = air
    b[1].identity()
    for (let i = 19; i <= 24; i++) b[i].copy(fixed[i])
    pivot(b[2], b[1], waist, 0.011 + 0.023 * nod - 0.01 * air, 0.045 * lift - 0.026 * nod)
    for (const { id, d, shoulder, elbow, wrist, knuckle, finger } of arms) {
      pivot(b[id], b[2], shoulder, d < 0 ? -0.164 : 0.104, 0, d < 0 ? -0.097 : 0.016)
      pivot(b[id + 1], b[id], elbow, -0.093 - 0.051 * lift, 0, 0.003 * d)
      pivot(b[id + 2], b[id + 1], wrist, 0.154, 0, -0.04 * d)
      pivot(b[finger], b[id + 2], knuckle, 0, 0, -d * (0.098 + 0.062 * nod))
    }
    const elapsed = eye ? t - (actor.noticedAt ?? -20) : -1
    const notice = pulse(elapsed, 0.023, 0.29, 1.07, 1.51)
    const follow = pulse(elapsed, 0.23, 0.76, 1.33, 2.16)
    const pitch = -0.102 * lift + 0.131 * nod + 0.034 * breath
    const yaw = 0.18 * lift - 0.061 * nod
    const tilt = 0.071 * lift - 0.038 * nod
    pivot(b[3], b[2], neck, pitch, yaw, tilt)
    let across = 0,
      above = 0
    if (notice || follow) {
      inverse.copy(o.matrixWorld).multiply(b[3]).multiply(face.frame).invert()
      visitor.copy(eye).applyMatrix4(inverse)
      across = clamp(Math.atan2(visitor.x, visitor.z), -0.87, 0.94)
      above = clamp(Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)), -0.73, 0.68)
      pivot(b[3], b[2], neck, pitch - 0.22 * above * follow, yaw + 0.31 * across * follow, tilt)
    }
    const blink = (at) => pulse(s, at, at + 0.07, at + 0.13, at + 0.266)
    expression(
      b,
      face,
      Math.max(blink(2.11), blink(6.99), blink(11.63), blink(15.56), blink(20.87)),
      lerp(-0.19 + 0.81 * look - 0.17 * lower, across, notice),
      lerp(0.076 + 0.38 * look - 0.54 * lower, above, notice),
      0.084 + 0.17 * lift - 0.08 * nod,
      0.065 + 0.11 * nod,
      0.074 + 0.024 * air + 0.31 * breath,
      0.042 + 0.14 * lift
    )
  }
  a.update = listen
  supportedPose(w, a, () => {}, [0, 0.01, 0.0, -0.004, 0.01], [1, -0.02, 0.0, 0.0, -0.008])
  listen(a, 0)
  return o
}
