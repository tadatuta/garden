import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { fitEggShoulders } from './eggShoulders.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { supportedPose } from './supportedPose.js'
import { palmTarget } from './lawnSupports.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { pivot, pulse } from './rig.js'

const period = 23
const breathAt = 12.62
const { clamp, lerp, smoothstep } = MathUtils
const bell = (t) => Math.exp(-t * t)

// Atlas 186. The line between the two dark pupils slopes towards the
// exposed ear. The short curls break into the light above the brow.
function study(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 1, false, 'bend')
  const body = reference.actor.body
  const m = new Model(w, a.u, a.v, 'Розовый сосуд · взгляд из-за плеча')
  const skin = 0xb39470
  portrait(m, body.face.origin, 3, [-0.098, -0.725, -0.242], {
    skin,
    wig: 0x382719,
    size: 0.172,
    sitter: true,
  })
  replacePortrait(w, o, m, body, { reference, skin, margin: 0.32 })
  const { face } = body
  Object.assign(face, { voice: ['sigh', 4.6, 0.041, period, 0.92], breathAt, breathPeriod: period })
  const { position, color, joints } = o.geometry.attributes
  const p = new Vector3()
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    p.fromBufferAttribute(position, i)
    let r = 1,
      g = 1,
      b = 1
    if (bone >= 3 && bone <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      if (bone === 3 && joints.getY(i) === 2) {
        const a = Math.atan2(x, z + 0.057)
        const ridge = Math.sin(13 * a + 2 * Math.sin(9 * y - 2 * a)) * Math.cos(14 * y + Math.sin(9 * a))
        const crest = smoothstep(y, 0.25, 0.95)
        const root = smoothstep(y, 0.12, 0.49) * smoothstep(z, 0.16, 0.61)
        const wave = 0.027 * ridge * (1 - crest)
        p.x *= 1.034 + wave
        p.y += 0.066 * crest + wave - 0.072 * root * bell((x - 0.24) / 0.112)
        p.z += 0.037 * root + wave
        const ochre =
          0.76 + 0.28 * ridge + 0.47 * crest + 0.36 * root + 0.13 * Math.cos(45 * x + 17 * y - 13 * z)
        r = ochre
        g = ochre * 1.08
        b = ochre * 1.08
      } else {
        const front = smoothstep(z, 0.28, 0.57)
        const socket = front * bell((Math.abs(x) - 0.25) / 0.168) * bell((y - 0.09) / 0.094)
        const light = front * bell((x + 0.07) / 0.312) * bell((y - 0.376) / 0.164)
        const nose = front * bell((x + 0.034) / 0.073) * bell((y + 0.15) / 0.176)
        const under = front * bell((Math.abs(x) - 0.258) / 0.118) * bell((y + 0.065) / 0.037)
        const dark = 0.28 * smoothstep(-y, 0.13, 0.72) + 0.16 * smoothstep(-x, 0.19, 0.58)
        p.x *= 1 - 0.1 * smoothstep(-y, 0.15, 0.83) + 0.042 * socket
        const eye = front * bell((Math.abs(x) - 0.259) / 0.198) * bell((y - 0.033) / 0.118)
        p.y += 0.27 * eye * (y - 0.033)
        p.z += 0.03 * nose
        if (bone === 5 || bone === 6) p.z += 0.004
        r += 0.35 * light + 0.12 * nose + 0.24 * under - 0.24 * socket - dark
        g += 0.38 * light + 0.22 * nose + 0.28 * under - 0.14 * socket - 0.9 * dark
        b += 0.46 * light + 0.26 * nose + 0.38 * under - 0.41 * socket - 0.63 * dark
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
    } else {
      const cool = smoothstep(p.z, -0.12, 0.33)
      const vein = 0.038 * Math.sin(94 * p.x + 18 * p.y + 23 * p.z + 2.8 * Math.sin(12 * p.y))
      const shade = 0.044 + 0.238 * cool + 0.083 * smoothstep(-p.x, -0.096, 0.124)
      r += vein - 0.77 * shade
      g += vein - 0.91 * shade
      b += vein - 0.78 * shade
    }
    color.setXYZ(i, color.getX(i) * r, color.getY(i) * g, color.getZ(i) * b)
  }
  a.b[27].elements.splice(0, 8, 0.06, -0.12, 0.18, -0.104, 0.16, 0.054, -0.135, 0.02)
  a.b[30].fromArray([
    0.22, 0.19, -0.17, 0.14, -0.082, 0.13, 0.14, 0.034, 0.09, -0.12, 0.21, 0.175, 0.03, 0.13, 0.09, 0.02,
  ])
  a.b[31].elements.splice(0, 7, -0.07, 0.18, 0.12, -0.02, 0.04, 0.08, -0.07)
}

