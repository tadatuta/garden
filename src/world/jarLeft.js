import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { seatFoot } from './embers/ground.js'
import { fitEggShoulders } from './eggShoulders.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const { clamp, lerp, smoothstep } = MathUtils
const bell = (v) => Math.exp(-v * v)
const period = 23
const breathAt = 6.63

// Atlas 186, left edge. The dark upper lid is tucked under the brow.
// The contour runs nearly straight down the nose, then steps back twice
// to a small parted mouth and the patch of light on the chin.
function profile(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 1, false)
  const body = reference.actor.body
  const m = new Model(w, a.u, a.v, 'У сосуда · левый профиль')
  const skin = 0xded4b8
  portrait(m, body.face.origin, 5, [-0.067, 0.265, -0.024], {
    size: 0.166,
    skin,
    wig: 0x766543,
    length: 0.48,
    sitter: true,
  })
  replacePortrait(w, o, m, body, { reference, skin })
  const { face, pelvis } = body
  Object.assign(face, { voice: ['sigh', 5.2, 0.039, period, 0.91], breathAt, breathPeriod: period })
  a.b[27].elements.splice(0, 8, 0.12, 0.07, 0.16, -0.06, 0.04, -0.22, 0.12, 0.08)
  a.b[30].fromArray([
    0.04, -0.13, 0.03, 0.12, -0.05, 0.16, -0.16, 0.03, 0.16, 0.08, -0.05, 0, 0.04, -0.13, 0.12, -0.08,
  ])
  a.b[31].elements.splice(0, 7, 0.08, -0.1, 0.06, -0.05, 0.08, 0.09, -0.13)
  const { position, color, joints } = o.geometry.attributes
  const p = new Vector3()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    const id = joints.getX(i)
    let light,
      cool = 0
    if (id >= 3 && id <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      const u = Math.abs(x)
      if (id === 3 && joints.getY(i) === 2) {
        const roots = smoothstep(z, 0.08, 0.64) * (1 - smoothstep(y, 0.61, 1.03))
        const wave = Math.sin(47 * (y - 0.53 * z + 0.25 * z * z))
        const side = smoothstep(u, 0.38, 0.72) * bell((y - 0.292) / 0.21)
        p.z -= 0.091 * roots
        p.y += 0.095 * roots + 0.049 * side
        p.x *= 1 + 0.012 * wave * side
        light = 0.66 + 0.32 * smoothstep(y, -0.41, 0.98) + 0.205 * wave * side
      } else {
        const front = smoothstep(z, 0.18, 0.53)
        const ridge = front * bell(x / 0.102) * bell((y + 0.127) / 0.246)
        const tip = front * bell(x / 0.104) * bell((y + 0.26) / 0.092)
        const socket = front * bell((u - 0.24) / 0.193) * bell((y - 0.088) / 0.118)
        const mouth = front * bell(x / 0.21) * bell((y + 0.496) / 0.099)
        const chin = front * bell(x / 0.24) * bell((y + 0.765) / 0.151)
        const cheek = bell((x + 0.51) / 0.156) * bell((y + 0.19) / 0.26) * front
        const brow = front * bell((x + 0.36) / 0.187) * bell((y - 0.32) / 0.23)
        const shade = smoothstep(-y, 0.49, 0.89) * (1 - front) + 0.52 * smoothstep(-z, -0.17, 0.38)
        p.z += 0.066 * ridge + 0.025 * tip + 0.037 * mouth + 0.096 * chin
        p.y -= 0.021 * tip
        p.x *= 1 - 0.067 * smoothstep(-y, 0.27, 0.87)
        light =
          1.02 + 0.38 * brow + 0.46 * cheek + 0.39 * chin + 0.19 * tip - 0.44 * socket - 0.38 * shade
        cool = 0.083 * cheek + 0.18 * mouth - 0.049 * socket
        if (id === 4) light += 0.5
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
    } else {
      const neck = smoothstep(p.y - pelvis, 0.51, 0.66)
      const shoulder = bell((p.x + 0.171) / 0.11) * bell((p.y - pelvis - 0.49) / 0.081)
      const stroke = Math.cos(67 * p.z + 16 * Math.sin(p.y * 3.4))
      light = 0.62 + 0.19 * shoulder + 0.024 * stroke - 0.22 * neck
      cool = 0.048 * neck
    }
    color.setXYZ(
      i,
      color.getX(i) * light,
      color.getY(i) * (light + 0.68 * cool),
      color.getZ(i) * (light + cool)
    )
  }
}

