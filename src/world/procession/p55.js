import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Forms } from '../../forms.js'
import { color, fb } from '../../paint.js'
import { bind, pulse } from '../rig.js'
import { rings } from '../sculpt.js'

export default {
  name: 'Сутулый канатчик',
  build: [0.79, -0.47, 0.43, -0.63],
  face: [-0.38, 0.22, 0.81, 0.57, 0.46, 0.75, -0.36, -0.51],
  tones: [0.58, -0.36, 0.67, 0.29, -0.18],
  look: 0.68,
  pitch: 0.73,
  brace: 0.87,
  voice: 'sigh',
  rate: 0.81,
  breath: 3.16,
}

const { smoothstep, euclideanModulo } = MathUtils
const dab = (x, y, width, height) => Math.exp(-((x / width) ** 2) - (y / height) ** 2)
const soot = color(0x1c1a16)
const umber = color(0x574336)
const grey = color(0x494b42)
const reflection = color(0x947c56)

function croppedHair(w, frame) {
  const rows = w.cpu ? 19 : 30
  const sides = w.cpu ? 54 : 86
  const pigment = soot.clone()
  const hair = rings(
    new Forms(),
    rows,
    sides,
    (row, angle) => {
      const t = Math.max(0, row - 1) / (rows - 2)
      const front = Math.cos(angle)
      const side = Math.sin(angle)
      const hairline = 0.075 + 0.451 * front + 0.14 * side * Math.max(0, front)
      const uneven = 0.036 * Math.sin(5 * angle) + 0.024 * Math.sin(12 * angle - 0.19)
      const arc = (1 - t) * Math.acos((hairline + uneven - 0.14) / 0.934)
      const sweep = angle - 0.21 * Math.sin(2.76 * t) * (0.65 + 0.35 * front)
      const wave = Math.sin(18 * angle + 5 * t + Math.sin(3 * angle + 4 * t))
      const grain = 0.009 * wave + 0.01 * Math.sin(9 * angle + 28 * t) * Math.sin(22 * angle - 17 * t)
      const radius = Math.sin(arc) * (row ? 1 : 0.92)
      return [
        (0.728 + grain) * radius * Math.sin(sweep) + 0.035 * t,
        0.14 + (0.929 + 0.04 * radius) * Math.cos(arc) + (grain + 0.029 * side) * radius,
        -0.064 + (0.849 + grain) * radius * Math.cos(sweep) - 0.025 * t,
      ]
    },
    (x, y, z) => {
      const angle = Math.atan2(x - 0.015, z + 0.064)
      const rough = fb(11 * x - 6 * z, 23 * y + 7 * z)
      const threads = 0.5 + 0.5 * Math.cos(23 * angle + 7 * y + 0.9 * Math.sin(7 * angle))
      const wash = dab(x + 0.39, y - 0.56 - 0.51 * x, 0.34, 0.19)
      return pigment
        .copy(soot)
        .lerp(grey, 0.044 + 0.13 * rough + (0.14 + 0.28 * wash) * rough * threads)
        .lerp(umber, 0.16 * wash * rough)
    }
  )
  bind(hair, 3, 3)
  hair.setAttribute('art', new BufferAttribute(new Float32Array(hair.attributes.position.count * 3), 3))
  return hair.applyMatrix4(frame)
}

