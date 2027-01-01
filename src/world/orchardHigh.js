import { casting } from './cast.js'
import { nativePalm } from './nativeHand.js'
import { MathUtils, Matrix4, Vector3 } from 'three'
import { color, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { fitEggShoulders } from './eggShoulders.js'
import { armRoll } from './fairShoulders.js'
import { digit } from './extremities.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { X, Z, height } from './map.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { assign, pivot, pulse } from './rig.js'
import { rings, sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const skin = 0xddcda8
const period = 19
const breathAt = 6.17
const { clamp, smoothstep } = MathUtils
const bell = (x) => Math.exp(-x * x)

// Tiles 139 and 155. The open palm is on the low side. Reverse the private
// reach pose before fitting the head, keeping the raised armpit continuous.
function rightReach(w, a) {
  const reference = portraitRig(w, a, 2, false, 'reach')
  const g = reference.geometry
  g.scale(-1, 1, 1)
  const tri = g.index.array
  for (let i = 0; i < tri.length; i += 3) [tri[i + 1], tri[i + 2]] = [tri[i + 2], tri[i + 1]]
  const body = reference.actor.body
  for (const key of ['hips', 'yaw', 'dip']) body[key] *= -1
  for (const arm of body.arms) {
    arm.d *= -1
    for (const p of [arm.shoulder, arm.elbow, arm.wrist, arm.knuckle]) p[0] *= -1
  }
  for (const leg of body.legs) {
    leg.d *= -1
    for (const p of [leg.hip, leg.knee, leg.ankle]) p[0] *= -1
  }
  return reference
}

// In palm space the four pads curl around the far side of the fruit.
// The opposing thumb leaves its ochre-red face and the two flecks visible.
function appleHand(m, arm) {
  const start = m.shapes.length
  const cy = 0.102,
    cz = 0.065,
    radius = 0.045
  const palm = color(skin),
    warm = color(0xb67754)
  sweep(
    m,
    [
      [0, -0.017, 0, 0.021, 0.018],
      [0, 0.005, 0.001, 0.025, 0.021],
      [0.001, 0.025, 0.003, 0.031, 0.02],
      [0.002, 0.054, 0.003, 0.038, 0.018],
      [0.001, 0.076, 0.004, 0.04, 0.016],
      [0.001, 0.087, 0.005, 0.034, 0.012],
      [0.002, 0.095, 0.006, 0.02, 0.007],
      [0.002, 0.098, 0.006, 0.001, 0.001],
    ],
    (x, y, z) => palm.clone().lerp(warm, 0.13 + 3 * z + 0.12 * bell((y - 0.047) / 0.012)),
    16
  )
  nativePalm(m.shapes[start], casting(m), 16, arm.d)
  for (let i = 0; i < 4; i++) {
    const x = 0.028 - i * 0.0187
    const size = [0.0107, 0.011, 0.0102, 0.009][i]
    digit(
      m,
      (t) => {
        const u = x * (0.83 + 0.42 * smoothstep(t, 0, 0.47))
        const angle = -0.49 + t * [2.13, 2.01, 1.92, 1.83][i]
        const r = Math.sqrt((radius + size * (1.19 - 0.61 * t)) ** 2 - u * u)
        return [u, cy + r * Math.sin(angle), cz - r * Math.cos(angle) - 0.008 * bell(t / 0.19)]
      },
      size,
      skin,
      [0, 0, -1],
      0.86,
      1,
      i + 1
    )
  }
  digit(
    m,
    (t) => {
      const s = 1 - t
      return [
        0.017 * s ** 3 + 0.136 * s * s * t + 0.194 * s * t * t + 0.047 * t ** 3,
        0.023 * s ** 3 + 0.106 * s * s * t + 0.21 * s * t * t + 0.084 * t ** 3,
        0.005 * s ** 3 + 0.066 * s * s * t + 0.187 * s * t * t + 0.077 * t ** 3,
      ]
    },
    0.0145,
    skin,
    [1, 0, 0],
    0.86,
    1,
    0
  )
  const [x, y, z] = arm.wrist
  for (const g of m.shapes.slice(start)) g.translate(x, y, z)
  assign(m, start, arm.id + 2)
  arm.knuckle = [x, y + 0.077, z + 0.004]

  const fruit = m.shapes.length
  const rows = m.world.cpu ? 21 : 34
  const dark = color(0x752617),
    red = color(0xb74d20),
    light = color(0xffdc90)
  rings(
    m,
    rows,
    m.world.cpu ? 28 : 42,
    (i, a) => {
      const lat = (Math.PI * i) / (rows - 1)
      const v = -Math.cos(lat)
      const r = radius * Math.sin(lat) * (1 + 0.034 * v + 0.019 * Math.cos(5 * a + v))
      return [
        r * Math.cos(a),
        cy + radius * (v - 0.15 * Math.max(v, 0) ** 17 + 0.077 * Math.max(-v, 0) ** 12),
        cz - r * Math.sin(a),
      ]
    },
    (x, y, z) => {
      const u = x / radius,
        v = (y - cy) / radius,
        f = (z - cz) / radius
      const streak = Math.sin(Math.atan2(f, u) * 19 + v * 2.1)
      const shine =
        bell((v - 0.41) / 0.27) * bell((u + 0.22) / 0.115) +
        0.61 * bell((v - 0.49) / 0.14) * bell((u + 0.44) / 0.056)
      return dark
        .clone()
        .lerp(red, clamp(0.57 + 0.26 * v + 0.21 * f + 0.078 * streak, 0, 1))
        .lerp(light, 0.56 * shine * smoothstep(f, 0.27, 0.71) + 0.047 * bell((v - 0.77) / 0.21))
    }
  )
  m.curl(
    [
      [0, 0.139, cz],
      [0.002, 0.149, cz - 0.001],
      [0.008, 0.155, cz - 0.004],
    ],
    [0.003, 0.0026, 0.0018],
    0x64472a,
    8,
    7
  )
  for (const g of m.shapes.slice(fruit)) g.translate(x, y, z)
  assign(m, fruit, arm.finger)
  return new Vector3(x, y + cy, z + cz)
}

function study(w, o) {
  const a = o.actor
  const reference = rightReach(w, a)
  const body = reference.actor.body
  const raised = body.arms[1]
  const [x, y, z] = body.face.origin
  const m = new Model(w, a.u, a.v, 'У правой яблони · поднятый плод')
  portrait(m, [-x, y, z], 1, [0, 0, 0], { size: 0.129, wig: 0x3a2d24, length: 0.54, sitter: true, skin })
  const fruit = appleHand(m, raised)
  replacePortrait(w, o, m, body, { reference, arm: raised, skin, margin: 0.4 })
  const { face } = body
  Object.assign(face, { voice: ['sigh', 5.6, 0.057, period, 0.92], breathPeriod: period, breathAt })
  const { position, color: tint, joints } = o.geometry.attributes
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
        const comb = Math.sin(22 * x + 9 * y - 11 * z + 1.8 * Math.sin(5 * y + 6 * z))
        const nape = smoothstep(-y, 0.05, 0.82)
        p.y += nape * (0.07 + 0.029 * comb)
        p.z -= nape * 0.026
        const sheen = 0.83 + 0.13 * comb + 0.36 * smoothstep(y, -0.56, 0.83)
        r = sheen
        g = sheen * 1.05
        b = sheen * 1.09
      } else {
        const front = smoothstep(z, 0.22, 0.53)
        const socket = front * bell((Math.abs(x) - 0.266) / 0.164) * bell((y - 0.066) / 0.095)
        const cheek = front * bell((Math.abs(x) - 0.39) / 0.21) * bell((y + 0.225) / 0.173)
        const bridge = front * bell(x / 0.081) * bell((y + 0.126) / 0.21)
        const lip = front * bell((y + 0.496) / 0.06) * bell(x / 0.165)
        p.z += 0.025 * cheek + 0.037 * bridge
        p.x *= 1 - 0.085 * smoothstep(-y, 0.31, 0.95)
        r += 0.081 * cheek + 0.16 * lip + 0.095 * bridge - 0.26 * socket
        g += 0.065 * bridge - 0.32 * socket - 0.059 * lip
        b -= 0.08 * cheek + 0.26 * socket + 0.126 * lip
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
    } else if (bone <= 2 || (bone >= 19 && bone <= 24) || bone === 16 || bone === 17) {
      const h = p.y - body.pelvis
      const u = p.x - body.hips + 0.091 * h
      const brush = 0.022 * Math.sin(129 * u + 5 * h + 2 * Math.sin(31 * p.z + 13 * h))
      const shine = 0.102 * bell((u - 0.076) / 0.08) + brush
      const half = smoothstep(-u, -0.08, 0.16)
      const back = smoothstep(-p.z, 0.018, 0.089)
      const blade = back * bell((u + 0.079) / 0.044) * bell((h - 0.418) / 0.12)
      const ridge = back * bell(u / 0.019) * bell((h - 0.327) / 0.162)
      const value = shine + 0.12 * blade - 0.104 * ridge
      r += value - 0.21 * half
      g += value - 0.17 * half
      b += value - 0.083 * half
    }
    tint.setXYZ(i, tint.getX(i) * r, tint.getY(i) * g, tint.getZ(i) * b)
  }
  const { b } = a
  b[27].elements.splice(0, 8, 0.18, -0.16, 0.07, 0.04, 0.1, -0.19, 0.084, 0.06)
  b[30].fromArray([
    -0.16, -0.1, 0.25, 0.03, 0.068, 0.12, -0.09, 0.08, 0.16, 0.03, 0.14, 0.17, 0.07, -0.19, 0.31, 0.1,
  ])
  b[31].elements.splice(0, 7, -0.12, -0.08, -0.25, -0.17, 0.11, 0.12, 0.13)
  return fruit
}

