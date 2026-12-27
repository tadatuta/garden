import { Color, MathUtils, Quaternion, Vector3 } from 'three'
import { clamp, color, fb } from '../../paint.js'
import { pulse } from '../rig.js'

export default {
  name: 'Норовистый литейщик',
  build: [0.62, 0.41, 0.84, -0.17],
  face: [-0.52, 0.53, 0.36, 0.67, -0.15, 0.79, 0.86, 0.63],
  tones: [-0.29, 0.38, 0.74, -0.48, -0.64],
  look: 0.91,
  pitch: -0.43,
  brace: 0.77,
  voice: 'groan',
  rate: 0.87,
  breath: 4.91,
}

const smooth = MathUtils.smoothstep
const dab = (x, y, width, height) => Math.exp(-((x / width) ** 2) - (y / height) ** 2)
const soot = color(0x211d19)
const umber = color(0x6c4b33)
const ash = color(0x45463b)
const gold = color(0xcba34c)
const citron = color(0xf2e68a)

function profile(a) {
  const { o, b, body } = a
  const mesh = o.geometry.clone()
  const { position, joints, color: pigment } = mesh.attributes
  const { theta, pelvis, yaw, dip } = body
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  const twist = Math.sin(yaw)
  const p = new Vector3()
  const dye = new Color()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    dye.fromBufferAttribute(pigment, i)
    const bone = joints.getX(i)
    const link = joints.getY(i)
    const hair = bone === 3 && link === 2 && joints.getZ(i) === 0
    const neck = (bone === 2 && link === 3) || (bone === 3 && link === 2 && !hair)
    if (bone >= 3 && bone <= 12 && !neck) {
      const { x, y, z } = p.applyMatrix4(b[29])
      const stroke = fb(8 * x + 5 * z, 19 * y - 6 * z)
      const front = smooth(z, 0.17, 0.7)
      const arch = dab(Math.abs(x) - 0.39, y + 0.16, 0.24, 0.13) * front
      const hollow = dab(Math.abs(x) - 0.42, y + 0.34, 0.28, 0.12) * front
      // Keep the brow and nose on one high profile and let the lower cheek fall away.
      const bridge = dab(x - 0.028, y + 0.13, 0.12, 0.32) * smooth(z, 0.59, 0.81)
      const brow = dab(x - 0.21 + 0.19 * y, y - 0.34, 0.28, 0.23) * front
      const jaw = smooth(-y, 0.29, 0.92)
      p.x *= 0.98 - 0.061 * jaw
      p.y += 0.082 * y * (1 - jaw)
      p.z += 0.081 * bridge + 0.031 * arch - 0.05 * hollow
      if (hair) {
        const swept = 0.5 + 0.5 * Math.sin(14 * Math.atan2(x, z) + 11 * y + 1.7 * stroke)
        const shell = Math.hypot(x / 0.78, (y - 0.14) / 0.94, (z + 0.057) / 0.89)
        const comb = 1 - 0.56 * Math.max(0, shell - 1.015)
        p.set(p.x * comb, 0.14 + (p.y - 0.14) * comb, -0.057 + (p.z + 0.057) * comb)
        p.x -= 0.038 * smooth(y, 0.19, 1.03)
        dye
          .lerp(soot, 0.73)
          .lerp(ash, 0.06 + 0.15 * swept)
          .multiplyScalar(0.75 + 0.26 * stroke)
      } else if (bone >= 4 && bone <= 6) {
        dye.lerp(soot, bone === 4 ? 0.84 : 0.36)
      } else {
        const glint = smooth(z, 0.12, 0.54) * (x < 0 ? 0.58 : 1)
        const cheek = dab(Math.abs(x) - 0.39 + 0.27 * (y + 0.49), y + 0.48, 0.13, 0.1) * glint
        const chin = dab(Math.abs(x) - 0.18 - 0.27 * (y + 0.7), y + 0.69, 0.13, 0.074) * glint
        const ridge = 0.73 * brow + 0.89 * bridge + 0.15 * arch
        // Two broken touches of pale pigment under the lit profile, following the jaw planes.
        const light = clamp((ridge + 0.86 * cheek + 0.78 * chin) * (0.87 + 0.31 * stroke))
        dye
          .lerp(soot, 0.51)
          .lerp(umber, 0.14 * arch + 0.14 * front)
          .lerp(gold, 0.85 * light)
          .lerp(citron, 0.89 * light ** 2)
          .multiplyScalar(0.87 + 0.17 * stroke + 1.35 * light ** 2 - 0.19 * hollow)
      }
      p.applyMatrix4(b[28])
    } else {
      const { x, y, z } = p
      const h = c * (y - pelvis) + s * z - x * dip
      const depth = c * z - s * (y - pelvis) + x * twist
      const stroke = fb(40 * x + 18 * depth, 31 * h - 7 * depth)
      const rear = 1 - smooth(depth, -0.1, -0.024)
      const side = Math.abs(x)
      const blade = rear * dab(side - 0.091 - 0.32 * (h - 0.42), h - 0.397 - 0.055 * x, 0.052, 0.104)
      const spine = rear * dab(x, h - 0.317, 0.018, 0.204)
      const loins = rear * dab(side - 0.065, h - 0.215, 0.065, 0.106)
      const crest = rear * dab(side - 0.098, h - 0.088 + 0.25 * side, 0.072, 0.041)
      if (bone <= 2 && link <= 2) {
        // Carry the inner edges of the blades into the furrow and the lower crest of the pelvis.
        const relief = 0.009 * blade - 0.006 * spine - 0.004 * loins + 0.006 * crest
        p.y += s * relief
        p.z -= c * relief
      }
      const flank = smooth(depth, 0.014, 0.09) * dab(side - 0.103, h - 0.39 + 0.43 * side, 0.09, 0.082)
      const tendon = neck ? dab(x - 0.055 + 0.36 * (h - 0.57), h - 0.567, 0.032, 0.09) : 0
      dye
        .lerp(soot, 0.59)
        .lerp(ash, 0.15 * blade + 0.19 * tendon)
        .lerp(umber, 0.22 * flank + 0.24 * crest + 0.11 * tendon)
        .multiplyScalar(0.82 + 0.19 * stroke - 0.16 * spine)
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  mesh.sitter = body
  mesh.computeBoundingSphere()
  o.geometry = mesh
}

export function founder(_w, o, ahead) {
  const a = o.actor
  const { b, body, character } = a
  const [period, at] = character.cue
  profile(a)
  a.focusTarget = ahead
  a.restBend = -0.238
  a.restPitch = -0.214
  a.restYaw = -0.058
  a.restTilt = 0.032
  a.pitch = 0.232
  a.yaw = 0.36
  // Bring the ordinary chest movement back to the same beat before each call.
  character.breath = period / 5
  character.clutch = 0.34
  b[27].elements.splice(12, 4, 0.48, 0.51, 0.42, 8.57)
  b[30].elements.splice(8, 4, -0.35, -0.51, -0.44, -0.2)

  let draw = 0
  let press = 0
  let fall = 0
  const rest = body.arms.map(({ wrist, knuckle }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  const seat = new Vector3()
  const aim = new Vector3()
  const offset = new Vector3()
  const turn = new Quaternion()
  const roll = new Quaternion()
  a.elbowDirection = { '-1': [-0.69, -0.29, -0.56], 1: [0.65, -0.69, -0.34] }
  a.carry = (side, wrist, target) => {
    const near = side > 0
    if (near) {
      seat.set(0.234 + 0.012 * press, 0.678 + 0.076 * draw - 0.038 * fall, 0.568 - 0.048 * draw)
      aim.set(-0.21 - 0.2 * draw, -0.96 + 0.14 * draw, 0.13 + 0.27 * press)
    } else {
      seat.set(-0.24 + 0.018 * press, 0.583 + 0.022 * draw, 0.51 - 0.042 * press)
      aim.set(-0.11, -0.99, 0.1 - 0.13 * fall)
    }
    aim.normalize()
    turn.setFromUnitVectors(rest[Number(near)], aim)
    turn.premultiply(roll.setFromAxisAngle(aim, near ? 0.23 + 0.38 * draw - 0.16 * fall : -0.18))
    seat.sub(offset.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }

  a.study = (t) => {
    const time = MathUtils.euclideanModulo(t, period) - at
    const fix = pulse(time, -0.91, -0.21, 0.39, 1.15)
    const inhale = pulse(time, -1.11, -0.27, -0.13, 0.19)
    const exhale = pulse(time, 0, 0.29, 0.68, 1.51)
    press = pulse(time, -0.62, -0.11, 0.32, 0.94)
    draw = 0.83 * inhale + 0.19 * press
    fall = pulse(time, 0.35, 0.91, 1.24, 2.04)
    return {
      fix: ahead ? 0.45 * fix : 0,
      pitch: -0.068 * inhale + 0.095 * exhale,
      yaw: 0.078 * press - 0.058 * fall,
      tilt: -0.036 * inhale + 0.051 * exhale,
      incline: -0.041 * inhale + 0.043 * exhale,
      brow: 0.105 * inhale - 0.24 * press,
      squint: 0.18 * press + 0.12 * exhale,
      blink: 0.38 * pulse(time, 0.47, 0.73, 0.79, 1.07),
      smile: -0.23 * press,
      breath: 0.38 * pulse(time, -1.11, -0.28, -0.24, 0.02) - 0.38 * pulse(time, 0.02, 0.35, 0.68, 1.51),
      part: 0.065 * inhale,
      leftCurl: 0.12 * press - 0.09 * fall,
      rightCurl: 0.23 * press - 0.12 * fall,
    }
  }
}
