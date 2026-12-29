import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { setHair } from './portrait.js'
import { Forms } from '../../forms.js'
import { clamp, color, fb } from '../../paint.js'
import { bind, pulse } from '../rig.js'
import { rings } from '../sculpt.js'

export default {
  feminine: true,
  name: 'Рыжая красильщица',
  build: [0.28, -0.24, -0.44, 0.29],
  face: [0.23, -0.71, 0.78, -0.31, 0.43, -0.39, 0.38, 0.27],
  tones: [0.16, 0.94, -0.98, 0.61, -0.22],
  look: -0.71,
  pitch: 0.78,
  brace: 0.69,
  voice: 'sigh',
  rate: 1.11,
  breath: 4.26,
}

const smooth = MathUtils.smoothstep
const blot = (x, y, rx, ry) => Math.exp(-((x / rx) ** 2) - (y / ry) ** 2)
const umber = color(0x2d201c)
const auburn = color(0x6d4030)
const slate = color(0x485454)
const grey = color(0x97a8a0)

// The black curve on the panel rises to a sharp edge toward the next figure.
// Continue it as swept hair, gathering the volume low behind the ears.
function sweptHair(w, a) {
  const rows = w.cpu ? 21 : 33
  const sides = w.cpu ? 52 : 88
  const paint = umber.clone()
  // Paint the lit side of each ridge along its own changing direction.
  const comb = new Float32Array(rows * sides)
  let index = 0
  const g = rings(
    new Forms(),
    rows,
    sides,
    (row, angle) => {
      const t = Math.max(0, row - 1) / (rows - 2)
      const x = Math.sin(angle)
      const z = Math.cos(angle)
      const brow = smooth(z, 0.02, 0.84)
      const temple = blot(Math.abs(x) - 0.93, z - 0.33, 0.16, 0.14)
      const wave = 1.23 * Math.sin(5 * angle - 3 * t) + 0.84 * Math.sin(7 * t + angle)
      const lock = 14 * angle - 5 * t + wave
      const hairline = 0.031 * Math.sin(7 * angle + 1.2 * z) + 0.024 * Math.sin(lock)
      const hem =
        0.046 + 0.43 * brow + 0.51 * Math.min(0, z) + 0.095 * x * brow + hairline - 0.115 * temple
      const arc = (1 - t) * Math.acos((hem - 0.16) / 0.91)
      const turn = angle - 0.32 * Math.sin(Math.PI * t) * (0.68 + 0.32 * z) - 0.34 * t * t
      const crest = blot(x + 0.71, t - 0.61, 0.38, 0.18) * smooth(z, -0.73, -0.1)
      const nape = blot(x - 0.13, t - 0.11, 0.4, 0.14) * (1 - smooth(z, -1, -0.48))
      // Roll the first row under the scalp. Fade the relief before
      // the crown so all the locks end on the same curved surface.
      const rim = Math.sin(arc) * (row ? 1 : 0.78)
      const fade = smooth(rim, 0, 0.42)
      const ridge = (0.022 * Math.cos(lock) + 0.008 * Math.sin(2 * lock + 3 * t)) * fade
      comb[index++] = (0.5 + 0.5 * Math.cos(lock - 0.75)) * fade
      return [
        rim * Math.sin(turn) * (0.785 + 0.102 * crest + ridge) - 0.043 * t * t,
        0.16 + 0.922 * Math.cos(arc) + (0.163 * crest - 0.084 * nape + ridge) * fade - (row ? 0 : 0.038),
        -0.08 + rim * Math.cos(turn) * (0.894 + ridge) - 0.085 * nape * fade,
      ]
    },
    (x, y, z, i) => {
      const grain = fb(7 * y + 12 * x, 16 * z - 9 * x)
      const rim = smooth(y, 0.12, 0.82) * smooth(z, -0.44, 0.49)
      const light = blot(x + 0.53, y - 0.67 - 0.42 * x, 0.23, 0.16) * smooth(z, 0.12, 0.42)
      return paint
        .copy(umber)
        .lerp(auburn, 0.062 + (0.19 + 0.31 * rim) * comb[i])
        .lerp(slate, 0.42 * light * comb[i])
        .multiplyScalar(0.87 + 0.23 * grain + 0.1 * rim)
    }
  )
  bind(g, 3, 2)
  g.setAttribute('art', new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3))
  g.applyMatrix4(a.b[28])
  return g
}

