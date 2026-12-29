import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { Forms } from '../../forms.js'
import { clamp, color, fb } from '../../paint.js'
import { bind, pulse } from '../rig.js'
import { rings } from '../sculpt.js'
import { setHair } from './portrait.js'

export default {
  feminine: true,
  name: 'Оглянувшаяся вдова',
  build: [0.44, 0.27, 0.09, 0.37],
  face: [0.41, -0.42, 0.36, -0.43, 0.33, -0.29, -0.24, -0.36],
  tones: [-0.57, -0.56, -0.75, 0.51, 0.63],
  look: -0.19,
  pitch: -0.38,
  brace: 0.52,
  voice: 'sigh',
  rate: 0.79,
  breath: 4.73,
}

const smooth = MathUtils.smoothstep
const wash = (x, y, width, height) => Math.exp(-((x / width) ** 2) - (y / height) ** 2)
const soot = color(0x211d1b)
const slate = color(0x4b4e47)
const brown = color(0x624735)
const ash = color(0xa6aca0)
const chalk = color(0xc3c6b8)

function sweptHair(w, a) {
  const rows = w.cpu ? 19 : 29
  const sides = w.cpu ? 48 : 76
  const ridges = []
  const dye = soot.clone()
  const g = rings(
    new Forms(),
    rows,
    sides,
    (row, angle) => {
      const t = Math.max(0, row - 1) / (rows - 2)
      const across = Math.sin(angle)
      const front = Math.cos(angle)
      // Irregular waves turn back above the ears and meet low on the nape.
      const wave = Math.sin(5 * angle + 1.8 * t) + 0.46 * Math.sin(8 * angle - 3.7 * t)
      const sweep = 0.5 + 0.5 * Math.sin(13 * angle + 6 * t + 0.88 * wave)
      ridges.push(sweep)
      const curl = wash(Math.abs(across) - 0.91, front - 0.39, 0.16, 0.17)
      const hem =
        0.21 +
        0.228 * Math.max(0, front) +
        0.64 * Math.min(0, front) -
        0.148 * curl +
        0.051 * wave -
        0.058 * sweep
      const arc = (1 - t) * Math.acos((hem - 0.16) / 0.93)
      const turn = angle + 0.21 * Math.sin(2.3 * t) * (0.48 + 0.52 * front)
      const strand = 0.045 * sweep + 0.017 * wave
      const rim = Math.sin(arc) * (row ? 1 : 0.79)
      // The two low masses continue the uneven silhouette over the temples.
      const near = wash(across - 0.93, t - 0.215, 0.29, 0.143) * smooth(front, -0.54, 0.05)
      const far = wash(across + 0.96, t - 0.28, 0.27, 0.192) * (1 - smooth(front, -0.25, 0.57))
      return [
        rim * Math.sin(turn) * (0.75 + 0.234 * near + 0.147 * far + strand) - 0.062 * t,
        0.16 + 0.944 * Math.cos(arc) + 0.171 * far - 0.096 * near + strand * rim - (row ? 0 : 0.046),
        -0.061 + rim * Math.cos(turn) * (0.876 + strand) - 0.096 * near,
      ]
    },
    (x, y, z, i) => {
      const grain = fb(16 * x + 9 * z, 7 * y - 2.6 * z)
      const ridge = ridges[i] * (1 - smooth(y, 0.87, 1.1))
      const turn = wash(x - 0.69, y - 0.46 + 0.34 * z, 0.26, 0.18)
      return dye
        .copy(soot)
        .lerp(slate, clamp(0.08 + 0.38 * ridge + 0.16 * grain))
        .lerp(ash, 0.089 * ridge * turn)
        .multiplyScalar((i < sides ? 0.56 : 0.82) + 0.24 * grain)
    }
  )
  bind(g, 3, 2)
  g.setAttribute('art', new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3))
  return g.applyMatrix4(a.b[28])
}

