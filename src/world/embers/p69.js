import { MathUtils, Quaternion, Vector3 } from 'three'
import { cuts } from '../../foley.js'
import { color, fb } from '../../paint.js'
import { terrainY } from '../grove.js'
import { X, Z } from '../map.js'
import { setHair } from '../procession/portrait.js'
import { pulse } from '../rig.js'

export default {
  name: 'Солевар у обрыва',
  build: [0.76, -0.41, 0.54, -0.37],
  face: [-0.46, 0.19, 0.82, 0.61, 0.47, 0.73, -0.38, 0.35],
  tones: [0.64, -0.56, 0.52, 0.28, 0.43],
  look: -0.48,
  pitch: 0.86,
  brace: 0.79,
  voice: 'groan',
  rate: 0.84,
  breath: 4.72,
}

const { smoothstep: smooth, euclideanModulo } = MathUtils
const dab = (x, y, sx, sy) => Math.exp(-((x / sx) ** 2) - (y / sy) ** 2)
const coal = color(0x2a241e)
const umber = color(0x644635)
const ochre = color(0xb88153)
const pale = color(0xd3ae83)
const ash = color(0x776d62)
// The spatial player crops this groan at 0.864 s. Its final fade
// starts at 0.70 s. Close on the last 20 Hz sample before the cut.
const groan = cuts.groan[2].map((level, i) => level * (1 - smooth(i / 20, 0.7, 0.85)))

function model(a) {
  const { body, b, o } = a
  const g = o.geometry.clone()
  const { position, joints, color: pigment } = g.attributes
  const p = new Vector3()
  const dye = umber.clone()
  const hair = coal.clone()
  const cos = Math.cos(body.theta)
  const sin = Math.sin(body.theta)
  const twist = Math.sin(body.yaw)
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
      const front = smooth(z, 0.24, 0.65)
      const side = Math.abs(x)
      const ridge = front * dab(x + 0.016 + 0.036 * y, y + 0.13, 0.082, 0.254)
      const cheek = front * dab(side - 0.391, y + 0.151 + 0.16 * x, 0.13, 0.117)
      const hollow = front * dab(side - 0.433 - 0.1 * y, y + 0.366, 0.122, 0.16)
      const socket = front * dab(side - 0.273, y + 0.006 + 0.12 * x, 0.17, 0.096)
      const beard = smooth(-y, 0.37, 0.71) * (0.47 + 0.53 * smooth(side, 0.1, 0.48))
      const stroke = fb(25 * x + 8 * y, 22 * y - 9 * z)
      p.z += 0.026 * ridge + 0.025 * cheek - 0.03 * hollow
      if (bone === 3 || bone >= 7) {
        dye
          .lerp(umber, 0.13 + 0.1 * stroke + 0.16 * hollow)
          .lerp(ash, beard * (0.13 + 0.27 * stroke))
          .lerp(pale, (0.16 * ridge + 0.28 * cheek) * (0.58 + 0.63 * stroke))
          .multiplyScalar(1 - 0.23 * socket - 0.19 * hollow)
      }
      if (bone === 3) {
        const angle = Math.atan2(x, z + 0.055)
        const around = Math.cos(angle)
        const recession = dab(Math.abs(Math.sin(angle)) - 0.56, around - 0.73, 0.3, 0.32)
        const flow = Math.sin(19 * angle + 7 * y + 0.74 * Math.sin(4 * angle))
        const tufts = flow * smooth(Math.hypot(x, z + 0.055), 0.1, 0.42)
        const hairline = 0.27 + 0.21 * around + 0.19 * recession + 0.032 * Math.sin(angle) + 0.031 * tufts
        const ear = (1 - smooth(y, 0.16, 0.32)) * smooth(side, 0.61, 0.74)
        const cover = (1 - ear) * smooth(y - hairline, -0.057, 0.044)
        const grey = dab(side - 0.64, y - 0.37, 0.14, 0.2)
        // Crop the hair close enough to describe the same head surface.
        // Vary the pigment and relief together across the temples and crown.
        hair
          .copy(coal)
          .lerp(umber, 0.28 + 0.15 * tufts + 0.19 * stroke)
          .lerp(ash, 0.21 * grey * stroke)
        dye.lerp(hair, cover)
        const relief = cover * (0.012 + 0.005 * tufts)
        p.x += relief * Math.sin(angle)
        p.y += 0.01 * cover * smooth(y, 0.35, 0.94)
        p.z += relief * around
      }
      p.applyMatrix4(b[28])
    } else {
      const { x, y, z } = p
      const h = cos * (y - body.pelvis) + sin * z - x * body.dip
      const depth = cos * z - sin * (y - body.pelvis) + x * twist
      const front = smooth(depth, 0.033, 0.106)
      const back = 1 - smooth(depth, -0.108, -0.032)
      const side = Math.abs(x)
      const stroke = fb(x * 27 + depth * 7, y * 21 - z * 16)
      dye.lerp(umber, 0.13 + 0.1 * stroke).multiplyScalar(0.9 + 0.15 * stroke)
      if (bone <= 2 || (bone === 3 && link === 2)) {
        const scapula = back * dab(side - 0.079 - 0.29 * (h - 0.411), h - 0.423 + 0.09 * x, 0.052, 0.091)
        const spine = back * dab(x, h - 0.297, 0.024, 0.176)
        const loin = back * dab(side - 0.104, h - 0.217 - 0.11 * x, 0.035, 0.11)
        const haunch = back * dab(side - 0.102, h - 0.059 + 0.13 * x, 0.056, 0.089)
        const costal = front * dab(side - 0.097, h - 0.341 + 0.45 * side, 0.065, 0.043)
        const belly = front * dab(side - 0.041, h - 0.183 + 0.11 * x, 0.071, 0.076)
        const crease = front * dab(side - 0.074, h - 0.113 - 0.19 * side, 0.085, 0.031)
        // Continue both scapulae through the loin into the haunch, while
        // the skin in front folds under the lower edge of the ribs.
        const relief =
          -0.0075 * scapula +
          0.005 * spine +
          0.003 * loin -
          0.004 * haunch +
          0.004 * costal +
          0.005 * belly -
          0.004 * crease
        p.y -= sin * relief
        p.z += cos * relief
        dye
          .lerp(ochre, (0.34 * scapula + 0.24 * costal + 0.16 * haunch) * (0.68 + 0.42 * stroke))
          .lerp(ash, 0.15 * crease + 0.12 * loin)
          .multiplyScalar(1 - 0.27 * spine - 0.16 * crease - 0.11 * loin)
      } else if ((bone >= 13 && bone <= 18) || bone >= 25) {
        const arm = body.arms[bone < 16 || bone === 25 ? 0 : 1]
        const [ex, ey, ez] = arm.elbow
        const [wx, wy, wz] = arm.wrist
        const elbow = dab(x - ex, y - ey, 0.125, 0.084)
        const vein = dab(x - wx - arm.d * 0.015, z - wz + 0.28 * (y - wy), 0.039, 0.041)
        const palm = smooth(wy - y, -0.035, 0.083)
        dye
          .lerp(ochre, 0.21 * elbow + 0.13 * palm)
          .lerp(ash, 0.16 * vein * (1 - palm))
          .multiplyScalar(1 - 0.13 * dab(y - ey + 0.02, z - ez - 0.04, 0.04, 0.043))
      } else {
        const leg = body.legs[bone < 22 ? 0 : 1]
        const [, ky, kz] = leg.knee
        const knee = dab(y - ky, z - kz - 0.048, 0.069, 0.086)
        const tendon = dab(side - 0.127, y - 0.26, 0.033, 0.138)
        const ankle = 1 - smooth(y, 0.017, 0.19)
        dye
          .lerp(ochre, knee * (0.27 + 0.22 * stroke))
          .lerp(pale, 0.12 * tendon * (0.59 + 0.52 * stroke))
          .lerp(ash, 0.34 * ankle * (0.61 + 0.51 * stroke))
          .multiplyScalar(1 - 0.23 * ankle * stroke)
      }
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  setHair(a, g)
}

