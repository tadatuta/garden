// Kneeling figure on the slope below the pikes. The ochre flashes on
// the joints come from the bank study. The clasp of one hand against
// the ribs and the stagger of the fingers are inferred in shadow.
import { cueCycle, cueOffset, cueSpeed } from '../events.js'
import { MathUtils, Quaternion, Vector3 } from 'three'
import { cuts } from '../../foley.js'
import { color, fb } from '../../paint.js'
import { terrainY } from '../grove.js'
import { X, Z } from '../map.js'
import { setHair } from '../procession/portrait.js'
import { kneePads } from '../retinue/ground.js'
import { pulse } from '../rig.js'

const profile = {
  name: 'Звонарь под пиками',
  // Balance the pelvis term in individualShape. Keep the sculpted pads
  // and the thigh under the palm at the same depth as the contact mesh.
  build: [0.51, -0.26, 0.79, 0.326],
  face: [-0.27, 0.63, 0.46, 0.72, 0.24, -0.37, 0.81, 0.59],
  tones: [-0.49, 0.73, 0.88, 0.17, -0.28],
  look: 0.86,
  pitch: -0.52,
  brace: 0.96,
  voice: 'groan',
  rate: 0.93,
  breath: 2.87,
}

export default profile

const { clamp, lerp, smoothstep } = MathUtils
const dab = (x, y, width, height) => Math.exp(-((x / width) ** 2) - (y / height) ** 2)
const ochre = color(0xa77550)
const light = color(0xc2946d)
const umber = color(0x745443)
const flush = color(0x995344)
const soot = color(0x514a40)
const hair = color(0x2e2520)
const hairEdge = color(0x675044)
const [, , groan] = cuts.groan
// Match the cropped spatial recording, including its short release.
const groanEnd = 0.864
const lastGroanSample = Math.floor(groanEnd * 20)
const voice = groan.map((gain, i) => gain * clamp((lastGroanSample - i) / (20 * groanEnd * 0.19), 0, 1))

function face(p, pigment, locks, bone) {
  const { x, y, z } = p
  const side = Math.abs(x)
  const front = smoothstep(z, 0.26, 0.68)
  const grain = fb(28 * x + 11 * z, 36 * y - 8 * x)
  const brow = front * dab(side - 0.263, y - 0.106 + 0.13 * x, 0.168, 0.069)
  const orbit = front * dab(side - 0.294, y + 0.073 + 0.12 * x, 0.154, 0.066)
  const cheek = front * dab(side - 0.402, y + 0.182 - 0.16 * x, 0.131, 0.102)
  const hollow = front * dab(side - 0.396, y + 0.375 - 0.12 * x, 0.101, 0.123)
  const bridge = front * dab(x - 0.035 + 0.073 * y, y + 0.13, 0.099, 0.218)
  const fold = front * dab(side - 0.184 + 0.41 * (y + 0.34), y + 0.395, 0.045, 0.12)
  const chin = front * dab(x + 0.025, y + 0.641, 0.228, 0.091)
  const jaw = dab(side - 0.441, y + 0.412, 0.116, 0.146) * smoothstep(z, 0.03, 0.57)
  const eyeBag = front * dab(side - 0.29, y + 0.136 + 0.14 * x, 0.16, 0.036)
  const tension = front * dab(side - 0.123 - 0.11 * (y - 0.19), y - 0.21, 0.04, 0.105)
  const corner = front * dab(side - 0.171, y + 0.494, 0.077, 0.084)
  p.y -= 0.018 * chin + (0.044 + 0.043 * x) * corner
  if (bone === 12) return
  p.z += 0.028 * brow - 0.015 * orbit + 0.039 * cheek - 0.035 * hollow + 0.02 * bridge - 0.009 * fold
  p.x += Math.sign(x) * 0.027 * jaw
  p.z += 0.012 * eyeBag - 0.014 * tension
  pigment
    .lerp(ochre, 0.15 + grain * 0.15)
    .lerp(light, (0.33 * cheek + 0.21 * bridge + 0.13 * chin) * (0.64 + 0.54 * grain))
    .lerp(flush, (0.18 * cheek + 0.19 * bridge) * grain)
    .lerp(soot, 0.3 * orbit + 0.24 * hollow + 0.32 * jaw * grain)
    .multiplyScalar(1 - 0.18 * orbit - 0.18 * fold + 0.12 * eyeBag - 0.15 * tension)
  if (bone !== 3) return

  // A close crop follows the crown and breaks into a ragged line at each temple.
  const azimuth = Math.atan2(x, z + 0.12)
  const facing = Math.cos(azimuth)
  const direction = Math.sin(azimuth)
  const sweep = azimuth + 0.42 * (y - 0.55) * Math.sin(azimuth + 0.83)
  const strand = Math.sin(39 * sweep + 5 * y + 2.1 * grain)
  const temple = dab(Math.abs(azimuth) - 0.82, y - 0.56, 0.25, 0.37)
  const edge = 0.307 + 0.268 * facing + 0.082 * temple + 0.039 * direction + 0.018 * strand
  const ear = smoothstep(side, 0.552, 0.724) * (1 - smoothstep(y, 0.071, 0.255))
  const cover = (1 - ear) * smoothstep(y - edge, -0.045, 0.054)
  const relief = cover * (0.013 + 0.004 * strand + 0.008 * grain)
  p.x += direction * relief
  p.z += facing * relief
  p.y += 0.02 * cover * smoothstep(y, 0.35, 0.92)
  locks.copy(hair).lerp(hairEdge, 0.17 + 0.31 * grain + 0.054 * strand)
  pigment.lerp(locks, cover)
}

