import { MathUtils, Quaternion, Vector3 } from 'three'
import { cuts } from '../../foley.js'
import { color, fb } from '../../paint.js'
import { setHair } from '../procession/portrait.js'
import { kneePads } from '../retinue/ground.js'
import { pulse } from '../rig.js'

const role = {
  name: 'Прачка в тени откоса',
  build: [0.46, -0.12, 0.15, 0.15],
  face: [0.22, -0.39, 0.41, -0.38, -0.25, 0.21, 0.12, -0.23],
  tones: [-0.66, -0.28, -0.79, 0.41, 0.72],
  look: 0.12,
  pitch: 0.73,
  brace: 0.53,
  voice: 'sigh',
  rate: 0.91,
  breath: 3.32,
}

export default role

const { euclideanModulo, smoothstep } = MathUtils
const blend = (x, y, sx, sy) => Math.exp(-((x / sx) ** 2) - (y / sy) ** 2)
const ochre = color(0xb78160)
const copper = color(0x9d5e41)
const umber = color(0x694735)
const light = color(0xd4a47d)
const ash = color(0x706459)
const sepia = color(0x302820)
const hairLight = color(0x775541)
const [, sighLength, contour] = cuts.sigh

// Match the spatial player's 180 ms fade in the original sample's time.
const sigh = contour.map(
  (level, i) => level * MathUtils.clamp((sighLength - i / 20) / (0.18 * role.rate), 0, 1)
)

function portrait(a, bone, p, pigment, dye) {
  const { x, y, z } = p.applyMatrix4(a.b[29])
  const side = Math.abs(x)
  const front = smoothstep(z, 0.25, 0.61)
  const brush = fb(29 * x + 9 * z, 18 * y - 6 * x)
  const cheek = front * blend(side - 0.375, y + 0.162 + 0.13 * x, 0.136, 0.112)
  const hollow = front * blend(side - 0.403, y + 0.344 + 0.16 * x, 0.133, 0.104)
  const socket = front * blend(side - 0.271, y + 0.055, 0.163, 0.096)
  const nose = front * blend(x + 0.021 * y, y + 0.17, 0.071, 0.192)
  const chin = front * blend(x, y + 0.68, 0.218, 0.086)
  p.z += 0.034 * cheek - 0.02 * hollow + 0.024 * nose + 0.022 * chin
  if (bone === 3 || (bone >= 7 && bone <= 11)) {
    pigment
      .lerp(copper, 0.12 + 0.19 * cheek + 0.16 * brush)
      .lerp(ash, 0.19 * socket + 0.14 * hollow)
      .lerp(light, (0.28 * cheek + 0.2 * nose + 0.14 * chin) * (0.68 + 0.4 * brush))
      .multiplyScalar(1 - 0.17 * socket - 0.12 * hollow)
  }
  if (bone === 3) {
    // Sweep the part over one temple and bring the heavier locks
    // together low at the nape. Both relief and pigment use this surface.
    const angle = Math.atan2(x, z + 0.073)
    const forward = Math.cos(angle)
    const spread = Math.sin(angle)
    const radius = smoothstep(Math.hypot(x, z + 0.073), 0.15, 0.49)
    const sweep = angle + 0.34 * Math.sin(angle - 0.77) * (1.08 - y)
    const locks = radius * Math.sin(26 * sweep + 4.8 * y + 0.73 * Math.sin(7 * sweep))
    const temple = blend(Math.abs(spread) - 0.64, forward - 0.74, 0.32, 0.35)
    const point = blend(spread + 0.15, forward - 1, 0.29, 0.22)
    const rim = 0.12 + 0.299 * forward + 0.14 * temple - 0.12 * point + 0.053 * spread + 0.022 * locks
    const ear = smoothstep(side, 0.619, 0.752) * (1 - smoothstep(y, 0.045, 0.239))
    const cover = smoothstep(y - rim, -0.065, 0.038) * (1 - ear)
    const crown = smoothstep(y, 0.53, 0.87)
    const gather = (1 - smoothstep(z, -0.47, -0.24)) * blend(x + 0.103, y + 0.122, 0.26, 0.244)
    const part = blend(x + 0.131 + 0.18 * (y - 0.55), y - 0.645, 0.021, 0.25)
    dye
      .copy(sepia)
      .lerp(hairLight, 0.12 + 0.215 * brush + 0.067 * locks + 0.056 * crown)
      .lerp(ash, 0.22 * part * radius)
    pigment.lerp(dye, cover)
    const lift = cover * radius * (0.017 + 0.007 * locks)
    p.x += lift * spread
    p.y += 0.019 * crown - 0.045 * gather * cover
    p.z += lift * forward - 0.23 * gather * cover
  }
  p.applyMatrix4(a.b[28])
}