export function salter(w, o) {
  const a = o.actor
  const { b, body, character } = a
  const [period, at] = character.cue
  model(a)
  const x = X(1696)
  const z = Z(302)
  // The fire moves above its fuel. Look at its foot on the same bank
  // and raise the open palm between the face and the rising heat.
  a.focusTarget = new Vector3(x, terrainY(w.ground, x, z) + 0.42, z)
  a.restBend = 0.023
  a.restPitch = -0.226
  a.restYaw = 0.094
  a.restTilt = -0.035
  a.pitch = 0.437
  a.yaw = -0.292
  character.clutch = 0.24
  character.envelope = groan

  const turn = new Quaternion()
  const roll = new Quaternion()
  const aim = new Vector3()
  const seat = new Vector3()
  const offset = new Vector3()
  const rest = body.arms.map(({ wrist, knuckle }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  a.elbowDirection = { '-1': [-0.76, -0.49, -0.35], 1: [0.83, -0.43, -0.34] }
  let recoil = 0
  let release = 0
  let shelter = 0
  a.carry = (side, wrist, target) => {
    if (side < 0) {
      seat.set(-0.253 - 0.044 * shelter, 0.615 + 0.19 * shelter, 0.567 + 0.067 * shelter)
      aim.set(-0.14 - 0.29 * shelter, -0.96 + 1.46 * shelter, 0.29 + 0.48 * shelter)
    } else {
      seat.set(0.238 + 0.014 * recoil, 0.604 + 0.066 * recoil - 0.016 * release, 0.481 + 0.042 * recoil)
      aim.set(0.041, -0.92, 0.38 - 0.14 * release)
    }
    aim.normalize()
    turn.setFromUnitVectors(rest[Number(side > 0)], aim)
    turn.premultiply(roll.setFromAxisAngle(aim, side < 0 ? -0.23 + 0.81 * shelter : 0.1 - 0.19 * recoil))
    seat.sub(offset.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }

  a.study = (t) => {
    const time = euclideanModulo(t, period) - at
    const sight = pulse(time, -1.35, -0.52, 0.38, 1.76)
    const intake = pulse(time, -1.08, -0.39, -0.05, 0.55)
    recoil = pulse(time, -0.53, 0.19, 0.58, 1.44)
    shelter = pulse(time, -0.89, -0.04, 0.55, 1.39)
    release = pulse(time, 0.13, 0.78, 1.18, 2.02)
    return {
      fix: 0.76 * sight,
      yaw: -0.076 * sight + 0.05 * release,
      pitch: 0.045 * recoil - 0.083 * intake + 0.039 * release,
      tilt: -0.057 * recoil + 0.024 * release,
      incline: -0.029 * intake + 0.039 * release,
      brow: 0.22 * intake - 0.31 * recoil,
      smile: -0.11 * sight - 0.17 * recoil,
      squint: 0.3 * recoil,
      breath: 0.34 * intake - 0.37 * release,
      part: 0.073 * intake,
      blink: 0.37 * pulse(time, 0.43, 0.69, 0.78, 1.13),
      leftCurl: -0.16 * shelter + 0.13 * recoil,
      rightCurl: 0.2 * recoil - 0.067 * release,
    }
  }
}
