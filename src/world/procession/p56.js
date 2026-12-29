import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { setHair } from './portrait.js'
import { Forms } from '../../forms.js'
import { color, fb } from '../../paint.js'
import { bind, pulse } from '../rig.js'
import { rings } from '../sculpt.js'

export default {
  name: 'Пугливый сукновал',
  build: [0.34, 0.23, 0.76, 0.12],
  face: [0.48, 0.64, -0.26, -0.55, -0.42, 0.17, -0.53, 0.62],
  tones: [-0.64, 0.71, 0.48, 0.31, 0.27],
  look: 0.82,
  pitch: -0.24,
  brace: 0.91,
  voice: 'sigh',
  rate: 1.16,
  breath: 2.97,
}

const { smoothstep: smooth, euclideanModulo } = MathUtils
const dab = (x, y, rx, ry) => Math.exp(-((x / rx) ** 2) - (y / ry) ** 2)
const soot = color(0x24211c)
const earth = color(0x594834)
const ash = color(0x918c6a)
const reflected = color(0xd9d9b3)

function hair(w, frame) {
  const rows = w.cpu ? 18 : 29
  const sides = w.cpu ? 48 : 78
  const dye = soot.clone()
  // Follow the same swept locks in relief and in paint. The ridges
  // taper into the crown and break the lower contour above each ear.
  const grain = []
  const cap = rings(
    new Forms(),
    rows,
    sides,
    (row, a) => {
      const t = Math.max(0, row - 1) / (rows - 2)
      const x = Math.sin(a)
      const z = Math.cos(a)
      const temple = dab(Math.abs(x) - 0.69, z - 0.69, 0.18, 0.28)
      const point = dab(Math.abs(x) - 0.96, z - 0.31, 0.13, 0.14)
      const wave = Math.sin(6 * a + 2 * t) + 0.32 * Math.sin(11 * a - 4 * t)
      const ridge = 0.5 + 0.5 * Math.cos(15 * a + 1.12 * wave - 2.8 * t)
      grain.push(ridge)
      const hem =
        0.148 + 0.482 * z + 0.133 * temple - 0.154 * point + 0.06 * x * z + 0.045 * wave - 0.055 * ridge
      const arc = (1 - t) * Math.acos((hem - 0.14) / 0.92)
      const sweep = 0.35 * Math.sin(Math.PI * t) * (0.71 + 0.29 * z) + 0.09 * x * t
      const strand = 0.038 * (ridge - 0.31) + 0.017 * wave
      const radius = Math.sin(arc) * (row ? 1 : 0.79)
      return [
        (0.779 + strand) * radius * Math.sin(a + sweep) - 0.015 * t,
        0.14 + 0.937 * Math.cos(arc) + strand * radius - (row ? 0 : 0.046),
        -0.073 + (0.879 + strand) * radius * Math.cos(a + sweep),
      ]
    },
    (x, y, z, i) => {
      const brush = fb(11 * x + 8 * y, 16 * z - 7 * y)
      const ridge = grain[i] * (1 - smooth(y, 0.86, 1.08))
      const edge = dab(x - 0.22 + 0.52 * (y - 0.63), y - 0.63, 0.14, 0.155) * smooth(z, 0.21, 0.5)
      return dye
        .copy(soot)
        .lerp(earth, 0.055 + 0.32 * ridge + 0.11 * brush)
        .lerp(ash, edge * (0.08 + 0.34 * ridge) * brush)
        .multiplyScalar(0.68 + 0.37 * brush)
    }
  )
  bind(cap, 3, 2)
  cap.setAttribute('art', new BufferAttribute(new Float32Array(cap.attributes.position.count * 3), 3))
  return cap.applyMatrix4(frame)
}

// Work along the hand in its rest frame. The tendons fan out from the
// wrist, ending in short pale strokes on the backs of the knuckles.
function handStudy({ d, wrist, knuckle }) {
  const origin = new Vector3(...wrist)
  const along = new Vector3(...knuckle).sub(origin).normalize()
  const outward = new Vector3(d, 0, -0.18)
  outward
    .addScaledVector(along, -outward.dot(along))
    .normalize()
    .applyAxisAngle(along, -0.07 * d)
  const across = new Vector3().crossVectors(outward, along).multiplyScalar(d)
  const delta = new Vector3()
  return (p, dye) => {
    delta.subVectors(p, origin)
    const u = delta.dot(along)
    const v = delta.dot(across)
    const back = smooth(delta.dot(outward), 0, 0.013)
    const fan = Math.cos(2 * Math.PI * (v / (0.013 + 0.006 * smooth(u, 0, 0.078)) + 0.5))
    const tendon = back * dab(u - 0.051, v, 0.043, 0.028) * (0.6 + 0.4 * fan)
    const ridge = back * dab(u - 0.078 + 0.12 * v, v, 0.013, 0.033)
    const pad = (1 - back) * dab(u - 0.039, v + 0.018, 0.024, 0.017)
    p.addScaledVector(outward, 0.0024 * tendon + 0.002 * ridge - 0.0028 * pad)
    dye.lerp(earth, 0.31 * pad).lerp(ash, 0.11 * tendon + 0.23 * ridge)
  }
}

