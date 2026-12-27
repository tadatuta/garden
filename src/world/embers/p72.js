import { MathUtils, Quaternion, Vector3 } from 'three'
import { cuts } from '../../foley.js'
import { color, fb } from '../../paint.js'
import { terrainY } from '../grove.js'
import { X, Z } from '../map.js'
import { setHair } from '../procession/portrait.js'
import { pulse, random } from '../rig.js'

export default {
  name: 'Красильщица у кромки воды',
  build: [0.34, 0.28, 0.51, 0.17],
  face: [0.42, -0.38, 0.67, -0.26, -0.19, 0.34, 0.53, -0.31],
  tones: [-0.83, 0.21, -0.98, 0.54, 0.68],
  look: 0.27,
  pitch: 0.93,
  brace: 0.87,
  voice: 'sigh',
  rate: 1.09,
  breath: 3.24,
}

const { smoothstep: smooth, lerp } = MathUtils
const dab = (x, y, sx, sy) => Math.exp(-((x / sx) ** 2) - (y / sy) ** 2)
const umber = color(0x624a3b)
const ochre = color(0xb2825c)
const lit = color(0xcb9b70)
const ash = color(0x6e6758)
const stain = color(0x634439)
const hairDark = color(0x2c241c)
const hairLight = color(0x665138)
const [, sighLength, sigh] = cuts.sigh

