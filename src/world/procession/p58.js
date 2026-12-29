import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Forms } from '../../forms.js'
import { clamp, color, fb } from '../../paint.js'
import { bind, pulse } from '../rig.js'
import { rings } from '../sculpt.js'

export default {
  name: 'Упрямый гонец',
  build: [0.12, -0.51, -0.62, 0.26],
  face: [-0.24, -0.69, 0.49, 0.18, -0.27, 0.32, 0.45, 0.24],
  tones: [0.32, 0.45, -0.76, 0.38, 0.16],
  look: -0.68,
  pitch: 0.41,
  brace: 0.28,
  voice: 'groan',
  rate: 1.21,
  breath: 3.37,
}

const { smoothstep: smooth, euclideanModulo: cycle } = MathUtils
const bell = (x) => Math.exp(-x * x)
const patch = (x, y, w, h) => bell(x / w) * bell(y / h)
const soot = color(0x25241f)
const umber = color(0x51453a)
const slate = color(0x595b50)
const ash = color(0xb6bbad)

function croppedHair(w, head) {
  const rows = w.cpu ? 20 : 34
  const sides = w.cpu ? 48 : 88
  const dye = soot.clone()
  const hair = rings(
    new Forms(),
    rows,
    sides,
    (j, angle) => {
      const t = Math.max(0, j - 1) / (rows - 2)
      const front = Math.cos(angle)
      const side = Math.sin(angle)
      const temple = bell((Math.abs(side) - 0.82) / 0.19) * smooth(front, 0.04, 0.57)
      const hairline = 0.033 * Math.sin(9 * angle + 0.12) + 0.018 * Math.sin(17 * angle)
      const hem = 0.12 + 0.47 * front + 0.105 * temple + hairline + 0.039 * side
      const arc = (1 - t) * Math.acos((hem - 0.14) / 0.955)
      // Uneven groups of short locks turn over the temple. Let them
      // merge before the crown so the top stays rounded from above.
      const sweep = angle + (0.18 + 0.09 * front + 0.07 * side) * Math.sin(2.21 * t)
      const lock = 13 * angle + 3.4 * t + 1.45 * Math.sin(4 * angle - 2 * t)
      const ridge =
        (1 - smooth(t, 0.53, 0.96)) *
        (0.013 * Math.sin(lock) + 0.008 * Math.cos(2 * lock + 3 * t) + 0.012 * Math.sin(5 * angle + t))
      const r = Math.sin(arc) * (j > 1 ? 1 : j ? 0.962 : 0.88)
      return [
        (0.748 + ridge) * r * Math.sin(sweep) - 0.037 * t,
        0.14 + 0.964 * Math.cos(arc) + 0.034 * side * r + ridge * r - (j ? 0 : 0.024),
        -0.067 + (0.871 + ridge) * r * Math.cos(sweep) - 0.023 * t,
      ]
    },
    (x, y, z, i) => {
      const t = Math.max(0, Math.floor(i / sides) - 1) / (rows - 2)
      const angle = (2 * Math.PI * (i % sides)) / sides
      const brush = fb(8 * x + 4 * z, 11 * y + 4 * z)
      const grain = 0.5 + 0.5 * Math.sin(19 * angle + 4 * t + Math.sin(5 * angle - t)) * (1 - t)
      const rim = patch(Math.hypot(x / 0.77, (y - 0.14) / 0.97) - 0.97, z + 0.04, 0.083, 0.32)
      const broken = smooth(brush + 0.34 * grain, 0.14, 0.76)
      return dye.copy(soot).lerp(slate, clamp(0.06 + 0.26 * grain + 0.11 * brush + 0.54 * rim * broken))
    }
  )
  bind(hair, 3, 2)
  hair.setAttribute('art', new BufferAttribute(new Float32Array(hair.attributes.position.count * 3), 3))
  return hair.applyMatrix4(head)
}

// Use the same thumb side and resting roll as hand() in extremities.js.
function wristFrame({ wrist, knuckle, d, id }) {
  const root = new Vector3(...wrist)
  const along = new Vector3(...knuckle).sub(root).normalize()
  const outer = new Vector3(d, 0, -0.18)
  outer
    .addScaledVector(along, -outer.dot(along))
    .normalize()
    .applyAxisAngle(along, -0.07 * d)
  const across = new Vector3().crossVectors(outer, along).multiplyScalar(d)
  return { root, along, across, outer, id }
}

