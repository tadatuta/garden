import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { supportedPose } from './supportedPose.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { pivot, pulse } from './rig.js'

const { clamp, lerp, smoothstep } = MathUtils
const bell = (x) => Math.exp(-x * x)
const period = 23
const breathAt = 9.27

// Tile 186, lower row, between the two profiles. The brow catches a
// broken white stroke. Three darker waves curl back above the near ear.
function paint(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 0, true)
  const body = reference.actor.body
  const model = new Model(w, a.u, a.v, 'У сосуда · светлое лицо между профилями')
  const skin = 0xd4c9aa
  portrait(model, body.face.origin, 0, [0.058, 0.345, -0.093], {
    size: 0.175,
    length: 0.49,
    wig: 0x817154,
    skin,
    sitter: true,
  })
  replacePortrait(w, o, model, body, { reference, skin })
  const { face, pelvis } = body
  Object.assign(face, {
    voice: ['sigh', 5.71, 0.042, period, 0.93],
    breathAt,
    breathPeriod: period,
  })
  a.b[27].elements.splice(0, 8, 0.09, -0.16, 0.12, 0.03, 0.11, -0.19, 0.08, -0.16)
  a.b[30].fromArray([
    -0.08, -0.13, 0.03, 0.14, -0.11, 0.15, -0.23, 0.05, 0.03, 0.11, -0.12, 0.03, 0.13, 0.04, -0.14, 0.07,
  ])
  a.b[31].elements.splice(0, 7, -0.07, 0.04, 0.13, 0.03, -0.17, 0.09, -0.06)
  const { position, joints, color } = o.geometry.attributes
  const p = new Vector3()
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    p.fromBufferAttribute(position, i)
    let light,
      cool = 0
    if (bone >= 3 && bone <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      if (bone === 3 && joints.getY(i) === 2) {
        const front = smoothstep(z, 0.24, 0.62) * (1 - smoothstep(y, 0.55, 0.99))
        const sweep = smoothstep(-x, 0.37, 0.64) * bell((y - 0.34) / 0.29)
        const ridge = Math.cos(43 * (y - 0.36 * z - 0.47 * z * z))
        const tuck = smoothstep(-y, -0.41, 0.37)
        const side = smoothstep(Math.abs(x), 0.32, 0.69)
        p.x *= 1 - 0.095 * tuck
        p.y += 0.155 * front + 0.081 * sweep + 0.13 * tuck * side
        p.z -= 0.113 * front + 0.078 * sweep + 0.263 * tuck * side
        p.x -= sweep * (0.038 + 0.019 * ridge)
        light = 0.61 + 0.38 * smoothstep(y, -0.41, 0.74) + 0.45 * sweep * ridge + 0.15 * front
      } else {
        const front = smoothstep(z, 0.16, 0.56)
        const temple = front * bell((x + 0.41 + y * 0.073) / 0.089) * bell((y - 0.38) / 0.208)
        const socket = front * bell((Math.abs(x) - 0.25) / 0.192) * bell((y - 0.094) / 0.116)
        const ridge = front * bell((x + 0.014) / 0.072) * bell((y + 0.151) / 0.173)
        const chin = front * bell((x + 0.061) / 0.132) * bell((y + 0.775) / 0.081)
        const lip = front * bell(x / 0.203) * bell((y + 0.494) / 0.092)
        const shade = smoothstep(-x, 0.34, 0.67) + 0.56 * smoothstep(-y, 0.71, 0.97)
        p.y -= 0.034 * front * bell((y + 0.485) / 0.26)
        p.z += 0.037 * ridge + 0.023 * chin
        p.x *= 1 - 0.046 * smoothstep(-y, 0.25, 0.87)
        light = 1.02 + 0.34 * temple + 0.19 * ridge + 0.38 * chin - 0.31 * socket - 0.35 * shade
        cool = 0.27 * lip + 0.08 * temple + 0.046 * socket
        if (bone === 4) light += 0.47
        if (bone === 5 || bone === 6) {
          light *= 0.79
          cool = -0.068
        }
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
    } else {
      const h = p.y - pelvis
      const collar = bell((h - 0.505 - 0.193 * p.x) / 0.019) * bell((p.x - 0.108) / 0.085)
      const shade = smoothstep(h, 0.43, 0.615) * bell(p.x / 0.113)
      const brush = Math.sin(87 * p.x + 13 * p.z + 1.72 * Math.sin(h * 19))
      light = 0.61 + 0.34 * collar - 0.22 * shade + 0.027 * brush
      cool = 0.056 * shade
    }
    color.setXYZ(
      i,
      color.getX(i) * light,
      color.getY(i) * (light + 0.73 * cool),
      color.getZ(i) * (light + cool)
    )
  }
}

