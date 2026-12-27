import { BufferAttribute, MathUtils, Matrix3, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Forms } from '../../forms.js'
import { color, fb } from '../../paint.js'
import { eyes } from '../acting.js'
import { bind, pulse } from '../rig.js'
import { rings } from '../sculpt.js'

export default {
  name: 'Седой бурлак',
  build: [0.91, -0.57, 0.47, -0.61],
  face: [-0.32, 0.41, 0.86, 0.74, 0.66, 0.83, -0.34, -0.56],
  tones: [0.76, -0.51, 0.39, 0.53, 0.22],
  look: -0.46,
  pitch: 0.88,
  brace: 0.37,
  voice: 'groan',
  rate: 0.74,
  breath: 5.23,
}

const { smoothstep: smooth, euclideanModulo: modulo } = MathUtils
const patch = (x, y, width, height) => Math.exp(-((x / width) ** 2) - (y / height) ** 2)
const soot = color(0x27251e)
const clay = color(0x765d48)
const slate = color(0x666558)
const ash = color(0xb2b0a0)

function crown(w, head) {
  const rows = w.cpu ? 22 : 32
  const sides = w.cpu ? 48 : 88
  const dye = soot.clone()
  const g = rings(
    new Forms(),
    rows,
    sides,
    (row, angle) => {
      const t = Math.max(0, row - 1) / (rows - 2)
      const front = Math.cos(angle)
      const side = Math.sin(angle)
      const temple = smooth(front, 0.1, 0.51) * Math.exp(-(((Math.abs(side) - 0.63) / 0.21) ** 2))
      const edge =
        0.11 +
        0.5 * Math.max(0, front) +
        0.56 * Math.min(0, front) +
        0.16 * temple +
        0.022 * Math.sin(9 * angle) +
        0.013 * Math.sin(17 * angle + 0.9)
      const arc = (1 - t) * Math.acos((edge - 0.14) / 0.934)
      const sweep = angle + 0.14 * Math.sin(Math.PI * t) * (0.7 + 0.3 * front)
      const r = Math.max(0.001, Math.sin(arc)) * (row ? 1 : 0.92)
      const ridge = 0.023 * Math.sin(16 * angle + 7 * t + 1.3 * Math.sin(5 * angle)) * r
      return [
        (0.747 + ridge) * r * Math.sin(sweep) - 0.032 * t,
        0.14 + (0.947 + ridge) * Math.cos(arc) - (row ? 0 : 0.019),
        -0.067 + (0.861 + ridge) * r * Math.cos(sweep),
      ]
    },
    (x, y, z) => {
      const line = 15 * Math.atan2(x, z) - 8 * y + 1.2 * Math.sin(6 * x + 4 * y)
      const fiber = 0.5 + 0.5 * Math.sin(line)
      const fleck = fb(13 * x + 5 * z, 18 * y - 7 * z)
      const temple = patch(x + 0.56, y - 0.49, 0.25, 0.27) * smooth(z, -0.34, 0.28)
      const edge = patch(x + 0.21, y - 0.97, 0.38, 0.17) * smooth(z, -0.49, 0.12)
      const silver = smooth(fleck + 0.23 * fiber, 0.39, 0.83) * (0.73 * temple + 0.52 * edge)
      return dye
        .copy(soot)
        .lerp(slate, 0.15 + 0.31 * fiber)
        .lerp(ash, silver)
    }
  )
  bind(g, 3)
  g.setAttribute('art', new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3))
  return g.applyMatrix4(head)
}

