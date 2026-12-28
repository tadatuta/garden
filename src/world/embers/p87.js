import { MathUtils, Object3D, Quaternion, Vector3 } from 'three'
import { cuts } from '../../foley.js'
import { color, fb } from '../../paint.js'
import { terrainY } from '../grove.js'
import { X, Z } from '../map.js'
import { setHair } from '../procession/portrait.js'
import { kneePads } from '../retinue/ground.js'
import { pulse } from '../rig.js'

const profile = {
  name: 'Писец на коленях у огня',
  build: [0.86, -0.76, -0.68, -0.41],
  face: [-0.62, -0.43, 0.83, 0.91, 0.74, 0.79, -0.58, -0.34],
  tones: [0.49, 0.21, 0.53, 0.28, 0.21],
  look: -0.34,
  pitch: 0.37,
  brace: 0.24,
  voice: 'groan',
  rate: 0.79,
  breath: 5.39,
}
export default profile

const { clamp, euclideanModulo, smoothstep } = MathUtils
const stroke = (x, y, width, height) => Math.exp(-((x / width) ** 2) - (y / height) ** 2)
const amber = color(0xd3a16d)
const clay = color(0xad7757)
const copper = color(0x9b5c42)
const umber = color(0x624a3b)
const ash = color(0x685e52)
const soot = color(0x393029)
const hair = color(0x75624c)

// The spatial mixer crops the sample and fades the last 180 ms of playback.
const groanLength = 0.864
const fade = Math.min(0.18 * profile.rate, 0.19 * groanLength)
const breath = cuts.groan[2].map((level, i) => level * clamp((groanLength - i / 20) / fade, 0, 1))

function backAndChest(p, paint, body, c, s) {
  const { x, y, z } = p
  const side = Math.abs(x)
  const h = c * (y - body.pelvis) + s * z - x * body.dip
  const depth = c * z - s * (y - body.pelvis) + x * Math.sin(body.yaw)
  const back = 1 - smoothstep(depth, -0.113, -0.038)
  const front = smoothstep(depth, 0.04, 0.12)
  const spine = back * stroke(x - 0.009 * Math.sin(11 * h), h - 0.315, 0.022, 0.192)
  const blade = back * stroke(side - 0.093 - 0.39 * (h - 0.38), h - 0.428 + 0.23 * x, 0.052, 0.089)
  const shoulder = back * stroke(side - 0.152, h - 0.457 + 0.21 * x, 0.048, 0.064)
  const waist = back * stroke(side - 0.073, h - 0.204, 0.042, 0.086)
  const crest = back * stroke(side - 0.115 - 0.23 * h, h - 0.056 + 0.12 * x, 0.063, 0.076)
  const ribs = front * stroke(side - 0.119, h - 0.291 + 0.42 * side - 0.12 * x, 0.06, 0.078)
  const collar = front * stroke(side - 0.089, h - 0.491 + 0.18 * side, 0.08, 0.026)
  const fold = front * stroke(side - 0.067, h - 0.154 + 0.31 * side + 0.13 * x, 0.12, 0.027)
  const brush = fb(30 * h + 12 * depth + 17 * x, 26 * x - 7 * h)
  const ribEdges = 0.76 + 0.24 * Math.sin(143 * (h + side * 0.35))
  const relief =
    -0.018 * blade -
    0.009 * shoulder -
    0.012 * crest +
    0.006 * spine +
    0.009 * waist +
    0.008 * ribs * ribEdges +
    0.009 * collar -
    0.007 * fold
  p.y -= s * relief
  p.z += c * relief
  paint
    .lerp(clay, 0.22 + 0.16 * brush)
    .lerp(
      amber,
      (0.42 * blade + 0.34 * shoulder + 0.36 * crest + 0.21 * ribs + 0.24 * collar) *
        (0.52 + 0.62 * brush)
    )
    .lerp(copper, 0.22 * crest * brush + 0.16 * fold)
    .lerp(umber, 0.25 * spine + 0.26 * waist + 0.31 * fold)
}