// The far foot points toward the tree. Let the nearer knee soften
// independently, with both soles resting on the slope.
function bank(w, o) {
  const a = o.actor
  const { body, b } = a
  const { position, joints } = o.geometry.attributes
  const fixed = b.slice(0, 25).map(() => new Matrix4())
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const p = new Vector3(),
    up = new Vector3(0, 1, 0)
  const soles = [[], []]
  for (let i = 0; i < joints.count; i++) {
    const id = joints.getX(i)
    if (id === 21 || id === 24) soles[(id - 21) / 3].push(i)
  }
  const scale = o.scale.y
  const centre = new Vector3(body.hips * scale, 0, 0).applyQuaternion(o.quaternion)
  o.position.set(X(1359) - centre.x, 0, Z(627) - centre.z)
  const block = w.blocks?.[a.collider]
  if (block) {
    block[0] = o.position.x
    block[1] = o.position.z
    block[2] = 0.133 * scale
  }
  a.fitGround = () => {
    o.position.y = ground(o.position.x, o.position.z) + 0.01
    o.updateWorldMatrix(true, false)
    for (const [i, { hip, knee, ankle, thigh }] of body.legs.entries()) {
      const [x, z, yaw] = i ? [0.006, -0.08, -0.88] : [0.245, 0.089, 0.12]
      const at = new Vector3(x, ankle[1], z)
      const level = (u, v) => {
        p.set(u, 0, v).applyAxisAngle(up, yaw).add(at).applyMatrix4(o.matrixWorld)
        return ground(p.x, p.z)
      }
      const pitch = Math.atan2(level(0, -0.042) - level(0, 0.156), 0.198 * scale)
      const roll = Math.atan2(level(0.049, 0.048) - level(-0.049, 0.048), 0.098 * scale)
      const foot = pivot(
        fixed[thigh + 2],
        fixed[0],
        ankle,
        pitch,
        yaw,
        roll,
        x - ankle[0],
        0,
        z - ankle[2]
      )
      let gap = Infinity
      for (const j of soles[i]) {
        p.fromBufferAttribute(position, j).applyMatrix4(foot).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, p.y - ground(p.x, p.z))
      }
      foot.elements[13] += (0.003 - gap) / scale
      plant(fixed, thigh, hip, knee, ankle, fixed[1], foot, [Math.sin(yaw), 0, Math.cos(yaw)], true)
    }
  }
  a.fitGround()
  return fixed
}