export function jarLeft(w, o) {
  profile(w, o)
  const a = o.actor
  const { b, body } = a
  const { hips, pelvis, face, legs, arms } = body
  o.rotation.set(0, 1.306, 0, 'YXZ')
  o.scale.setScalar(1.311)
  o.position.set(18.308, 0, 18.69)
  const waist = [hips, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = [x, y - 0.117, z - 0.033]
  const visitor = new Vector3()
  const inverse = new Matrix4()
  // The body is hidden. Shorten the step to fit between the wall and
  // the next sitter. The slope runs across the insteps here.
  const stance = b.slice(19, 25).map(() => new Matrix4())
  a.fitGround = () => {
    const { x, z } = o.position
    o.position.y = (w.ground ? terrainY(w.ground, x, z) : height(x, z)) + 0.018
    o.updateWorldMatrix(true, false)
    const block = w.blocks?.[a.collider]
    if (block) {
      visitor.fromArray(waist).applyMatrix4(o.matrixWorld)
      block[0] = visitor.x
      block[1] = visitor.z
      block[2] = 0.15 * o.scale.x
    }
    a.bank = w.ground
    for (const leg of legs) {
      const { thigh, d, hip, knee, ankle } = leg
      if (a.bank) seatFoot(a, leg, { z: d > 0 ? -0.106 : 0.048 })
      else pivot(b[thigh + 2], b[0], ankle, 0, 0, 0, 0, 0, d > 0 ? -0.106 : 0.048)
      plant(b, thigh, hip, knee, ankle, b[0], b[thigh + 2], [0.132 * d, 0, 1], true)
    }
    stance.forEach((m, i) => m.copy(b[19 + i]))
  }
  a.fitGround()
  function pose(actor, t, eye) {
    const s = t % period
    const glance = pulse(s, 3.65, 3.86, 5.78, 6.26)
    const lift = pulse(s, 3.87, 5.11, 5.91, 7.47)
    const sigh = pulse(s, breathAt - 0.34, breathAt, breathAt + 0.31, breathAt + 1.31)
    const down = pulse(s, 11.77, 12.03, 14.47, 14.86)
    const nod = pulse(s, 12.12, 13.04, 14.72, 16.97)
    const lean = pulse(s, 17.04, 18.93, 19.21, 22.11)
    const air = 0.48 * Math.sin((8 * Math.PI * s) / period) - 0.39 * sigh
    b[31].elements[7] = air
    b[1].identity()
    stance.forEach((m, i) => b[19 + i].copy(m))
    pivot(b[2], b[1], waist, 0.024 * lean + 0.009 * nod - 0.006 * air)
    for (const { id, shoulder, elbow, wrist, knuckle, finger, d } of arms) {
      pivot(b[id], b[2], shoulder, d < 0 ? 0.143 : -0.147, 0, d < 0 ? -0.041 : 0.184)
      pivot(b[id + 1], b[id], elbow, -0.093 - 0.024 * lean, 0, d < 0 ? 0.034 : -0.102)
      pivot(b[id + 2], b[id + 1], wrist, 0.162, 0, -0.057 * d)
      pivot(b[finger], b[id + 2], knuckle, 0, 0, -d * (0.094 + 0.068 * sigh))
    }
    const elapsed = eye ? t - (actor.noticedAt ?? -20) : -1
    const notice = pulse(elapsed, 0.04, 0.21, 0.96, 1.41)
    const follow = pulse(elapsed, 0.24, 0.84, 1.2, 2.07)
    const pitch = -0.071 * lift + 0.145 * nod + 0.046 * sigh
    const yaw = 0.081 * lift - 0.113 * nod
    const tilt = 0.063 * lean - 0.03 * nod
    pivot(b[3], b[2], neck, pitch, yaw, tilt)
    let across = 0,
      above = 0
    if (notice || follow) {
      inverse.copy(o.matrixWorld).multiply(b[3]).multiply(face.frame).invert()
      visitor.copy(eye).applyMatrix4(inverse)
      across = clamp(Math.atan2(visitor.x, visitor.z), -0.94, 0.94)
      above = clamp(Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)), -0.76, 0.76)
      pivot(b[3], b[2], neck, pitch - 0.21 * above * follow, yaw + 0.36 * across * follow, tilt)
    }
    const blink = (at) => pulse(s, at, at + 0.071, at + 0.125, at + 0.265)
    expression(
      b,
      face,
      Math.max(blink(2.16), blink(6.87), blink(11.95), blink(15.52), blink(20.24)),
      lerp(0.08 + 0.21 * glance - 0.38 * down, across, notice),
      lerp(0.12 + 0.49 * glance - 0.74 * down, above, notice),
      0.07 + 0.24 * lift - 0.18 * nod,
      0.12 * lean,
      0.17 + 0.041 * air + 0.31 * sigh,
      0.058 + 0.15 * nod
    )
  }
  a.update = pose
  supportedPose(w, a, () => {})
  pose(a, 0)
  // The lid ribbons have their own orbital normals, including the
  // underside of each margin. Preserve them across shoulder smoothing.
  const { joints, normal } = o.geometry.attributes
  const lids = normal.clone()
  fitEggShoulders(o, 3)
  for (let i = 0; i < normal.count; i++) {
    const lid = joints.getY(i)
    if (lid === 7 || lid === 8) normal.copyAt(i, lids, i)
  }
  return o
}
