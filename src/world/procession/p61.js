import { nativePalm } from '../nativeHand.js'
import { supporting } from '../cast.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { color, fb } from '../../paint.js'
import { Forms } from '../../forms.js'
import { Model, gold, teal } from '../art.js'
import { bind, pivot, pulse } from '../rig.js'
import { digit } from '../extremities.js'
import { rings, sweep } from '../sculpt.js'

export default {
  name: 'Встревоженный латник',
  build: [0.69, -0.21, 0.52, 0.37],
  face: [-0.32, 0.09, 0.71, -0.08, 0.48, 0.9, -0.44, 0.39],
  tones: [-0.42, 0.18, 0.57, 0.42, 0.36],
  cloth: 0x2b2a26,
  thread: 0x4a4034,
  metal: 'iron',
  cut: 'lozenge',
  look: 0.27,
  pitch: 0.19,
  brace: 0.82,
  voice: 'chain',
  rate: 1.14,
  breath: 2.78,
}

const smooth = T.MathUtils.smoothstep
const wash = (x, y, width, height) => Math.exp(-((x / width) ** 2) - (y / height) ** 2)
const samePigment = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 1e-5

// The low iron rim turns down past the ears. Only the small light at
// the cheek breaks the rounded dark mass among the lances.
function skullcap(w, { b, k, body: { face } }) {
  const form = new Forms()
  const pitch = color(0x22211e)
  const scale = color(0x4a4b44)
  const rim = color(0x6a6252)
  const ink = pitch.clone()
  const lower = [
    [0.699, 0.49],
    [0.778, 0.29],
    [0.799, 0.27],
    [0.839, 0.272],
    [0.85, 0.299],
    [0.846, 0.326],
    [0.827, 0.348],
    [0.821, 0.357],
  ]
  const rows = w.cpu ? 14 : 27
  const sides = w.cpu ? 35 : 62
  const cap = rings(
    form,
    lower.length + rows,
    sides,
    (j, a) => {
      const front = Math.cos(a)
      const side = Math.sin(a)
      // The short brow edge exposes the eyes; the rear half covers the nape.
      const skirt = -0.71 * ((1 - front) * 0.5) ** 1.45
      const waviness = 0.014 * Math.sin(3 * a + 0.8) + 0.009 * Math.sin(7 * a - 0.31)
      const t = Math.max(0, (j - lower.length) / (rows - 1))
      const arc = (Math.PI / 2) * t
      const [r, y] = lower[j] ?? [0.82 * Math.cos(arc) ** 0.93, 0.374 + 0.824 * Math.sin(arc)]
      const depth = 1 - Math.sin(arc)
      // Shallow hammer facets fade into the crown.
      const facet = depth * (0.007 * Math.cos(13 * a + 0.8 * t) + 0.004 * Math.sin(19 * a - 1.6 * t))
      return [
        r * side * (1 + waviness + facet) - 0.026 * t,
        y + depth * (skirt + 0.034 * side + waviness) + 0.012 * t,
        r * front * (1.14 + waviness + facet) - 0.086 - 0.047 * t,
      ]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      const grain = fb(17 * x + 9 * z, 21 * y - 2 * z)
      const scuff = wash(z - 0.38 + 0.56 * (y - 0.28), y - 0.28, 0.19, 0.073)
      const light = smooth(x, 0.18, 0.57) * scuff
      const worn = (row === 5 ? 0.22 : row === 4 ? 0.09 : 0) * (0.83 + grain) * smooth(z, -0.79, 0.86)
      const sweepMark = wash(x - 0.36 + 0.55 * (y - 0.87), y - 0.87, 0.15, 0.23) * smooth(z, -0.09, 0.34)
      return ink
        .copy(pitch)
        .lerp(scale, 0.3 + 0.22 * smooth(y, 0.16, 0.93) + 0.26 * grain)
        .lerp(rim, worn + 0.19 * sweepMark + light * (row < 6 ? 0.47 : 0.16))
        .multiplyScalar((row < 3 ? 0.61 : row === 7 ? 0.72 : 1) + 0.18 * grain)
    }
  )
  const art = new T.BufferAttribute(new Float32Array(cap.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++)
    art.setXYZ(i, 0.16 * cap.attributes.position.getX(i), 0.18 * cap.attributes.position.getY(i), -0.38)
  cap.setAttribute('art', art)
  // The rigid shell follows the skull while excluding facial shape weights.
  bind(cap, 0, face.slot, 1)
  cap.scale(k % 2 ? 1.014 : 0.975, 1, 1).applyMatrix4(b[28])
  return cap
}

const footing = new T.Vector3(0.337, 0.004, 0.232)
const radius = (h) => 0.019 - (0.005 * h) / 2.105

// Work in a frame along the planted shaft. The heel of the hand meets
// the sleeve behind it. The knuckles run obliquely down the outer side.
function grasp(w, a, { centre, axis }) {
  const { wrist, id } = a.body.arms[1]
  const m = new Forms()
  m.world = w
  const outer = new T.Vector3(1, 0, 0).addScaledVector(axis, -axis.x).normalize()
  const front = new T.Vector3().crossVectors(outer, axis)
  const local = (x, h, z) =>
    centre.clone().addScaledVector(outer, x).addScaledVector(axis, h).addScaledVector(front, z).toArray()
  const skin = 0x856751
  const ochre = color(0xad916a)
  const shade = color(0x402920)
  const ink = shade.clone()
  sweep(
    m,
    [
      [wrist[0] - 0.001, wrist[1] - 0.006, wrist[2] - 0.014, 0.018, 0.016],
      [...local(0.014, -0.021, -0.076), 0.025, 0.021],
      [...local(0.022, -0.012, -0.055), 0.031, 0.023],
      [...local(0.031, -0.005, -0.036), 0.037, 0.021],
      [...local(0.036, 0, -0.014), 0.041, 0.018],
      [...local(0.035, 0.003, 0.006), 0.041, 0.017],
      [...local(0.032, 0.004, 0.019), 0.04, 0.015],
      [...local(0.026, 0.005, 0.028), 0.032, 0.008],
      [...local(0.024, 0.005, 0.029), 0.025, 0.001],
    ],
    skin,
    w.cpu ? 14 : 22,
    outer.toArray()
  )
  nativePalm(m.shapes.at(-1), supporting(), w.cpu ? 14 : 22)
  for (let f = 0; f < 4; f++) {
    const height = 0.033 - 0.0196 * f
    const r = 0.0116 - 0.00064 * f
    digit(
      m,
      (t) => {
        const angle = 0.45 + (3.25 - 0.15 * f) * t
        const reach = 0.0169 + r * (0.91 - 0.29 * t) + 0.009 * (1 - t) ** 4
        return local(
          reach * Math.cos(angle),
          height * (1 - 0.21 * (1 - t) ** 4) - 0.009 * t + 0.003 * Math.sin(Math.PI * t),
          reach * Math.sin(angle)
        )
      },
      r,
      0x715140,
      outer.toArray(),
      0.9,
      0.58,
      f + 1
    )
  }
  // The thumb crosses behind the shaft and comes to rest above the index.
  digit(
    m,
    (t) => local(0.023 - 0.051 * t, 0.003 + 0.083 * t - 0.051 * t ** 3, -0.047 + 0.039 * t * t),
    0.015,
    0x785843,
    [0, 0, -1],
    0.86,
    1,
    0
  )
  const offset = new T.Vector3()
  for (const part of m.shapes) {
    const { position: p, color: dye } = part.attributes
    const art = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
    for (let i = 0; i < p.count; i++) {
      offset.fromBufferAttribute(p, i).sub(centre)
      const x = offset.dot(outer),
        h = offset.dot(axis),
        z = offset.dot(front)
      const grain = fb(105 * x + 42 * z, 112 * h - 25 * z)
      const glint = wash(x - 0.024, h - 0.029 + 0.31 * z, 0.031, 0.022)
      ink
        .fromBufferAttribute(dye, i)
        .lerp(shade, 0.45)
        .lerp(ochre, glint * (0.35 + 0.21 * grain))
        .multiplyScalar(0.86 + 0.18 * grain)
      dye.setXYZ(i, ink.r, ink.g, ink.b)
      art.setXYZ(i, x + 0.47 * z, h, 0)
    }
    part.setAttribute('art', art)
    bind(part, id + 2)
  }
  return m.mesh().geometry
}

function portrait(w, o, a, grip) {
  const skin = o.geometry.clone()
  const { position, color: dye, joints, art } = skin.attributes
  const { pelvis, theta, dip, yaw } = a.body
  const c = Math.cos(theta),
    s = Math.sin(theta)
  const pin = new T.Vector3(...a.character.pin)
  const iron = color(teal),
    gilt = color(gold),
    wool = color(0x42404a)
  const umber = color(0x332825),
    felt = color(0x292624)
  const cheekLight = color(0xae9a77)
  const point = new T.Vector3()
  const ink = umber.clone()
  const covered = new Uint8Array(position.count)
  let hair = false
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    point.fromBufferAttribute(position, i)
    ink.fromBufferAttribute(dye, i)
    if (
      joint === 0 ||
      (joint === 18 && joints.getY(i) === 26) ||
      (joint === 3 && (samePigment(ink, iron) || samePigment(ink, gilt)))
    ) {
      covered[i] = 1
      continue
    }
    if (joint >= 3 && joint <= 12) {
      point.applyMatrix4(a.b[29])
      const { x, y, z } = point
      const front = smooth(z, 0.14, 0.63)
      const grain = fb(23 * x + 3 * z, 25 * y - 4 * z)
      // Hair follows the skinned neck in the mesh, with unblended roots.
      const lock = joint === 3 && joints.getY(i) === 2 && (hair || joints.getZ(i) === 0)
      hair ||= lock
      if (lock) {
        // Compress the temples beneath the rim; short strands remain at the nape.
        point.x *= 0.8
        point.y += 0.12 * smooth(-y, 0.18, 0.72)
        point.z *= 0.83
        ink.lerp(umber, 0.77).multiplyScalar(0.71 + 0.19 * grain)
      } else {
        const eye = joint >= 4 && joint <= 8
        const ridge = wash(x - 0.38 + 0.13 * y, y + 0.216 - 0.25 * x, 0.17, 0.089)
        const broken = Math.max(0, 0.74 + 0.7 * grain + 0.16 * Math.sin(71 * x + 13 * y))
        const orbit = wash(Math.abs(x) - 0.27, y + 0.017, 0.2, 0.14)
        const temple = wash(Math.abs(x) - 0.53, y - 0.057, 0.127, 0.21)
        const brow = wash(Math.abs(x) - 0.24, y - 0.149 + 0.089 * x, 0.22, 0.076)
        const furrow = wash(x + 0.048, y - 0.159, 0.037, 0.102)
        const jaw = smooth(-y, 0.57, 0.92)
        const chin = wash(x + 0.026, y + 0.696, 0.24, 0.18)
        point.x += x * (0.043 * jaw - 0.038 * temple)
        point.y += 0.059 * jaw
        point.z += front * (0.035 * ridge + 0.033 * chin - 0.024 * orbit + 0.019 * brow - 0.011 * furrow)
        ink
          .lerp(umber, eye ? 0.81 : 0.63 + 0.21 * orbit)
          .multiplyScalar(0.82 + 0.21 * grain - 0.18 * temple - 0.22 * furrow * front)
          .lerp(cheekLight, eye ? 0 : (0.65 * ridge + 0.15 * brow) * front * broken)
      }
      point.applyMatrix4(a.b[28])
      position.setXYZ(i, point.x, point.y, point.z)
    } else {
      const { x, y, z } = point
      const grain = fb(58 * x + 4 * z, 38 * y - 11 * z)
      if (samePigment(ink, wool) || joint <= 2) {
        const h = c * (y - pelvis) + s * z - x * dip
        const depth = c * z - s * (y - pelvis) + x * Math.sin(yaw)
        const fold = Math.sin(72 * h + 19 * x + 7 * z)
        ink.lerp(felt, 0.79).multiplyScalar(0.89 + 0.23 * grain + 0.08 * fold)
        if (joint <= 2) {
          // Let the cloth gather under the clasp. Keep its seat, the belt
          // and the armholes fixed as the folds continue around the back.
          const loose =
            smooth(point.distanceTo(pin), 0.035, 0.091) * (1 - smooth(Math.abs(x), 0.112, 0.166))
          const gathers = Math.cos(88 * x - 11 * h + 1.4 * Math.sin(12 * h + 18 * x))
          const collar = wash(h - 0.546 + 0.32 * Math.abs(x), x, 0.023, 0.124)
          const tuck = wash(h - 0.334, x, 0.119, 0.156)
          const relief =
            loose * (0.009 * collar + 0.006 * gathers * tuck) * smooth(Math.abs(depth), 0.037, 0.076)
          position.setZ(i, z + Math.sign(depth) * relief)
          ink.lerp(cheekLight, 0.123 * collar).multiplyScalar(1 + 0.14 * gathers * tuck)
        } else if (joint === 14 || joint === 17) {
          art.setXYZ(i, x + 0.47 * z, h, -0.38)
          ink.multiplyScalar(0.91 + 0.11 * fold)
        }
      } else if (joint === 15) ink.lerp(umber, 0.58).multiplyScalar(0.84 + 0.21 * grain)
      else ink.multiplyScalar(0.74 + 0.19 * grain)
    }
    dye.setXYZ(i, ink.r, ink.g, ink.b)
  }
  const indices = skin.index.array
  const visible = []
  for (let i = 0; i < indices.length; i += 3)
    if (!(covered[indices[i]] && covered[indices[i + 1]] && covered[indices[i + 2]]))
      visible.push(indices[i], indices[i + 1], indices[i + 2])
  skin.setIndex(visible)
  const cap = skullcap(w, a)
  const hand = grasp(w, a, grip)
  o.geometry = mergeGeometries([skin, cap, hand])
  o.geometry.computeVertexNormals()
  o.geometry.computeBoundingSphere()
  o.geometry.sitter = a.body
  skin.dispose()
  cap.dispose()
  hand.dispose()
}