function model(a) {
  const { body, b, o } = a
  const g = o.geometry.clone()
  const { position, joints, color: pigment } = g.attributes
  const p = new Vector3()
  const dye = umber.clone()
  const hair = hairDark.clone()
  const c = Math.cos(body.theta)
  const s = Math.sin(body.theta)
  let eyes = false
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    const link = joints.getY(i)
    eyes ||= bone === 4
    if (eyes && bone === 3 && link === 2) continue
    dye.fromBufferAttribute(pigment, i)
    p.fromBufferAttribute(position, i)
    if (bone >= 3 && bone <= 12 && link !== 2) {
      const { x, y, z } = p.applyMatrix4(b[29])
      const side = Math.abs(x)
      const front = smooth(z, 0.29, 0.66)
      const cheek = front * dab(side - 0.405, y + 0.137 + 0.07 * x, 0.156, 0.131)
      const hollow = front * dab(side - 0.435, y + 0.355 + 0.08 * x, 0.121, 0.137)
      const eyelid = front * dab(side - 0.27, y + 0.034, 0.161, 0.085)
      const nose = front * dab(x + 0.007 + 0.022 * y, y + 0.137, 0.085, 0.231)
      const stroke = fb(22 * x + 5 * y, 21 * y - 8 * z)
      p.z += 0.017 * cheek - 0.014 * hollow + 0.015 * nose
      if (bone === 3 || bone >= 7)
        dye
          .lerp(umber, 0.13 + 0.14 * hollow + 0.08 * stroke)
          .lerp(lit, (0.36 * cheek + 0.14 * nose) * (0.7 + 0.63 * stroke))
          .lerp(ash, 0.16 * eyelid)
          .multiplyScalar(1 - 0.18 * eyelid - 0.1 * hollow)
      if (bone === 3) {
        // The dark mass follows the skull down to the nape. Two fine
        // changes in direction suggest hair swept back from a side part.
        const angle = Math.atan2(x, z + 0.045)
        const facing = Math.cos(angle)
        const flow = 16 * (angle - 0.37 * y * Math.sin(angle)) + 3 * y
        const wave = 0.62 * Math.sin(flow) + 0.38 * Math.sin(flow * 1.73)
        const crest = 0.206 + 0.242 * facing - 0.052 * Math.sin(angle) + 0.023 * wave
        const ear = (1 - smooth(y, 0.105, 0.284)) * smooth(side, 0.55, 0.72)
        const cover = (1 - ear) * smooth(y - crest, -0.049, 0.062)
        const part = dab(angle + 0.23 + 0.43 * y, y - 0.674, 0.07, 0.24)
        const rim = smooth(y, 0.22, 0.73) * (0.5 + 0.48 * Math.sin(angle + 0.74))
        const raised = cover * (0.015 + 0.008 * wave + 0.009 * rim - 0.006 * part)
        hair.copy(hairDark).lerp(hairLight, 0.19 + 0.2 * wave + 0.34 * rim + 0.25 * part)
        dye.lerp(hair, cover)
        p.x += raised * Math.sin(angle)
        p.y += 0.014 * cover * smooth(y, 0.22, 0.94)
        p.z += raised * facing
      }
      p.applyMatrix4(b[28])
    } else {
      const { x, y, z } = p
      const h = c * (y - body.pelvis) + s * z - x * body.dip
      const depth = c * z - s * (y - body.pelvis) + x * Math.sin(body.yaw)
      const side = Math.abs(x)
      const stroke = fb(20 * x + 9 * depth, 25 * y - 13 * z)
      dye.lerp(umber, 0.08 + 0.13 * stroke).multiplyScalar(0.94 + 0.14 * stroke)
      if (bone <= 2 || (bone === 3 && link === 2)) {
        const back = 1 - smooth(depth, -0.105, -0.039)
        const front = smooth(depth, 0.039, 0.111)
        const blade = back * dab(side - 0.081 - 0.27 * (h - 0.438), h - 0.44 + 0.08 * x, 0.054, 0.087)
        const spine = back * dab(x + 0.007 * Math.sin(h * 13), h - 0.323, 0.023, 0.167)
        const waist = back * dab(side - 0.087, h - 0.219 + 0.11 * x, 0.041, 0.102)
        const hip = back * dab(side - 0.121, h - 0.061 - 0.13 * x, 0.064, 0.084)
        const ribs = front * dab(side - 0.116, h - 0.329 + 0.28 * side, 0.065, 0.041)
        const fold = front * dab(side - 0.078, h - 0.141 - 0.18 * side, 0.069, 0.037)
        const shape = -0.0061 * blade + 0.0048 * spine + 0.0033 * waist - 0.0037 * hip + 0.0031 * ribs
        p.y -= s * shape
        p.z += c * shape
        dye
          .lerp(lit, (0.34 * blade + 0.17 * hip + 0.15 * ribs) * (0.72 + 0.61 * stroke))
          .lerp(ash, 0.18 * waist + 0.12 * fold)
          .multiplyScalar(1 - 0.21 * spine - 0.13 * waist - 0.14 * fold)
      } else if ((bone >= 13 && bone <= 18) || bone === 25 || bone === 26) {
        const arm = body.arms[bone < 16 || bone === 25 ? 0 : 1]
        const [ex, ey, ez] = arm.elbow
        const [wx, wy, wz] = arm.wrist
        const elbow = dab(x - ex, y - ey, 0.089, 0.092)
        const tendon = dab(x - wx - arm.d * 0.013, (z - wz) + 0.25 * (y - wy), 0.026, 0.031)
        const fingers = smooth(wy - y + 0.45 * (z - wz), 0.036, 0.154)
        const stainStroke = 0.59 + 0.57 * fb(39 * (x - wx) + 16 * (z - wz), 28 * (y - wy))
        dye
          .lerp(ochre, 0.21 * elbow + 0.13 * tendon * (1 - fingers))
          .lerp(stain, fingers * stainStroke * (arm.d > 0 ? 0.45 : 0.33))
          .multiplyScalar(1 - 0.12 * dab(y - ey + 0.017, z - ez - 0.035, 0.038, 0.048))
      } else {
        const leg = body.legs[bone < 22 ? 0 : 1]
        const [, ky, kz] = leg.knee
        const knee = dab(y - ky, z - kz - 0.056, 0.078, 0.089)
        const ankle = 1 - smooth(y, 0.025, 0.175)
        dye
          .lerp(ochre, knee * (0.23 + 0.21 * stroke))
          .lerp(ash, ankle * (0.28 + 0.14 * stroke))
          .multiplyScalar(1 - ankle * (0.11 + 0.11 * stroke))
      }
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  setHair(a, g)
}

export function waterside(w, o) {
  const a = o.actor
  const { b, body, character } = a
  const [period, at] = character.cue
  model(a)

  // The visible task is following the bank below her hanging hands.
  const x = X(a.u + 20)
  const z = Z(a.v + 1.2)
  a.focusTarget = new Vector3(x, terrainY(w.ground, x, z) + 0.04, z)
  a.restBend = 0.022
  a.restPitch = 0.06
  a.restYaw = -0.052
  a.restTilt = 0.021
  character.clutch = 0.09
  character.envelope = sigh.map((level, i) => level * (1 - smooth(i / 20, sighLength - 0.18, sighLength)))

  const turn = new Quaternion()
  const roll = new Quaternion()
  const aim = new Vector3()
  const seat = new Vector3()
  const offset = new Vector3()
  const rest = body.arms.map(({ wrist, knuckle }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  a.elbowDirection = { '-1': [-0.76, -0.52, -0.25], 1: [0.78, -0.48, -0.31] }

  let intake = 0
  let outward = 0
  let settle = 0
  a.carry = (side, wrist, target) => {
    if (side < 0) {
      seat.set(-0.196 - 0.027 * intake, 0.525 + 0.07 * intake - 0.018 * settle, 0.613 + 0.035 * outward)
      aim.set(-0.13 - 0.12 * intake, -0.89 + 0.16 * intake, 0.29 + 0.22 * outward)
    } else {
      seat.set(0.237 + 0.026 * outward, 0.503 + 0.045 * outward, 0.585 + 0.061 * outward)
      aim.set(0.11 + 0.067 * settle, -0.91 + 0.19 * outward, 0.36 + 0.21 * outward)
    }
    aim.normalize()
    turn.setFromUnitVectors(rest[Number(side > 0)], aim)
    turn.premultiply(roll.setFromAxisAngle(aim, side < 0 ? -0.18 + 0.18 * intake : 0.15 - 0.3 * outward))
    seat.sub(offset.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }

  a.study = (t) => {
    const cycle = Math.floor((t - at) / period)
    const playhead = t - at - cycle * period
    const time = playhead > period - 2 ? playhead - period : playhead
    const speed = character.rate * (0.975 + 0.05 * random(a.id, cycle))
    const sample = playhead * speed * 20
    const i = Math.floor(sample)
    const exhale = lerp(character.envelope[i] ?? 0, character.envelope[i + 1] ?? 0, sample - i)
    intake = pulse(time, -1.24, -0.37, -0.06, 0.3)
    outward = pulse(time, -0.31, 0.29, 0.71, 1.47)
    settle = pulse(time, 0.63, 1.11, 1.42, 2.2)
    const sight = pulse(time, -1.38, -0.66, 0.83, 2.19)
    return {
      fix: 0.85 * sight,
      yaw: 0.044 * intake - 0.039 * settle,
      pitch: -0.071 * intake + 0.037 * settle,
      tilt: 0.059 * outward - 0.027 * settle,
      incline: -0.042 * intake + 0.049 * settle,
      brow: 0.22 * intake - 0.25 * exhale,
      smile: -0.13 * intake - 0.12 * exhale,
      squint: 0.25 * outward + 0.15 * exhale,
      breath: 0.29 * intake - 0.39 * exhale,
      part: 0.053 * intake * (1 - exhale),
      blink: 0.74 * pulse(time, 0.87, 1.01, 1.1, 1.29),
      leftCurl: 0.13 * intake - 0.1 * outward,
      rightCurl: -0.17 * outward + 0.11 * settle,
    }
  }
}