function stance(w, o) {
  const a = o.actor
  const fixed = a.b.slice(0, 25).map(() => new Matrix4())
  const { position, joints } = o.geometry.attributes
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const footPoints = [[], []]
  const p = new Vector3(),
    q = new Vector3()
  for (let i = 0; i < position.count; i++) {
    const j = joints.getX(i)
    if (j === 21 || j === 24) footPoints[(j - 21) / 3].push(i)
  }
  a.fitGround = () => {
    const { x, z } = o.position
    o.position.y = ground(x, z) - 0.034
    o.updateWorldMatrix(true, false)
    for (const [i, { thigh, hip, knee, ankle, d }] of a.body.legs.entries()) {
      const yaw = d * 0.079
      const across = ankle[0] + 0.039 * d,
        forward = i ? 0.231 : 0.022
      const level = (u, v) => {
        p.set(
          across + u * Math.cos(yaw) + v * Math.sin(yaw),
          0,
          forward - u * Math.sin(yaw) + v * Math.cos(yaw)
        )
        p.applyMatrix4(o.matrixWorld)
        return ground(p.x, p.z)
      }
      const pitch = Math.atan2(level(0, -0.042) - level(0, 0.151), 0.193 * o.scale.y)
      const roll = Math.atan2(level(0.043, 0.052) - level(-0.043, 0.052), 0.086 * o.scale.y)
      const foot = pivot(
        fixed[thigh + 2],
        fixed[0],
        ankle,
        pitch,
        yaw,
        roll,
        across - ankle[0],
        0,
        forward - ankle[2]
      )
      for (let j = 0; j < 2; j++) {
        let gap = Infinity
        for (const v of footPoints[i]) {
          p.fromBufferAttribute(position, v)
          q.copy(p).applyMatrix4(fixed[joints.getY(v)])
          p.applyMatrix4(foot)
            .lerp(q, joints.getZ(v) / 255)
            .applyMatrix4(o.matrixWorld)
          gap = Math.min(gap, p.y - ground(p.x, p.z))
        }
        foot.elements[13] += (0.004 - gap) / o.scale.y
        plant(fixed, thigh, hip, knee, ankle, fixed[1], foot, [Math.sin(yaw), 0, Math.cos(yaw)], true)
      }
    }
  }
  a.fitGround()
  return fixed
}

