import { BufferAttribute, Color, MathUtils, Quaternion, Vector3 } from 'three'
import { clamp, color, fb } from '../../paint.js'
import { Forms } from '../../forms.js'
import { bind, pulse } from '../rig.js'
import { rings } from '../sculpt.js'
import { setHair } from './portrait.js'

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

// Keep the crown dark behind the small yellow marks. Short locks turn
// back from the temples and break into uneven points across the nape.
function crop(w, frame) {
  const rows = w.cpu ? 18 : 31
  const sides = w.cpu ? 52 : 96
  const ridges = []
  const dye = soot.clone()
  const hair = rings(
    new Forms(),
    rows,
    sides,
    (row, angle) => {
      const t = Math.max(0, row - 1) / (rows - 2)
      const x = Math.sin(angle)
      const z = Math.cos(angle)
      const wave = Math.sin(5 * angle + 2.3 * t) + 0.43 * Math.sin(9 * angle - 4 * t)
      const lock = Math.cos(17 * angle + 1.4 * wave + 3 * t)
      const wisps = Math.sin(9 * angle - 3 * t + 0.9 * wave)
      const tips = 1 - smooth(t, 0.58, 1)
      const temple = dab(Math.abs(x) - 0.71, z - 0.72, 0.17, 0.22)
      const hem =
        0.131 + 0.51 * z + 0.142 * temple - 0.046 * x + 0.042 * wave - 0.033 * lock + 0.029 * wisps
      const arc = Math.acos((hem - 0.17) / 0.986) * (1 - t)
      const turn = angle + (0.16 * x - 0.12) * Math.sin(Math.PI * t) + 0.39 * t * t
      const r = Math.sin(arc) * (row ? 1 : 0.76)
      const tuft = (0.017 * lock + 0.014 * wave + 0.01 * wisps) * tips
      ridges.push((0.5 + 0.32 * lock + 0.18 * wisps) * r * tips)
      return [
        (0.753 + tuft) * r * Math.sin(turn) - 0.031 * t,
        0.17 + 0.986 * Math.cos(arc) + tuft * r - (row ? 0 : 0.043),
        -0.059 + (0.876 + tuft) * r * Math.cos(turn) - 0.035 * t,
      ]
    },
    (x, y, z, i) => {
      const grain = fb(17 * x + 8 * z, 10 * y - 7 * z)
      const temple = smooth(Math.abs(x), 0.4, 0.71) * smooth(z, -0.25, 0.36)
      return dye
        .copy(soot)
        .lerp(ash, 0.06 + ridges[i] * (0.22 + 0.33 * temple))
        .multiplyScalar(0.9 + 0.28 * grain)
    }
  )
  bind(hair, 3, 2)
  hair.setAttribute('art', new BufferAttribute(new Float32Array(hair.attributes.position.count * 3), 3))
  return hair.applyMatrix4(frame)
}

// Follow the radial side of each wrist into the thumb pad. Work in
// the palm frame so the crease and raised knuckles turn with the hand.
function wristStudy({ wrist, knuckle, d }) {
  const root = new Vector3(...wrist)
  const along = new Vector3(...knuckle).sub(root).normalize()
  const back = new Vector3(d, 0, -0.18)
  back
    .addScaledVector(along, -back.dot(along))
    .normalize()
    .applyAxisAngle(along, -0.07 * d)
  const across = new Vector3().crossVectors(back, along).multiplyScalar(d)
  const delta = new Vector3()
  return (p, dye) => {
    delta.subVectors(p, root)
    const u = delta.dot(along)
    const v = delta.dot(across)
    const dorsal = smooth(delta.dot(back), -0.009, 0.01)
    const thumb = (1 - dorsal) * dab(u - 0.03, v + 0.018, 0.024, 0.014)
    const crease = (1 - dorsal) * dab(u - 0.049 + 0.48 * v, v + 0.002, 0.007, 0.023)
    const bone = dorsal * dab(u + 0.012, v - 0.016, 0.016, 0.009)
    const ridge = dorsal * dab(u - 0.079 + 0.11 * v, v, 0.014, 0.035)
    const tendon = dorsal * dab(u - 0.024, v + 0.007 + 0.14 * u, 0.075, 0.008)
    p.addScaledVector(back, 0.0027 * bone + 0.0019 * ridge + 0.0014 * tendon - 0.0021 * thumb)
    dye
      .lerp(umber, 0.36 * thumb + 0.19 * ridge)
      .lerp(ash, 0.31 * bone + 0.26 * tendon)
      .multiplyScalar(1 + 0.13 * ridge - 0.31 * crease)
  }
}