function sculpt(w, a) {
  const { o, b, body } = a
  const g = o.geometry.clone()
  const { position, joints, color: pigment } = g.attributes
  const p = new Vector3()
  const dye = soot.clone()
  const c = Math.cos(body.theta)
  const s = Math.sin(body.theta)
  const twist = Math.sin(body.yaw)
  const head = new Vector3(...body.face.origin)
  const hands = body.arms.map(handStudy)
  let portrait = false
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const link = joints.getY(i)
    portrait ||= joint === 4
    if (joint === 3 && link === 2) {
      if (portrait) continue
      // The shader reads (3,2) as hair. Keep the same neck blend in
      // reverse order so the nape moves and shades with the shoulders.
      joints.setXYZ(i, 2, 3, 255 - joints.getZ(i))
    }
    p.fromBufferAttribute(position, i)
    dye.fromBufferAttribute(pigment, i)
    if (joint >= 3 && joint <= 12 && link !== 2) {
      const { x, y, z } = p.applyMatrix4(b[29])
      const front = smooth(z, 0.11, 0.73)
      const brow = front * dab(x - 0.245 + 0.21 * (y - 0.41), y - 0.425, 0.147, 0.221)
      const arch = front * dab(Math.abs(x) - 0.269, y - 0.225 + 0.24 * (Math.abs(x) - 0.27), 0.216, 0.106)
      const temple = dab(Math.abs(x) - 0.568, y - 0.18, 0.124, 0.235) * smooth(z, -0.02, 0.38)
      const chin = front * dab(x + 0.02, y + 0.744, 0.199, 0.125)
      const bridge = smooth(z, 0.57, 0.87) * dab(x - 0.023, y + 0.055, 0.091, 0.24)
      const cheek = front * dab(x - 0.373 + 0.48 * (y + 0.16), y + 0.18, 0.126, 0.122)
      const socket = front * dab(Math.abs(x) - 0.26, y - 0.012, 0.19, 0.115)
      const hollow = front * dab(Math.abs(x) - 0.413, y + 0.371, 0.155, 0.132)
      const brush = fb(17 * x + 8 * z, 21 * y - 6 * z)
      const jaw = smooth(-y, 0.42, 0.92)
      p.x *= 1 - 0.086 * jaw
      p.x *= 1 - 0.043 * temple
      p.z += 0.037 * bridge + 0.026 * cheek - 0.026 * hollow + 0.032 * arch + 0.017 * chin
      p.y -= 0.028 * chin
      p.applyMatrix4(b[28])
      if (joint >= 4 && joint <= 6) {
        dye.lerp(soot, joint === 4 ? 0.69 : 0.37)
      } else {
        // The small chalk-coloured mark falls away into the black around the eye.
        const light = Math.min(
          1,
          (1.09 * brow + 0.66 * bridge + 0.52 * cheek + 0.14 * arch) * (0.76 + 0.55 * brush)
        )
        dye
          .lerp(soot, 0.63)
          .lerp(earth, 0.16 * front + 0.14 * cheek + 0.1 * chin)
          .lerp(ash, 0.84 * light)
          .lerp(reflected, 0.91 * light ** 2)
          .multiplyScalar(
            0.88 + 0.26 * brush + 1.65 * light ** 3 - 0.25 * socket - 0.17 * hollow - 0.22 * temple
          )
      }
    } else {
      const { x, y, z } = p
      const h = c * (y - body.pelvis) + s * z - x * body.dip
      const depth = c * z - s * (y - body.pelvis) + x * twist
      const front = smooth(depth, 0.028, 0.098)
      const back = 1 - smooth(depth, -0.096, -0.027)
      const blend = 1 - smooth(Math.abs(x), 0.133, 0.207)
      const side = Math.abs(x)
      const brush = fb(32 * x + 9 * depth, 25 * h - 11 * depth)
      dye.lerp(soot, 0.58).multiplyScalar(0.83 + 0.27 * brush)
      if (joint === 15 || joint === 18) hands[Number(joint === 18)](p, dye)
      if (joint <= 2 || (joint === 3 && link === 2)) {
        const blade = back * dab(side - 0.087 - 0.38 * (h - 0.411), h - 0.419 + 0.22 * x, 0.062, 0.097)
        const spine = back * dab(x, h - 0.296, 0.022, 0.177)
        const loin = back * dab(side - 0.092, h - 0.209, 0.055, 0.104)
        const hip = back * dab(side - 0.077, h - 0.043 + 0.16 * side, 0.063, 0.061)
        const collar = front * dab(x - 0.071, h - 0.505 - 0.25 * x, 0.076, 0.036)
        const throat = front * dab(x - 0.031 + 0.37 * (h - 0.58), h - 0.565, 0.038, 0.077)
        const nape = back * dab(x - 0.024, h - 0.543 + 0.31 * x, 0.07, 0.073)
        const cord = front * dab(side - 0.035 - 0.39 * (h - 0.55), h - 0.592, 0.018, 0.069)
        // Let the raised shoulder fade along the loin into the new plane of the pelvis.
        const relief =
          blend *
          (-0.011 * blade +
            0.004 * spine +
            0.005 * loin -
            0.006 * hip +
            0.006 * collar -
            0.007 * nape +
            0.004 * cord)
        p.y -= s * relief
        p.z += c * relief
        if (joints.getY(i) === 3) {
          const join = smooth(h, 0.56, 0.724)
          p.lerp(head, 0.34 * join)
          joints.setZ(i, Math.round(MathUtils.lerp(joints.getZ(i), 255, join)))
        }
        dye
          .lerp(earth, 0.25 * blade + 0.23 * hip + 0.11 * collar)
          .lerp(
            ash,
            (0.12 * blade + 0.18 * collar + 0.11 * throat + 0.13 * cord + 0.09 * nape) *
              (0.7 + 0.46 * brush)
          )
          .multiplyScalar(1 - 0.24 * spine - 0.13 * loin)
      }
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  setHair(a, g, hair(w, b[28]))
}

export function fuller(w, o, ahead) {
  const a = o.actor
  const { b, body, character } = a
  const [period, at] = character.cue
  sculpt(w, a)
  a.focusTarget = ahead
  a.restBend = -0.25
  a.restPitch = -0.323
  a.restYaw = -0.163
  a.restTilt = 0.066
  a.pitch = 0.29
  a.yaw = 0.18
  character.breath = period / 10
  character.brace = 0.59
  character.clutch = 0.28
  b[27].elements.splice(12, 4, 0.38, -0.41, 0.28, 8.29)

  let recoil = 0
  let draw = 0
  let shield = 0
  let fall = 0
  const rest = body.arms.map(({ wrist, knuckle }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  const seat = new Vector3()
  const aim = new Vector3()
  const offset = new Vector3()
  const turn = new Quaternion()
  const roll = new Quaternion()
  a.elbowDirection = { '-1': [-0.64, -0.5, -0.59], 1: [0.76, -0.61, -0.21] }
  a.carry = (side, wrist, target) => {
    const near = side > 0
    if (near) {
      seat.set(
        0.246 + 0.019 * shield - 0.013 * recoil,
        0.646 + 0.082 * draw + 0.051 * shield - 0.022 * fall + 0.02 * recoil,
        0.476 + 0.025 * shield - 0.017 * recoil
      )
      aim.set(-0.22 - 0.22 * shield, -0.85 + 0.72 * shield + 0.09 * recoil, 0.43 + 0.35 * shield)
    } else {
      seat.set(-0.233 - 0.013 * shield, 0.553 + 0.027 * draw, 0.446 - 0.031 * fall)
      aim.set(0.08 + 0.075 * fall, -0.91, 0.38 - 0.075 * fall)
    }
    aim.normalize()
    turn.setFromUnitVectors(rest[Number(near)], aim)
    turn.premultiply(roll.setFromAxisAngle(aim, near ? 0.19 + 0.22 * shield : -0.22 + 0.14 * draw))
    seat.sub(offset.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }

  a.study = (t) => {
    const time = euclideanModulo(t, period) - at
    const sight = pulse(time, -1.25, -0.48, 0.28, 1.49)
    const intake = pulse(time, -1.16, -0.49, -0.2, 0.16)
    const hold = pulse(time, -0.69, -0.19, 0.19, 0.58)
    const exhale = pulse(time, 0.04, 0.34, 0.72, 1.48)
    // He checks the raised hand once before the sigh. The other hand
    // tightens a beat later, then loosens as the chin drops.
    recoil = pulse(time, -0.52, -0.33, -0.29, -0.06)
    const catchBreath = pulse(time, -0.46, -0.3, -0.24, -0.04)
    const grip = pulse(time, -0.28, 0.01, 0.26, 0.84)
    shield = pulse(time, -0.86, -0.16, 0.16, 1.08)
    draw = 0.74 * intake + 0.26 * hold
    fall = pulse(time, 0.52, 0.94, 1.37, 2.04)
    return {
      fix: ahead ? 0.56 * sight : 0,
      yaw: -0.053 * sight + 0.043 * fall + 0.036 * catchBreath,
      pitch: -0.081 * intake + 0.091 * exhale + 0.041 * catchBreath,
      tilt: 0.045 * shield - 0.042 * fall,
      incline: -0.037 * intake + 0.039 * exhale,
      brow: 0.2 * sight - 0.27 * exhale,
      squint: 0.14 * hold + 0.21 * exhale,
      smile: -0.21 * hold - 0.054 * sight,
      part: 0.085 * hold,
      breath: 0.38 * intake - 0.38 * exhale,
      blink: 0.33 * pulse(time, -0.57, -0.35, -0.31, -0.08) + 0.44 * pulse(time, 0.35, 0.64, 0.69, 1.01),
      leftCurl: 0.21 * grip - 0.09 * fall,
      rightCurl: 0.136 * shield + 0.098 * recoil - 0.12 * fall,
    }
  }
}