function torso(body, p, pigment, c, s) {
  const { x, y, z } = p
  const rise = c * (y - body.pelvis) + s * z
  const turn = clamp(rise / (0.528 + x * body.dip), 0, 1)
  const h = rise - x * body.dip * turn
  const depth =
    c * z - s * (y - body.pelvis) + x * Math.sin(body.yaw * turn) + 0.022 * Math.sin(5.31 * turn)
  const back = 1 - smoothstep(depth, -0.114, -0.046)
  const front = smoothstep(depth, 0.061, 0.136)
  const side = Math.abs(x)
  const grain = fb(33 * x + 17 * depth, 37 * h - 6 * x)
  const blade = back * dab(side - 0.103 - 0.33 * (h - 0.4), h - 0.412 - 0.19 * x, 0.047, 0.105)
  const spine = back * dab(x - 0.013 * Math.sin(8 * h), h - 0.325, 0.023, 0.198)
  const hollow = back * dab(side - 0.047, h - 0.265 + 0.24 * x, 0.025, 0.106)
  const crest = back * dab(side - 0.098, h - 0.054 - 0.16 * x, 0.058, 0.105)
  const waist = back * dab(side - 0.105, h - 0.162 + 0.23 * x, 0.043, 0.068)
  const rib = front * dab(side - 0.104, h - 0.275 + 0.36 * side + 0.15 * x, 0.067, 0.086)
  const folds = Math.cos(115 * (h + 0.31 * side - 0.08 * x))
  const lower = front * dab(x + 0.038, h - 0.126 + 0.16 * x, 0.127, 0.045)
  // The shoulders sit at different heights. Follow the long tendon
  // on the turned side of the neck down to the inner clavicle.
  const neck =
    smoothstep(depth, 0.002, 0.047) * dab(side - 0.028 - 0.31 * (h - 0.53), h - 0.56, 0.015, 0.085)
  const collar = front * dab(side - 0.088, h - 0.49 - 0.18 * side + 0.05 * x, 0.075, 0.016)
  const rim = back * dab(side - 0.078 - 0.36 * (h - 0.39), h - 0.385 - 0.22 * x, 0.019, 0.098)
  const relief =
    0.004 * neck +
    0.004 * collar -
    0.004 * rim -
    0.017 * blade -
    0.007 * spine * (1 + 0.26 * folds) +
    0.011 * hollow -
    0.008 * crest +
    0.006 * waist +
    0.006 * rib * (1 + 0.32 * folds) -
    0.006 * lower
  p.z += c * relief
  p.y -= s * relief
  pigment
    .lerp(ochre, 0.2 + 0.16 * grain)
    .lerp(light, (0.33 * blade + 0.22 * spine + 0.23 * crest + 0.17 * rib) * (0.66 + 0.63 * grain))
    .lerp(umber, 0.22 * hollow + 0.24 * waist + 0.17 * lower)
    .lerp(light, (0.18 * neck + 0.21 * collar + 0.16 * rim) * (0.87 + 0.35 * grain))
    .multiplyScalar(1 - 0.16 * hollow - 0.13 * lower - 0.076 * rib * folds)
}