// The bank descends towards the parapet. Match each sole to its own
// slope and plant the forward heel before solving the two knees.
function stand(w, o) {
  const a = o.actor
  const { position, joints } = o.geometry.attributes
  const soles = [[], []]
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    if (bone === 21 || bone === 24) soles[(bone - 21) / 3].push(i)
  }
  const fixed = a.b.slice(0, 25).map(() => new Matrix4())
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const p = new Vector3()
  const scale = o.scale.y
  a.fitGround = () => {
    o.position.y = ground(o.position.x, o.position.z) - 0.012
    o.updateWorldMatrix(true, false)
    for (const [i, { hip, knee, ankle, thigh, d }] of a.body.legs.entries()) {
      const level = (x, z) =>
        ground(o.position.x + (ankle[0] + x) * scale, o.position.z + (ankle[2] + z) * scale)
      const pitch = Math.atan2(level(0, -0.046) - level(0, 0.16), 0.206 * scale)
      const roll = Math.atan2(level(0.043, 0.04) - level(-0.043, 0.04), 0.086 * scale)
      const foot = pivot(fixed[thigh + 2], fixed[0], ankle, pitch, d * 0.117, roll)
      let gap = Infinity
      for (const j of soles[i]) {
        p.fromBufferAttribute(position, j).applyMatrix4(foot).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, p.y - ground(p.x, p.z))
      }
      foot.elements[13] += (0.003 - gap) / scale
      plant(fixed, thigh, hip, knee, ankle, fixed[1], foot, [d * 0.117, 0, 1], true)
    }
  }
  a.fitGround()
  return fixed
}

export function jarCentre(w, o) {
  paint(w, o)
  const a = o.actor
  const { b, body } = a
  const { face, pelvis, hips, arms } = body
  o.rotation.set(0, 0, 0, 'YXZ')
  o.scale.setScalar(1.286)
  o.position.set(18.982, 0, 18.21)
  const block = w.blocks?.[a.collider]
  if (block) {
    block[0] = o.position.x + hips * o.scale.x
    block[1] = o.position.z
    block[2] = 0.15 * o.scale.x
  }
  const fixed = stand(w, o)
  const waist = [hips, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = [x, y - 0.117, z - 0.033]
  const visitor = new Vector3()
  const inverse = new Matrix4()
  function pose(actor, t, eye) {
    const s = t % period
    const glance = pulse(s, 2.12, 2.39, 5.16, 5.67)
    const turn = pulse(s, 2.37, 3.94, 5.51, 7.78)
    const sigh = pulse(s, breathAt - 0.37, breathAt, breathAt + 0.31, breathAt + 1.53)
    const down = pulse(s, 13.42, 13.68, 16.82, 17.11)
    const dip = pulse(s, 13.71, 15.73, 17.12, 19.44)
    const air = 0.46 * Math.sin((10 * Math.PI * s) / period) + 0.14 * turn - 0.39 * sigh
    b[31].elements[7] = air
    b[1].identity()
    for (let i = 19; i <= 24; i++) b[i].copy(fixed[i])
    pivot(b[2], b[1], waist, 0.013 + 0.019 * dip - 0.006 * air, 0.018 - 0.046 * turn)
    // Both hands are hidden behind the sill. Let the elbows hang, with
    // the right wrist just ahead of the forward thigh.
    for (const { id, d, shoulder, elbow, wrist, finger, knuckle } of arms) {
      pivot(b[id], b[2], shoulder, d < 0 ? -0.235 : -0.033, 0, d < 0 ? -0.122 : 0.029)
      pivot(b[id + 1], b[id], elbow, -0.162 - 0.041 * dip, 0, d < 0 ? 0.042 : 0.039)
      pivot(b[id + 2], b[id + 1], wrist, 0.178, 0, -d * 0.091)
      pivot(b[finger], b[id + 2], knuckle, 0, 0, -d * (0.087 + 0.073 * sigh))
    }
    const elapsed = eye ? t - (actor.noticedAt ?? -20) : -1
    const notice = pulse(elapsed, 0.02, 0.26, 1.12, 1.73)
    const follow = pulse(elapsed, 0.22, 0.69, 1.32, 2.24)
    const pitch = -0.079 * turn + 0.126 * dip + 0.034 * sigh
    const yaw = -0.344 * turn + 0.082 * dip
    const tilt = 0.097 * turn - 0.041 * dip
    pivot(b[3], b[2], neck, pitch, yaw, tilt)
    let across = 0,
      above = 0
    if (notice || follow) {
      inverse.copy(o.matrixWorld).multiply(b[3]).multiply(face.frame).invert()
      visitor.copy(eye).applyMatrix4(inverse)
      across = clamp(Math.atan2(visitor.x, visitor.z), -0.98, 0.86)
      above = clamp(Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)), -0.78, 0.79)
      pivot(b[3], b[2], neck, pitch - 0.2 * above * follow, yaw + 0.32 * across * follow, tilt)
    }
    const blink = (at) => pulse(s, at, at + 0.074, at + 0.134, at + 0.283)
    expression(
      b,
      face,
      Math.max(blink(2.32), blink(6.82), blink(9.94), blink(14.41), blink(20.5)),
      lerp(0.78 - 1.49 * glance - 0.42 * down, across, notice),
      lerp(0.03 + 0.33 * glance - 0.71 * down, above, notice),
      0.083 + 0.24 * turn - 0.135 * dip,
      0.04 + 0.15 * turn,
      0.047 + 0.028 * air + 0.36 * sigh,
      0.036 + 0.19 * dip
    )
  }
  a.update = pose
  supportedPose(w, a, () => {}, [0, -0.06, 0.002, 0.0, 0.016], [1, 0.18])
  pose(a, 0)
  return o
}