function paintFigure(w, a) {
  const { o, b, body } = a
  const g = o.geometry.clone()
  const { position, joints, color: pigment } = g.attributes
  const p = new Vector3()
  const dye = soot.clone()
  const crown = new Vector3(...body.face.origin)
  const { theta, pelvis, dip, yaw } = body
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  let portrait = false
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const other = joints.getY(i)
    portrait ||= joint === 4
    if (portrait && joint === 3 && other === 2) continue
    const neck = (joint === 2 && other === 3) || (joint === 3 && other === 2)
    p.fromBufferAttribute(position, i)
    dye.fromBufferAttribute(pigment, i)
    if (joint >= 3 && joint <= 12 && !neck) {
      const { x, y, z } = p.applyMatrix4(b[29])
      const grain = fb(17 * x + 8 * z, 12 * y - 3 * z)
      const lit = smooth(z, 0.13, 0.74)
      const side = wash(x - 0.46 + 0.16 * y, y + 0.16, 0.28, 0.44) * lit
      const bridge = wash(x - 0.027, y + 0.13, 0.082, 0.19) * smooth(z, 0.62, 0.85)
      const socket = wash(Math.abs(x) - 0.26, y - 0.027, 0.22, 0.077) * lit
      const eyes = joint >= 4 && joint <= 6
      const cheek = wash(Math.abs(x) - 0.4, y + 0.156 + 0.29 * (Math.abs(x) - 0.38), 0.16, 0.11) * lit
      const hollow = wash(Math.abs(x) - 0.45, y + 0.35, 0.15, 0.18) * lit
      const jaw = smooth(-y, 0.31, 0.86)
      const chin = wash(x + 0.024, y + 0.74, 0.21, 0.14) * lit
      // Narrow the jaw into the raised chin. Move the lips with the cheek plane.
      p.x *= 1 - 0.115 * jaw
      p.z += 0.035 * cheek - 0.031 * hollow + 0.019 * bridge + 0.034 * chin
      p.y -= 0.026 * chin
      p.applyMatrix4(b[28])
      dye
        .lerp(soot, eyes ? (joint === 4 ? 0.88 : 0.41) : 0.61)
        .lerp(slate, eyes ? 0.11 * side : 0.39 * side + 0.28 * bridge)
        .lerp(brown, 0.29 * cheek + 0.21 * chin)
        .multiplyScalar(0.89 + 0.22 * grain - 0.23 * socket - 0.15 * hollow + 0.19 * cheek)
    } else {
      const { x, y, z } = p
      const h = c * (y - pelvis) + s * z - x * dip
      const depth = c * z - s * (y - pelvis) + x * Math.sin(yaw)
      const grain = fb(48 * x + 17 * depth, 32 * h - 13 * depth)
      const rear = 1 - smooth(depth, -0.09, -0.024)
      const side = Math.abs(x)
      const blade = rear * wash(side - 0.088 - 0.22 * (h - 0.39), h - 0.402, 0.059, 0.133)
      const spine = rear * wash(side, h - 0.267, 0.026, 0.244)
      const waist = rear * wash(side - 0.069, h - 0.247, 0.053, 0.094)
      const crest = rear * wash(side - 0.101, h - 0.083 + 0.27 * side, 0.07, 0.045)
      // Above the hip fold some vertices retain a thigh slot at zero
      // weight. Continue the chest blend down to the fold so the belly
      // follows the back as she straightens, without moving either leg.
      const abdomen =
        joint === 1 && (other === 19 || other === 22) && joints.getZ(i) === 0 && h > 0.093 && depth > 0
      if (abdomen) joints.setXYZ(i, 1, 2, Math.round(255 * smooth(h, 0.093, 0.328)))
      const trunk = (joint <= 2 && other <= 3) || neck || abdomen
      if (trunk) {
        // Carry the shoulder blades into a shallow spinal groove and a low iliac shelf.
        const nape = rear * wash(side - 0.035 + 0.39 * (h - 0.58), h - 0.559, 0.041, 0.072)
        const front = smooth(depth, 0.026, 0.083)
        const collar = front * wash(side - 0.083, h - 0.506 - 0.26 * side, 0.076, 0.019)
        const rib = front * wash(side - 0.078, h - 0.374 + 0.16 * x, 0.067, 0.073)
        const relief =
          (1 - smooth(side, 0.138, 0.202)) *
          (-0.008 * blade +
            0.006 * spine +
            0.006 * waist -
            0.005 * crest -
            0.006 * nape +
            0.004 * collar +
            0.017 * rib)
        p.x *= 1 - 0.058 * wash(side - 0.119, h - 0.221, 0.082, 0.128)
        p.y -= s * relief
        p.z += c * relief
        dye.lerp(slate, 0.19 * nape).lerp(ash, 0.09 * collar)
      }
      dye
        .lerp(soot, 0.58)
        .lerp(brown, trunk ? 0.27 * blade + 0.22 * crest : 0.08)
        .multiplyScalar(0.88 + 0.19 * grain - 0.11 * spine)
      if (trunk) {
        // Broken grey strokes over the forward tendon and the near chest.
        const front = smooth(depth, 0.028, 0.076)
        const tendon = wash(x - 0.022 - 0.32 * (h - 0.642), h - 0.638, 0.027, 0.046)
        const chest = wash(x - 0.084 + 0.17 * (h - 0.419), h - 0.414, 0.027, 0.071)
        const edge = 0.96 + 0.31 * grain + 0.15 * Math.sin(92 * x + 37 * h)
        const stroke = clamp(front * edge * (0.96 * chest + 0.76 * tendon))
        dye
          .lerp(ash, stroke)
          .lerp(chalk, 0.57 * stroke ** 3)
          .multiplyScalar(1 + 0.39 * stroke ** 2)
      }
      if (neck) {
        // Reserve (3,2) for the hair shader, including at full head weight.
        const join = smooth(h, 0.563, 0.717)
        p.lerp(crown, 0.35 * join)
        const head = joint === 2 ? joints.getZ(i) : 255 - joints.getZ(i)
        joints.setXYZ(i, 2, 3, Math.round(MathUtils.lerp(head, 255, join)))
      }
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  setHair(a, g, sweptHair(w, a))
}

export function ashFace(w, o, ahead) {
  const a = o.actor
  const { b, body, character } = a
  const [period, at] = character.cue
  paintFigure(w, a)
  a.restBend = -0.45
  a.restPitch = -0.3
  a.restYaw = -0.064
  a.restTilt = 0.031
  a.pitch = 0.18
  a.yaw = 0.12
  if (ahead) a.focusTarget = ahead
  character.clutch = 0.32
  b[27].elements.splice(12, 4, 0.33, 0.22, 0.28, 8.24)
  b[30].elements.splice(8, 4, -0.38, -0.44, -0.29, -0.12)

  let check = 0
  let draw = 0
  let ease = 0
  let hold = 0
  const rest = body.arms.map(({ knuckle, wrist }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  const seat = new Vector3()
  const aim = new Vector3()
  const offset = new Vector3()
  const turnWrist = new Quaternion()
  const roll = new Quaternion()
  a.elbowDirection = { '-1': [-0.72, -0.28, -0.65], 1: [0.81, -0.16, -0.53] }
  a.carry = (side, wrist, target) => {
    const near = side > 0
    if (near) {
      seat.set(0.247 + 0.015 * check, 0.573 + 0.055 * draw, 0.422 + 0.063 * check - 0.022 * hold)
      aim.set(-0.13 - 0.13 * draw, -0.98 + 0.11 * draw, 0.13 + 0.32 * check + 0.13 * hold)
    } else {
      seat.set(-0.238 - 0.011 * ease, 0.575 + 0.024 * check, 0.497 - 0.055 * ease)
      aim.set(0.19 + 0.052 * check, -0.94, 0.29 - 0.12 * ease)
    }
    aim.normalize()
    turnWrist.setFromUnitVectors(rest[Number(near)], aim)
    turnWrist.premultiply(roll.setFromAxisAngle(aim, near ? 0.19 + 0.33 * draw : -0.18))
    seat.sub(offset.fromArray(wrist).applyQuaternion(turnWrist))
    target.makeRotationFromQuaternion(turnWrist).setPosition(seat).premultiply(b[2])
  }

  a.study = (t) => {
    const sigh = MathUtils.euclideanModulo(t, period) - at
    const call = MathUtils.euclideanModulo(t - (ahead?.character?.cue?.[1] ?? 6.69), period)
    const listen = pulse(call, 0.17, 0.63, 1.17, 2.15)
    const turn = pulse(call, 0.31, 0.91, 1.33, 2.3)
    const inhale = pulse(sigh, -1.18, -0.56, -0.24, 0.06)
    const release = pulse(sigh, 0, 0.35, 0.7, 1.52)
    // The shoulders follow the glance. Later she looks back briefly,
    // keeping the nearer palm drawn in until the sigh has begun.
    check = pulse(call, 0.53, 1.04, 1.43, 2.46)
    const glance = pulse(sigh, -1.54, -1.07, -0.65, -0.09)
    hold = pulse(sigh, -0.74, -0.32, 0.1, 0.68)
    draw = 0.52 * inhale + 0.27 * hold + 0.28 * check
    ease = pulse(sigh, 0.14, 0.6, 0.95, 1.65)
    const settle = pulse(sigh, 0.74, 1.31, 1.55, 2.22)
    return {
      fix: ahead ? 0.49 * listen + 0.24 * glance : 0,
      yaw: -0.09 * turn + 0.064 * settle,
      pitch: -0.037 * turn - 0.051 * inhale + 0.074 * release,
      tilt: 0.054 * turn + 0.027 * hold - 0.036 * ease,
      incline: -0.036 * check - 0.018 * inhale + 0.033 * ease,
      brow: 0.19 * listen + 0.12 * glance - 0.17 * release,
      squint: 0.16 * turn + 0.18 * release,
      blink: 0.34 * pulse(call, 1.43, 1.7, 1.75, 2.05) + 0.48 * pulse(sigh, -0.27, 0.06, 0.13, 0.58),
      breath: 0.34 * inhale - 0.32 * release,
      part: 0.11 * inhale,
      smile: -0.12 * turn - 0.19 * hold,
      leftCurl: 0.14 * turn - 0.12 * ease,
      rightCurl: 0.09 * hold + 0.16 * release - 0.105 * settle,
    }
  }
}