function extremity(body, p, pigment, bone) {
  const arm = bone < 19 || bone > 24
  const side = Number(bone === 26 || (bone >= 16 && bone <= 18) || (bone >= 22 && bone <= 24))
  const { x, y, z } = p
  const grain = fb(39 * x + 21 * z, 33 * y + 9 * x)
  const [bx, by, bz] = arm ? body.arms[side].elbow : body.legs[side].knee
  const joint = dab(y - by, z - bz - (arm ? 0 : 0.044), 0.067, 0.066)
  const grime = arm
    ? Number(bone === 15 || bone === 18 || bone > 24) * (0.28 + 0.54 * grain)
    : (1 - smoothstep(y, 0.04, 0.18)) * (0.44 + 0.43 * grain)
  pigment
    .lerp(ochre, 0.11 + 0.13 * grain)
    .lerp(light, 0.24 * joint * grain)
    .lerp(flush, 0.22 * joint)
    .lerp(soot, 0.46 * grime)
    .multiplyScalar(1 - 0.13 * grime)
  if (arm) {
    const d = body.arms[side].d
    const outer = smoothstep((x - bx) * d, 0.005, 0.035)
    const tip = outer * dab(y - by + 0.026, z - bz, 0.044, 0.033)
    const cord = outer * dab(y - by - 0.07, z - bz + 0.028, 0.083, 0.019)
    p.x += d * (0.003 * tip + 0.0018 * cord)
    pigment.lerp(light, 0.28 * tip + 0.14 * cord).multiplyScalar(1 + 0.09 * cord)
  } else {
    // Keep the lower surfaces intact for kneePads and seatFoot. A thin
    // broken edge of ochre crosses the patella, above the muddy hollow.
    const cap = smoothstep(y, 0.084, 0.118) * dab(x - bx, z - bz - 0.057, 0.043, 0.034)
    const pad = dab(y - by + 0.031, z - bz - 0.032, 0.029, 0.048)
    const shin = dab(x - bx, y - by + 0.036, 0.016, 0.024) * Math.exp(-(((z - bz + 0.16) / 0.137) ** 2))
    // Draw in both shins along their upper edges. The hollow behind
    // the kneecap tapers out before the heel or the underside of the shin.
    const calf = dab(z - bz + 0.15, y - by - 0.037, 0.102, 0.048) * smoothstep(y, 0.084, 0.119)
    p.x -= 0.003 * calf * Math.tanh((x - bx) / 0.016)
    p.z += 0.0026 * cap
    pigment
      .lerp(ochre, 0.25 * shin + 0.16 * pad)
      .lerp(light, 0.32 * cap)
      .multiplyScalar(1 - 0.16 * pad + 0.09 * shin)
  }
}

function sculpt(actor) {
  const { body, b, o } = actor
  const g = o.geometry.clone()
  const { position, joints, color: pigments } = g.attributes
  const p = new Vector3()
  const pigment = ochre.clone()
  const locks = hair.clone()
  const c = Math.cos(body.theta)
  const s = Math.sin(body.theta)
  let eyes = false
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    const neck = bone === 3 && joints.getY(i) === 2
    eyes ||= bone === 4
    if (neck && eyes) continue
    p.fromBufferAttribute(position, i)
    pigment.fromBufferAttribute(pigments, i)
    if (bone < 3 || neck) torso(body, p, pigment, c, s)
    else if (bone === 3 || (bone >= 7 && bone <= 12)) {
      p.applyMatrix4(b[29])
      face(p, pigment, locks, bone)
      p.applyMatrix4(b[28])
    } else if (bone >= 13) extremity(body, p, pigment, bone)
    position.setXYZ(i, p.x, p.y, p.z)
    pigments.setXYZ(i, pigment.r, pigment.g, pigment.b)
  }
  setHair(actor, g)
}