function sculpt(w, a) {
  const { o, b, body } = a
  const skin = o.geometry.clone()
  const { position, joints, color: pigment } = skin.attributes
  const keep = new Int32Array(position.count).fill(-1)
  const retained = []
  const p = new Vector3()
  const head = new Vector3(...body.face.origin)
  const dye = soot.clone()
  const { pelvis, hips, theta, yaw, dip } = body
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  const twist = Math.sin(yaw)
  let reachedEyes = false
  for (let i = 0; i < position.count; i++) {
    let joint = joints.getX(i)
    reachedEyes ||= joint === 4
    if (joint === 3 && joints.getY(i) === 2) {
      // The blended neck precedes the eyes. The old hair has the same joints.
      if (reachedEyes) continue
      joints.setXYZ(i, 2, 3, 255 - joints.getZ(i))
      joint = 2
    }
    keep[i] = retained.length
    retained.push(i)
    p.fromBufferAttribute(position, i)
    dye.fromBufferAttribute(pigment, i)
    if (joint >= 3 && joint <= 12) {
      const { x, y, z } = p.applyMatrix4(b[29])
      const front = smoothstep(z, 0.07, 0.65)
      const grain = fb(14 * x + 8 * z, 18 * y - 5 * z)
      const hollow = front * dab(Math.abs(x) - 0.43, y + 0.36 + 0.36 * (Math.abs(x) - 0.43), 0.17, 0.13)
      const bridge = smoothstep(z, 0.58, 0.77) * dab(x + 0.038, y + 0.118, 0.101, 0.24)
      const temple = smoothstep(z, -0.09, 0.32) * dab(x + 0.52, y - 0.12 - 0.8 * (x + 0.52), 0.116, 0.104)
      const orbit = front * dab(Math.abs(x) - 0.262, y - 0.02, 0.165, 0.108)
      const eye = joint >= 4 && joint <= 6
      // Lower cheek and jaw recede as the brow turns down into shadow.
      p.z += 0.046 * bridge - 0.037 * hollow
      p.x *= 1 - 0.058 * smoothstep(-y, 0.48, 0.94)
      p.applyMatrix4(b[28])
      dye
        .lerp(soot, eye ? 0.77 : 0.58)
        .lerp(umber, eye ? 0 : 0.09 + 0.24 * bridge)
        .lerp(reflection, eye ? 0 : temple * (0.26 + 0.33 * grain) + 0.065 * bridge)
        .multiplyScalar(0.8 + 0.26 * grain - 0.21 * orbit - 0.2 * hollow)
    } else {
      const { x, y, z } = p
      const h = c * (y - pelvis) + s * z - x * dip
      const depth = c * z - s * (y - pelvis) + x * twist
      const side = Math.abs(x - hips * (1 - 2.3 * h))
      const rear = 1 - smoothstep(depth, -0.084, -0.02)
      const grain = fb(34 * x + 12 * depth, 24 * h - 7 * depth)
      const shoulder = rear * dab(side - 0.089 - 0.52 * (h - 0.42), h - 0.432, 0.064, 0.117)
      const column = rear * dab(side, h - 0.319, 0.027, 0.24)
      const loin = rear * dab(side - 0.081, h - 0.216, 0.073, 0.113)
      const hip = rear * dab(side - 0.103, h - 0.072 + 0.26 * side, 0.078, 0.063)
      const nape = rear * dab(x + 0.021, h - 0.568 + 0.64 * x, 0.078, 0.061)
      const upper = joint <= 2
      if (upper) {
        // Continue the shoulder blade into the lumbar hollow and pelvic crest.
        const relief = 0.013 * shoulder - 0.006 * column - 0.008 * loin + 0.007 * hip + 0.006 * nape
        p.y += s * relief
        p.z -= c * relief
        if (joints.getY(i) === 3) {
          const join = smoothstep(h, 0.636, 0.735)
          p.lerp(head, 0.24 * join)
          joints.setZ(i, Math.round(MathUtils.lerp(joints.getZ(i), 255, join)))
        }
      }
      dye
        .lerp(soot, 0.61)
        .lerp(grey, upper ? 0.22 * shoulder + 0.25 * nape : 0.12)
        .lerp(umber, 0.16 * hip + 0.11 * shoulder)
        .multiplyScalar(0.79 + 0.23 * grain - 0.16 * column)
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  const indices = []
  const original = skin.index.array
  for (let i = 0; i < original.length; i += 3) {
    const f = keep[original[i]]
    const g = keep[original[i + 1]]
    const h = keep[original[i + 2]]
    if (Math.min(f, g, h) >= 0) indices.push(f, g, h)
  }
  for (const [name, attribute] of Object.entries(skin.attributes)) {
    const { array, itemSize, normalized } = attribute
    const data = new array.constructor(retained.length * itemSize)
    for (const [i, original] of retained.entries())
      data.set(array.subarray(original * itemSize, (original + 1) * itemSize), i * itemSize)
    skin.setAttribute(name, new BufferAttribute(data, itemSize, normalized))
  }
  skin.setIndex(indices)
  skin.computeVertexNormals()
  const hair = croppedHair(w, b[28])
  o.geometry = mergeGeometries([skin, hair])
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  skin.dispose()
  hair.dispose()
}

export function roper(w, o, ahead) {
  const a = o.actor
  const { b, body, character } = a
  const [period, at] = character.cue
  sculpt(w, a)
  a.focusTarget = ahead
  a.restBend = -0.044
  a.restPitch = 0.061
  a.restYaw = -0.13
  a.restTilt = -0.036
  character.clutch = 0.33
  b[27].elements.splice(12, 4, 0.29, 0.38, 0.26, 8.36)
  b[30].elements.splice(8, 4, -0.73, -0.55, -0.36, -0.22)

  const fingers = body.arms.map(({ wrist, knuckle }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  const seat = new Vector3()
  const aim = new Vector3()
  const offset = new Vector3()
  const turn = new Quaternion()
  const roll = new Quaternion()
  let draw = 0
  let release = 0
  a.elbowDirection = { '-1': [-0.82, -0.23, 0.32], 1: [0.57, -0.82, -0.21] }
  a.carry = (side, wrist, target) => {
    const near = side > 0
    if (near) {
      seat.set(0.235 + 0.011 * draw, 0.646 + 0.034 * draw - 0.019 * release, 0.615 - 0.016 * release)
      aim.set(0.078 - 0.11 * draw, -0.74 - 0.22 * release, 0.67 - 0.25 * release)
    } else {
      seat.set(-0.205 - 0.012 * release, 0.541 + 0.012 * draw, 0.586 + 0.015 * draw)
      aim.set(0.081, -0.98, 0.21 + 0.16 * release)
    }
    aim.normalize()
    turn.setFromUnitVectors(fingers[Number(near)], aim)
    turn.premultiply(roll.setFromAxisAngle(aim, near ? -0.27 - 0.17 * draw : 0.24))
    seat.sub(offset.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }

  a.study = (t) => {
    const u = euclideanModulo(t, period) - at
    const fix = pulse(u, -0.73, -0.09, 0.39, 1.14)
    draw = pulse(u, -1.13, -0.43, -0.12, 0.36)
    release = pulse(u, 0.1, 0.64, 0.91, 1.59)
    return {
      fix: 0.58 * fix,
      yaw: -0.052 * fix - 0.034 * release,
      pitch: -0.067 * fix + 0.082 * release,
      tilt: 0.038 * draw - 0.031 * release,
      incline: -0.035 * draw + 0.043 * release,
      brow: 0.16 * fix - 0.24 * release,
      squint: 0.24 * release,
      blink: 0.48 * pulse(u, 0.29, 0.61, 0.68, 1),
      smile: -0.096 * draw - 0.164 * release,
      breath: 0.36 * draw - 0.38 * release,
      part: 0.062 * draw,
      leftCurl: 0.095 * draw - 0.086 * release,
      rightCurl: 0.22 * draw - 0.14 * release,
    }
  }
}
