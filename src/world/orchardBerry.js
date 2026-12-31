import { Euler, MathUtils, Matrix4, Vector3 } from 'three'
import { color, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { fitEggShoulders } from './eggShoulders.js'
import { armRoll } from './fairShoulders.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { X, Z, height } from './map.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { rings, sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const { smoothstep, lerp, clamp } = MathUtils
const bell = (t) => Math.exp(-t * t)
const period = 19
const breathAt = 5.41

// Tiles 138–139 and 154–155. Short ochre curls round the ear,
// a light bridge and chin, red on the lower lip and fingertips.
function study(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 0, false)
  const body = reference.actor.body
  const m = new Model(w, a.u, a.v, 'Под деревьями · подносит землянику')
  const skin = 0xe4c8a7
  portrait(m, body.face.origin, 0, [0, 0, 0], {
    sitter: true,
    skin,
    wig: 0x80522b,
    length: 0.52,
    size: 0.139,
  })
  replacePortrait(w, o, m, body, { reference, skin })
  Object.assign(body.face, {
    voice: ['sigh', 5.4, 0.053, period, 0.93],
    breathAt,
    breathPeriod: period,
  })
  const { face, hips, pelvis } = body
  const { position, color, joints } = o.geometry.attributes
  const wrists = body.arms.map(({ wrist }) => new Vector3(...wrist))
  const p = new Vector3()
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    p.fromBufferAttribute(position, i)
    let light, warm
    if (bone >= 3 && bone <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      if (bone === 3 && joints.getY(i) === 2) {
        const lock = Math.sin(17 * x + 13 * z + 5 * y + 2.1 * Math.sin(9 * y - 3 * z))
        const wave = smoothstep(-y, -0.67, 0.5) * lock
        p.x *= 1.046 + 0.043 * wave
        const temple =
          bell((z + 0.016) / 0.25) * smoothstep(Math.abs(x), 0.39, 0.66) * smoothstep(-y, -0.53, 0.34)
        p.y += 0.051 * wave + 0.252 * temple
        p.x *= 1 - 0.17 * temple
        light = 1 + 0.205 * lock + 0.18 * y
        warm = -0.043
      } else {
        const front = smoothstep(z, 0.24, 0.64)
        const eye = front * bell((Math.abs(x) - 0.246) / 0.196) * bell((y - 0.048) / 0.116)
        const nose = front * bell(x / 0.086) * bell((y + 0.131) / 0.226)
        const lip = front * bell(x / 0.188) * bell((y + 0.514) / 0.058)
        const chin = front * bell(x / 0.171) * bell((y + 0.744) / 0.115)
        const cheek = front * bell((Math.abs(x) - 0.389) / 0.178) * bell((y + 0.161) / 0.194)
        p.z += 0.052 * nose + 0.029 * chin + 0.013 * lip
        p.x *= 1 - 0.058 * smoothstep(-y, 0.35, 0.81)
        light = 1 + 0.166 * nose + 0.116 * chin - 0.25 * eye - 0.077 * cheek
        warm = 0.188 * lip + 0.065 * cheek
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
    } else {
      const h = p.y - pelvis
      const near = smoothstep(hips - p.x, -0.114, 0.118)
      const line = bell((p.z - 0.042 + 0.122 * h) / 0.046)
      const stroke = Math.sin(109 * p.z - 8 * h + 1.55 * Math.sin(25 * h + 18 * p.x))
      const hand =
        bone === 15 || bone === 18 ? smoothstep(p.distanceTo(wrists[(bone - 15) / 3]), 0.005, 0.089) : 0
      const knee = bell((h + 0.44) / 0.081)
      light = 0.83 + 0.12 * near + 0.105 * line + 0.021 * stroke - 0.05 * hand
      warm = 0.045 * knee + 0.076 * hand
    }
    color.setXYZ(
      i,
      color.getX(i) * (light + 0.43 * warm),
      color.getY(i) * (light - warm),
      color.getZ(i) * (light - warm)
    )
  }
  a.b[27].elements.splice(0, 8, 0.11, 0.04, -0.07, 0.11, 0.18, 0.12, -0.11, 0)
  a.b[30].fromArray([
    0.07, -0.17, -0.09, 0.08, 0.13, 0.15, -0.11, 0.06, -0.09, 0.13, -0.15, 0.18, 0.09, 0.18, -0.07, 0.11,
  ])
  a.b[31].elements.splice(0, 7, 0.13, -0.16, 0.08, 0.11, 0.05, -0.02, 0.12)
}

// The light green star sits above the broad end, turned towards
// the seated profile. The white strokes fan apart towards the sides.
const wide = 0.154
const tall = 0.18
const girth = (h) => wide * (1 + 0.095 * h)
function berry(w) {
  const m = new Model(w, 1233, 615, 'Земляника в ладонях')
  const n = w.cpu ? 40 : 72
  const point = (a, b) => {
    const h = Math.sin(b)
    const r = girth(h) * Math.cos(b)
    return [r * Math.sin(a), tall * h, r * Math.cos(a)]
  }
  rings(
    m,
    n / 2 + 1,
    n,
    (i, a) => point(a, Math.PI * ((2 * i) / n - 0.5)),
    (x, y, z) => {
      const stroke = 0.053 * Math.sin(129 * x + 58 * z - 19 * y)
      const glow = bell((y - 0.054) / 0.083) * bell((z - 0.056) / 0.122)
      return color(0x791812).lerp(color(0xd63c1b), clamp(0.33 + 1.85 * y + 0.31 * glow + stroke, 0, 1))
    }
  )
  const rotation = new Euler(0, 0, 0, 'YXZ')
  const frame = new Matrix4()
  for (let i = 0; i < 8; i++) {
    const latitude = (i - 3.5) * 0.298
    const count = Math.round(22 * Math.cos(latitude))
    for (let j = 0; j < count; j++) {
      const a = (TAU * (j + 0.49 * i + 0.11 * Math.sin(i + 7 * j))) / count
      const b = latitude + 0.029 * Math.cos(i - 12 * j)
      const slant = 0.34 + 0.39 * Math.cos(a) + 0.14 * Math.sin(j * 11)
      const at = point(a, b)
      const tilt = -Math.atan2(wide * (Math.sin(b) - 0.095 * Math.cos(2 * b)), tall * Math.cos(b))
      frame.makeRotationFromEuler(rotation.set(tilt, a, slant)).setPosition(...at)
      const seed = m.oval(
        [0, 0, 0],
        [0.0031, 0.0074, b < -0.19 ? 0.00138 : 0.0019],
        i % 3 ? 0xffe6ac : 0xffcd82,
        [],
        w.cpu ? 6 : 8
      )
      if (b < -0.19) seed.translate(0, 0, -0.00105)
      seed.applyMatrix4(frame)
    }
  }
  for (let j = 0; j < 9; j++) {
    const a = (j * TAU) / 9
    const leaf = []
    for (let i = 0; i <= 8; i++) {
      const t = i / 8
      const r = (0.069 + 0.022 * Math.sin(j * 14)) * t
      const angle = a + 0.33 * t * t
      leaf.push([
        r * Math.sin(angle),
        tall - 2.91 * r * r + 0.016 * Math.sin(Math.PI * t) + 0.011 * t * Math.cos(4 * j),
        r * Math.cos(angle),
        0.0008 + 0.015 * Math.sin(Math.PI * t),
        0.004 - 0.003 * t,
      ])
    }
    sweep(m, leaf, j % 2 ? 0x9c9b41 : 0xb4ae52, 8, [0, 1, 0])
  }
  m.curl(
    [
      [0, 0.169, 0],
      [0, 0.195, 0],
      [0.004, 0.207, -0.012],
    ],
    [0.013, 0.009, 0.003],
    0x787730,
    9,
    7
  )
  return m.place()
}

// Bend the pads around the rind once in grip space. Keep the thicker
// thumb and the backs of the knuckles clear of the contact surface.
function cup(o, arm, grip) {
  const { position, joints } = o.geometry.attributes
  const { wrist, elbow, d, id } = arm
  const base = new Vector3(...wrist)
  const along = base
    .clone()
    .sub(new Vector3(...elbow))
    .normalize()
  const normal = new Vector3(-d, 0, 0.18)
  normal
    .addScaledVector(along, -along.dot(normal))
    .normalize()
    .applyAxisAngle(along, -0.07 * d)
  const across = normal.clone().cross(along).multiplyScalar(-d)
  const inverse = grip.clone().invert()
  const p = new Vector3()
  for (let i = 0; i < position.count; i++) {
    if (joints.getX(i) !== id + 2) continue
    p.fromBufferAttribute(position, i).sub(base)
    const u = p.dot(along)
    const t = smoothstep(u, 0.001, 0.043)
    if (!t) continue
    const v = p.dot(across)
    const thumb =
      smoothstep(-v, 0.033, 0.049) * smoothstep(u, 0.051, 0.092) * (1 - smoothstep(u, 0.113, 0.132))
    const pad = 0.023 - 0.01 * smoothstep(u, 0.054, 0.1) + 0.01 * smoothstep(u, 0.108, 0.153)
    const depth = Math.max(0.00081, pad + 0.027 * thumb - p.dot(normal))
    p.add(base).applyMatrix4(grip)
    p.y /= tall
    const r = girth(p.y)
    p.x /= r
    p.z /= r
    p.setLength(lerp(p.length(), 1 + depth / wide, t))
    p.x *= girth(p.y)
    p.z *= girth(p.y)
    p.y *= tall
    p.applyMatrix4(inverse)
    position.setXYZ(i, p.x, p.y, p.z)
  }
}

function stance(w, o, waist) {
  const a = o.actor
  const fixed = a.b.map(() => new Matrix4())
  const { position, joints } = o.geometry.attributes
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const feet = [[], []]
  for (let i = 0; i < position.count; i++) {
    const j = joints.getX(i)
    if (j === 21 || j === 24) feet[(j - 21) / 3].push(i)
  }
  const p = new Vector3()
  const up = new Vector3(0, 1, 0)
  // The back foot is hidden in the grass. Let it take the uphill
  // slope, with the near knee following the long descending shin.
  a.fitGround = () => {
    o.position.y = ground(o.position.x, o.position.z) - 0.146
    o.updateWorldMatrix(true, false)
    pivot(fixed[1], fixed[0], waist, 0.205)
    for (const [i, { ankle, hip, knee, thigh, d }] of a.body.legs.entries()) {
      const foot = fixed[thigh + 2]
      const x = waist[0] + d * 0.155
      const z = i ? -0.212 : 0.319
      const yaw = i ? 0.31 : 0.061
      const groundAt = (dx, dz) => {
        p.set(dx, 0, dz).applyAxisAngle(up, yaw)
        p.set(p.x + x, 0, p.z + z).applyMatrix4(o.matrixWorld)
        return ground(p.x, p.z)
      }
      const pitch = Math.atan2(groundAt(0, -0.04) - groundAt(0, 0.16), 0.2 * o.scale.y)
      const roll = Math.atan2(groundAt(0.05, 0) - groundAt(-0.05, 0), 0.1 * o.scale.y)
      pivot(foot, fixed[0], ankle, pitch, yaw, roll, x - ankle[0], 0, z - ankle[2])
      let gap = Infinity
      for (const j of feet[i]) {
        p.fromBufferAttribute(position, j).applyMatrix4(foot).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, p.y - ground(p.x, p.z))
      }
      foot.elements[13] += (0.003 - gap) / o.scale.y
      plant(fixed, thigh, hip, knee, ankle, fixed[1], foot, [0.21 * d, 0, 1], true)
    }
  }
  a.fitGround()
  return fixed
}

