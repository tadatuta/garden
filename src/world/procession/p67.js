import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { Forms } from '../../forms.js'
import { clamp, color, fb } from '../../paint.js'
import { bind, pulse } from '../rig.js'
import { placeParts, rings } from '../sculpt.js'
import { setHair } from './portrait.js'

export default {
  feminine: true,
  name: 'Притихшая белошвейка',
  build: [0.46, -0.32, -0.73, -0.18],
  face: [-0.61, -0.47, 0.22, 0.59, -0.36, -0.58, -0.81, 0.43],
  tones: [-0.82, -0.37, -0.87, 0.53, 0.13],
  look: 0.19,
  pitch: -0.16,
  brace: 0.29,
  voice: 'sigh',
  rate: 0.86,
  breath: 5.16,
}

const smooth = MathUtils.smoothstep
const wash = (x, y, width, height) => Math.exp(-((x / width) ** 2) - (y / height) ** 2)

function felt(w, { body: { face }, k }) {
  const form = new Forms()
  const sides = w.cpu ? 48 : 94
  // Rise from beneath the brim, around its edge, then over the low crown.
  // The leading half of the brim falls over the eyes.
  const brim = [
    [0.51, 0.494],
    [0.67, 0.499],
    [0.8, 0.449],
    [0.96, 0.363],
    [1.04, 0.326],
    [1.065, 0.34],
    [1.048, 0.37],
    [0.981, 0.402],
    [0.864, 0.455],
    [0.746, 0.515],
  ]
  const crownRows = w.cpu ? 18 : 32
  const dark = color(0x222018)
  const nap = color(0x41372b)
  const ash = color(0xd2cab5)
  const olive = color(0x97886a)
  const dye = dark.clone()
  const hat = rings(
    form,
    brim.length + crownRows,
    sides,
    (row, angle) => {
      const front = Math.cos(angle)
      const near = Math.sin(angle)
      const ripple = 0.047 * Math.sin(angle * 3 - 0.6) + 0.019 * Math.cos(angle * 7 + 0.4)
      if (row < brim.length) {
        const [r, y] = brim[row]
        return [
          (0.93 + ripple) * r * near - 0.027,
          y - r * r * (0.32 * Math.max(0, front) ** 2 + 0.081 * near + 0.62 * ripple),
          (1.14 + 0.16 * Math.max(0, front) + ripple) * r * front - 0.075,
        ]
      }
      const t = (row - brim.length) / (crownRows - 1)
      const arc = (Math.PI / 2) * t
      const r = Math.max(0.001, Math.cos(arc)) * (1 + 0.16 * Math.sin(arc))
      const crease = 0.083 * Math.sin(2 * arc) * Math.sin(2 * angle + 0.67)
      return [
        (0.719 + ripple + crease) * r * near - 0.027 - 0.086 * t,
        0.515 + 0.594 * Math.sin(arc) ** 0.74 - 0.06 * near * r - 0.063 * front * r + crease,
        (0.914 + ripple) * r * front - 0.075 - 0.062 * t,
      ]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      const grain = fb(16 * x - 9 * z, 23 * y + 6 * z)
      const fuzz = 0.18 * grain + 0.075 * Math.sin(59 * z - 24 * x + grain)
      const fold = wash(y - 0.536 + 0.04 * z + 0.07 * x, x, 0.061, 1.46)
      const turn = smooth(x, 0.17, 0.69)
      const frontFleck = wash(z - 0.31 + 0.28 * (y - 0.68), y - 0.68, 0.113, 0.073)
      const rearFleck = wash(z + 0.44 - 0.18 * (y - 0.74), y - 0.74, 0.091, 0.058)
      const edge = row === 5 || row === 6 ? 0.17 + 0.09 * grain : 0
      return dye
        .copy(dark)
        .lerp(nap, clamp(0.2 + 0.17 * y + edge + fuzz - 0.23 * fold))
        .multiplyScalar(row < 4 ? 0.68 : 0.99 + 0.08 * grain)
        .lerp(ash, turn * frontFleck * (0.98 + 0.35 * fuzz))
        .lerp(olive, turn * rearFleck * (0.76 + 0.31 * fuzz))
    }
  )
  bind(hat, face.slot)
  const art = new BufferAttribute(new Float32Array(3 * hat.attributes.position.count), 3)
  const position = hat.attributes.position
  for (let i = 0; i < art.count; i++)
    art.setXYZ(i, 0.12 * position.getX(i), 0.12 * position.getZ(i), -0.38)
  hat.setAttribute('art', art)
  placeParts(form, 0, face.origin, face.angles, [face.h * (k % 2 ? 1.014 : 0.975), face.h, face.h])
  return hat
}

