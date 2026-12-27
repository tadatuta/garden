import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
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
  const rows = w.cpu ? 17 : 27
  const sides = w.cpu ? 42 : 66
  const dye = soot.clone()
  const cap = rings(
    new Forms(),
    rows,
    sides,
    (row, a) => {
      const t = Math.max(0, row - 1) / (rows - 2)
      const x = Math.sin(a)
      const z = Math.cos(a)
      const temple = dab(Math.abs(x) - 0.69, z - 0.69, 0.18, 0.28)
      const sweep = 0.13 * Math.sin(Math.PI * t) * (0.52 + 0.48 * z)
      const hem = 0.16 + 0.47 * Math.max(0, z) + 0.51 * Math.min(0, z) + 0.12 * temple + 0.052 * x * z
      const arc = (1 - t) * Math.acos((hem - 0.14) / 0.92)
      const strand =
        0.017 * Math.sin(15 * a - 9 * t + 0.8 * Math.sin(4 * a)) + 0.009 * Math.sin(23 * a - 7 * t)
      const radius = Math.sin(arc) * (row ? 1 : 0.88)
      return [
        (0.764 + strand) * radius * Math.sin(a + sweep) - 0.028 * t,
        0.14 + 0.937 * Math.cos(arc) + strand * radius - (row ? 0 : 0.026),
        -0.073 + (0.879 + strand) * radius * Math.cos(a + sweep),
      ]
    },
    (x, y, z) => {
      const brush = fb(11 * x + 8 * y, 16 * z - 7 * y)
      const fiber = 0.5 + 0.5 * Math.sin(24 * x - 11 * y + 18 * z + 1.7 * Math.sin(4 * y + 5 * z))
      return dye
        .copy(soot)
        .lerp(earth, 0.09 + 0.22 * fiber + 0.13 * brush)
        .multiplyScalar(0.82 + 0.2 * brush)
    }
  )
  bind(cap, 3, 2)
  cap.setAttribute('art', new BufferAttribute(new Float32Array(cap.attributes.position.count * 3), 3))
  return cap.applyMatrix4(frame)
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
  let portrait = false
  let hairStart = position.count
  let hairEnd = position.count
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const link = joints.getY(i)
    portrait ||= joint === 4
    if (portrait && joint === 3 && link === 2) {
      hairStart = Math.min(hairStart, i)
      hairEnd = i + 1
      continue
    }
    p.fromBufferAttribute(position, i)
    dye.fromBufferAttribute(pigment, i)
    if (joint >= 3 && joint <= 12 && link !== 2) {
      const { x, y, z } = p.applyMatrix4(b[29])
      const front = smooth(z, 0.11, 0.73)
      const brow = front * dab(x - 0.17 - 0.12 * y, y - 0.39, 0.16, 0.21)
      const bridge = smooth(z, 0.57, 0.87) * dab(x - 0.023, y + 0.055, 0.091, 0.24)
      const cheek = front * dab(x - 0.373 + 0.48 * (y + 0.16), y + 0.18, 0.126, 0.122)
      const socket = front * dab(Math.abs(x) - 0.26, y - 0.012, 0.19, 0.115)
      const hollow = front * dab(Math.abs(x) - 0.413, y + 0.371, 0.155, 0.132)
      const brush = fb(17 * x + 8 * z, 21 * y - 6 * z)
      const jaw = smooth(-y, 0.42, 0.92)
      p.x *= 1 - 0.086 * jaw
      p.z += 0.037 * bridge + 0.026 * cheek - 0.026 * hollow
      p.applyMatrix4(b[28])
      if (joint >= 4 && joint <= 6) {
        dye.lerp(soot, joint === 4 ? 0.69 : 0.37)
      } else {
        // The small chalk-coloured mark falls away into the black around the eye.
        const light = Math.min(1, (1.03 * brow + 0.82 * bridge + 0.72 * cheek) * (0.76 + 0.55 * brush))
        dye
          .lerp(soot, 0.63)
          .lerp(earth, 0.16 * front + 0.14 * cheek)
          .lerp(ash, 0.84 * light)
          .lerp(reflected, 0.91 * light ** 2)
          .multiplyScalar(0.88 + 0.26 * brush + 1.65 * light ** 3 - 0.25 * socket - 0.17 * hollow)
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
      if (joint <= 2 || (joint === 3 && link === 2)) {
        const blade = back * dab(side - 0.087 - 0.38 * (h - 0.411), h - 0.419 + 0.22 * x, 0.062, 0.097)
        const spine = back * dab(x, h - 0.296, 0.022, 0.177)
        const loin = back * dab(side - 0.092, h - 0.209, 0.055, 0.104)
        const hip = back * dab(side - 0.077, h - 0.043 + 0.16 * side, 0.063, 0.061)
        const collar = front * dab(x - 0.071, h - 0.505 - 0.25 * x, 0.076, 0.036)
        const throat = front * dab(x - 0.031 + 0.37 * (h - 0.58), h - 0.565, 0.038, 0.077)
        // Let the raised shoulder fade along the loin into the new plane of the pelvis.
        const relief =
          blend * (-0.011 * blade + 0.004 * spine + 0.005 * loin - 0.006 * hip + 0.006 * collar)
        p.y -= s * relief
        p.z += c * relief
        dye
          .lerp(earth, 0.25 * blade + 0.23 * hip + 0.11 * collar)
          .lerp(ash, (0.12 * blade + 0.18 * collar + 0.17 * throat) * (0.7 + 0.46 * brush))
          .multiplyScalar(1 - 0.24 * spine - 0.13 * loin)
      }
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  // The neck shares the head and chest weights. Remove the original curls
  // only after the portrait; retain the neck and its connections.
  const removed = hairEnd - hairStart
  if (removed) {
    for (const [name, { array, itemSize, normalized }] of Object.entries(g.attributes)) {
      const cut = new array.constructor(array.length - removed * itemSize)
      cut.set(array.subarray(0, hairStart * itemSize))
      cut.set(array.subarray(hairEnd * itemSize), hairStart * itemSize)
      g.setAttribute(name, new BufferAttribute(cut, itemSize, normalized))
    }
    const indices = []
    const source = g.index.array
    for (let i = 0; i < source.length; i += 3) {
      const triangle = [source[i], source[i + 1], source[i + 2]]
      if (triangle.some((j) => j >= hairStart && j < hairEnd)) continue
      for (const j of triangle) indices.push(j < hairStart ? j : j - removed)
    }
    g.setIndex(indices)
  }
  o.geometry = mergeGeometries([g, hair(w, b[28])])
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  g.dispose()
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
        0.246 + 0.019 * shield,
        0.646 + 0.082 * draw + 0.034 * shield - 0.022 * fall,
        0.476 + 0.025 * shield
      )
      aim.set(-0.15 - 0.29 * shield, -0.92 + 0.79 * shield, 0.38 + 0.4 * shield)
    } else {
      seat.set(-0.233 - 0.013 * shield, 0.553 + 0.027 * draw, 0.446 - 0.031 * fall)
      aim.set(-0.044, -0.91, 0.38 - 0.16 * fall)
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
    shield = pulse(time, -0.86, -0.09, 0.16, 1.08)
    draw = 0.74 * intake + 0.26 * hold
    fall = pulse(time, 0.52, 0.94, 1.37, 2.04)
    return {
      fix: ahead ? 0.56 * sight : 0,
      yaw: -0.053 * sight + 0.043 * fall,
      pitch: -0.081 * intake + 0.091 * exhale,
      tilt: 0.045 * shield - 0.042 * fall,
      incline: -0.037 * intake + 0.039 * exhale,
      brow: 0.2 * sight - 0.27 * exhale,
      squint: 0.14 * hold + 0.21 * exhale,
      smile: -0.21 * hold - 0.054 * sight,
      part: 0.085 * hold,
      breath: 0.38 * intake - 0.38 * exhale,
      blink: 0.34 * pulse(time, 0.38, 0.64, 0.69, 1.01),
      leftCurl: 0.13 * hold - 0.09 * fall,
      rightCurl: 0.21 * shield - 0.12 * fall,
    }
  }
}
