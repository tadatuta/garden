import { BufferAttribute, BufferGeometry, MathUtils, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Forms } from '../../forms.js'
import { clamp, color, fb } from '../../paint.js'
import { bind, pulse } from '../rig.js'
import { rings } from '../sculpt.js'

export default {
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
  const rows = w.cpu ? 19 : 28
  const sides = w.cpu ? 44 : 72
  const g = rings(
    new Forms(),
    rows,
    sides,
    (row, angle) => {
      const t = Math.max(0, row - 1) / (rows - 2)
      const x = Math.sin(angle)
      const z = Math.cos(angle)
      const brow = smooth(z, 0.02, 0.84)
      const hairline = 0.032 * Math.sin(7 * angle + 1.2 * z) + 0.018 * Math.sin(13 * angle)
      const hem = 0.02 + 0.43 * brow + 0.51 * Math.min(0, z) + 0.095 * x * brow + hairline
      const arc = (1 - t) * Math.acos((hem - 0.16) / 0.91)
      const turn = angle - 0.24 * Math.sin(Math.PI * t) * (0.68 + 0.32 * z)
      const crest = blot(x + 0.71, t - 0.61, 0.38, 0.18) * smooth(z, -0.73, -0.1)
      const nape = blot(x - 0.13, t - 0.11, 0.4, 0.14) * (1 - smooth(z, -1, -0.48))
      const strand = Math.sin(12 * angle - 8 * t + 0.92 * Math.sin(4 * angle - t))
      const rim = Math.max(0.001, Math.sin(arc)) * (row ? 1 : 0.93)
      return [
        rim * Math.sin(turn) * (0.756 + 0.102 * crest + 0.037 * strand) - 0.045 * t,
        0.16 +
          0.91 * Math.cos(arc) +
          0.165 * crest -
          0.105 * nape +
          0.023 * strand * rim -
          (row ? 0 : 0.02),
        -0.08 + rim * Math.cos(turn) * (0.87 + 0.036 * strand) - 0.104 * nape,
      ]
    },
    (x, y, z) => {
      const direction = 19 * x + 11 * z - 5 * y + 1.2 * Math.sin(4 * y + 6 * z)
      const streak = 0.5 + 0.5 * Math.sin(direction)
      const fibers = 0.5 + 0.5 * Math.sin(2.1 * direction + 4 * x - 2.8 * y)
      const grain = fb(7 * y + 12 * x, 16 * z - 9 * x)
      const rim = smooth(y, 0.12, 0.82) * smooth(z, -0.44, 0.49)
      return umber
        .clone()
        .lerp(auburn, 0.065 + (0.15 + 0.28 * rim) * streak + 0.11 * fibers + 0.12 * grain)
    }
  )
  bind(g, 3, 2)
  g.setAttribute('art', new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3))
  g.applyMatrix4(a.b[28])
  return g
}

function withoutHair(source, start, end) {
  const g = new BufferGeometry()
  const count = end - start
  for (const [name, { array, count: length, itemSize, normalized }] of Object.entries(
    source.attributes
  )) {
    const data = new array.constructor((length - count) * itemSize)
    data.set(array.subarray(0, start * itemSize))
    data.set(array.subarray(end * itemSize), start * itemSize)
    g.setAttribute(name, new BufferAttribute(data, itemSize, normalized))
  }
  const indices = []
  const old = source.index.array
  for (let i = 0; i < old.length; i += 3) {
    const tri = [old[i], old[i + 1], old[i + 2]]
    if (tri.some((v) => v >= start && v < end)) continue
    for (const v of tri) indices.push(v < start ? v : v - count)
  }
  g.setIndex(indices)
  return g
}