function profile(w, a) {
  const { o, b, body } = a
  const mesh = o.geometry.clone()
  const { position, joints, color: pigment } = mesh.attributes
  const { theta, pelvis, yaw, dip } = body
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  const twist = Math.sin(yaw)
  const p = new Vector3()
  const dye = new Color()
  const wrists = body.arms.map(wristStudy)
  let eyes = false
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    dye.fromBufferAttribute(pigment, i)
    const bone = joints.getX(i)
    const link = joints.getY(i)
    eyes ||= bone === 4
    if (bone === 3 && link === 2) {
      if (eyes) continue
      // The shader treats (3,2) as hair, including the upper neck.
      // Reverse the blend on skin without changing the motion.
      joints.setXYZ(i, 2, 3, 255 - joints.getZ(i))
    }
    const neck = (bone === 2 && link === 3) || (bone === 3 && link === 2)
    if (bone >= 3 && bone <= 12 && !neck) {
      const { x, y, z } = p.applyMatrix4(b[29])
      const stroke = fb(8 * x + 5 * z, 19 * y - 6 * z)
      const front = smooth(z, 0.17, 0.7)
      const arch = dab(Math.abs(x) - 0.39, y + 0.16, 0.24, 0.13) * front
      const hollow = dab(Math.abs(x) - 0.42, y + 0.34, 0.28, 0.12) * front
      // Keep the brow and nose on one high profile and let the lower cheek fall away.
      const bridge = dab(x - 0.028, y + 0.13, 0.12, 0.32) * smooth(z, 0.59, 0.81)
      const brow = dab(x - 0.21 + 0.19 * y, y - 0.34, 0.28, 0.23) * front
      const orbit = dab(Math.abs(x) - 0.274, y + 0.044, 0.168, 0.089) * front
      const hinge = dab(Math.abs(x) - 0.473, y + 0.493, 0.121, 0.16) * smooth(z, -0.19, 0.14)
      const point = dab(x - 0.014, y + 0.748, 0.172, 0.111) * front
      const jaw = smooth(-y, 0.29, 0.92)
      p.x *= 0.98 - 0.061 * jaw + 0.041 * hinge
      p.y += 0.082 * y * (1 - jaw)
      p.z += 0.081 * bridge + 0.031 * arch - 0.05 * hollow + 0.022 * point - 0.013 * orbit
      if (bone >= 4 && bone <= 6) {
        dye.lerp(soot, bone === 4 ? 0.84 : 0.36)
      } else {
        const glint = smooth(z, 0.12, 0.54) * (0.32 + 0.68 * smooth(x, -0.12, 0.09))
        const cheek = dab(Math.abs(x) - 0.39 + 0.27 * (y + 0.49), y + 0.48, 0.13, 0.1) * glint
        const chin = dab(Math.abs(x) - 0.18 - 0.27 * (y + 0.7), y + 0.69, 0.13, 0.074) * glint
        const ridge = 0.73 * brow + 0.89 * bridge + 0.15 * arch
        // Three broken touches descend from the cheek to the underside of the chin.
        const tip = dab(x + 0.034, y + 0.837, 0.09, 0.049) * smooth(z, 0.26, 0.54)
        const light = clamp((ridge + 0.86 * cheek + 0.85 * chin + 0.76 * tip) * (0.9 + 0.31 * stroke))
        dye
          .lerp(soot, 0.51)
          .lerp(umber, 0.14 * arch + 0.14 * front + 0.24 * hinge)
          .lerp(gold, 0.85 * light)
          .lerp(citron, 0.89 * light ** 2)
          .multiplyScalar(0.87 + 0.17 * stroke + 1.35 * light ** 2 - 0.19 * hollow - 0.26 * orbit)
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
      const front = smooth(depth, 0.013, 0.075)
      const collar = front * dab(side - 0.076, h - 0.502 - 0.17 * side, 0.061, 0.024)
      const cord = front * dab(side - 0.031 - 0.33 * (h - 0.535), h - 0.575, 0.018, 0.068)
      const nape = rear * dab(side - 0.032, h - 0.532 + 0.44 * side, 0.046, 0.079)
      if (bone <= 2 || neck) {
        // Carry the inner edges of the blades into the furrow and the lower crest of the pelvis.
        const relief =
          (1 - smooth(side, 0.127, 0.186)) *
          (0.009 * blade -
            0.006 * spine -
            0.004 * loins +
            0.006 * crest +
            0.004 * nape -
            0.0045 * collar -
            0.003 * cord)
        p.y += s * relief
        p.z -= c * relief
      }
      const flank = front * dab(side - 0.103, h - 0.39 + 0.43 * side, 0.09, 0.082)
      dye
        .lerp(soot, 0.59)
        .lerp(ash, 0.15 * blade + 0.21 * cord + 0.17 * nape)
        .lerp(umber, 0.22 * flank + 0.24 * crest + 0.27 * collar)
        .multiplyScalar(0.82 + 0.19 * stroke - 0.16 * spine + 0.15 * blade + 0.11 * collar)
      if (bone === 14 || bone === 15) wrists[0](p, dye)
      if (bone === 17 || bone === 18) wrists[1](p, dye)
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  setHair(a, mesh, crop(w, b[28]))
}

export function founder(w, o, ahead) {
  const a = o.actor
  const { b, body, character } = a
  const [period, at] = character.cue
  const sigh = ahead?.character.cue[1]
  profile(w, a)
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
  let release = 0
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
      aim.set(-0.28 - 0.11 * draw, -0.72 + 0.12 * press, 0.63 + 0.14 * press - 0.1 * release)
    } else {
      seat.set(-0.24 + 0.018 * press, 0.583 + 0.022 * draw, 0.51 - 0.042 * press)
      aim.set(0.17 + 0.08 * press, -0.86, 0.47 - 0.06 * release)
    }
    aim.normalize()
    turn.setFromUnitVectors(rest[Number(near)], aim)
    turn.premultiply(
      roll.setFromAxisAngle(aim, near ? 0.23 + 0.31 * press - 0.13 * release : -0.18 + 0.11 * release)
    )
    seat.sub(offset.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }

  a.study = (t) => {
    const cycle = MathUtils.euclideanModulo(t, period)
    const time = cycle - at
    // He checks the dyer on her breath. The eyes lead both turns.
    const listen = ahead ? pulse(cycle - sigh, 0.08, 0.43, 0.71, 1.34) : 0
    const cant = ahead ? pulse(cycle - sigh, 0.24, 0.66, 0.99, 1.61) : 0
    const fix = pulse(time, -1.33, -0.64, 0.39, 1.15)
    const inhale = pulse(time, -1.11, -0.27, -0.13, 0.19)
    const exhale = pulse(time, 0, 0.29, 0.68, 1.51)
    press = pulse(time, -0.62, -0.11, 0.32, 0.94)
    // The arm hangs briefly at the top of the breath. The fingers
    // uncurl only after the wrist has started to drop.
    draw = pulse(time, -0.97, -0.18, 0.05, 0.58)
    fall = pulse(time, 0.35, 0.91, 1.24, 2.04)
    release = pulse(time, 0.53, 1.03, 1.38, 2.28)
    return {
      fix: ahead ? 0.45 * fix + 0.26 * listen : 0,
      pitch: -0.068 * inhale + 0.095 * exhale,
      yaw: 0.078 * press - 0.058 * fall - 0.044 * cant,
      tilt: -0.036 * inhale + 0.051 * exhale + 0.029 * cant,
      incline: -0.041 * inhale + 0.043 * exhale,
      brow: 0.105 * inhale - 0.24 * press + 0.095 * listen,
      squint: 0.18 * press + 0.12 * exhale,
      blink: 0.38 * pulse(time, 0.47, 0.73, 0.79, 1.07),
      smile: -0.23 * press,
      breath: 0.38 * pulse(time, -1.11, -0.28, -0.24, 0.02) - 0.38 * pulse(time, 0.02, 0.35, 0.68, 1.51),
      part: 0.065 * inhale,
      leftCurl: 0.12 * press - 0.09 * release + 0.071 * cant,
      rightCurl: 0.23 * press - 0.12 * release,
    }
  }
}
