import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, fb } from '../../paint.js'
import { eyes } from '../acting.js'
import { pulse } from '../rig.js'

const at = 14.31

export default {
  name: 'Опалённый стеклодув',
  build: [0.31, -0.86, -0.51, -0.72],
  face: [-0.86, -0.77, 0.72, 0.96, 0.44, 0.57, 0.48, -0.34],
  tones: [-0.83, -0.35, -0.43, -0.47, 0.4],
  look: -0.27,
  pitch: 0.09,
  brace: 0.48,
  voice: 'groan',
  rate: 0.89,
  breath: 3.76,
}

const smooth = MathUtils.smoothstep
const wash = (x, y, w, h) => Math.exp(-((x / w) ** 2) - (y / h) ** 2)
const soot = color(0x211e1c)
const ash = color(0xa4a99d)
const copper = color(0x815138)

function sculpt(a) {
  const { o, b, body } = a
  const { theta, pelvis, face } = body
  const g = o.geometry.clone()
  const { position, joints, color: pigment } = g.attributes
  const local = new Vector3()
  const crown = new Vector3(...face.origin)
  const ink = soot.clone()
  const spineY = Math.cos(theta)
  const spineZ = Math.sin(theta)
  let reachedHair = false
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const other = joints.getY(i)
    const weight = joints.getZ(i)
    // Portrait strands follow the torso and are the first unblended 3-to-2 vertices.
    const hair = joint === 3 && other === 2 && (reachedHair || weight === 0)
    reachedHair ||= hair
    const neck = (joint === 2 && other === 3) || (joint === 3 && other === 2 && !hair)
    local.fromBufferAttribute(position, i)
    ink.fromBufferAttribute(pigment, i)
    if (joint >= 3 && joint <= 12 && !neck) {
      local.applyMatrix4(b[29])
      const { x, y, z } = local
      const grain = fb(x * 19 + 2.3 * z, y * 13 - 1.7 * z)
      if (hair) {
        // Crop the nape close and keep the same shallow ridges over the crown.
        const nape = smooth(-y, 0.17, 0.72) * smooth(-z, 0.04, 0.6)
        local.x *= 1 - 0.098 * nape
        local.y += 0.16 * nape
        local.z += 0.13 * nape
        ink.lerp(soot, 0.69).multiplyScalar(0.63 + 0.13 * grain)
      } else {
        const front = smooth(z, 0.43, 0.74)
        const bank = smooth(x, -0.25, 0.36)
        const brow = wash(x - 0.31, y - 0.161 - 0.16 * x, 0.222, 0.059)
        const bridge = wash(x - 0.056, y + 0.173 - 0.9 * x, 0.071, 0.128)
        const glint = Math.max(brow * (0.53 + 0.47 * bank), bridge * 0.9) * front
        const stroke = clamp(1.47 * glint * (0.92 + 0.49 * grain + 0.14 * Math.sin(31 * x + 11 * y)))
        const cheek = wash(x - 0.43, y + 0.26, 0.16, 0.23) * front
        if (joint === 4 || joint === 5 || joint === 6) {
          ink.lerp(soot, joint === 4 ? 0.79 : 0.22).multiplyScalar(0.73 + 0.14 * bank)
        } else {
          ink
            .lerp(soot, 0.61 + 0.13 * (1 - front))
            .multiplyScalar(0.81 + 0.16 * grain)
            .lerp(copper, 0.18 * cheek)
            .lerp(ash, stroke)
        }
      }
      // Keep lips, lids and their moving joints at the original landmarks.
      const vault = smooth(y, 0.33, 1.08)
      local.x *= 1 - 0.061 * vault
      local.y += vault * (0.077 - 0.037 * x)
      local.applyMatrix4(b[28])
      position.setXYZ(i, local.x, local.y, local.z)
    } else {
      const { x, y, z } = local
      const height = (y - pelvis) * spineY + z * spineZ
      const depth = z * spineY - (y - pelvis) * spineZ
      const grain = fb(65 * x + 6 * z, 39 * y - 27 * z)
      const tendon = wash(x - 0.032, height - 0.614, 0.037, 0.04) * smooth(depth, 0.025, 0.092)
      const collar =
        wash(x - 0.071 + 0.07 * depth, height - 0.54, 0.062, 0.035) * smooth(depth, 0.02, 0.11)
      ink
        .lerp(soot, 0.64)
        .multiplyScalar(0.81 + 0.2 * grain)
        .lerp(copper, 0.19 * tendon + 0.14 * collar)
      if (neck) {
        // The stretch is mostly in the upper neck; the clavicles stay seated.
        const join = smooth(height, 0.593, 0.716)
        local.x *= 1 - 0.13 * join
        local.lerp(crown, 0.27 * join)
        joints.setZ(i, Math.round(MathUtils.lerp(weight, joint === 2 ? 255 : 0, join)))
        position.setXYZ(i, local.x, local.y, local.z)
      }
    }
    pigment.setXYZ(i, ink.r, ink.g, ink.b)
  }
  g.computeVertexNormals()
  g.computeBoundingSphere()
  g.sitter = body
  o.geometry = g
}