// The wrist and knuckles move independently. Lay the cool strokes in
// the hand's rest frame so they turn with the palm when it opens.
function handStudy({ wrist, knuckle, d }) {
  const origin = new Vector3(...wrist)
  const along = new Vector3(...knuckle).sub(origin).normalize()
  const out = new Vector3(d, 0, -0.18)
  out
    .addScaledVector(along, -out.dot(along))
    .normalize()
    .applyAxisAngle(along, -0.07 * d)
  const across = new Vector3().crossVectors(out, along).multiplyScalar(d)
  const delta = new Vector3()
  return (point, dye) => {
    delta.subVectors(point, origin)
    const u = delta.dot(along)
    const v = delta.dot(across)
    const back = smooth(delta.dot(out), 0, 0.013)
    const joint = blot(u - 0.079 + 0.14 * v, v, 0.013, 0.035)
    const fan = Math.cos((2 * Math.PI * v) / (0.013 + 0.006 * smooth(u, 0, 0.078)))
    const tendon = back * blot(u - 0.044, v, 0.037, 0.027) * (0.55 - 0.45 * fan)
    point.addScaledVector(out, 0.0017 * tendon + 0.0012 * joint * back)
    dye
      .lerp(slate, 0.37 * tendon)
      .lerp(auburn, 0.31 * joint)
      .multiplyScalar(1 + 0.19 * tendon)
  }
}

