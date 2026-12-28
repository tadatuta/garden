import { cueSpeed } from '../events.js'
import { MathUtils, Quaternion, Vector3 } from 'three'
import { cuts } from '../../foley.js'
import { color, fb } from '../../paint.js'
import { terrainY } from '../grove.js'
import { X, Z } from '../map.js'
import { setHair } from '../procession/portrait.js'
import { pulse } from '../rig.js'

export default {
  name: 'Свечница ищет брата на мосту',
  build: [0.29, -0.56, -0.69, 0.18],
  face: [-0.32, -0.81, 0.76, 0.52, -0.38, 0.24, -0.53, 0.42],
  tones: [-0.34, 0.81, -0.97, 0.72, 0.31],
  look: 0.94,
  pitch: -0.78,
  brace: 0.37,
  voice: 'sigh',
  rate: 1.14,
  breath: 3.63,
}

const { lerp, smoothstep } = MathUtils
const dab = (u, v, width, height) => Math.exp(-((u / width) ** 2) - (v / height) ** 2)
const amber = color(0xaa7249)
const rim = color(0xd6a675)
const umber = color(0x695144)
const flush = color(0x915847)
const soot = color(0x544b44)
const hair = color(0x32251d)
const locks = color(0x785439)
const [, sighLength, sigh] = cuts.sigh

function face(p, ink, tint, bone) {
  const { x, y, z } = p
  const side = Math.abs(x)
  const front = smoothstep(z, 0.29, 0.67)
  const paint = fb(28 * x + 10 * z, 24 * y - 7 * x)
  const cheek = front * dab(side - 0.394, y + 0.199 - 0.1 * x, 0.151, 0.121)
  const socket = front * dab(side - 0.283, y + 0.071 + 0.08 * x, 0.164, 0.073)
  const ridge = front * dab(x + 0.01 - 0.11 * y, y + 0.153, 0.107, 0.211)
  const temple = front * dab(side - 0.52, y - 0.011, 0.096, 0.174)
  const crease = front * dab(side - 0.203 + 0.33 * (y + 0.325), y + 0.38, 0.054, 0.149)
  const chin = front * dab(x - 0.047, y + 0.651, 0.218, 0.086)
  const mouth = front * dab(side - 0.163, y + 0.48, 0.088, 0.098)
  p.y -= (0.025 - 0.042 * x) * mouth
  if (bone === 12) return
  p.z += 0.039 * cheek - 0.017 * socket + 0.026 * ridge - 0.01 * crease - 0.017 * temple + 0.014 * chin
  ink
    .lerp(amber, 0.19 + 0.15 * paint)
    .lerp(rim, (0.54 * cheek + 0.28 * ridge + 0.15 * chin) * (0.67 + 0.61 * paint))
    .lerp(flush, (0.23 * cheek + 0.13 * crease) * paint)
    .lerp(soot, 0.34 * socket + 0.21 * temple)
    .multiplyScalar(1 - 0.13 * crease - 0.17 * socket)
  if (bone !== 3) return

  const angle = Math.atan2(x, z + 0.095)
  const forward = Math.cos(angle)
  const lateral = Math.sin(angle)
  const part = 0.23 + 0.51 * (0.87 - y)
  const sweep = angle + 0.46 * (y - 0.47) * Math.sin(angle - 0.57)
  const strand = 0.66 * Math.sin(32 * sweep + 7 * y + 2.5 * paint) + 0.34 * Math.sin(51 * sweep - 8 * y)
  const lock = dab(side - 0.47, y - 0.208, 0.087, 0.23) * smoothstep(forward, 0.08, 0.62)
  const edge = 0.23 + 0.296 * forward + 0.046 * lateral - 0.072 * lock + 0.015 * strand
  const ear = (1 - smoothstep(y, 0.105, 0.282)) * smoothstep(side, 0.548, 0.715)
  const cover = (1 - ear) * smoothstep(y - edge, -0.059, 0.057)
  const seam = dab(angle - part, y - 0.737, 0.053, 0.272)
  const light = Math.max(0, Math.sin(angle + 1.107)) * smoothstep(y, 0.28, 0.77)
  const relief = cover * (0.025 + 0.01 * strand + 0.022 * lock + 0.019 * light - 0.015 * seam)
  p.x += lateral * relief
  p.z += forward * relief
  p.y += 0.023 * cover * smoothstep(y, 0.31, 0.91)
  tint.copy(hair).lerp(locks, 0.14 + 0.38 * light + 0.15 * paint + 0.05 * strand + 0.17 * seam)
  ink.lerp(tint, cover)
}