function head(p, paint, tint, joint) {
  const { x, y, z } = p
  const side = Math.abs(x)
  const front = smoothstep(z, 0.25, 0.63)
  const brush = fb(26 * x + 11 * z, 30 * y - 7 * x)
  const arch = front * stroke(side - 0.383, y + 0.168 + 0.12 * x, 0.16, 0.087)
  const socket = front * stroke(side - 0.285, y + 0.03 + 0.09 * x, 0.153, 0.079)
  const cheek = front * stroke(side - 0.419, y + 0.332 - 0.13 * x, 0.115, 0.112)
  const nose = front * stroke(x + 0.023 * (y + 0.1), y + 0.165, 0.088, 0.245)
  const crease = front * stroke(side - 0.185 + 0.42 * (y + 0.32), y + 0.389, 0.042, 0.099)
  const chin = front * stroke(x - 0.033, y + 0.671, 0.175, 0.092)
  p.z += 0.043 * arch - 0.02 * socket - 0.024 * cheek + 0.049 * nose - 0.013 * crease + 0.025 * chin
  p.y -= 0.02 * front * stroke(side - 0.157, y + 0.49 + 0.11 * x, 0.096, 0.067)
  if ((joint >= 4 && joint <= 6) || joint === 12) return
  paint
    .lerp(clay, 0.18 + 0.14 * brush)
    .lerp(amber, (0.39 * arch + 0.31 * nose + 0.22 * chin) * (0.61 + 0.5 * brush))
    .lerp(copper, 0.19 * arch + 0.19 * crease)
    .lerp(umber, 0.39 * socket + 0.34 * cheek + 0.21 * crease)
  if (joint !== 3) return

  // Break the short hairline over both temples, leaving the ear and brow in skin.
  const angle = Math.atan2(x, z + 0.09)
  const forward = Math.cos(angle)
  const outward = Math.sin(angle)
  const locks = Math.sin(38 * angle + 8 * y + 5 * Math.sin(angle - 0.32) * (y + 0.14) + 2 * brush)
  const temple = stroke(side - 0.536, y - 0.292, 0.113, 0.227) * Math.max(0, forward)
  const hairline = 0.29 + 0.357 * forward + 0.048 * outward + 0.071 * temple + 0.021 * locks
  const ear = smoothstep(side, 0.536, 0.729) * (1 - smoothstep(y, 0.028, 0.236))
  const cap = (1 - ear) * smoothstep(y - hairline, -0.063, 0.042)
  const lift = cap * (0.022 + 0.01 * locks + 0.012 * brush)
  p.x += outward * lift
  p.z += forward * lift
  p.y += 0.022 * cap * smoothstep(y, 0.45, 0.9)
  tint.copy(soot).lerp(hair, 0.16 + 0.27 * brush + 0.13 * locks + 0.19 * temple)
  paint.lerp(tint, cap)
  const beard = front * smoothstep(-y, 0.53, 0.79) * smoothstep(side, 0.11, 0.51)
  paint.lerp(ash, beard * (0.14 + 0.23 * brush))
}

function limbs(p, paint, joint, body) {
  const { x, y, z } = p
  const grain = fb(44 * x + 19 * z, 32 * y - 11 * z)
  paint.lerp(clay, 0.17 + 0.19 * grain)
  if (joint >= 19 && joint <= 24) {
    const {
      knee: [kx, ky, kz],
      ankle: [, , az],
    } = body.legs[Number(joint >= 22)]
    const knee = stroke(x - kx, y - ky + 0.012, 0.078, 0.072) * smoothstep(z - kz, 0.018, 0.089)
    const shin = stroke(x - kx + 0.018, y - ky + 0.038, 0.061, 0.055) * smoothstep(z, az, kz)
    const chalk = (1 - smoothstep(y, 0.018, 0.133)) * (0.42 + 0.48 * grain)
    paint
      .lerp(amber, 0.21 * shin + 0.16 * knee)
      .lerp(copper, 0.31 * knee)
      .lerp(ash, 0.55 * chalk)
    return
  }
  const {
    elbow: [ex, ey, ez],
    wrist: [wx, wy, wz],
    d,
  } = body.arms[Number(joint === 26 || (joint >= 16 && joint <= 18))]
  const cap = stroke(x - ex - 0.017 * d, y - ey, 0.059, 0.069)
  const ulna = stroke(x - wx - 0.029 * d, z - wz + 0.4 * (wy - y), 0.042, 0.066)
  const hand = joint === 15 || joint === 18 || joint >= 25
  const fingers = hand ? smoothstep(Math.hypot(x - wx, y - wy, z - wz), 0.07, 0.164) : 0
  paint
    .lerp(amber, (0.23 * cap + 0.24 * ulna) * grain)
    .lerp(copper, 0.24 * cap)
    .lerp(ash, 0.45 * fingers * grain)
}