function underpaint(w, o, { b, body }) {
  const skin = o.geometry.clone()
  const { position, joints, color: pigment } = skin.attributes
  const soot = color(0x252421)
  const brown = color(0x503b2c)
  const nape = color(0x9c8a68)
  const cheek = color(0x75613f)
  const ink = soot.clone()
  const point = new Vector3()
  const centre = new Vector3(...body.face.origin)
  const { theta, pelvis } = body
  const c = Math.cos(theta)
  const s = Math.sin(theta)

  // Preserve the neck rings before replacing the hair. Joints (3, 2)
  // are reserved for the hair shader even when the head weight is 100%.
  let portrait = false
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const other = joints.getY(i)
    portrait ||= joint === 4
    const upperNeck = joint === 3 && other === 2
    if (portrait && upperNeck) continue
    point.fromBufferAttribute(position, i)
    ink.fromBufferAttribute(pigment, i)
    if (joint >= 3 && joint <= 12 && !upperNeck) {
      const { x, y, z } = point.applyMatrix4(b[29])
      const front = smooth(z, 0.24, 0.71)
      const above = smooth(y, -0.25, 0.41)
      const reflected = smooth(x, 0.18, 0.61) * (1 - front)
      const jaw = wash(z - 0.17 + 0.3 * y, y + 0.45, 0.37, 0.28)
      const browShade = 0.42 * front * above
      const fleck = wash(x - 0.29, y + 0.29, 0.17, 0.09) * front
      const grain = fb(13 * x - 4 * z, 19 * y + 8 * x)
      const side = Math.abs(x)
      const high = front * wash(side - 0.38, y + 0.159 - 0.38 * (side - 0.38), 0.17, 0.102)
      const hollow = front * wash(side - 0.44, y + 0.37, 0.14, 0.15)
      const chin = front * wash(x + 0.024, y + 0.73, 0.19, 0.119)
      const eye = joint >= 4 && joint <= 6
      // A low, slightly off-centre chin. Keep the cheeks and lips together
      // as the jaw opens. Short locks disappear beneath the brim behind the ear.
      const hairline = y - 0.24 - 0.86 * z + 0.041 * grain
      const hair = smooth(hairline, -0.057, 0.062) * (1 - smooth(z, -0.24, -0.028))
      const lock = hair * (0.57 + 0.33 * Math.sin(27 * x + 8 * y - 21 * z + grain))
      point.x *= 1 - 0.081 * smooth(-y, 0.32, 0.81) + 0.025 * lock
      point.z += 0.024 * high - 0.018 * hollow + 0.034 * chin - 0.037 * lock
      point.y -= 0.024 * chin
      point.applyMatrix4(b[28])
      ink
        .lerp(brown, eye ? (joint === 4 ? 0.82 : 0.42) : 0.68)
        .lerp(soot, 0.45 + browShade)
        .lerp(cheek, 0.29 * reflected * jaw + 0.19 * fleck + 0.095 * high)
        .lerp(soot, 0.84 * hair)
        .multiplyScalar((1 - browShade) * (0.83 + 0.16 * grain + 0.12 * lock - 0.14 * hollow))
    } else {
      const { x, y, z } = point
      const along = (y - pelvis) * c + z * s - x * body.dip
      const back = (y - pelvis) * s - z * c - x * Math.sin(body.yaw)
      const neck = upperNeck || (joint === 2 && other === 3)
      const grain = fb(46 * x - 8 * back, 29 * along + 11 * back)
      const fingers = joint === 18 || joint === 26
      ink
        .lerp(soot, 0.82)
        .lerp(brown, fingers ? 0.34 : 0.15)
        .multiplyScalar(0.81 + 0.19 * grain)
      if (joint <= 2 || neck) {
        const rear = smooth(back, 0.004, 0.072)
        const front = smooth(-back, 0.025, 0.078)
        const side = Math.abs(x)
        const tendon = rear * wash(side - 0.048 + (along - 0.627) * 0.28, along - 0.607, 0.041, 0.087)
        // The shoulder above the lifted wrist rolls forward. Continue the
        // ridge of the blade down into the hollow above the hip.
        const blade =
          rear * wash(side - 0.101 - 0.24 * (along - 0.4), along - 0.427 - 0.14 * x, 0.052, 0.107)
        const groove = rear * wash(x, along - 0.309, 0.023, 0.227)
        const waist = rear * wash(side - 0.088, along - 0.219, 0.054, 0.098)
        const crest = rear * wash(side - 0.102, along - 0.063 + 0.23 * side, 0.063, 0.061)
        const clavicle = front * wash(side - 0.071, along - 0.503 - 0.26 * side, 0.078, 0.023)
        const relief =
          (1 - smooth(side, 0.144, 0.185)) *
          (0.005 * tendon +
            0.009 * blade -
            0.005 * groove -
            0.007 * waist +
            0.006 * crest -
            0.005 * clavicle)
        point.x *= 1 - 0.063 * wash(side - 0.127, along - 0.25, 0.085, 0.124)
        point.y += s * relief
        point.z -= c * relief
        const rim = smooth(x, -0.023, 0.071) * (0.68 * tendon + 0.18 * blade)
        ink
          .lerp(brown, 0.21 * crest + 0.23 * blade)
          .lerp(nape, (rim + 0.1 * clavicle) * (0.77 + 0.28 * grain))
          .multiplyScalar(1 - 0.19 * groove - 0.09 * waist)
      }
      if (neck) {
        const upper = smooth(along, 0.616, 0.719)
        point.lerp(centre, 0.38 * upper)
        const head = upperNeck ? 255 - joints.getZ(i) : joints.getZ(i)
        joints.setXYZ(i, 2, 3, Math.round(MathUtils.lerp(head, 255, upper)))
      }
    }
    position.setXYZ(i, point.x, point.y, point.z)
    pigment.setXYZ(i, ink.r, ink.g, ink.b)
  }
  setHair(o.actor, skin, felt(w, o.actor))
}