function haft(w, o, a, centre) {
  const m = new Model(w, a.u, a.v, 'Пика латника')
  const wood = color(0x392c22)
  const grain = color(0x65503b)
  const iron = color(0x302f2c)
  const edge = color(0x676456)
  const ink = wood.clone()
  // The worn end rests just below the pivot. Grain follows the taper,
  // with a short polished patch at hand height.
  const rows = w.cpu ? 18 : 34
  rings(
    m,
    rows + 2,
    w.cpu ? 12 : 22,
    (j, t) => {
      const y = j === 0 ? -0.004 : j === 1 ? 0 : 0.009 + (2.096 * (j - 2)) / (rows - 1)
      const r = j === 0 ? 0 : j === 1 ? 0.016 : radius(y)
      return [r * Math.sin(t), y, r * Math.cos(t)]
    },
    (x, y, z) => {
      const streak = fb(157 * x + 86 * z + 1.5 * y, 2.1 * y)
      return ink
        .copy(wood)
        .lerp(grain, 0.24 + 0.42 * streak + 0.28 * wash(y - 1.23, x, 0.14, 0.024))
        .multiplyScalar(0.68 + 0.32 * smooth(y, 0, 0.17))
    }
  )
  // The dark socket overlaps the wood and meets the four forged planes.
  m.rod([0, 1.984, 0], [0, 2.13, 0], 0.022, 0.015, 0x393a34, 10)
  const point = [
    [0.023, 2.09],
    [0.032, 2.174],
    [0.023, 2.243],
    [0, 2.405],
  ]
  rings(
    m,
    point.length,
    4,
    (row, angle) => {
      const [r, y] = point[row]
      return [r * Math.sin(angle), y, 0.49 * r * Math.cos(angle)]
    },
    (x, y, z) => ink.copy(iron).lerp(edge, 0.51 * smooth(-z + x, 0.003, 0.04))
  )
  const spear = m.place(o.scale.y)
  const contact = new T.Vector3()
  const foot = new T.Vector3()
  const axis = new T.Vector3()
  const up = new T.Vector3(0, 1, 0)
  const { id } = a.body.arms[1]
  const follow = () => {
    foot.copy(footing).applyMatrix4(o.matrixWorld)
    contact
      .copy(centre)
      .applyMatrix4(a.b[id + 2])
      .applyMatrix4(o.matrixWorld)
    spear.position.copy(foot)
    spear.quaternion.setFromUnitVectors(up, axis.subVectors(contact, foot).normalize())
    spear.updateMatrixWorld(true)
  }
  o.updateMatrixWorld(true)
  follow()
  ;(w.afterHands ??= []).push(follow)
}