function portrait(w, a) {
  const { o, b, body } = a
  const skin = o.geometry.clone()
  const { position, joints, color: pigment } = skin.attributes
  const c = Math.cos(body.theta)
  const s = Math.sin(body.theta)
  const turn = Math.sin(body.yaw)
  const p = new Vector3()
  const dye = soot.clone()
  let face = false
  let hairStart = position.count
  let hairEnd = position.count
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    const link = joints.getY(i)
    face ||= bone === 3 && link === 3
    // The hair follows the face. The neck also blends bones 3 and 2.
    if (face && bone === 3 && link === 2) {
      hairStart = Math.min(hairStart, i)
      hairEnd = i + 1
      continue
    }
    if (!face && bone === 3 && link === 2) joints.setXYZ(i, 2, 3, 255 - joints.getZ(i))
    p.fromBufferAttribute(position, i)
    dye.fromBufferAttribute(pigment, i)
    if (face && bone >= 3 && bone <= 12) {
      const { x, y, z } = p.applyMatrix4(b[29])
      const lit = smooth(z, 0.13, 0.67)
      const temple = patch(x + 0.51, y - 0.22, 0.13, 0.19) * lit
      const bridge = patch(x + 0.021, y + 0.08, 0.09, 0.24) * smooth(z, 0.59, 0.84)
      const socket = patch(Math.abs(x) - 0.26, y - 0.016, 0.15, 0.103) * lit
      const cheek = patch(Math.abs(x) - 0.39, y + 0.23, 0.16, 0.107) * lit
      const hollow = patch(Math.abs(x) - 0.39, y + 0.39, 0.16, 0.084) * lit
      const brow = patch(x + 0.26, y - 0.15 + 0.2 * (x + 0.23), 0.18, 0.043) * lit
      const grain = fb(15 * x + 8 * z, 18 * y - 5 * z)
      const eye = bone >= 4 && bone <= 6
      const highlight = (0.67 * temple + 0.44 * brow + 0.37 * bridge) * (0.61 + 0.4 * grain)
      p.x *= 1 - 0.067 * smooth(-y, 0.22, 0.84)
      p.z += 0.04 * bridge + 0.037 * cheek - 0.041 * hollow
      p.applyMatrix4(b[28])
      dye
        .lerp(soot, eye ? (bone === 4 ? 0.75 : 0.34) : 0.5)
        .lerp(clay, eye ? 0 : 0.22 * cheek)
        .lerp(ash, eye ? 0 : highlight)
        .multiplyScalar(0.82 + 0.23 * grain - 0.21 * socket - 0.1 * hollow)
    } else {
      const { x, y, z } = p
      const h = c * (y - body.pelvis) + s * z - x * body.dip
      const depth = c * z - s * (y - body.pelvis) + x * turn
      const back = 1 - smooth(depth, -0.096, -0.026)
      const side = Math.abs(x)
      const blade = back * patch(side - 0.092 - 0.3 * (h - 0.4), h - 0.411, 0.056, 0.103)
      const spine = back * patch(x, h - 0.298, 0.025, 0.212)
      const loins = back * patch(side - 0.076, h - 0.205, 0.083, 0.111)
      const crest = back * patch(side - 0.104, h - 0.087 + 0.27 * side, 0.071, 0.051)
      const grain = fb(34 * x + 17 * depth, 32 * h - 6 * depth)
      const trunk = bone <= 2 && link <= 2
      if (trunk) {
        // The medial edge of the blade eases into the waist above the pelvis.
        const relief = 0.012 * blade - 0.005 * spine - 0.007 * loins + 0.006 * crest
        p.y += s * relief
        p.z -= c * relief
      }
      const upper = smooth(depth, -0.07, 0.034) * patch(x + 0.104, h - 0.442 + 0.28 * x, 0.05, 0.067)
      const shoulder = trunk ? upper : upper * 0.23
      dye
        .lerp(soot, 0.59)
        .lerp(clay, 0.19 * blade + 0.22 * crest)
        .lerp(slate, (0.45 + 0.39 * grain) * shoulder)
        .multiplyScalar(0.86 + 0.22 * grain - 0.14 * spine)
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }

  const count = hairEnd - hairStart
  for (const [name, { array, itemSize, normalized }] of Object.entries(skin.attributes)) {
    const start = hairStart * itemSize
    const end = hairEnd * itemSize
    const data = new array.constructor(array.length - count * itemSize)
    data.set(array.subarray(0, start))
    data.set(array.subarray(end), start)
    skin.setAttribute(name, new BufferAttribute(data, itemSize, normalized))
  }
  const indices = []
  const old = skin.index.array
  const retained = (i) => i < hairStart || i >= hairEnd
  const remap = (i) => (i < hairStart ? i : i - count)
  for (let i = 0; i < old.length; i += 3) {
    const [x, y, z] = old.subarray(i, i + 3)
    if (retained(x) && retained(y) && retained(z)) indices.push(remap(x), remap(y), remap(z))
  }
  skin.setIndex(indices)
  const hair = crown(w, b[28])
  o.geometry = mergeGeometries([skin, hair])
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  skin.dispose()
  hair.dispose()
}