// The screen and the lower head hide the stance. Leave room on the
// bank for the seated figure's knee and her hand below the blue dish.
export function jarBehind(w, o) {
  study(w, o)
  const a = o.actor
  const { b, body } = a
  const { face, arms, pelvis } = body
  o.scale.setScalar(1.82)
  o.rotation.set(0, 0.78, 0, 'YXZ')
  o.position.set(24.91, 0, 17.192)
  const block = w.blocks?.[a.collider]
  if (block) {
    block[0] = o.position.x
    block[1] = o.position.z
    block[2] = 0.16 * o.scale.x
  }
  const waist = [0, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = [x, y - 0.08, z - 0.093]
  const hands = [
    palmTarget(arms[0], -0.07, [-0.054, 0.686, 0.505], [0.93, -0.4, 0.41], [0.08, 0.04, -0.94]),
    palmTarget(arms[1], -0.07, [0.118, 0.578, 0.482], [-0.53, -0.81, 0.28], [-0.93, 0.79, -0.13]),
  ]
  const poles = [
    [-0.63, 0, -0.79],
    [0.62, 0, -0.87],
  ]
  const visitor = new Vector3(),
    inverse = new Matrix4()
  function gesture(actor, t, eye) {
    b[1].identity()
    for (let j = 19; j <= 24; j++) b[j].copy(fixed[j])
    const s = t % period
    const down = pulse(s, 4.88, 5.24, 9.41, 10.06)
    const dip = pulse(s, 5.2, 7.63, 9.69, 11.83)
    const breath = pulse(s, breathAt - 0.28, breathAt + 0.19, breathAt + 0.47, breathAt + 1.36)
    const up = pulse(s, 15.31, 15.72, 18.76, 19.49)
    const lift = pulse(s, 15.61, 17.62, 19.05, 21.95)
    const air = 0.46 * Math.sin((10 * Math.PI * s) / period) + 0.24 * lift - 0.32 * breath
    b[31].elements[7] = air
    pivot(
      b[2],
      b[1],
      waist,
      0.108 + 0.034 * dip - 0.049 * lift - 0.009 * air,
      -0.041 - 0.036 * dip,
      0.008 * lift
    )
    for (const [i, { id, shoulder, elbow, wrist, knuckle, finger, d }] of arms.entries()) {
      const hand = b[id + 2].copy(hands[i])
      hand.elements[13] += 0.032 * lift + 0.004 * air - 0.011 * dip
      hand.elements[14] += 0.019 * dip
      plant(b, id, shoulder, elbow, wrist, b[2], hand, poles[i], true)
      pivot(b[finger], hand, knuckle, 0, 0, -d * (0.067 + 0.12 * dip))
    }
    const elapsed = eye ? t - (actor.noticedAt ?? -20) : -1
    const glance = pulse(elapsed, 0.03, 0.29, 0.94, 1.53)
    const follow = pulse(elapsed, 0.19, 0.61, 1.21, 2.33)
    const pitch = 0.269 * dip - 0.072 * lift + 0.025 * breath
    const turn = -0.076 * dip + 0.205 * lift
    const roll = 0.121 * lift + 0.043 * dip
    pivot(b[3], b[2], neck, pitch, turn, roll)
    let vx = 0,
      vy = 0
    if (glance || follow) {
      inverse.copy(o.matrixWorld).multiply(b[3]).multiply(face.frame).invert()
      visitor.copy(eye).applyMatrix4(inverse)
      vx = clamp(Math.atan2(visitor.x, visitor.z), -0.78, 0.86)
      vy = clamp(Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)), -0.78, 0.66)
      pivot(b[3], b[2], neck, pitch - 0.19 * follow * vy, turn + 0.28 * follow * vx, roll + 0.09 * follow)
    }
    const blink = (at) => pulse(s, at, at + 0.072, at + 0.12, at + 0.297)
    expression(
      b,
      face,
      Math.max(blink(2.27), blink(7.14), blink(12.65), blink(19.37)),
      lerp(-0.16 - 0.32 * down + 0.71 * up, vx, glance),
      lerp(0.14 - 0.87 * down + 0.32 * up, vy, glance),
      0.19 + 0.17 * up - 0.13 * dip,
      0.042 + 0.096 * dip,
      0.14 + 0.33 * breath + 0.04 * air,
      0.13 * dip
    )
  }
  const fixed = stance(w, o)
  a.update = gesture
  supportedPose(w, a, () => {})
  a.update(a, 0)
  const { normal, joints } = o.geometry.attributes
  const initial = normal.array.slice()
  fitEggShoulders(o, w.cpu ? 12 : 18)
  for (let i = 0; i < joints.count; i++)
    if (joints.getX(i) >= 3 && joints.getX(i) <= 12)
      normal.setXYZ(i, initial[3 * i], initial[3 * i + 1], initial[3 * i + 2])
  return o
}