function sculpt(a) {
  const skin = a.o.geometry.clone()
  const { position, joints, color: pigment } = skin.attributes
  const { body, b } = a
  const p = new Vector3()
  const paint = clay.clone()
  const tint = hair.clone()
  const c = Math.cos(body.theta)
  const s = Math.sin(body.theta)
  let eyes = false
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const nape = joint === 3 && joints.getY(i) === 2
    eyes ||= joint === 4
    if (eyes && nape) continue
    p.fromBufferAttribute(position, i)
    paint.fromBufferAttribute(pigment, i)
    if (joint < 3 || nape) backAndChest(p, paint, body, c, s)
    else if (joint <= 12) {
      head(p.applyMatrix4(b[29]), paint, tint, joint)
      p.applyMatrix4(b[28])
    } else limbs(p, paint, joint, body)
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, paint.r, paint.g, paint.b)
  }
  setHair(a, skin)
}

export function scribe(w, o) {
  const a = o.actor
  const { b, body, character } = a
  sculpt(a)
  kneePads(a, w.ground)
  o.rotation.y = -0.94
  a.restBend = 0.52
  a.restPitch = 0.43
  a.pitch = 0.29
  a.yaw = -0.14
  a.restYaw = -0.08
  a.restTilt = -0.04
  a.elbowDirection = { '-1': [-0.76, -0.62, -0.35], 1: [0.62, -0.76, -0.31] }
  character.clutch = 0.07
  character.envelope = breath

  // The eastern fire on the bank below the figure.
  const x = X(1768)
  const z = Z(302)
  a.focusTarget = new Vector3(x, terrainY(w.ground, x, z) + 0.83, z)

  const rest = body.arms.map(({ wrist, knuckle }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  const aim = new Vector3()
  const seat = new Vector3()
  const offset = new Vector3()
  const turn = new Quaternion()
  const roll = new Quaternion()
  let lift = 0
  let draw = 0
  let tighten = 0
  a.carry = (side, wrist, out) => {
    if (side < 0) {
      seat.set(-0.224 - 0.014 * tighten, 0.542 + 0.025 * draw, 0.363 - 0.035 * tighten)
      aim.set(0.04, -0.47, 0.88)
    } else {
      seat.set(0.199 - 0.014 * draw, 0.649 + 0.131 * lift, 0.498 - 0.074 * draw)
      aim.set(-0.18 + 0.13 * tighten, -0.2 + 0.74 * lift, 0.97)
    }
    aim.normalize()
    turn.setFromUnitVectors(rest[Number(side > 0)], aim)
    turn.premultiply(roll.setFromAxisAngle(aim, side < 0 ? -0.21 : -0.27 + 0.61 * lift))
    seat.sub(offset.fromArray(wrist).applyQuaternion(turn))
    out.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }

  const [period, at] = character.cue
  a.study = (t) => {
    const phase = euclideanModulo(t - at + 3, period) - 3
    const heat = pulse(phase, -2.42, -1.35, -0.52, 0.47)
    const intake = pulse(phase, -1.46, -0.51, -0.18, 0.21)
    const release = pulse(phase, 0.08, 0.52, 0.82, 1.26)
    const resettle = pulse(phase, 0.92, 1.52, 1.81, 2.92)
    lift = 0.78 * heat + 0.14 * intake
    draw = pulse(phase, -0.27, 0.37, 1.09, 1.98)
    tighten = 0.86 * release + 0.14 * resettle
    return {
      fix: 0.92 * heat,
      incline: -0.041 * intake + 0.037 * release,
      yaw: 0.061 * resettle - 0.057 * intake,
      pitch: -0.083 * heat + 0.09 * release,
      tilt: -0.047 * heat + 0.029 * resettle,
      brow: 0.22 * heat - 0.27 * release,
      squint: 0.25 * heat + 0.14 * release,
      breath: 0.35 * intake - 0.38 * release,
      part: 0.063 * intake,
      smile: -0.19 * release,
      blink: 0.47 * pulse(phase, 0.76, 1.13, 1.2, 1.57),
      leftCurl: 0.12 * tighten,
      rightCurl: -0.19 * lift + 0.18 * tighten,
    }
  }

  const anchor = new Object3D()
  anchor.name = 'Выдох · ' + o.name
  o.add(anchor)
  const mouth = new Vector3(0, -0.49, 0.73).multiplyScalar(body.face.h).applyMatrix4(body.face.frame)
  a.breathSource = {
    anchor,
    name: character.voice,
    cue: character.cue,
    pitch: character.rate,
    gain: 0.075,
  }
  ;(w.afterHands ??= []).push(() => {
    anchor.position.copy(mouth).applyMatrix4(b[11])
    anchor.updateWorldMatrix(true, false)
  })
}