function torso(p, ink, body, c, s) {
  const { x, y, z } = p
  const side = Math.abs(x)
  const h = c * (y - body.pelvis) + s * z - x * body.dip
  const depth = c * z - s * (y - body.pelvis) + x * Math.sin(body.yaw)
  const back = 1 - smoothstep(depth, -0.105, -0.032)
  const front = smoothstep(depth, 0.038, 0.112)
  const flank = smoothstep(side, 0.086, 0.155)
  const dry = fb(27 * x + 19 * depth, 29 * h - 4 * x)
  const blade = back * dab(side - 0.097 - 0.29 * (h - 0.408), h - 0.411 - 0.22 * x, 0.06, 0.097)
  const spine = back * dab(x + 0.012 * Math.sin(9.3 * h), h - 0.325, 0.028, 0.184)
  const lumbar = back * dab(side - 0.069, h - 0.205 + 0.13 * x, 0.034, 0.108)
  const crest = back * dab(side - 0.115, h - 0.067 + 0.21 * x, 0.048, 0.085)
  const sacrum = back * dab(x, h - 0.022, 0.05, 0.11)
  const clavicle = front * dab(side - 0.085, h - 0.514 + 0.31 * side, 0.065, 0.033)
  const rib = (front + 0.48 * flank) * dab(side - 0.127, h - 0.27 + 0.27 * side - 0.13 * x, 0.057, 0.078)
  const line = h - 0.159 + 0.21 * side + 0.14 * x
  const fold = front * dab(side - 0.08, line, 0.109, 0.034) * (0.65 + 0.35 * Math.cos(115 * line))
  const foldDepth = fold * smoothstep(h, 0.155, 0.213)
  const relief =
    -0.013 * blade +
    0.005 * spine +
    0.011 * lumbar -
    0.009 * crest -
    0.004 * sacrum +
    0.006 * clavicle +
    0.005 * rib -
    0.006 * foldDepth
  p.y -= s * relief
  p.z += c * relief
  p.x -= Math.sign(x) * flank * (0.003 * foldDepth + 0.004 * lumbar)
  ink
    .lerp(amber, 0.2 + 0.25 * dry)
    .lerp(rim, (0.53 * blade + 0.32 * crest + 0.15 * rib + 0.26 * clavicle) * (0.62 + 0.64 * dry))
    .lerp(umber, 0.18 * spine + 0.31 * lumbar + 0.32 * fold)
    .multiplyScalar(1 - 0.14 * spine - 0.12 * fold)
}

function limb(p, ink, body, bone) {
  const { x, y, z } = p
  const grain = fb(43 * x + 14 * z, 34 * y - 4 * z)
  if (bone >= 19 && bone <= 24) {
    const leg = body.legs[Number(bone >= 22)]
    const [, ky, kz] = leg.knee
    const kneecap = dab(y - ky + 0.016, z - kz - 0.071, 0.076, 0.042)
    const fold = dab(y - ky - 0.024 - 0.13 * (x - leg.knee[0]), z - kz + 0.062, 0.033, 0.046)
    const thigh = dab(y - ky - 0.144, z - kz + 0.064, 0.138, 0.118)
    const chalk = (1 - smoothstep(y, 0.035, 0.165)) * (0.42 + 0.43 * grain)
    ink
      .lerp(amber, 0.17 + 0.19 * grain)
      .lerp(rim, (0.31 * thigh + 0.32 * kneecap) * (0.63 + 0.43 * grain))
      .lerp(flush, 0.21 * kneecap)
      .lerp(soot, 0.38 * chalk + 0.19 * fold)
    return
  }
  const arm = body.arms[Number((bone >= 16 && bone <= 18) || bone === 26)]
  const [ex, ey, ez] = arm.elbow
  const [wx, wy, wz] = arm.wrist
  const cap = dab(x - ex - 0.024 * arm.d, y - ey - 0.017, 0.064, 0.08)
  const crease = dab(y - ey + 0.017, z - ez - 0.034, 0.035, 0.046)
  const hand = bone === 15 || bone === 18 || bone >= 25
  const distal = wy - y + 0.29 * (z - wz)
  const knuckles = Number(hand) * dab(x - wx - 0.008 * arm.d, distal - 0.082, 0.059, 0.037)
  const tendon = dab(x - wx - 0.012 * arm.d, distal + 0.053, 0.021, 0.051)
  ink
    .lerp(amber, 0.17 + 0.19 * grain)
    .lerp(rim, (0.26 * cap + 0.17 * tendon + 0.28 * knuckles) * (0.6 + 0.52 * grain))
    .lerp(flush, 0.19 * knuckles + 0.15 * cap)
    .lerp(soot, 0.13 * crease + 0.25 * Number(hand) * grain * smoothstep(distal, 0.106, 0.156))
}