function dyeFigure(w, a) {
  const { o, b, body } = a
  const g = o.geometry.clone()
  const hands = body.arms.map(handStudy)
  const { position, joints, color: pigment } = g.attributes

  const { theta, pelvis, dip, yaw } = body
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  const point = new Vector3()
  const dye = umber.clone()
  let eyes = false
  for (let i = 0; i < position.count; i++) {
    const first = joints.getX(i)
    const second = joints.getY(i)
    // Joint pair 3/2 belongs to the neck before the eyes and to
    // the old hair after them. Only the latter will be replaced.
    eyes ||= first === 4
    if (eyes && first === 3 && second === 2) continue
    point.fromBufferAttribute(position, i)
    dye.fromBufferAttribute(pigment, i)
    if (first >= 3 && first <= 12 && second !== 2) {
      const { x, y, z } = point.applyMatrix4(b[29])
      const front = smooth(z, 0.09, 0.66)
      const socket = front * blot(Math.abs(x) - 0.26, y + 0.04, 0.176, 0.112)
      const cheek = front * blot(Math.abs(x) - 0.385, y + 0.176 - 0.25 * (Math.abs(x) - 0.38), 0.19, 0.12)
      const hollow = front * blot(Math.abs(x) - 0.418, y + 0.343, 0.154, 0.106)
      const temple = smooth(z, -0.15, 0.36) * blot(Math.abs(x) - 0.56, y - 0.165, 0.115, 0.25)
      const brow = front * blot(x + 0.21, y - 0.146, 0.22, 0.072)
      const nose = front * blot(x + 0.01, y + 0.14, 0.081, 0.21)
      const jaw = smooth(-y, 0.33, 0.86)
      const eye = first >= 4 && first <= 6
      const grain = fb(15 * x + 9 * z, 14 * y - 3 * z)
      point.x *= 1 - 0.097 * jaw - 0.034 * temple
      point.z += 0.023 * cheek + 0.031 * nose - 0.015 * socket - 0.019 * hollow + 0.015 * brow
      point.applyMatrix4(b[28])
      dye
        .lerp(umber, eye ? (first === 4 ? 0.72 : 0.4) : 0.39)
        .lerp(slate, eye ? 0.1 * socket : (x < 0 ? 0.32 : 0.13) * cheek + 0.34 * brow + 0.24 * nose)
        .multiplyScalar(0.89 + 0.13 * grain - 0.19 * socket - 0.1 * hollow - 0.12 * temple + 0.09 * cheek)
    } else {
      const { x, y, z } = point
      // Unwind the shoulder turn progressively down to the fixed pelvis.
      const height = c * (y - pelvis) + s * z
      const twist = clamp(height / (0.528 + x * dip))
      const axis = (x - 0.007 * Math.sin(6.1 * twist)) / Math.cos(yaw * twist)
      const h = height - axis * dip * twist
      const depth =
        c * z - s * (y - pelvis) + axis * Math.sin(yaw * twist) + 0.022 * Math.sin(5.31 * twist)
      const side = Math.abs(axis)
      const front = smooth(depth, 0.024, 0.081)
      const back = 1 - smooth(depth, -0.098, -0.038)
      const neck = (first === 2 && second === 3) || (first === 3 && second === 2)
      const trunk = (first <= 2 && second <= 3) || neck
      const hip = first === 19 || first === 22 || second === 19 || second === 22
      const grain = fb(42 * x + 25 * depth, 31 * h - 6 * depth)
      const shoulder = back * blot(side - 0.102 - 0.29 * (h - 0.43), h - 0.43, 0.048, 0.107)
      const spine = back * blot(axis, h - 0.317, 0.024, 0.214)
      const sacrum = back * blot(axis, h - 0.086, 0.051, 0.069)
      const haunch = back * blot(side - 0.098, h - 0.052 + 0.2 * side, 0.064, 0.106)
      const base = front * blot(side - 0.087, h - 0.369, 0.061, 0.084)
      const ribs = front * blot(side - 0.098, h - 0.269 + side * 0.19, 0.047, 0.051)
      const throat = neck ? blot(x, h - 0.647, 0.083, 0.078) : 0
      if (trunk || hip) {
        const waist = blot(side - 0.154, h - 0.206, 0.065, 0.092)
        const crest = blot(side - 0.161, h - 0.04, 0.064, 0.109)
        const flank = back * blot(side - 0.071, h - 0.244, 0.048, 0.092)
        const border = back * blot(side - 0.057 - 0.25 * (h - 0.4), h - 0.392, 0.021, 0.078)
        // Carry the outer hip into the thigh without moving the leg axis.
        const relief =
          -0.008 * shoulder +
          0.004 * border +
          0.005 * spine +
          0.005 * sacrum -
          0.004 * haunch +
          0.004 * flank +
          0.009 * base +
          0.004 * ribs
        point.x += Math.sign(axis) * (0.008 * crest - 0.011 * waist)
        point.y -= s * relief
        point.z += c * relief
        dye.lerp(slate, 0.23 * flank + 0.16 * border).multiplyScalar(1 - 0.13 * border + 0.08 * crest)
      }
      dye
        .lerp(umber, 0.47 + 0.4 * throat)
        .lerp(auburn, trunk ? 0.16 * shoulder + 0.2 * haunch : 0.07)
        .multiplyScalar(0.89 + 0.22 * grain - 0.095 * spine - 0.31 * throat)
      if (first === 15 || first === 18) hands[Number(first === 18)](point, dye)
      if (trunk) {
        // Thin, uneven strokes follow the two front planes in the source.
        const clavicle = blot(x + 0.062 - 0.6 * (h - 0.51), h - 0.504, 0.027, 0.046)
        const breast = blot(x + 0.087 + 0.37 * (h - 0.395), h - 0.399, 0.034, 0.071)
        const seam = blot(x - 0.036 + 0.31 * (h - 0.405), h - 0.429, 0.02, 0.034)
        const stroke = clamp(
          front * (0.68 * clavicle + 0.85 * breast + 0.45 * seam) * (0.53 + 0.68 * grain)
        )
        dye
          .lerp(slate, 0.42 * (clavicle + breast) * front)
          .lerp(grey, stroke)
          .multiplyScalar(1 + 0.16 * stroke)
      }
    }
    position.setXYZ(i, point.x, point.y, point.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  setHair(a, g, sweptHair(w, a))
}

export function dyer(w, o, ahead) {
  const a = o.actor
  const { body, b, character } = a
  const [period, sighAt] = character.cue
  // The call comes from behind. She checks the one immediately ahead.
  const callAt = 16.85
  dyeFigure(w, a)
  a.focusTarget = ahead
  a.restBend = -0.152
  a.restPitch = -0.27
  a.restYaw = 0.115
  a.restTilt = -0.056
  a.pitch = 0.33
  a.yaw = 0.02
  character.clutch = 0.34
  // Keep the cheek and upper chest moving with the sculpted landmarks.
  b[27].elements.splice(12, 4, 0.34, -0.27, 0.22, 8.24)
  b[30].elements.splice(8, 4, -0.36, -0.2, -0.29, 0.11)

  const rest = body.arms.map(({ knuckle, wrist }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  const seat = new Vector3()
  const aim = new Vector3()
  const offset = new Vector3()
  const turn = new Quaternion()
  const roll = new Quaternion()
  let draw = 0
  let release = 0
  let gather = 0
  let settle = 0
  a.elbowDirection = { '-1': [-0.66, -0.1, -0.75], 1: [0.42, -0.28, -0.86] }
  a.carry = (side, wrist, target) => {
    const near = side < 0
    if (near) {
      seat.set(
        -0.238 + 0.009 * draw,
        0.617 + 0.049 * draw - 0.026 * settle,
        0.448 + 0.03 * gather + 0.01 * release
      )
      aim.set(0.207 + 0.12 * draw, -0.91 + 0.07 * draw, 0.424 + 0.154 * draw - 0.093 * settle)
    } else {
      seat.set(0.212 - 0.013 * gather, 0.552 + 0.024 * gather, 0.467 + 0.034 * release)
      aim.set(-0.104 - 0.04 * gather, -0.91, 0.38 + 0.18 * release - 0.051 * settle)
    }
    aim.normalize()
    turn.setFromUnitVectors(rest[Number(!near)], aim)
    turn.premultiply(roll.setFromAxisAngle(aim, near ? -0.22 - 0.29 * draw : 0.12 + 0.21 * release))
    seat.sub(offset.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }

  a.study = (t) => {
    const cycle = MathUtils.euclideanModulo(t, period)
    const intake = pulse(cycle, sighAt - 1.41, sighAt - 0.53, sighAt - 0.21, sighAt + 0.13)
    const hold = pulse(cycle, sighAt - 0.54, sighAt - 0.24, sighAt + 0.06, sighAt + 0.39)
    release = pulse(cycle, sighAt - 0.02, sighAt + 0.37, sighAt + 0.63, sighAt + 1.52)
    const listen = pulse(cycle, callAt + 0.07, callAt + 0.45, callAt + 0.98, callAt + 1.79)
    const answer = pulse(cycle, callAt + 0.61, callAt + 0.98, callAt + 1.19, callAt + 1.73)
    // The wrist follows the exhale. Keep a little weight in the
    // fingers until the forearm has started to fall.
    settle = pulse(cycle, sighAt + 0.17, sighAt + 0.73, sighAt + 0.91, sighAt + 1.83)
    const turn = pulse(cycle, callAt + 0.19, callAt + 0.68, callAt + 1.06, callAt + 1.85)
    gather = 0.65 * answer + 0.35 * hold
    draw = 0.78 * pulse(cycle, sighAt - 1.26, sighAt - 0.32, sighAt - 0.08, sighAt + 0.33) + 0.22 * turn
    return {
      fix: ahead ? 0.38 * pulse(cycle, callAt - 0.08, callAt + 0.47, callAt + 0.98, callAt + 1.79) : 0,
      yaw: 0.1 * turn - 0.048 * release,
      pitch: -0.082 * intake + 0.097 * release - 0.046 * listen,
      tilt: -0.047 * turn + 0.032 * settle,
      incline: -0.039 * intake + 0.043 * release + 0.035 * answer,
      brow: 0.19 * listen + 0.087 * intake - 0.18 * release,
      smile: -0.13 * listen - 0.18 * hold,
      squint: 0.11 * listen + 0.17 * release,
      blink: 0.32 * pulse(cycle, sighAt + 0.46, sighAt + 0.69, sighAt + 0.75, sighAt + 1.04),
      breath: 0.37 * intake - 0.39 * release + 0.24 * answer - 0.1 * listen,
      part: 0.135 * hold,
      leftCurl: 0.16 * hold + 0.16 * answer - 0.18 * settle,
      rightCurl: 0.12 * intake - 0.14 * release - 0.07 * settle,
    }
  }
}