function trunk(body, p, pigment) {
  const { x, y, z } = p
  const c = Math.cos(body.theta)
  const s = Math.sin(body.theta)
  const h = c * (y - body.pelvis) + s * z - x * body.dip
  const depth = c * z - s * (y - body.pelvis) + x * Math.sin(body.yaw)
  const front = smoothstep(depth, 0.033, 0.116)
  const back = 1 - smoothstep(depth, -0.106, -0.034)
  const side = Math.abs(x)
  const stroke = fb(x * 37 + 11 * h, h * 21 + 14 * depth)
  const blade = back * blend(side - 0.086 - 0.26 * (h - 0.421), h - 0.43 + 0.19 * x, 0.058, 0.094)
  const spine = back * blend(x - 0.026 * h, h - 0.328, 0.022, 0.187)
  const flank = back * blend(side - 0.099, h - 0.226 - 0.19 * x, 0.052, 0.113)
  const pelvis = back * blend(side - 0.082, h - 0.072 + 0.21 * x, 0.058, 0.081)
  const fold = front * blend(side - 0.079, h - 0.197 + 0.31 * side, 0.096, 0.038)
  const collar = front * blend(side - 0.101, h - 0.496 - 0.16 * side, 0.066, 0.03)
  const contour = 0.0045 * spine - 0.009 * blade + 0.003 * flank - 0.006 * pelvis - 0.006 * fold
  p.z += c * contour
  p.y -= s * contour
  pigment
    .lerp(ochre, 0.18 + 0.14 * stroke)
    .lerp(light, (0.35 * blade + 0.17 * pelvis + 0.2 * collar) * (0.68 + 0.46 * stroke))
    .lerp(ash, 0.21 * spine + 0.19 * flank + 0.21 * fold)
    .multiplyScalar(1 - 0.19 * spine - 0.11 * fold)
}

function limb(body, bone, p, pigment) {
  const { x, y, z } = p
  const arm = bone < 19 || bone >= 25
  const stroke = fb(31 * x + 21 * z, 26 * y - 7 * z)
  if (arm) {
    const {
      elbow: [ex, ey, ez],
      wrist: [wx, wy, wz],
      d,
    } = body.arms[Number(bone === 26 || (bone >= 16 && bone <= 18))]
    const elbow = blend(x - ex, y - ey, 0.072, 0.046)
    const ridge = blend(x - wx - d * 0.021, z - wz + 0.48 * (wy - y), 0.044, 0.04)
    const hands = Number(bone === 15 || bone === 18 || bone >= 25)
    const wrist = blend(y - wy, z - wz, 0.054, 0.047)
    pigment
      .lerp(umber, 0.12 + 0.16 * stroke + 0.19 * wrist)
      .lerp(copper, (0.28 * elbow + 0.21 * hands) * (0.75 + 0.4 * stroke))
      .lerp(light, 0.23 * ridge * (0.81 + 0.38 * stroke))
  } else {
    const {
      knee: [, ky, kz],
      ankle: [, ay, az],
    } = body.legs[Number(bone >= 22)]
    const knee = blend(y - ky, z - kz, 0.075, 0.069)
    const shin = blend(y - 0.066, z - 0.5 * (az + kz), 0.046, 0.133)
    const heel = blend(y - ay, z - az, 0.069, 0.082)
    const low = 1 - smoothstep(y, 0.026, 0.108)
    pigment
      .lerp(copper, 0.35 * knee + 0.23 * heel)
      .lerp(ash, low * (0.32 + 0.2 * stroke))
      .lerp(light, 0.13 * shin * (0.8 + 0.48 * stroke))
      .multiplyScalar(1 - 0.15 * low)
  }
}

function fairArms(a, g) {
  const { position, joints } = g.attributes
  const points = new Map()
  const p = new Vector3()
  for (const { id, shoulder, elbow } of a.body.arms) {
    const socket = new Vector3().fromArray(shoulder)
    const hinge = new Vector3().fromArray(elbow)
    for (let i = 0; i < position.count; i++) {
      const j = joints.getX(i)
      if (j !== 2 && j !== id && j !== id + 1) continue
      p.fromBufferAttribute(position, i)
      const neck = p.distanceTo(socket)
      const bend = j === 2 ? Infinity : p.distanceTo(hinge)
      const gain = Math.max(
        0.64 * (1 - smoothstep(neck, 0.043, 0.114)),
        0.57 * (1 - smoothstep(bend, 0.037, 0.073))
      )
      if (gain > 0) points.set(i, { gain, sum: new Vector3(), adjacent: new Set() })
    }
  }
  for (let i = 0; i < g.index.count; i += 3) {
    for (let j = 0; j < 3; j++) {
      const point = points.get(g.index.getX(i + j))
      if (point) {
        point.adjacent.add(g.index.getX(i + ((j + 1) % 3)))
        point.adjacent.add(g.index.getX(i + ((j + 2) % 3)))
      }
    }
  }
  // Fair the inside of the two bends before opening the longer arm.
  // The ring near the wrist and the edge of the clavicle stay in place.
  for (let pass = 0; pass < 5; pass++) {
    for (const point of points.values()) {
      point.sum.setScalar(0)
      for (const i of point.adjacent) point.sum.add(p.fromBufferAttribute(position, i))
      if (point.adjacent.size) point.sum.divideScalar(point.adjacent.size)
    }
    for (const [i, point] of points) {
      if (!point.adjacent.size) continue
      p.fromBufferAttribute(position, i).lerp(point.sum, point.gain)
      position.setXYZ(i, p.x, p.y, p.z)
    }
  }
}