export function hauler(w, o, ahead) {
  const a = o.actor
  const { b, body, character } = a
  const [period, at] = character.cue
  for (const [key, template] of w.poses) {
    if (template === o) w.poses.set(key, o.clone(false))
  }
  portrait(w, a)

  // Keep the rear row clear of the other man's near shoulder through his
  // answering gesture. The stagger still falls within the last paving bay.
  o.position.x -= 0.215
  o.position.z -= 0.067
  if (a.collider != null) {
    w.blocks[a.collider][0] = o.position.x
    w.blocks[a.collider][1] = o.position.z
  }
  o.rotation.y = 1.42
  const aimFrame = new Matrix3()
  const focus = new Vector3()
  const displacement = new Vector3()
  const bindFace = new Vector3(...body.face.origin)
  // Sight measures the ray from the bind pose. At this distance, the
  // movement of his own head can put the other man's face behind that point.
  a.focusTarget =
    ahead &&
    (() => {
      aimFrame.setFromMatrix4(o.matrixWorld)
      displacement
        .copy(bindFace)
        .sub(a.headPoint ?? bindFace)
        .applyMatrix3(aimFrame)
      return eyes(ahead, focus).add(displacement)
    })
  a.restBend = -0.48
  a.restPitch = -0.207
  a.restYaw = -0.86
  a.restTilt = -0.039
  a.yaw = -0.66
  a.pitch = 0.35
  character.clutch = 0.31
  character.breath = period / 3
  b[27].elements.splice(12, 4, 0.42, 0.41, 0.33, 8.44)
  b[30].elements.splice(8, 4, -0.42, -0.24, -0.31, -0.08)

  const rest = body.arms.map(({ wrist, knuckle }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  const seat = new Vector3()
  const aim = new Vector3()
  const offset = new Vector3()
  const turn = new Quaternion()
  const roll = new Quaternion()
  let draw = 0
  let fall = 0
  a.elbowDirection = { '-1': [-0.58, -0.69, -0.42], 1: [0.7, -0.63, -0.36] }
  a.carry = (side, wrist, target) => {
    const left = side < 0
    if (left) {
      seat.set(-0.248 + 0.014 * draw, 0.56 + 0.044 * draw - 0.027 * fall, 0.483 + 0.029 * draw)
      aim.set(0.071 - 0.093 * draw, -0.99, 0.14 + 0.16 * draw)
    } else {
      seat.set(0.227 - 0.012 * draw, 0.603 + 0.03 * draw - 0.028 * fall, 0.386 - 0.036 * fall)
      aim.set(-0.096 - 0.12 * draw, -0.94, 0.19 - 0.12 * fall)
    }
    aim.normalize()
    turn.setFromUnitVectors(rest[Number(!left)], aim)
    turn.premultiply(roll.setFromAxisAngle(aim, left ? -0.18 - 0.19 * draw : 0.16 + 0.26 * fall))
    seat.sub(offset.fromArray(wrist).applyQuaternion(turn))
    target.makeRotationFromQuaternion(turn).setPosition(seat).premultiply(b[2])
  }

  a.study = (t) => {
    const time = modulo(t, period) - at
    const inhale = pulse(time, -1.28, -0.58, -0.26, 0.14)
    const wait = pulse(time, -0.74, -0.24, 0.27, 0.68)
    const expel = pulse(time, -0.11, 0.31, 0.49, 1.34)
    const watch = pulse(time, -1.35, -0.77, 0.48, 1.72)
    const returnToRest = pulse(time, 0.56, 1.02, 1.33, 2.16)
    draw = 0.84 * inhale + 0.16 * wait
    fall = 0.74 * expel + 0.26 * returnToRest
    a.restYaw = -0.86 * (1 - watch)
    return {
      fix: ahead ? 0.92 * watch : 0,
      yaw: 0.144 * watch - 0.07 * returnToRest,
      pitch: -0.083 * inhale + 0.085 * expel,
      tilt: 0.039 * wait - 0.053 * returnToRest,
      incline: -0.029 * inhale + 0.036 * expel,
      brow: 0.14 * watch - 0.26 * expel,
      smile: -0.23 * wait + 0.085 * returnToRest,
      squint: 0.16 * wait + 0.21 * expel,
      blink: 0.31 * pulse(time, 0.52, 0.76, 0.81, 1.04),
      breath: 0.38 * inhale - 0.38 * expel,
      part: 0.065 * wait,
      leftCurl: 0.19 * wait - 0.12 * returnToRest,
      rightCurl: 0.14 * inhale - 0.17 * expel,
    }
  }
}