export function brim(w, o, ahead) {
  const a = o.actor
  const { b, body, character } = a
  const [period, exhale] = character.cue
  const call = ahead?.character?.cue[1] ?? 14.31
  a.restBend = -0.16
  a.restPitch = -0.48
  a.restYaw = -0.075
  a.restTilt = -0.039
  a.pitch = 0.13
  a.yaw = 0.21
  a.focusTarget = ahead
  underpaint(w, o, a)

  let draw = 0
  let ease = 0
  let turnPalm = 0
  const cue = {}
  a.study = (t) => {
    const sigh = MathUtils.euclideanModulo(t, period) - exhale
    const sound = MathUtils.euclideanModulo(t - call, period)
    const air = pulse(sigh, -1.35, -0.55, -0.28, 0.22)
    const hold = pulse(sigh, -0.76, -0.22, 0.12, 0.87)
    const breathOut = pulse(sigh, 0, 0.35, 0.93, 1.79)
    // She lets go with the fingers first. The palm turns over and drops
    // a little below its resting height before she gathers it back in.
    const loose = pulse(sigh, 0, 0.58, 1.18, 2.04)
    ease = pulse(sigh, 0.49, 1.27, 1.85, 3.09)
    // A second, interrupted lift follows the voice ahead. Eyes lead
    // the turn of the head, then the shoulder moves under the cheek.
    const listen = pulse(sound, 0.12, 0.57, 1.13, 2.14)
    const turn = pulse(sound, 0.33, 0.91, 1.28, 2.4)
    const check = pulse(sound, 0.58, 1.07, 1.45, 2.53)
    draw = 0.78 * hold + 0.21 * breathOut + 0.34 * check
    turnPalm = 0.76 * hold - 0.64 * loose + 0.23 * turn
    cue.fix = ahead ? 0.48 * listen + 0.18 * air : 0
    cue.yaw = -0.07 * turn - 0.057 * hold
    cue.pitch = -0.079 * air + 0.082 * breathOut - 0.041 * turn
    cue.tilt = -0.043 * hold + 0.047 * turn
    cue.incline = -0.021 * air + 0.039 * breathOut - 0.019 * check
    cue.brow = 0.2 * air - 0.26 * hold + 0.16 * listen
    cue.squint = 0.23 * hold + 0.09 * breathOut + 0.12 * check
    cue.blink = 0.57 * pulse(sigh, 0.12, 0.56, 0.62, 1.11) + 0.36 * pulse(sound, 1.36, 1.61, 1.67, 2.02)
    cue.smile = -0.19 * hold - 0.1 * breathOut - 0.08 * turn
    cue.breath = 0.36 * air - 0.37 * breathOut + 0.14 * check
    cue.part = 0.11 * air
    cue.leftCurl = 0.092 * hold - 0.091 * ease + 0.09 * check
    cue.rightCurl = 0.203 * hold - 0.144 * loose + 0.11 * listen
    return cue
  }

  // In the dark gap under the brim one forearm draws in towards the ribs.
  // Keep the other wrist down by the far hip when the shoulders contract.
  a.elbowDirection = { '-1': [-0.36, -0.51, -0.59], 1: [0.39, -0.91, -0.47] }
  const straight = body.arms.map(({ knuckle, wrist }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  const axis = new Vector3()
  const seat = new Vector3()
  const turn = new Quaternion()
  const roll = new Quaternion()
  a.carry = (side, wrist, target) => {
    const near = side > 0
    if (near) {
      seat.set(0.237 - 0.022 * draw, 0.821 + 0.071 * draw - 0.024 * ease, 0.411 + 0.051 * draw)
      axis.set(-0.32 - 0.15 * draw, -0.51 + 0.46 * draw - 0.071 * ease, 0.81 + 0.13 * draw)
    } else {
      seat.set(-0.264 - 0.018 * ease, 0.588 + 0.033 * draw, 0.204 - 0.026 * ease)
      axis.set(0.14, -0.96, -0.04 + 0.12 * ease)
    }
    axis.normalize()
    turn.setFromUnitVectors(straight[Number(near)], axis)
    turn.premultiply(roll.setFromAxisAngle(axis, near ? 0.33 + 0.47 * turnPalm : -0.26))
    seat.sub(axis.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }
}