function dyeFigure(w, a) {
  const { o, b, body } = a
  const { joints: source } = o.geometry.attributes
  // The joined skin comes first. Its neck also mixes joints 2 and 3,
  // so locate the separately built portrait before finding the hair strip.
  const face = (i) => source.getX(i) === 3 && source.getY(i) === 3
  const hair = (i) => source.getX(i) === 3 && source.getY(i) === 2
  let portrait = 0
  while (portrait < source.count && !face(portrait)) portrait++
  let start = portrait
  while (start < source.count && !hair(start)) start++
  let end = start
  while (end < source.count && hair(end)) end++
  const g = withoutHair(o.geometry, start, end)
  const { position, joints, color: pigment } = g.attributes

  const { theta, pelvis, dip, yaw } = body
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  const point = new Vector3()
  const dye = umber.clone()
  for (let i = 0; i < position.count; i++) {
    const first = joints.getX(i)
    const second = joints.getY(i)
    point.fromBufferAttribute(position, i)
    dye.fromBufferAttribute(pigment, i)
    if (i >= portrait && first >= 3 && first <= 12) {
      const { x, y, z } = point.applyMatrix4(b[29])
      const front = smooth(z, 0.09, 0.66)
      const socket = front * blot(Math.abs(x) - 0.26, y + 0.04, 0.176, 0.112)
      const cheek = front * blot(x + 0.39, y + 0.21, 0.19, 0.16)
      const brow = front * blot(x + 0.21, y - 0.146, 0.22, 0.072)
      const nose = front * blot(x + 0.01, y + 0.14, 0.081, 0.21)
      const jaw = smooth(-y, 0.33, 0.86)
      const eye = first >= 4 && first <= 6
      const grain = fb(15 * x + 9 * z, 14 * y - 3 * z)
      point.x *= 1 - 0.097 * jaw
      point.z += 0.018 * (cheek + nose) - 0.015 * socket
      point.applyMatrix4(b[28])
      dye
        .lerp(umber, eye ? (first === 4 ? 0.72 : 0.4) : 0.39)
        .lerp(slate, eye ? 0.1 * socket : 0.27 * cheek + 0.34 * brow + 0.24 * nose)
        .multiplyScalar(0.89 + 0.17 * grain - 0.19 * socket)
    } else {
      const { x, y, z } = point
      const h = c * (y - pelvis) + s * z - x * dip
      const depth = c * z - s * (y - pelvis) + x * Math.sin(yaw)
      const side = Math.abs(x)
      const front = smooth(depth, 0.024, 0.081)
      const back = 1 - smooth(depth, -0.098, -0.038)
      const neck = (first === 2 && second === 3) || (first === 3 && second === 2)
      const trunk = (first <= 2 && second <= 3) || neck
      const grain = fb(42 * x + 25 * depth, 31 * h - 6 * depth)
      const shoulder = back * blot(side - 0.102 - 0.29 * (h - 0.43), h - 0.43, 0.048, 0.107)
      const spine = back * blot(x, h - 0.317, 0.024, 0.214)
      const sacrum = back * blot(x, h - 0.086, 0.051, 0.069)
      const haunch = back * blot(side - 0.098, h - 0.052 + 0.2 * side, 0.064, 0.106)
      const base = front * blot(side - 0.087, h - 0.369, 0.061, 0.084)
      const ribs = front * blot(side - 0.098, h - 0.269 + side * 0.19, 0.047, 0.051)
      const throat = neck ? blot(x, h - 0.647, 0.083, 0.078) : 0
      if (trunk) {
        // Draw the lower scapular border into the hollow of the waist.
        // The iliac crest fades across both rows of the hip seam.
        const relief =
          -0.007 * shoulder +
          0.005 * spine +
          0.005 * sacrum -
          0.004 * haunch +
          0.007 * base +
          0.004 * ribs
        point.y -= s * relief
        point.z += c * relief
      }
      dye
        .lerp(umber, 0.47 + 0.4 * throat)
        .lerp(auburn, trunk ? 0.16 * shoulder + 0.2 * haunch : 0.07)
        .multiplyScalar(0.89 + 0.22 * grain - 0.095 * spine - 0.31 * throat)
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
  o.geometry = mergeGeometries([g, sweptHair(w, a)])
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  g.dispose()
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
  a.elbowDirection = { '-1': [-0.66, -0.1, -0.75], 1: [0.42, -0.28, -0.86] }
  a.carry = (side, wrist, target) => {
    const near = side < 0
    if (near) {
      seat.set(-0.238 + 0.013 * draw, 0.617 + 0.049 * draw - 0.021 * release, 0.448 + 0.03 * gather)
      aim.set(0.084 + 0.15 * draw, -0.96, 0.25 - 0.32 * release)
    } else {
      seat.set(0.212 - 0.013 * gather, 0.552 + 0.024 * gather, 0.467 + 0.034 * release)
      aim.set(-0.083, -0.91, 0.29 + 0.24 * release)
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
    gather = 0.65 * answer + 0.35 * hold
    draw = 0.78 * intake + 0.22 * listen
    return {
      fix: ahead ? 0.38 * pulse(cycle, callAt - 0.08, callAt + 0.47, callAt + 0.98, callAt + 1.79) : 0,
      yaw: 0.1 * listen - 0.048 * release,
      pitch: -0.082 * intake + 0.097 * release - 0.046 * listen,
      tilt: -0.047 * listen + 0.032 * release,
      incline: -0.039 * intake + 0.043 * release + 0.035 * answer,
      brow: 0.19 * listen + 0.087 * intake - 0.18 * release,
      smile: -0.13 * listen - 0.18 * hold,
      squint: 0.11 * listen + 0.17 * release,
      blink: 0.32 * pulse(cycle, sighAt + 0.46, sighAt + 0.69, sighAt + 0.75, sighAt + 1.04),
      breath: 0.37 * intake - 0.39 * release + 0.24 * answer - 0.1 * listen,
      part: 0.135 * hold,
      leftCurl: 0.16 * hold + 0.16 * answer - 0.18 * release,
      rightCurl: 0.12 * intake - 0.21 * release,
    }
  }
}