function model(a) {
  const g = a.o.geometry.clone()
  const { position, joints, color: pigment } = g.attributes
  const p = new Vector3()
  const tint = ochre.clone()
  const dye = sepia.clone()
  let eyes = false
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    const neck = bone === 3 && joints.getY(i) === 2
    eyes ||= bone === 4
    if (eyes && neck) continue
    p.fromBufferAttribute(position, i)
    tint.fromBufferAttribute(pigment, i)
    if (bone >= 3 && bone <= 12 && !neck) portrait(a, bone, p, tint, dye)
    else if (bone < 3 || neck) trunk(a.body, p, tint)
    else limb(a.body, bone, p, tint)
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, tint.r, tint.g, tint.b)
  }
  fairArms(a, g)
  setHair(a, g)
}

export function hollow(w, o, guard) {
  const a = o.actor
  const { b, body, character } = a
  const [period, at] = character.cue
  model(a)
  kneePads(a, w.ground)
  // Look up the slope when the spear guard comes into view. The other
  // hand stays lower, with the palm still facing the earth.
  a.focusTarget = guard
  a.restBend = 0.38
  a.restPitch = 0.22
  a.restYaw = -0.34
  a.restTilt = 0.05
  a.pitch = 0.39
  a.yaw = 0.24
  character.clutch = 0.32
  character.envelope = sigh
  a.elbowDirection = { '-1': [-0.78, -0.31, -0.53], 1: [0.76, -0.52, -0.31] }

  const turn = new Quaternion()
  const roll = new Quaternion()
  const aim = new Vector3()
  const seat = new Vector3()
  const offset = new Vector3()
  const rest = body.arms.map(({ wrist, knuckle }) =>
    new Vector3().fromArray(knuckle).sub(offset.fromArray(wrist)).normalize()
  )
  let catchBreath = 0
  let reach = 0
  let release = 0
  a.carry = (side, wrist, target) => {
    if (side < 0) {
      seat.set(-0.285 + 0.013 * release, 0.081 + 0.027 * reach, 0.397 + 0.077 * reach)
      aim.set(-0.112, -0.67 + 0.29 * reach, 0.75)
    } else {
      seat.set(0.23 + 0.035 * catchBreath, 0.213 + 0.084 * catchBreath, 0.34 - 0.033 * release)
      aim.set(-0.31 - 0.23 * catchBreath, -0.61 + 0.56 * catchBreath, 0.73)
    }
    // These coordinates share the upper body's rotation about the hips.
    // Keep the opposite hand on its own side of the ribs through the turn.
    seat.y += body.pelvis
    aim.normalize()
    turn.setFromUnitVectors(rest[Number(side > 0)], aim)
    turn.premultiply(
      roll.setFromAxisAngle(aim, side < 0 ? -0.27 - 0.18 * reach : 0.31 + 0.53 * catchBreath)
    )
    seat.sub(offset.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }

  a.study = (t) => {
    const beat = euclideanModulo(t - at + 3, period) - 3
    const listen = pulse(beat, -1.82, -0.89, 0.27, 1.94)
    const intake = pulse(beat, -0.85, -0.31, -0.05, 0.47)
    const airtime = sighLength / character.rate
    release = pulse(beat, 0.08, 0.61, 0.9 * airtime, airtime + 0.54)
    const lower = pulse(beat, 0.72, 1.53, 1.89, 2.76)
    catchBreath = pulse(beat, -1.03, -0.31, 0.27, 1.29)
    reach = pulse(beat, 0.37, 1.22, 1.63, 2.58)
    return {
      fix: 0.79 * listen,
      yaw: 0.074 * listen - 0.05 * lower,
      pitch: -0.097 * intake + 0.09 * lower,
      tilt: -0.049 * catchBreath + 0.021 * release,
      incline: -0.038 * intake + 0.044 * release,
      breath: 0.38 * intake - 0.39 * release,
      brow: 0.215 * listen + 0.09 * intake - 0.23 * release,
      smile: -0.14 * catchBreath - 0.11 * release,
      squint: 0.083 * listen + 0.25 * release,
      part: 0.097 * intake,
      blink: 0.42 * pulse(beat, 1.02, 1.36, 1.46, 1.79),
      leftCurl: -0.19 * reach,
      rightCurl: 0.23 * catchBreath - 0.094 * release,
    }
  }
}
