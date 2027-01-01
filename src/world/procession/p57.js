import { nativeDigitT, nativePalm } from '../nativeHand.js'
import { supporting } from '../cast.js'
import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { Forms } from '../../forms.js'
import { color, fb } from '../../paint.js'
import { Model, gold, teal } from '../art.js'
import { digit } from '../extremities.js'
import { skins } from '../portrait.js'
import { bind, pivot, pulse } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

export default {
  name: 'Страж с латунным крестом',
  build: [0.57, 0.68, 0.91, 0.74],
  face: [0.79, 0.94, 0.26, -0.42, 0.18, 0.57, 0.61, -0.73],
  tones: [-0.82, -0.21, 0.88, -0.52, 0.12],
  cloth: 0x33331d,
  metal: 'brass',
  cut: 'cross',
  look: -0.83,
  pitch: -0.16,
  brace: 0.23,
  voice: 'chain',
  rate: 0.76,
  breath: 4.62,
}

const { euclideanModulo, smoothstep: smooth } = T.MathUtils
const bell = (x, w) => Math.exp(-((x / w) ** 2))
const dab = (x, y, w, h) => Math.exp(-((x / w) ** 2) - (y / h) ** 2)
const soot = color(0x24211c)
const umber = color(0x49352a)
const canvas = color(0x393729)
const hide = color(0x332923)
const iron = color(0x292923)
const scale = color(0x5f5d4e)
const lamp = color(0xa89973)
const oldTeal = color(teal)
const oldGold = color(gold)
const same = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 1e-5

function painted(g, tag, coords = (x, y) => [x, y]) {
  const p = g.attributes.position
  const art = new T.BufferAttribute(new Float32Array(3 * p.count), 3)
  for (let i = 0; i < p.count; i++) art.setXYZ(i, ...coords(p.getX(i), p.getY(i), p.getZ(i)), tag)
  g.setAttribute('art', art)
  return g
}

// A low brow, a longer skirt at the nape and a slight crest in profile.
// The short raised edge only catches light where the hammer has rounded it.
function helmet(w, a) {
  const rows = w.cpu ? 17 : 32
  const sides = w.cpu ? 36 : 68
  const roll = [
    [0.591, 0.404],
    [0.716, 0.285],
    [0.773, 0.258],
    [0.826, 0.241],
    [0.853, 0.272],
    [0.858, 0.318],
    [0.83, 0.353],
  ]
  const dye = iron.clone()
  const g = rings(
    new Forms(),
    roll.length + rows,
    sides,
    (row, d) => {
      const x = Math.sin(d)
      const z = Math.cos(d)
      const t = Math.max(0, (row - roll.length) / (rows - 1))
      const arc = 0.5 * Math.PI * t
      const lift = Math.sin(arc)
      const edge = 0.087 * z - 0.56 * ((1 - z) / 2) ** 1.54 + 0.048 * x
      const tool = (0.018 * Math.sin(3 * d - 0.29) + 0.012 * Math.sin(8 * d + 3.4 * t)) * (1 - lift)
      const [r, y] = roll[row] ?? [0.827 * Math.cos(arc) ** 1.1, 0.354 + 0.815 * lift]
      return [
        (r + tool) * x - 0.043 * lift,
        y + (1 - lift) * (edge + tool) + 0.065 * lift ** 5,
        (r + tool) * z * (1.13 - 0.045 * z) - 0.042 - 0.138 * lift,
      ]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      const patina = fb(8 * x + 3 * z, 11 * y - 3 * z)
      const crown = smooth(y, 0.42, 1.18)
      const plane = dab(x + 0.45 - 0.28 * y, y - 0.82, 0.31, 0.47)
      const scuff = dab(x + 0.12 + 0.39 * (y - 0.83), y - 0.83, 0.085, 0.25)
      const stroke = 0.38 + 0.62 * fb(58 * x - 18 * y, 15 * y + 12 * z)
      const rubbed = (row === 5 ? 0.23 : 0.035) * smooth(z, 0.26, 0.81)
      return dye
        .copy(iron)
        .lerp(scale, 0.23 + 0.13 * patina + 0.19 * crown + 0.17 * plane)
        .lerp(lamp, (0.33 * scuff * stroke + rubbed) * (0.51 + 0.49 * smooth(z, -0.28, 0.58)))
        .multiplyScalar((row < 4 ? 0.48 : 1) + 0.11 * patina)
    }
  )
  painted(g, -0.25, (x, y, z) => [(x + 0.35 * z) * 0.14, y * 0.15])
  // Bind the metal to the skull without the facial morphs.
  bind(g, 0, a.body.face.slot, 1)
  return g.scale(a.k % 2 ? 1.014 : 0.975, 1, 1).applyMatrix4(a.b[28])
}