export function ringer(w, o) {
  const actor = o.actor
  const { b, body, character } = actor
  sculpt(actor)
  kneePads(actor, w.ground)

  const x = X(1728)
  const z = Z(327.9)
  actor.focusTarget = new Vector3(x, terrainY(w.ground, x, z) + 1.05, z)
  actor.restBend = 0.16
  actor.restPitch = 0.21
  actor.restYaw = -0.25
  actor.restTilt = -0.037
  actor.pitch = 0.21
  actor.yaw = 0.12
  actor.elbowDirection = { '-1': [-0.83, -0.27, -0.21], 1: [0.83, -0.47, -0.12] }
  character.clutch = 0.055
  character.envelope = voice

  const arms = body.arms.map(({ d, wrist, knuckle }) => {
    const axis = new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
    const inward = new Vector3(-d, 0, 0.18)
    inward
      .addScaledVector(axis, -axis.dot(inward))
      .normalize()
      .applyAxisAngle(axis, 0.23 * d)
    return { axis, inward }
  })
  const wristOffset = new Vector3()
  const knuckle = new Vector3()
  const direction = new Vector3()
  const normal = new Vector3()
  const palm = new Vector3()
  const cross = new Vector3()
  const turn = new Quaternion()
  const roll = new Quaternion()
  let breath = 0
  let strain = 0
  let release = 0
  let catchBreath = 0
  // Follow the left thigh with the supporting palm. On the other side,
  // the hand hovers in front of the lower ribs and eases away on release.
  actor.carry = (side, wrist, out) => {
    const support = side < 0
    let parent
    if (support) {
      parent = b[body.legs[0].thigh]
      // Over the outer quadriceps the palm can bear weight without
      // the forearm cutting across the hip as the ribs twist inward.
      knuckle.set(-0.17, 0.42, 0.143)
      direction.set(0.092, -0.95, 0.35)
      normal.set(0.54, -0.32, -1)
    } else {
      parent = b[2]
      knuckle.set(
        0.099 - 0.032 * strain + 0.022 * catchBreath,
        0.765 + 0.056 * breath - 0.024 * release + 0.012 * catchBreath,
        0.181 + 0.036 * release + 0.009 * breath
      )
      direction.set(
        -0.84 - 0.11 * strain,
        -0.42 + 0.2 * breath - 0.1 * release,
        -0.03 + 0.15 * catchBreath
      )
      normal.set(-0.08, 0.04, -1)
    }
    direction.normalize()
    normal.addScaledVector(direction, -normal.dot(direction)).normalize()
    const { axis, inward } = arms[Number(!support)]
    turn.setFromUnitVectors(axis, direction)
    palm.copy(inward).applyQuaternion(turn)
    const angle = Math.atan2(direction.dot(cross.crossVectors(palm, normal)), palm.dot(normal))
    turn.premultiply(roll.setFromAxisAngle(direction, angle))
    wristOffset.fromArray(wrist).applyQuaternion(turn)
    out.makeRotationFromQuaternion(turn).setPosition(knuckle.sub(wristOffset)).premultiply(parent)
  }

  const [period, at] = character.cue
  actor.study = (t) => {
    const cycle = cueCycle(t, period, at)
    const phase = cueOffset(t, character.cue)
    const local = cueOffset(t, character.cue, 2.2)
    const elapsed = phase * character.rate * cueSpeed(actor.id, cycle)
    const sample = 20 * elapsed
    const i = Math.floor(sample)
    const level = elapsed < groanEnd ? lerp(voice[i] ?? 0, voice[i + 1] ?? 0, sample - i) : 0
    breath = pulse(local, -1.44, -0.51, -0.15, 0.23)
    strain = pulse(elapsed, 0.11, 0.47, 0.67, 0.98)
    release = pulse(local, 0.59, 1.04, 1.21, 2.22)
    // The wrist rolls out on the last of the breath. Let the fingers
    // unfold after the head has started to turn back.
    catchBreath = pulse(elapsed, 0.51, 0.91, 1.17, 1.92)
    return {
      fix: 0.93 * pulse(local, -2.17, -0.64, 0.38, 1.59),
      incline: -0.044 * breath + 0.033 * strain + 0.012 * release,
      yaw: -0.051 * strain + 0.038 * release,
      pitch: -0.066 * breath + 0.069 * strain + 0.029 * release,
      tilt: -0.049 * strain + 0.03 * release,
      brow: 0.29 * breath - 0.26 * strain,
      smile: -0.238 * strain - 0.081 * release,
      squint: 0.22 * strain + 0.09 * level,
      breath: 0.38 * breath - 0.36 * strain,
      part: 0.063 * breath,
      blink: 0.67 * pulse(elapsed, 0.185, 0.61, 0.65, 1.065),
      leftCurl: -0.09 * strain,
      rightCurl: 0.238 * strain - 0.18 * catchBreath,
    }
  }
}
