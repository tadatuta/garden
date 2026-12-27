import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Forms } from '../../forms.js'
import { clamp, color, fb } from '../../paint.js'
import { bind, pulse } from '../rig.js'
import { rings } from '../sculpt.js'

export default {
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
  const g = rings(
    new Forms(),
    rows,
    sides,
    (row, angle) => {
      const t = Math.max(0, row - 1) / (rows - 2)
      const across = Math.sin(angle)
      const front = Math.cos(angle)
      const hem = 0.19 + 0.212 * Math.max(0, front) + 0.61 * Math.min(0, front)
      const arc = (1 - t) * Math.acos((hem - 0.16) / 0.93)
      const turn = angle + 0.21 * Math.sin(2.3 * t) * (0.48 + 0.52 * front)
      const sweep = 0.5 + 0.5 * Math.sin(13 * angle + 6 * t + 0.76 * Math.sin(5 * angle))
      const rim = Math.sin(arc) * (row ? 1 : 0.88)
      // The two low masses continue the uneven silhouette over the temples.
      const near = wash(across - 0.93, t - 0.215, 0.29, 0.143) * smooth(front, -0.54, 0.05)
      const far = wash(across + 0.96, t - 0.28, 0.27, 0.192) * (1 - smooth(front, -0.25, 0.57))
      return [
        rim * Math.sin(turn) * (0.752 + 0.234 * near + 0.147 * far + 0.024 * sweep) - 0.062 * t,
        0.16 +
          0.944 * Math.cos(arc) +
          0.171 * far -
          0.096 * near +
          0.032 * sweep * rim -
          (row ? 0 : 0.033),
        -0.061 + rim * Math.cos(turn) * (0.878 + 0.017 * sweep) - 0.096 * near,
      ]
    },
    (x, y, z) => {
      const grain = fb(16 * x + 9 * z, 7 * y - 2.6 * z)
      const dry = 0.5 + 0.5 * Math.sin(22 * x - 8 * y + 17 * z + 1.8 * Math.sin(6 * y - 2 * z))
      return soot
        .clone()
        .lerp(slate, clamp(0.16 + 0.29 * dry + 0.15 * grain))
        .multiplyScalar(0.94)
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
  const hair = (i) => joints.getX(i) === 3 && joints.getY(i) === 2 && joints.getZ(i) === 0
  const indices = []
  for (let i = 0; i < g.index.count; i += 3) {
    if (!hair(g.index.getX(i))) indices.push(g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2))
  }
  g.setIndex(indices)

  const p = new Vector3()
  const dye = soot.clone()
  const crown = new Vector3(...body.face.origin)
  const { theta, pelvis, dip, yaw } = body
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  for (let i = 0; i < position.count; i++) {
    if (hair(i)) continue
    const joint = joints.getX(i)
    const other = joints.getY(i)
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
      dye
        .lerp(soot, eyes ? (joint === 4 ? 0.88 : 0.41) : 0.61)
        .lerp(slate, eyes ? 0.11 * side : 0.39 * side + 0.28 * bridge)
        .multiplyScalar(0.92 + 0.13 * grain - 0.14 * socket)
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
      const trunk = joint <= 2 && other <= 3
      if (trunk) {
        // Carry the shoulder blades into a shallow spinal groove and a low iliac shelf.
        const relief = -0.008 * blade + 0.006 * spine + 0.006 * waist - 0.005 * crest
        p.y -= s * relief
        p.z += c * relief
      }
      dye
        .lerp(soot, 0.58)
        .lerp(brown, trunk ? 0.27 * blade + 0.22 * crest : 0.08)
        .multiplyScalar(0.88 + 0.19 * grain - 0.11 * spine)
      if (trunk || neck) {
        // Broken grey strokes over the forward tendon and the near chest.
        const front = smooth(depth, 0.028, 0.076)
        const tendon = wash(x - 0.022 - 0.32 * (h - 0.642), h - 0.638, 0.027, 0.046)
        const chest = wash(x - 0.084 + 0.17 * (h - 0.419), h - 0.414, 0.035, 0.069)
        const edge = 0.96 + 0.31 * grain + 0.15 * Math.sin(92 * x + 37 * h)
        const stroke = clamp(front * edge * (0.96 * chest + 0.76 * tendon))
        dye
          .lerp(ash, stroke)
          .lerp(chalk, 0.57 * stroke ** 3)
          .multiplyScalar(1 + 0.39 * stroke ** 2)
      }
      if (neck) {
        const join = smooth(h, 0.639, 0.718)
        p.lerp(crown, 0.17 * join)
        const weight = Math.round(MathUtils.lerp(joints.getZ(i), joint === 2 ? 255 : 0, join))
        if (!weight) joints.setY(i, joint)
        joints.setZ(i, weight)
      }
      position.setXYZ(i, p.x, p.y, p.z)
    }
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  o.geometry = mergeGeometries([g, sweptHair(w, a)])
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  g.dispose()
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
      seat.set(0.247 + 0.015 * check, 0.573 + 0.055 * draw, 0.422 + 0.063 * check)
      aim.set(-0.13 - 0.13 * draw, -0.98 + 0.11 * draw, 0.13 + 0.32 * check)
    } else {
      seat.set(-0.238 - 0.011 * ease, 0.575 + 0.024 * check, 0.497 - 0.055 * ease)
      aim.set(-0.08, -0.99, 0.1 - 0.26 * ease)
    }
    aim.normalize()
    turnWrist.setFromUnitVectors(rest[Number(near)], aim)
    turnWrist.premultiply(roll.setFromAxisAngle(aim, near ? 0.19 + 0.33 * draw : -0.18))
    seat.sub(offset.fromArray(wrist).applyQuaternion(turnWrist))
    target.makeRotationFromQuaternion(turnWrist).setPosition(seat).premultiply(b[2])
  }

  a.study = (t) => {
    const cycle = MathUtils.euclideanModulo(t, period)
    const call = MathUtils.euclideanModulo(t - (ahead?.character?.cue?.[1] ?? 6.69), period)
    const listen = pulse(call, 0.17, 0.63, 1.17, 2.15)
    const turn = pulse(call, 0.31, 0.91, 1.33, 2.3)
    const inhale = pulse(cycle, at - 1.18, at - 0.56, at - 0.24, at + 0.06)
    const release = pulse(cycle, at, at + 0.35, at + 0.7, at + 1.52)
    check = pulse(call, 0.53, 1.04, 1.43, 2.46)
    draw = 0.72 * inhale + 0.28 * check
    ease = pulse(cycle, at + 0.14, at + 0.6, at + 0.95, at + 1.65)
    return {
      fix: ahead ? 0.49 * listen : 0,
      yaw: -0.09 * turn,
      pitch: -0.037 * turn + 0.058 * release,
      tilt: 0.054 * turn - 0.027 * release,
      incline: -0.036 * turn + 0.024 * release,
      brow: 0.19 * listen - 0.17 * release,
      squint: 0.16 * turn + 0.13 * release,
      blink: 0.34 * pulse(call, 1.43, 1.7, 1.75, 2.05),
      breath: 0.34 * inhale - 0.32 * release,
      part: 0.11 * inhale,
      leftCurl: 0.14 * turn,
      rightCurl: 0.22 * release,
    }
  }
}