export function orchardHigh(w, o) {
  const a = o.actor
  o.rotation.set(0, -0.32, 0, 'YXZ')
  o.scale.setScalar(1.62)
  const apple = study(w, o)
  const { body, b } = a
  const {
    face,
    hips,
    pelvis,
    arms: [low, high],
  } = body
  const waist = [hips, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = [x, y - 0.127, z - 0.032]
  const fixed = bank(w, o)
  const humerus = armRoll(low, 0.42)
  const forearm = armRoll({ shoulder: low.elbow, elbow: low.wrist }, 0.83)
  const open = palmTarget(low, 0.56, [0.338, 0.749, 0.053], [0.085, -1, 0.067], [-0.26, 0.06, -1])
  const wrist = new Vector3(),
    look = new Vector3(),
    inverse = new Matrix4(),
    local = new Matrix4()
  a.focusTarget = (out = new Vector3()) =>
    out.copy(apple).applyMatrix4(b[high.finger]).applyMatrix4(o.matrixWorld)
  function pose(actor, t, eye) {
    const s = t % period
    const lower = pulse(s, 2.31, 4.93, 6.74, 9.35)
    const inspect = pulse(s, 3.17, 5.77, 6.3, 8.55)
    const rest = pulse(s, 11.09, 12.88, 14.33, 16.87)
    const sigh = pulse(s, breathAt - 0.11, breathAt + 0.187, breathAt + 0.5, breathAt + 1.38)
    const air = 0.47 * Math.sin((4 * TAU * s) / period) + 0.32 * inspect - 0.45 * sigh
    b[31].elements[7] = air
    b[1].identity()
    for (let i = 19; i <= 24; i++) b[i].copy(fixed[i])
    pivot(
      b[2],
      b[1],
      waist,
      -0.09 + 0.064 * lower - 0.009 * air,
      -0.194 - 0.063 * inspect,
      -0.318 + 0.065 * lower + 0.024 * rest
    )
    // Measure the reach from the moving shoulder. Bring the fruit forward
    // to turn it in the light, then resume the high, nearly straight arm.
    wrist.fromArray(high.shoulder).applyMatrix4(b[2])
    wrist.x -= 0.108 + 0.045 * lower - 0.023 * inspect
    wrist.y += 0.536 - 0.139 * lower - 0.028 * rest
    wrist.z += 0.247 + 0.111 * lower + 0.018 * rest
    pivot(
      b[18],
      b[0],
      high.wrist,
      0.222 + 0.25 * lower,
      -0.19 + 0.49 * inspect - 0.173 * rest,
      0.229 - 0.16 * lower,
      wrist.x - high.wrist[0],
      wrist.y - high.wrist[1],
      wrist.z - high.wrist[2]
    )
    plant(b, 16, high.shoulder, high.elbow, high.wrist, b[2], b[18], [-0.62, -0.44, -0.78], true)
    b[high.finger].copy(b[18])
    pivot(b[15], open, low.wrist, 0.027 * inspect, 0.053 * rest, -0.073 * lower)
    b[15].elements[12] -= 0.024 * lower
    b[15].elements[14] -= 0.071 * lower - 0.037 * rest
    plant(b, 13, low.shoulder, low.elbow, low.wrist, b[2], b[15], [0.14, -0.12, -0.94], true)
    b[13].multiply(humerus)
    b[14].multiply(forearm)
    pivot(b[low.finger], b[15], low.knuckle, 0, 0.092 * lower, -0.061 * rest)

    const notice = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const glance = pulse(notice, 0.017, 0.21, 1.1, 1.88)
    const turn = pulse(notice, 0.18, 0.72, 1.25, 2.25)
    let yaw = -0.412 + 0.148 * lower - 0.069 * rest
    let pitch = -0.357 + 0.048 * lower - 0.01 * rest + 0.021 * sigh
    if (turn) {
      inverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
      look.copy(eye).applyMatrix4(inverse).sub(wrist.fromArray(face.origin))
      yaw += turn * clamp(Math.atan2(look.x, look.z) - yaw, -0.38, 0.86)
      pitch += turn * clamp(-Math.atan2(look.y, Math.hypot(look.x, look.z)) - pitch, -0.16, 0.74)
    }
    pivot(b[3], b[2], neck, pitch, yaw, -0.192 + 0.095 * inspect)
    inverse.multiplyMatrices(b[3], face.frame).invert()
    look.copy(apple).applyMatrix4(b[high.finger]).applyMatrix4(inverse)
    if (glance) {
      inverse.multiply(local.copy(o.matrixWorld).invert())
      wrist.copy(eye).applyMatrix4(inverse)
      look.lerp(wrist.normalize().multiplyScalar(look.length()), glance)
    }
    const scan = pulse(s, 2.19, 2.49, 3.1, 3.79) - pulse(s, 6.62, 6.93, 7.4, 8.06)
    const blink = (at) => pulse(s, at, at + 0.074, at + 0.119, at + 0.258)
    expression(
      b,
      face,
      Math.max(blink(1.56), blink(6.85), blink(10.24), blink(15.41)),
      clamp(1.57 * Math.atan2(look.x, look.z), -1, 1),
      clamp(1.87 * Math.atan2(look.y, Math.hypot(look.x, look.z)) - 0.094 * scan * (1 - glance), -1, 1),
      0.22 + 0.17 * lower + 0.09 * glance,
      0.064 + 0.13 * inspect,
      0.107 + 0.28 * sigh + 0.031 * air,
      0.041 + 0.12 * rest
    )
  }
  supportedPose(w, a, pose, [0, -0.08, 0.0, 0.004, -0.012])
  pose(a, 0)
  // Preserve painted eyelid normals when smoothing the shoulder joins.
  const { joints, normal } = o.geometry.attributes
  const eyelids = []
  for (let i = 0; i < joints.count; i++)
    if (joints.getY(i) >= 4 && joints.getY(i) <= 8)
      eyelids.push([i, normal.getX(i), normal.getY(i), normal.getZ(i)])
  fitEggShoulders(o, w.cpu ? 14 : 23, low)
  for (const [i, x, y, z] of eyelids) normal.setXYZ(i, x, y, z)
  return o
}