export function glassblower(w, o, ahead) {
  const a = o.actor
  const { body, b, character } = a
  sculpt(a)
  o.material = w.flesh ?? o.material
  a.restBend = -0.835
  a.restYaw = 1.135
  a.restPitch = -0.315
  a.restTilt = 0.13
  a.yaw = 1.07
  a.pitch = 0.251
  const {
    cue: [period],
  } = character
  character.cue = [period, at]
  // The deck uses the short cut of the groan. Release the lips as it fades.
  character.envelope = cuts.groan[2].map((level, i) => level * (1 - smooth(i / 20, 0.714, 0.864)))
  character.clutch = 0.3
  const focus = new Vector3()
  if (ahead)
    a.focusTarget = () => {
      eyes(ahead, focus)
      focus.y -= 0.058
      return focus
    }
  let lift = 0
  let release = 0
  a.study = (t) => {
    const phase = MathUtils.euclideanModulo(t, period)
    const call = MathUtils.euclideanModulo(t - (ahead?.character?.cue[1] ?? 5.42), period)
    const listen = pulse(call, 0.19, 0.82, 1.16, 2.57)
    const inhale = pulse(phase, at - 1.59, at - 0.74, at - 0.29, at + 0.21)
    release = pulse(phase, at + 0.12, at + 0.47, at + 0.87, at + 1.66)
    lift = inhale - 0.29 * release
    return {
      fix: ahead ? 0.26 * listen : 0,
      yaw: -0.134 * listen + 0.074 * inhale,
      pitch: 0.082 * listen - 0.07 * inhale + 0.072 * release,
      tilt: -0.049 * listen + 0.035 * release,
      brow: 0.219 * listen + 0.134 * inhale - 0.266 * release,
      blink: 0.46 * pulse(phase, at + 0.7, at + 1.02, at + 1.08, at + 1.45),
      squint: 0.243 * release,
      smile: -0.217 * release,
      breath: 0.312 * inhale - 0.347 * release,
      part: 0.085 * inhale,
      incline: -0.039 * inhale + 0.039 * release,
      leftCurl: 0.137 * release,
      rightCurl: 0.211 * inhale - 0.086 * release,
    }
  }
  a.elbowDirection = { '-1': [-0.64, -0.74, -0.3], 1: [0.53, -0.71, -0.46] }
  const rest = body.arms.map(({ knuckle, wrist }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  const origin = new Vector3(body.hips, body.pelvis, 0)
  const slope = new Matrix4().makeRotationX(body.theta)
  const seat = new Vector3()
  const direction = new Vector3()
  const turn = new Quaternion()
  const roll = new Quaternion()
  a.carry = (side, wrist, target) => {
    const near = side > 0
    seat.set(
      near ? 0.204 - 0.015 * lift : -0.269,
      near ? -0.013 + 0.061 * lift : -0.074 + 0.024 * release,
      near ? 0.181 + 0.019 * lift : 0.048
    )
    direction.set(near ? -0.25 - 0.13 * lift : -0.16, -0.97, near ? 0.34 + 0.26 * lift : -0.125)
    direction.transformDirection(slope)
    turn.setFromUnitVectors(rest[Number(near)], direction)
    turn.premultiply(roll.setFromAxisAngle(direction, near ? 0.55 + 0.19 * lift : -0.19))
    seat.applyMatrix4(slope).add(origin).sub(direction.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }
}