export function orchardBerry(w, o) {
  study(w, o)
  const a = o.actor
  const { b, body } = a
  const { arms, face, hips, pelvis } = body
  o.scale.setScalar(1.81)
  o.rotation.set(0, 1.109, 0)
  o.position.set(X(1225), 0, Z(612))
  const block = w.blocks?.[a.collider]
  if (block) {
    block[0] = o.position.x
    block[1] = o.position.z
    block[2] = 0.133 * o.scale.x
  }
  const waist = [hips, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = [x, y - 0.117, z - 0.031]
  const fixed = stance(w, o, waist)
  const grips = [
    palmTarget(arms[0], -0.07, [-0.153, -0.067, -0.088], [0.31, -0.53, 0.78], [0.78, 0.61, 0.22]),
    palmTarget(arms[1], -0.07, [0.115, -0.153, -0.031], [-0.55, -0.25, 0.81], [-0.48, 0.87, 0.01]),
  ]
  arms.forEach((arm, i) => cup(o, arm, grips[i]))
  const poles = [
    [-1.06, -0.21, -1],
    [0.27, -0.21, -1],
  ]
  const rolls = arms.map((arm) => armRoll({ shoulder: arm.elbow, elbow: arm.wrist }, -0.57 * arm.d))
  const centre = [0, 0, 0]
  const held = new Matrix4()
  const inverse = new Matrix4()
  const visitor = new Vector3()
  const fruit = berry(w)
  fruit.matrixAutoUpdate = false
  o.add(fruit)
  function pose(actor, t, eye) {
    const s = t % period
    const look = pulse(s, 1.23, 1.57, 3.08, 3.69)
    const nod = pulse(s, 1.61, 2.56, 2.95, 4.27)
    const offer = pulse(s, 3.28, 5.19, 7.06, 10.73)
    const sigh = pulse(s, breathAt - 0.39, breathAt + 0.08, breathAt + 0.49, breathAt + 1.41)
    const settle = pulse(s, 12.01, 13.86, 14.55, 17.46)
    const air = 0.52 * Math.sin((4 * TAU * s) / period) + 0.29 * offer - 0.52 * sigh
    b[31].elements[7] = air
    b[1].copy(fixed[1])
    for (let i = 19; i <= 24; i++) b[i].copy(fixed[i])
    pivot(b[2], b[1], waist, 0.425 + 0.039 * offer - 0.023 * settle - 0.011 * air, -0.043, -0.033)
    pivot(
      held,
      b[0],
      centre,
      0.364 + 0.068 * offer,
      0.02,
      0.19,
      -0.021,
      0.882 + 0.061 * offer - 0.024 * settle + 0.004 * air,
      0.459 + 0.095 * offer - 0.017 * settle
    )
    for (const [i, { id, shoulder, elbow, wrist, finger }] of arms.entries()) {
      b[id + 2].multiplyMatrices(held, grips[i])
      plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], poles[i], true)
      b[id + 1].multiply(rolls[i])
      b[finger].copy(b[id + 2])
    }
    const elapsed = eye ? t - (actor.noticedAt ?? -20) : -1
    const glance = pulse(elapsed, 0.035, 0.25, 1.07, 1.76)
    const turn = pulse(elapsed, 0.21, 0.61, 1.26, 2.05)
    const pitch = 0.093 + 0.26 * nod + 0.011 * offer + 0.072 * settle
    const yaw = -0.222 + 0.087 * offer
    const tilt = -0.16 + 0.045 * settle
    pivot(b[3], b[2], neck, pitch, yaw, tilt)
    let vx = 0,
      vy = 0
    if (glance || turn) {
      inverse.copy(o.matrixWorld).multiply(b[3]).multiply(face.frame).invert()
      visitor.copy(eye).applyMatrix4(inverse)
      vx = clamp(Math.atan2(visitor.x, visitor.z), -0.89, 0.89)
      vy = clamp(Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)), -0.81, 0.71)
      pivot(b[3], b[2], neck, pitch - 0.27 * turn * vy, yaw + 0.35 * turn * vx, tilt)
    }
    const blink = (at) => pulse(s, at, at + 0.081, at + 0.13, at + 0.29)
    expression(
      b,
      face,
      Math.max(blink(2.91), blink(6.08), blink(11.23), blink(15.71)),
      lerp(0.32 - 0.21 * look - 0.23 * offer, vx, glance),
      lerp(-0.61 - 0.34 * look + 0.17 * offer, vy, glance),
      0.19 + 0.14 * offer,
      0.081 + 0.12 * offer,
      0.11 + 0.28 * sigh + 0.038 * air,
      0.14 + 0.13 * nod
    )
  }
  a.update = pose
  pose(a, 0)
  fitEggShoulders(o, w.cpu ? 14 : 21)
  supportedPose(w, a, () => {}, [1, -0.07, 0.0, -0.032, -0.028])
  // Both palms share the same rigid frame. Read the restored wrist
  // after clearance rather than moving the fruit ahead of the fingers.
  const fromRight = grips[0].clone().invert()
  function follow() {
    fruit.matrix.multiplyMatrices(b[15], fromRight)
    fruit.matrixWorldNeedsUpdate = true
  }
  w.afterHands.push(follow)
  follow()
}