function sculpt(w, a, grip) {
  const { o, b, body } = a
  for (const [key, pose] of w.poses) if (pose === o) w.poses.set(key, o.clone(false))
  const skin = o.geometry.clone()
  const { position, normal, color: pigment, joints, art } = skin.attributes
  const p = new T.Vector3()
  const dye = soot.clone()
  const n = new T.Vector3()
  const pinPoint = new T.Vector3(...a.character.pin)
  const sleeves = body.arms.map(({ elbow, wrist }) => {
    const end = new T.Vector3(...wrist)
    const axis = end.clone().sub(new T.Vector3(...elbow))
    return { end, length: axis.length(), axis: axis.normalize() }
  })
  const c = Math.cos(body.theta)
  const s = Math.sin(body.theta)
  const twist = Math.sin(body.yaw)
  const remove = new Uint8Array(position.count)
  let eyes = false
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const link = joints.getY(i)
    eyes ||= joint === 4
    p.fromBufferAttribute(position, i)
    dye.fromBufferAttribute(pigment, i)
    if (
      joint === 0 ||
      (joint === 3 && (same(dye, oldTeal) || same(dye, oldGold))) ||
      (joint === 18 && link === 26)
    ) {
      remove[i] = 1
      continue
    }
    if (joint >= 3 && joint <= 12) {
      const { x, y, z } = p.applyMatrix4(b[29])
      const brush = fb(18 * x + 8 * z, 20 * y - 4 * z)
      if (eyes && joint === 3 && link === 2) {
        // Two short locks stay under the iron. Leave the nape of the neck intact.
        p.x *= 0.89
        p.y += 0.226 * smooth(-y, 0.08, 0.8)
        p.z *= 0.89
        dye.lerp(soot, 0.78).multiplyScalar(0.74 + 0.25 * brush)
      } else {
        const front = smooth(z, 0.1, 0.7)
        const cheek = front * dab(x + 0.383 - 0.38 * (y + 0.16), y + 0.169, 0.14, 0.1)
        const hollow = front * dab(Math.abs(x) - 0.42, y + 0.378, 0.175, 0.148)
        const socket = front * dab(Math.abs(x) - 0.254, y + 0.012, 0.17, 0.135)
        const nose = front * dab(x - 0.013, y + 0.183, 0.1, 0.216)
        const jaw = smooth(-y, 0.41, 0.86)
        const brow =
          front * dab(Math.abs(x) - 0.273, y - 0.164 + 0.26 * Math.abs(x - 0.025), 0.253, 0.082)
        const chin = front * dab(x - 0.035, y + 0.707, 0.19, 0.115)
        p.x *= 1 - 0.057 * jaw
        p.z += 0.043 * cheek - 0.03 * hollow + 0.026 * nose + 0.021 * brow + 0.031 * chin
        const eyes = joint >= 4 && joint <= 8
        dye
          .lerp(soot, eyes ? 0.68 : 0.51)
          .lerp(umber, eyes ? 0 : 0.31 * front)
          .lerp(
            lamp,
            eyes ? 0 : (0.48 * cheek + 0.29 * nose + 0.13 * brow + 0.09 * chin) * (0.66 + 0.23 * brush)
          )
          .multiplyScalar(0.87 + 0.12 * brush - 0.25 * socket - 0.17 * hollow)
      }
      p.applyMatrix4(b[28])
    } else {
      const { x, y, z } = p
      const h = c * (y - body.pelvis) + s * z - x * body.dip
      const depth = c * z - s * (y - body.pelvis) + x * twist
      const thread = fb(74 * x + 19 * depth, 44 * h - 10 * depth)
      if (joint <= 2 || (joint >= 13 && joint <= 24 && link !== 25 && link !== 26)) {
        const back = 1 - smooth(depth, -0.098, -0.03)
        const front = smooth(depth, 0.037, 0.113)
        const collar = dab(x, h - 0.521 + 0.048 * front - 0.061 * x, 0.19, 0.031)
        const strap = joint <= 2 ? dab(x - 0.044 + 0.29 * (h - 0.42), h - 0.416, 0.016, 0.16) : 0
        const ridge = dab(Math.abs(x) - 0.092 + 0.26 * (h - 0.391), h - 0.41, 0.074, 0.106)
        const crease = dab(x - 0.1 + 0.44 * (h - 0.24), h - 0.235, 0.021, 0.145)
        n.fromBufferAttribute(normal, i)
        // The cloth pulls diagonally from the pin to the loaded shoulder.
        // Let the adjacent ridges die away at the actual point of contact.
        const chest = (1 - smooth(Math.abs(x), 0.135, 0.205)) * smooth(h, -0.02, 0.13)
        const pull = h - 0.405 + 0.41 * x + 0.92 * x * x
        const tuck = dab(pull, x - 0.04, 0.026, 0.156) - 0.67 * dab(pull + 0.036, x, 0.021, 0.14)
        const blade = dab(h - 0.361 - 0.54 * Math.abs(x), x, 0.038, 0.189)
        const waist = dab(h - 0.19 + 0.27 * x, depth, 0.081, 0.24)
        let fold =
          chest *
          (front * tuck + back * blade + 0.63 * collar + waist * Math.sin(83 * h + 19 * x + 7 * depth))
        let relief = fold * 0.007 * smooth(p.distanceTo(pinPoint), 0.026, 0.071)
        // Compress the inside of each sleeve in its own forearm frame.
        if (joint >= 13 && joint <= 18) {
          const { end, axis, length } = sleeves[joint < 16 ? 0 : 1]
          const along = end.dot(axis) - p.dot(axis)
          const cuff = bell(along - 0.026, 0.015)
          const elbow = bell(along - length + 0.045, 0.066)
          const gathers = Math.sin(99 * along + 22 * x + 0.7 * n.z)
          const sleeve = smooth(along, 0.003, 0.019) * (1 - smooth(along, length - 0.027, length + 0.087))
          fold += sleeve * (0.82 * cuff + elbow * gathers)
          relief += sleeve * (0.005 + 0.006 * cuff + 0.004 * elbow * gathers)
        }
        p.addScaledVector(n, relief)
        dye
          .copy(canvas)
          .lerp(soot, 0.38 + 0.29 * back)
          .multiplyScalar(0.91 + 0.15 * thread + 0.195 * fold)
        dye
          .lerp(hide, (0.7 * collar + 0.58 * strap * front) * (0.72 + 0.43 * thread))
          .lerp(scale, (0.08 * back * ridge + 0.125 * collar * front) * (0.65 + 0.39 * thread))
          .multiplyScalar(1 - 0.23 * crease * front - 0.15 * dab(x, h - 0.35, 0.039, 0.17) * back)
        if (joint === 21 || joint === 24)
          dye.lerp(hide, 0.81).multiplyScalar(0.67 + 0.26 * smooth(z, 0.04, 0.166))
        art.setXYZ(i, x + 0.47 * depth, h, -0.38)
      } else dye.lerp(umber, 0.66).multiplyScalar(0.85 + 0.24 * thread)
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  const kept = []
  const indices = skin.index.array
  for (let i = 0; i < indices.length; i += 3) {
    const x = indices[i],
      y = indices[i + 1],
      z = indices[i + 2]
    if (!remove[x] && !remove[y] && !remove[z]) kept.push(x, y, z)
  }
  skin.setIndex(kept)
  const cut = mergeVertices(skin, 1e-6)
  cut.computeVertexNormals()
  const cap = helmet(w, a)
  const hand = grippingHand(w, a, grip)
  const geometry = mergeGeometries([cut, cap, hand])
  geometry.sitter = body
  geometry.computeBoundingSphere()
  o.geometry = geometry
  skin.dispose()
  cut.dispose()
  cap.dispose()
  hand.dispose()

  // The cross is rubbed at the centre and blackened at the ends of the arms.
  // Its existing skin weights and anchor also locate the chain sound.
  const pin = o.children[0]
  pin.geometry = pin.geometry.clone()
  const { position: pPin, color: pinDye } = pin.geometry.attributes
  const brass = color(0x9e7944)
  const wear = color(0xcbb177)
  for (let i = 0; i < pPin.count; i++) {
    p.fromBufferAttribute(pPin, i).sub(pinPoint)
    dye
      .copy(umber)
      .lerp(brass, 0.46 + 0.32 * fb(106 * p.x + 17 * p.z, 96 * p.y))
      .lerp(wear, 0.71 * dab(p.x - 0.006, p.y - 0.01, 0.012, 0.021))
    pinDye.setXYZ(i, dye.r, dye.g, dye.b)
  }
}

const footing = new T.Vector3(0.322, 0, 0.618)
const shaftLength = 2.66

// The palm continues the sleeve. Four bent phalanges wrap the shaft
// at different heights while the thumb supports the opposite face.
function grippingHand(w, a, { centre, axis }) {
  const { wrist, id, finger } = a.body.arms[1]
  const form = new Forms()
  form.world = w
  const out = new T.Vector3(1, 0, 0).addScaledVector(axis, -axis.x).normalize()
  const front = new T.Vector3().crossVectors(out, axis).normalize()
  const skin = color(skins[a.k]).lerp(umber, 0.53)
  const digitShade = skin.getHex(T.LinearSRGBColorSpace)
  const edge = skin.clone().lerp(lamp, 0.16)
  const work = skin.clone()
  const at = (x, y, z) =>
    centre.clone().addScaledVector(out, x).addScaledVector(axis, y).addScaledVector(front, z).toArray()
  const palm = sweep(
    form,
    [
      [wrist[0], wrist[1] - 0.004, wrist[2] - 0.012, 0.021, 0.018],
      [...at(0.034, -0.019, -0.056), 0.027, 0.018],
      [...at(0.039, -0.009, -0.033), 0.033, 0.022],
      [...at(0.041, -0.001, -0.005), 0.041, 0.021],
      [...at(0.043, 0.001, 0.018), 0.043, 0.019],
      [...at(0.039, 0.001, 0.031), 0.038, 0.015],
      [...at(0.034, 0.002, 0.04), 0.028, 0.005],
      [...at(0.033, 0.002, 0.041), 0, 0],
    ],
    (x, y, z) => work.copy(skin).lerp(edge, 0.23 + 0.56 * fb(49 * x + 10 * z, 58 * y)),
    w.cpu ? 12 : 18,
    out.toArray()
  )
  nativePalm(form.shapes.at(-1), supporting(), w.cpu ? 12 : 18)
  bind(palm, id + 2)
  // Bury each root inside the metacarpals. The first joint projects
  // beyond the palm and the two smaller pads turn in against the wood.
  // Allow for the guard's narrower horizontal scale and the two
  // polygonal profiles of the shaft. The pads graze the facets.
  const contactRadius = w.cpu ? 0.0204 : 0.0207
  for (let i = 0; i < 4; i++) {
    const height = 0.03 - 0.0195 * i
    const size = 0.0116 - 0.00055 * i
    const curl = [2.92, 3.12, 2.99, 2.63][i]
    const path = (t) => {
      const arc = 0.32 + curl * t
      const knuckle = bell(t - 0.23, 0.21)
      const radius = contactRadius + size * (0.72 - 0.13 * t) + 0.011 * (1 - t) ** 4 + 0.011 * knuckle
      return at(radius * Math.cos(arc), height - 0.007 * t, radius * Math.sin(arc))
    }
    const phalanx = digit(form, path, size, digitShade, out.toArray(), 0.89, 0.52, i + 1)
    bind(phalanx, id + 2, finger, (x, y, z, j) => smooth(nativeDigitT(phalanx, j), 0.17, 0.9))
  }
  const thumb = digit(
    form,
    (t) => {
      const arc = -0.89 - 1.94 * t
      const radius = 0.0297 + 0.024 * (1 - t) ** 2
      return at(radius * Math.cos(arc), -0.006 + 0.066 * t - 0.019 * t ** 3, radius * Math.sin(arc))
    },
    0.0154,
    digitShade,
    [0, 1, 0],
    0.87,
    0.8,
    0
  )
  bind(thumb, id + 2)
  for (const g of form.shapes) painted(g, 0)
  return form.mesh().geometry
}

function pike(w, a, grip) {
  const m = new Model(w, a.u, a.v, 'Пика стража с латунным крестом')
  const wood = color(0x392b20)
  const grain = color(0x796044)
  const ink = wood.clone()
  // A split grain runs up the worn ash shaft. The small socket and
  // four planes of the iron head stay dark against the fires.
  const shaft = [
    [0.019, 0.009],
    [0.0195, 0.54],
    [0.0193, 1.11],
    [0.017, 1.92],
    [0.014, 2.39],
  ]
  rings(
    m,
    shaft.length,
    w.cpu ? 9 : 16,
    (j, t) => {
      const [r, y] = shaft[j]
      return [r * Math.sin(t), y, r * Math.cos(t)]
    },
    (x, y, z) => ink.copy(wood).lerp(grain, 0.16 + 0.51 * fb(154 * x + 112 * z + 2.1 * y, 5.1 * y))
  )
  const shoe = [
    [0, 0],
    [0.015, 0.008],
    [0.0202, 0.022],
    [0.0201, 0.063],
    [0.0175, 0.066],
  ]
  rings(
    m,
    shoe.length,
    w.cpu ? 9 : 16,
    (j, t) => {
      const [r, y] = shoe[j]
      return [r * Math.sin(t), y, r * Math.cos(t)]
    },
    (x, y, z) => ink.copy(iron).lerp(scale, 0.13 + 0.34 * fb(102 * x + 89 * z, 25 * y))
  )
  m.rod([0, 2.276, 0], [0, 2.444, 0], 0.0185, 0.0138, 0x403d34, 18)
  const head = [
    [0.013, 2.415],
    [0.027, 2.468],
    [0.028, 2.494],
    [0.017, 2.57],
    [0, shaftLength],
  ]
  rings(
    m,
    head.length,
    4,
    (j, t) => {
      const [r, y] = head[j]
      return [r * Math.sin(t), y, 0.54 * r * Math.cos(t)]
    },
    (x, y, z) => ink.copy(iron).lerp(scale, 0.25 + 0.45 * smooth(z - x, -0.014, 0.029))
  )
  const spear = m.place(a.o.scale.y)
  const foot = new T.Vector3()
  const hold = new T.Vector3()
  const axis = new T.Vector3()
  const up = new T.Vector3(0, 1, 0)
  const { id, finger } = a.body.arms[1]
  const close = new T.Matrix4()
  const shift = new T.Vector3()
  const follow = () => {
    // Bend the fingertips round the shaft, inheriting any final
    // crowd correction from the wrist. The thumb remains opposed.
    close.makeRotationAxis(grip.axis, -0.15 * grip.squeeze)
    shift.copy(grip.centre).applyMatrix4(close).negate().add(grip.centre)
    a.b[finger].multiplyMatrices(a.b[id + 2], close.setPosition(shift))
    foot.copy(footing).applyMatrix4(a.o.matrixWorld)
    hold
      .copy(grip.centre)
      .applyMatrix4(a.b[id + 2])
      .applyMatrix4(a.o.matrixWorld)
    spear.position.copy(foot)
    spear.quaternion.setFromUnitVectors(up, axis.subVectors(hold, foot).normalize())
    spear.updateMatrixWorld(true)
  }
  a.o.updateMatrixWorld(true)
  follow()
  ;(w.afterHands ??= []).push(follow)
}

export function sentinel(w, o, ahead) {
  const a = o.actor
  const { b, body, character } = a
  const [period, at] = character.cue
  const call = ahead?.character?.cue[1] ?? 19.39
  const centre = new T.Vector3(...body.arms[1].wrist).add(new T.Vector3(-0.029, 0.04, 0.087))
  const grip = { centre, squeeze: 0, axis: centre.clone().sub(footing).normalize() }
  a.focusTarget = ahead
  a.restBend = 0.027
  a.restPitch = 0.051
  a.restYaw = 0.185
  a.restTilt = -0.053
  a.pitch = 0.046
  a.yaw = -0.215
  character.clutch = 0.43
  character.breath = period / 5
  sculpt(w, a, grip)

  let prepare = 0
  let check = 0
  let ease = 0
  let hear = 0
  a.study = (t) => {
    const time = euclideanModulo(t, period) - at
    const heard = euclideanModulo(t - call, period)
    const sight = pulse(time, -0.92, -0.35, 0.32, 1.22)
    prepare = pulse(time, -1.24, -0.5, -0.19, 0.18)
    check = pulse(time, -0.37, 0, 0.13, 0.94)
    grip.squeeze = pulse(time, -0.49, -0.04, 0.23, 1.06)
    ease = pulse(time, 0.33, 0.83, 1.03, 1.91)
    hear = pulse(heard, 0.11, 0.53, 0.91, 1.89)
    return {
      fix: ahead ? 0.37 * sight + 0.49 * hear : 0,
      yaw: 0.075 * check - 0.032 * hear,
      pitch: -0.073 * prepare + 0.094 * check + 0.026 * hear,
      tilt: 0.048 * check - 0.034 * hear,
      incline: -0.027 * prepare + 0.039 * check,
      brow: 0.11 * prepare - 0.27 * check + 0.19 * hear,
      blink: 0.37 * pulse(time, -0.29, 0.02, 0.08, 0.51),
      squint: 0.15 * prepare + 0.16 * check,
      smile: -0.21 * check - 0.08 * hear,
      breath: 0.34 * prepare - 0.38 * ease,
      leftCurl: 0.17 * prepare + 0.06 * check - 0.084 * ease,
    }
  }
  const hold = new T.Vector3()
  const axis = new T.Vector3()
  const offset = new T.Vector3()
  const turn = new T.Quaternion()
  const roll = new T.Quaternion()
  a.elbowDirection = { '-1': [-0.64, -0.57, -0.41], 1: [0.65, -0.75, -0.13] }
  a.carry = (side, wrist, target) => {
    if (side > 0) {
      // The closing shoulder rolls the grasp and lifts it a little
      // along the haft. Reorient the whole palm around the planted end.
      hold
        .copy(centre)
        .add(offset.set(0.023 * check, 0.022 * prepare + 0.052 * check - 0.018 * ease, -0.032 * check))
      axis.subVectors(hold, footing).normalize()
      turn.setFromUnitVectors(grip.axis, axis).premultiply(roll.setFromAxisAngle(axis, 0.22 * check))
      target
        .makeRotationFromQuaternion(turn)
        .setPosition(hold.sub(offset.copy(centre).applyQuaternion(turn)))
    } else {
      pivot(
        target,
        b[2],
        wrist,
        -0.146 - 0.35 * check - 0.19 * prepare,
        0.156 + 0.15 * check,
        -0.074 - 0.1 * prepare,
        -0.028 - 0.023 * check,
        0.032 + 0.098 * prepare + 0.042 * check,
        0.01 + 0.029 * hear
      )
    }
  }
  pike(w, a, grip)
}