function sculpt(a) {
  const { b, body, o } = a
  const geometry = o.geometry.clone()
  const { position, joints, color: pigment } = geometry.attributes
  const p = new Vector3()
  const ink = amber.clone()
  const tint = hair.clone()
  const c = Math.cos(body.theta)
  const s = Math.sin(body.theta)
  let eyes = false
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    const neck = bone === 3 && joints.getY(i) === 2
    eyes ||= bone === 4
    if ((eyes && neck) || (bone >= 4 && bone <= 6)) continue
    p.fromBufferAttribute(position, i)
    ink.fromBufferAttribute(pigment, i)
    if (bone < 3 || neck) torso(p, ink, body, c, s)
    else if (bone <= 12) {
      face(p.applyMatrix4(b[29]), ink, tint, bone)
      p.applyMatrix4(b[28])
    } else limb(p, ink, body, bone)
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, ink.r, ink.g, ink.b)
  }
  setHair(a, geometry)
}

export function candle(w, o) {
  const a = o.actor
  const { b, body, character } = a
  const [period, at] = character.cue
  sculpt(a)

  // The bank is several metres below the procession. Turn at the hips
  // towards the span before adding the smaller eye and head motions.
  o.rotation.y = -1.82
  const x = X(1488)
  const z = Z(227)
  a.focusTarget = new Vector3(x, terrainY(w.ground, x, z) + 3.22, z)
  a.restBend = 0.04
  a.restPitch = -0.059
  a.restYaw = -0.038
  a.restTilt = -0.061
  a.yaw = -0.27
  a.pitch = 0.21
  a.elbowDirection = { '-1': [-0.78, -0.47, -0.28], 1: [0.81, -0.51, -0.07] }
  character.clutch = 0.043

  const rest = body.arms.map(({ wrist, knuckle }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  const aim = new Vector3()
  const knuckle = new Vector3()
  const offset = new Vector3()
  const turn = new Quaternion()
  const roll = new Quaternion()
  let lift = 0
  let reach = 0
  let release = 0

  a.carry = (side, wrist, out) => {
    if (side < 0) {
      knuckle.set(-0.244 - 0.018 * release, 0.477 + 0.016 * lift, 0.535)
      aim.set(-0.07, -0.91, 0.42)
    } else {
      knuckle.set(0.235 + 0.022 * reach, 0.613 + 0.138 * lift - 0.021 * release, 0.571 + 0.055 * reach)
      aim.set(-0.056 - 0.19 * lift, -0.87 + 0.96 * lift, 0.49 + 0.53 * lift)
    }
    aim.normalize()
    turn.setFromUnitVectors(rest[Number(side > 0)], aim)
    turn.premultiply(roll.setFromAxisAngle(aim, side < 0 ? -0.2 : 0.16 - 0.39 * lift))
    knuckle.sub(offset.fromArray(wrist).applyQuaternion(turn))
    out.makeRotationFromQuaternion(turn).setPosition(knuckle).premultiply(b[2])
  }

  a.study = (t) => {
    const cycle = Math.floor((t - at) / period)
    const phase = t - at - cycle * period
    const local = phase > period - 3 ? phase - period : phase
    const audible = phase * character.rate * cueSpeed(a.id, cycle)
    const sample = audible * 20
    const i = Math.floor(sample)
    const level = lerp(sigh[i] ?? 0, sigh[i + 1] ?? 0, sample - i)
    const scan = pulse(local, -2.1, -0.73, 1.17, 2.38)
    const intake = pulse(local, -1.17, -0.39, -0.09, 0.21)
    lift = pulse(local, -1.04, -0.15, 0.52, 1.46)
    reach = pulse(audible, 0.04, 0.43, 0.78, sighLength + 0.31)
    release = pulse(audible, 0.62, 1.11, 1.39, 2.3)
    return {
      fix: 0.88 * scan,
      incline: -0.043 * intake + 0.043 * release,
      yaw: -0.086 * intake + 0.041 * release,
      pitch: -0.075 * intake + 0.062 * release,
      tilt: -0.044 * lift + 0.021 * release,
      brow: 0.19 * intake + 0.12 * scan - 0.16 * level,
      smile: -0.13 * scan - 0.12 * release,
      squint: 0.16 * scan + 0.14 * level,
      breath: 0.28 * intake - 0.32 * reach,
      part: 0.047 * intake,
      blink: 0.46 * pulse(local, 0.88, 1.19, 1.24, 1.62),
      leftCurl: 0.067 * release,
      rightCurl: -0.2 * reach + 0.12 * release,
    }
  }
}