export function pikeman(w, o, ahead) {
  const a = o.actor
  const { b, character } = a
  const [period, at] = character.cue
  const call = ahead?.character?.cue[1] ?? 16.85
  a.focusTarget = ahead
  a.restBend = 0.016
  a.restYaw = -0.13
  a.restPitch = 0.066
  a.restTilt = -0.024
  const centre = new T.Vector3(0.3, a.body.arms[1].wrist[1] + 0.027, 0.325)
  const axis = centre.clone().sub(footing).normalize()
  portrait(w, o, a, { centre, axis })

  let draw = 0
  let brace = 0
  let check = 0
  let settle = 0
  a.study = (t) => {
    const time = T.MathUtils.euclideanModulo(t, period)
    const heard = T.MathUtils.euclideanModulo(t - call, period)
    const listen = pulse(heard, 0.12, 0.57, 1.1, 2.26)
    const gather = pulse(time, at - 1.14, at - 0.42, at - 0.19, at + 0.24)
    brace = pulse(time, at - 0.28, at, at + 0.19, at + 1.12)
    const release = pulse(time, at + 0.49, at + 0.94, at + 1.33, at + 2.39)
    // Eyes lead the turn. His free hand stays high for a moment after
    // the iron sounds, then its fingers relax as the shoulder drops.
    const turn = pulse(heard, 0.32, 0.87, 1.35, 2.51)
    check = pulse(time, at - 0.13, at + 0.17, at + 0.32, at + 0.94)
    settle = pulse(time, at + 0.76, at + 1.37, at + 1.71, at + 2.65)
    draw = 0.61 * gather + 0.35 * brace + 0.37 * check + 0.24 * turn
    return {
      fix: ahead ? 0.46 * listen : 0,
      yaw: -0.096 * turn + 0.105 * brace - 0.034 * settle,
      pitch: 0.069 * turn + 0.092 * check - 0.047 * gather,
      tilt: -0.043 * turn + 0.052 * check,
      incline: -0.026 * gather + 0.042 * brace - 0.011 * settle,
      brow: 0.18 * listen + 0.11 * gather - 0.26 * brace,
      blink: 0.39 * pulse(time, at - 0.22, at + 0.07, at + 0.14, at + 0.53),
      squint: 0.13 * listen + 0.17 * brace,
      smile: -0.14 * listen - 0.16 * brace,
      breath: 0.28 * gather - 0.33 * release,
      part: 0.045 * gather,
      leftCurl: 0.17 * draw + 0.07 * brace - 0.09 * settle,
    }
  }
  // One hand steadies the haft. The empty hand draws up beside the hip
  // as the shoulder checks its motion at the clasp's beat.
  a.elbowDirection = { '-1': [-0.72, -0.62, -0.36], 1: [0.64, -0.71, -0.18] }
  const hold = new T.Vector3()
  const moving = new T.Vector3()
  const roll = new T.Quaternion()
  const turn = new T.Quaternion()
  a.carry = (side, wrist, target) => {
    if (side > 0) {
      // Roll the palm about the wood as the wrist rises. The foot of the
      // pike and both boots remain on the same stones throughout.
      hold.set(0.016 * draw, 0.041 * draw - 0.014 * settle, 0.022 * brace - 0.009 * check).add(centre)
      moving.subVectors(hold, footing).normalize()
      turn
        .setFromUnitVectors(axis, moving)
        .premultiply(roll.setFromAxisAngle(moving, 0.094 * brace - 0.046 * settle))
      target
        .makeRotationFromQuaternion(turn)
        .setPosition(hold.sub(moving.copy(centre).applyQuaternion(turn)))
    } else {
      pivot(
        target,
        b[2],
        wrist,
        -0.22 - 0.39 * draw,
        0.15 + 0.19 * draw,
        -0.17 * draw,
        -0.041 - 0.016 * draw,
        0.026 + 0.121 * draw,
        0.095 + 0.04 * draw
      )
    }
  }
  haft(w, o, a, centre)
}