function portrait(w, a) {
  const { o, b, body } = a
  const skin = o.geometry.clone()
  const { position, joints, color: pigment } = skin.attributes
  const retained = []
  const vertex = new Int32Array(position.count).fill(-1)

  const p = new Vector3()
  const skull = new Vector3(...body.face.origin)
  const dye = soot.clone()
  const c = Math.cos(body.theta)
  const s = Math.sin(body.theta)
  const turn = Math.sin(body.yaw)
  const hands = body.arms.map(wristFrame)
  const wristNormals = []
  let reachedEyes = false
  for (let i = 0; i < position.count; i++) {
    let joint = joints.getX(i)
    reachedEyes ||= joint === 4
    // The subdivided neck uses the same two joints as the old scalp.
    // Its vertices precede the eyes in the sitter mesh, the hair follows.
    if (joint === 3 && joints.getY(i) === 2) {
      if (reachedEyes) continue
      joints.setXYZ(i, 2, 3, 255 - joints.getZ(i))
      joint = 2
    }
    vertex[i] = retained.length
    retained.push(i)
    p.fromBufferAttribute(position, i)
    dye.fromBufferAttribute(pigment, i)
    if (joint >= 3 && joint <= 12) {
      const { x, y, z } = p.applyMatrix4(b[29])
      const front = smooth(z, 0.14, 0.66)
      const grain = fb(13 * x + 12 * z, 21 * y - 6 * z)
      const cheek = front * patch(x + 0.367, y + 0.219 + 0.22 * (x + 0.37), 0.23, 0.118)
      const nose = smooth(z, 0.63, 0.83) * patch(x + 0.021, y + 0.16, 0.086, 0.21)
      const orbit = front * patch(Math.abs(x) - 0.27, y - 0.018, 0.19, 0.103)
      const temple = patch(Math.abs(x) - 0.58, y - 0.22, 0.17, 0.29)
      const eye = joint >= 4 && joint <= 6
      // The cheek flattens into the jaw below the ear. Keep the moving
      // lids, lips and the edge of the nose clear of the hollow.
      const hollow =
        smooth(z, 0.07, 0.45) *
        patch(Math.abs(x) - 0.483, y + 0.38 + 0.57 * (Math.abs(x) - 0.48), 0.138, 0.122)
      if (joint === 3) {
        p.x -= Math.sign(x) * 0.021 * hollow
        p.z += 0.013 * cheek - 0.018 * hollow
        p.applyMatrix4(b[28])
        position.setXYZ(i, p.x, p.y, p.z)
      }
      dye
        .lerp(soot, eye ? (joint === 4 ? 0.84 : 0.5) : 0.58)
        .lerp(slate, eye ? 0 : 0.41 * cheek + 0.26 * nose + 0.11 * temple)
        .multiplyScalar(0.87 + 0.14 * grain - 0.29 * orbit - 0.19 * hollow)
    } else {
      const { x, y, z } = p
      const h = c * (y - body.pelvis) + s * z - x * body.dip
      const depth = c * z - s * (y - body.pelvis) + x * turn
      const grain = fb(39 * x + 7 * depth, 25 * h - 9 * depth)
      const side = Math.abs(x - body.hips * (1 - 2.3 * h))
      const back = 1 - smooth(depth, -0.095, -0.018)
      const trunk = joint <= 2
      const blade = back * patch(side - 0.091 - 0.24 * (h - 0.39), h - 0.41, 0.065, 0.098)
      const spine = back * patch(side, h - 0.29, 0.026, 0.18)
      const waist = back * patch(side - 0.106, h - 0.257, 0.061, 0.096)
      const hip = back * patch(side - 0.101, h - 0.065 + 0.31 * side, 0.067, 0.049)
      dye.lerp(soot, 0.72).multiplyScalar(0.86 + 0.19 * grain)
      if (trunk) {
        // Follow the loaded back around the waist and over the crest of the pelvis.
        const column = back * patch(side - 0.031 - 0.044 * h, h - 0.235, 0.028, 0.146)
        const ridge = back * patch(side - 0.104, h - 0.432 - 0.32 * (side - 0.09), 0.066, 0.026)
        const relief =
          -0.011 * blade + 0.005 * spine + 0.009 * waist - 0.009 * hip - 0.005 * column - 0.004 * ridge
        p.y -= s * relief
        p.z += c * relief
        if (joints.getY(i) === 3) {
          // Let the last neck ring end inside the skull as it turns.
          const join = smooth(h, 0.635, 0.721)
          p.lerp(skull, 0.31 * join)
          joints.setZ(i, Math.round(MathUtils.lerp(joints.getZ(i), 255, join)))
        }
        position.setXYZ(i, p.x, p.y, p.z)
        dye
          .lerp(umber, 0.32 * blade + 0.31 * hip)
          .lerp(slate, (0.23 + 0.1 * grain) * ridge + 0.09 * column)
          .multiplyScalar(1 - 0.22 * spine - 0.08 * waist)

        const turnOfNeck = smooth(depth, -0.048, 0.034) * patch(x + 0.045, h - 0.63, 0.063, 0.07)
        const crease = h - 0.632 - 0.29 * x + 1.2 * x * x
        const light = clamp(
          turnOfNeck * (0.75 * bell(crease / 0.014) + 0.25 * bell((crease + 0.024) / 0.01))
        )
        dye.lerp(ash, light * (0.58 + 0.31 * grain)).multiplyScalar(1 + 0.13 * light)
      } else if ((joint >= 13 && joint <= 18) || joint === 25 || joint === 26) {
        // The pale strokes run across the distal tendons and end on the back of each hand.
        const near = (joint >= 16 && joint <= 18) || joint === 26
        const { root, along, across, outer, id } = hands[Number(near)]
        p.sub(root)
        const u = p.dot(across)
        const v = p.dot(along)
        const depth = p.dot(outer)
        const dorsal = smooth(depth, 0.003, 0.017)
        const index = patch(u + 0.009 + 0.21 * v, v - 0.033, 0.009, 0.054)
        const middle = patch(u + 0.066 * v, v - 0.043, 0.008, 0.047)
        const tendon = dorsal * (index + 0.78 * middle)
        const flash = patch(u + 0.018 + 0.16 * v, v - (near ? 0.015 : 0.048), 0.014, 0.039)
        const light = flash * smooth(depth, -0.016, 0.011) + 0.34 * tendon
        dye.lerp(ash, clamp(light * (0.65 + 0.23 * grain)))
        p.add(root).addScaledVector(outer, 0.0022 * tendon)
        position.setXYZ(i, p.x, p.y, p.z)
        // Both surfaces at the heel of the hand must bend through the
        // same angle. Blend their normals across the elliptical carpus.
        if (v > -0.034 && v < 0.019) {
          joints.setXYZ(i, id + 1, id + 2, Math.round(255 * smooth(v, -0.034, 0.019)))
          const radial = across
            .clone()
            .multiplyScalar(u)
            .addScaledVector(outer, 1.38 * depth)
            .normalize()
          wristNormals.push([vertex[i], radial, bell((v + 0.005) / 0.017)])
        }
      }
    }
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  const index = []
  for (let i = 0; i < skin.index.count; i += 3) {
    const f = vertex[skin.index.getX(i)]
    const g = vertex[skin.index.getX(i + 1)]
    const h = vertex[skin.index.getX(i + 2)]
    if (Math.min(f, g, h) >= 0) index.push(f, g, h)
  }
  for (const [name, attribute] of Object.entries(skin.attributes)) {
    const { array, itemSize, normalized } = attribute
    const data = new array.constructor(retained.length * itemSize)
    for (const [i, k] of retained.entries())
      for (let j = 0; j < itemSize; j++) data[i * itemSize + j] = array[k * itemSize + j]
    skin.setAttribute(name, new BufferAttribute(data, itemSize, normalized))
  }
  skin.setIndex(index)
  const hair = croppedHair(w, b[28])
  skin.computeVertexNormals()
  const normals = skin.attributes.normal
  for (const [i, radial, weight] of wristNormals) {
    p.fromBufferAttribute(normals, i).lerp(radial, weight).normalize()
    normals.setXYZ(i, p.x, p.y, p.z)
  }
  o.geometry = mergeGeometries([skin, hair])
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  skin.dispose()
  hair.dispose()
}

export function courier(w, o, ahead) {
  const a = o.actor
  const { b, body, character } = a
  const [period, at] = character.cue
  a.focusTarget = ahead
  a.restBend = 0.045
  a.restPitch = -0.078
  a.restYaw = 0.09
  a.restTilt = -0.037
  character.clutch = 0.26
  b[27].elements.splice(12, 4, 0.32, 0.34, 0.24, 8.25)
  b[30].elements.splice(8, 4, -0.16, -0.43, -0.3, 0.1)
  b[30].elements.splice(12, 3, -0.34, -0.35, -0.14)
  portrait(w, a)

  const handDirection = body.arms.map(({ knuckle, wrist }) =>
    new Vector3(...knuckle).sub(new Vector3(...wrist)).normalize()
  )
  const position = new Vector3()
  const direction = new Vector3()
  const shaft = new Vector3()
  const rotation = new Quaternion()
  const roll = new Quaternion()
  let gather = 0
  let strain = 0
  let drop = 0
  let release = 0
  a.elbowDirection = { '-1': [-0.8, -0.08, -0.6], 1: [0.85, -0.23, 0.48] }
  a.carry = (side, wrist, target) => {
    const near = side > 0
    // The wrist holds its tension through the syllable. Following the
    // individual mouth openings here made the whole forearm chatter.
    const tension = 0.84 * strain + 0.16 * gather
    if (near) {
      position.set(
        0.217 + 0.009 * tension,
        0.552 + 0.041 * gather - 0.015 * drop,
        0.522 + 0.025 * gather - 0.009 * release
      )
      direction.set(-0.13 - 0.08 * tension, -1, 0.16 - 0.21 * release)
    } else {
      position.set(-0.249 - 0.009 * drop, 0.531 + 0.018 * gather - 0.009 * drop, 0.617 - 0.035 * tension)
      direction.set(0.13 + 0.12 * tension, -1, 0.34 + 0.09 * drop)
    }
    direction.normalize()
    rotation.setFromUnitVectors(handDirection[Number(near)], direction)
    rotation.premultiply(
      roll.setFromAxisAngle(
        direction,
        near ? -0.3 - 0.19 * tension + 0.073 * release : 0.24 + 0.16 * gather
      )
    )
    position.sub(shaft.fromArray(wrist).applyQuaternion(rotation))
    target.makeRotationFromQuaternion(rotation).setPosition(position).premultiply(b[2])
  }

  a.study = (t) => {
    const u = cycle(t, period)
    const look = pulse(u, at - 0.54, at + 0.02, at + 0.44, at + 1.23)
    gather = pulse(u, at - 0.96, at - 0.39, at - 0.24, at + 0.19)
    strain = pulse(u, at - 0.22, at + 0.18, at + 0.49, at + 0.91)
    drop = pulse(u, at + 0.29, at + 0.65, at + 0.98, at + 1.68)
    release = pulse(u, at + 0.44, at + 0.84, at + 1.02, at + 1.68)
    const fingers = pulse(u, at + 0.59, at + 0.95, at + 1.13, at + 1.68)
    const turn = pulse(u, at - 0.42, at + 0.14, at + 0.52, at + 1.34)
    const exhale = pulse(u, at + 0.02, at + 0.46, at + 0.77, at + 1.4)
    return {
      fix: 0.34 * look,
      yaw: -0.065 * turn + 0.027 * drop,
      pitch: -0.062 * turn + 0.082 * drop,
      tilt: -0.039 * gather - 0.044 * strain + 0.022 * drop,
      incline: -0.043 * gather + 0.039 * drop,
      brow: 0.16 * look - 0.25 * strain,
      smile: -0.1 * look - 0.2 * strain,
      squint: 0.2 * strain,
      blink: 0.3 * pulse(u, at + 0.41, at + 0.64, at + 0.68, at + 0.94),
      breath: 0.38 * gather - 0.37 * exhale,
      part: 0.052 * gather,
      leftCurl: 0.19 * gather - 0.075 * drop,
      rightCurl: 0.23 * strain - 0.11 * fingers,
    }
  }
}
