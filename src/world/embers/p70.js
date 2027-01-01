import { nativePalm } from '../nativeHand.js'
import { supporting } from '../cast.js'
import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Forms } from '../../forms.js'
import { color, fb } from '../../paint.js'
import { Model, gold, teal } from '../art.js'
import { digit } from '../extremities.js'
import { terrainY } from '../grove.js'
import { X, Z } from '../map.js'
import { skins } from '../portrait.js'
import { bind, pivot, pulse } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const profile = {
  name: 'Седой страж у костра',
  build: [0.76, 0.43, 0.84, 0.63],
  face: [0.18, 0.82, 0.56, -0.36, 0.65, 0.79, -0.51, 0.37],
  tones: [0.53, -0.74, 0.71, 0.25, 0.48],
  cloth: 0x304346,
  thread: 0x72654d,
  metal: 'brass',
  cut: 'lozenge',
  look: -0.42,
  pitch: 0.31,
  brace: 0.24,
  voice: 'chain',
  rate: 0.71,
  breath: 5.18,
}

export default profile

const { euclideanModulo, smoothstep } = MathUtils
const bell = (x) => Math.exp(-x * x)
const soot = color(0x302d27)
const silver = color(0xa7a294)
const iron = color(0x424747)
const reflection = color(0xb7a17a)
const ash = color(0x615b51)
const flax = color(0xa28c65)
const leather = color(0x403024)
const wool = color(profile.cloth)
const rust = color(0x8a482c)
const ochre = color(0xd39554)
const oldMetal = [color(teal), color(gold)]
const samePigment = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 1e-6
const capRim = (front) => 0.264 + 0.217 * Math.max(0, front) + 0.11 * Math.min(0, front)

function cap(w, a) {
  const sides = w.cpu ? 34 : 62
  const rows = w.cpu ? 15 : 25
  const dye = iron.clone()
  const helmet = rings(
    new Forms(),
    rows,
    sides,
    (row, angle) => {
      const t = Math.max(0, row - 3) / (rows - 4)
      const azimuth = Math.cos(angle)
      const arc = (t * Math.PI) / 2
      const rim = capRim(azimuth)
      const thickness = [0.933, 0.995, 1.017][row] ?? 1
      const ripple = 0.0058 * Math.sin(6 * angle) + 0.0036 * Math.cos(11 * angle + 3.4 * t)
      const r = Math.cos(arc) * thickness * (1 + ripple)
      const edge = [0.018, -0.023, -0.014][row] ?? 0
      return [
        r * 0.774 * Math.sin(angle) - 0.026 * t,
        rim + (1.115 - rim) * Math.sin(arc) + edge,
        r * 0.833 * azimuth - 0.089 - 0.045 * t,
      ]
    },
    (x, y, z, i) => {
      const grain = 0.5 + 0.4 * fb(19 * x + 11 * z, 15 * y - 4 * z)
      const lip = Math.floor(i / sides) === 2
      const edge = bell((x + 0.46 + 0.2 * z) / 0.16) * bell((y - 0.77 + 0.17 * x) / 0.2)
      const scuff = bell((x + 0.35 + 0.38 * z) / 0.32) * bell((y - 0.62 - 0.19 * z) / 0.26)
      return dye
        .copy(soot)
        .lerp(iron, 0.39 + 0.36 * grain)
        .lerp(reflection, (0.23 * scuff + 0.36 * edge) * (0.41 + 0.59 * grain))
        .lerp(ochre, lip ? grain * 0.55 * smoothstep(z - x, 0.08, 0.75) : 0)
        .multiplyScalar(i < 2 * sides ? 0.73 : 0.89 + 0.23 * grain)
    }
  )
  const art = new BufferAttribute(new Float32Array(3 * helmet.attributes.position.count), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.42)
  helmet.setAttribute('art', art)
  return bind(helmet, 3).applyMatrix4(a.b[28])
}

function nape(w, a) {
  const rows = w.cpu ? 14 : 24
  const sides = w.cpu ? 54 : 96
  const dye = soot.clone()
  const hair = rings(
    new Forms(),
    rows,
    sides,
    (row, angle) => {
      const t = Math.max(0, row - 1) / (rows - 2)
      const front = Math.cos(angle)
      const side = Math.sin(angle)
      const ear = bell((front - 0.14) / 0.21)
      const hem = 0.085 + 0.51 * Math.max(0, front) + 0.61 * Math.min(0, front) + 0.17 * ear
      const arc = (1 - t) * Math.acos((hem - 0.145) / 0.9)
      const r = Math.sin(arc) * (row ? 1 : 0.83)
      const curl = (1 - t) ** 3 * (1 - front)
      const lock =
        0.018 * Math.sin(24 * angle + 8 * t + 1.2 * Math.sin(7 * angle)) +
        0.012 * Math.sin(37 * angle - 3 * t)
      const sweep = angle + 0.075 * Math.sin(Math.PI * t) * (0.5 + 0.5 * front)
      const y = 0.145 + 0.925 * Math.cos(arc) + side * 0.023 * r + 0.73 * lock * r
      const rim = capRim(front)
      const fit = 1 - 0.26 * smoothstep(y, rim - 0.105, rim + 0.14)
      return [
        (0.736 + 0.066 * curl + lock - 0.042 * ear) * r * fit * Math.sin(sweep),
        y,
        -0.075 + (0.849 + 0.071 * curl + lock) * r * fit * Math.cos(sweep),
      ]
    },
    (x, y, z, i) => {
      const angle = ((i % sides) * 2 * Math.PI) / sides
      const flow = 0.5 + 0.5 * Math.sin(24 * angle + 7 * y + 1.2 * Math.sin(7 * angle))
      const grain = fb(27 * x + 2 * z, 17 * y + 22 * z)
      const shadow = smoothstep(y - capRim(Math.cos(angle)), -0.18, 0)
      return dye
        .copy(soot)
        .lerp(silver, 0.22 + 0.42 * flow + 0.16 * grain)
        .multiplyScalar(1 - 0.47 * shadow)
    }
  )
  hair.setAttribute('art', new BufferAttribute(new Float32Array(3 * hair.attributes.position.count), 3))
  return bind(hair, 3, 2).applyMatrix4(a.b[28])
}

function reshape(w, a, grasp) {
  const skin = a.o.geometry.clone()
  const { position, joints, color: colors, art, normal } = skin.attributes
  const { pelvis, theta, dip, yaw, arms } = a.body
  const cos = Math.cos(theta),
    sin = Math.sin(theta),
    twist = Math.sin(yaw)
  const neck = color(skins[a.k]).lerp(rust, 0.43)
  const armAxes = arms.map(({ elbow, wrist }) =>
    new Vector3(...elbow).sub(new Vector3(...wrist)).normalize()
  )
  const v = new Vector3()
  const slots = new Int32Array(position.count)
  const indices = skin.index.array
  const visible = []
  const p = new Vector3()
  const dye = soot.clone()
  let count = 0
  let face = false
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const link = joints.getY(i)
    p.fromBufferAttribute(position, i)
    dye.fromBufferAttribute(colors, i)
    // Remove the shared pike and brass trim before fitting this sitter.
    face ||= joint === 4
    const template = joint === 0 || (joint === 3 && oldMetal.some((metal) => samePigment(dye, metal)))
    if (template || (face && joint === 3 && link === 2) || joint === grasp.joint) {
      slots[i] = -1
      continue
    }
    slots[i] = count++
    if (joint >= 3 && joint <= 12) {
      p.applyMatrix4(a.b[29])
      const { x, y, z } = p
      const side = Math.abs(x)
      const grain = fb(19 * x - 9 * z, 26 * y + 4 * z)
      const front = smoothstep(z, 0.15, 0.67)
      const socket = bell((side - 0.267) / 0.167) * bell((y + 0.034 + 0.26 * (side - 0.27)) / 0.086)
      const cheek = bell((side - 0.396) / 0.17) * bell((y + 0.173 - 0.23 * (side - 0.36)) / 0.097)
      const fold = bell((side - 0.15 + 0.56 * (y + 0.29)) / 0.033) * bell((y + 0.387) / 0.117)
      const jaw = smoothstep(-y, 0.55, 0.79) * smoothstep(z, 0.05, 0.49)
      const bridge = bell((x + 0.011) / 0.078) * bell((y + 0.138) / 0.206)
      // The orbit carries its lids and iris. A change to the skull alone
      // would leave the edges of the lower lids away from the cheek.
      p.z += front * (0.027 * cheek + 0.019 * bridge - 0.019 * socket - 0.013 * fold + 0.025 * jaw)
      if (joint === 3 && link === 3) {
        const whisker = 0.6 + 0.4 * Math.sin(82 * x + 28 * y + 11 * z)
        const brow = smoothstep(y, 0.16, 0.41)
        const temple = smoothstep(side, 0.43, 0.66) * bell((y - 0.071) / 0.29)
        dye
          .lerp(ash, 0.33 * front * socket + 0.39 * jaw * whisker + 0.22 * temple)
          .lerp(rust, front * (0.25 * fold + 0.18 * cheek))
          .lerp(ochre, front * (0.21 * cheek + 0.17 * bridge))
          .multiplyScalar(0.93 + 0.14 * grain - 0.19 * front * fold - 0.27 * brow)
      }
      p.applyMatrix4(a.b[28])
      position.setXYZ(i, p.x, p.y, p.z)
    } else if (joint !== 15) {
      const { x, y, z } = p
      const grain = fb(58 * x - 11 * y, 44 * z + 19 * y)
      const nap = Math.sin(87 * y + 24 * x + 16 * Math.sin(3 * z + 0.65 * y))
      // Paint in the twisted frame of the coat. The ridge over the
      // loaded shoulder runs down towards the opposite hip.
      const h = cos * (y - pelvis) + sin * z - x * dip
      const depth = cos * z - sin * (y - pelvis) + x * twist
      const trunk = joint <= 2
      const sleeve = joint >= 13 && joint <= 17
      dye.copy(trunk || sleeve || joint === 19 || joint === 22 ? wool : leather)
      if (trunk) {
        const front = smoothstep(depth, 0.021, 0.083)
        const back = 1 - smoothstep(depth, -0.069, -0.019)
        const side = Math.abs(x + 0.015)
        const blade =
          back * bell((side - 0.085 - 0.28 * (h - 0.41)) / 0.048) * bell((h - 0.426 + 0.11 * x) / 0.091)
        const spine = back * bell((x + 0.014) / 0.028) * bell((h - 0.362) / 0.152)
        const pull = back * bell((h - 0.277 - 0.48 * x) / 0.034)
        const belt = bell((h - 0.187 + 0.008 * Math.sin(28 * x)) / 0.028)
        const edge = h - 0.588 + 0.055 * front * bell(x / 0.089)
        const collar = bell((edge + 0.015) / 0.017)
        const throat =
          front * bell((side - 0.037 - 0.31 * (h - 0.615)) / 0.019) * bell((h - 0.612) / 0.052)
        const relief = 0.008 * blade - 0.004 * spine + 0.003 * pull
        p.z -= cos * relief
        p.y += sin * relief
        p.addScaledVector(v.fromBufferAttribute(normal, i), 0.004 * collar + 0.003 * throat)
        dye
          .lerp(leather, 0.87 * belt)
          .lerp(flax, 0.31 * collar + 0.11 * blade)
          .lerp(neck, smoothstep(edge, -0.008, 0.022))
          .multiplyScalar(1 + 0.17 * pull - 0.21 * spine + 0.14 * throat)
      } else if (sleeve) {
        const arm = joint < 16 ? 0 : 1
        const along = v.fromArray(arms[arm].wrist).negate().add(p).dot(armAxes[arm])
        const cuff = bell((along - 0.038) / 0.019)
        dye.lerp(leather, 1 - smoothstep(along, 0.042, 0.063)).lerp(flax, 0.32 * cuff)
        p.addScaledVector(v.fromBufferAttribute(normal, i), 0.004 * cuff)
      }
      dye.lerp(ash, 0.09 + 0.08 * grain).multiplyScalar(0.9 + 0.19 * grain + 0.066 * nap)
      position.setXYZ(i, p.x, p.y, p.z)
      art.setZ(i, -0.38)
    }
    colors.setXYZ(i, dye.r, dye.g, dye.b)
  }
  for (let i = 0; i < indices.length; i += 3) {
    const j = slots[indices[i]],
      k = slots[indices[i + 1]],
      l = slots[indices[i + 2]]
    if (Math.min(j, k, l) >= 0) visible.push(j, k, l)
  }
  for (const [name, source] of Object.entries(skin.attributes)) {
    const data = new source.array.constructor(count * source.itemSize)
    const attr = new BufferAttribute(data, source.itemSize, source.normalized)
    for (let i = 0; i < slots.length; i++) if (slots[i] >= 0) attr.copyAt(slots[i], source, i)
    skin.setAttribute(name, attr)
  }
  skin.setIndex(visible)
  skin.computeVertexNormals()
  // Retain the orbital normals blended into each eyelid by eyes.js.
  for (let i = 0; i < slots.length; i++) {
    if (slots[i] >= 0 && joints.getX(i) === 3 && [7, 8].includes(joints.getY(i)))
      skin.attributes.normal.copyAt(slots[i], normal, i)
  }
  const helmet = cap(w, a)
  const hair = nape(w, a)
  const hand = fist(w, a, grasp)
  a.o.geometry = mergeGeometries([skin, hair, helmet, ...hand])
  a.o.geometry.sitter = a.body
  a.o.geometry.computeBoundingSphere()
  skin.dispose()
  hair.dispose()
  helmet.dispose()
  hand.forEach((piece) => piece.dispose())
}

const gripHeight = 1.18
const woodRadius = (y) => MathUtils.lerp(0.023, 0.019, (y - 0.049) / (2.09 - 0.049))
const gripLength = 0.092
const gripDepth = 0.039

function graspFrame(arm) {
  const wrist = new Vector3(...arm.wrist)
  const along = wrist
    .clone()
    .sub(new Vector3(...arm.elbow))
    .normalize()
  const inside = new Vector3(-1, 0, 0.18)
  inside.addScaledVector(along, -along.dot(inside)).normalize().applyAxisAngle(along, -0.07)
  const across = new Vector3().crossVectors(inside, along).normalize()
  const point = (length, side, depth) =>
    wrist
      .clone()
      .addScaledVector(along, length)
      .addScaledVector(across, side)
      .addScaledVector(inside, depth)
  return { point, inside, across, joint: arm.id + 2 }
}

function fist(w, a, { point, inside, across, joint }) {
  const m = new Model(w, a.u, a.v, '')
  const skin = skins[a.k]
  const dusk = color(skin).lerp(rust, 0.48)
  const light = color(skin).lerp(reflection, 0.27)
  const dye = color(skin)
  const rows = [
    [-0.021, 0, 0, 0.02, 0.018],
    [0, 0, 0, 0.025, 0.021],
    [0.026, 0.002, 0.001, 0.033, 0.022],
    [0.045, 0.002, 0.001, 0.037, 0.02],
    [0.061, 0.002, 0.001, 0.04, 0.018],
    [0.074, 0.001, 0.002, 0.04, 0.017],
    [0.084, 0.001, 0.003, 0.038, 0.015],
    [0.092, 0.002, 0.005, 0.032, 0.011],
    [0.098, 0.002, 0.006, 0.016, 0.001],
  ]
  const sides = w.cpu ? 16 : 28
  const palm = sweep(
    m,
    rows.map(([l, s, d, r, depth]) => [...point(l, s, d), r, depth]),
    (x, y, z) => dye.copy(dusk).lerp(light, 0.43 + 0.37 * fb(47 * x - 9 * z, 52 * y + 15 * z)),
    sides,
    inside.toArray()
  )
  // Carry four narrow tendons into the knuckles, fading short of the cuff.
  const { position, color: colors } = palm.attributes
  const v = new Vector3()
  for (let i = 0; i < position.count; i++) {
    const row = Math.floor(i / sides)
    const angle = (2 * Math.PI * i) / sides
    const ridge = Math.max(0, -Math.cos(angle)) * (0.5 - 0.5 * Math.cos(13 * Math.sin(angle)))
    const rise = ridge * (0.0016 * bell((row - 4) / 2) + 0.003 * bell((row - 6) / 1.04))
    v.fromBufferAttribute(position, i).addScaledVector(inside, -rise)
    position.setXYZ(i, v.x, v.y, v.z)
    dye.fromBufferAttribute(colors, i).multiplyScalar(0.92 + 39 * rise)
    colors.setXYZ(i, dye.r, dye.g, dye.b)
  }
  nativePalm(palm, supporting(), sides)
  const back = inside.clone().negate().toArray()
  // The inside pads follow the taper at the grip. The little finger
  // reaches less far around the wood than the two middle fingers.
  // On the lighter mesh a pad rests on the flat of a twelve-sided shaft.
  const wood = woodRadius(gripHeight) - (w.cpu ? 0.00048 : 0)
  const scale = a.o.scale.y / a.o.scale.x
  for (let i = 0; i < 4; i++) {
    const level = (1.5 - i) * 0.0182
    const width = 0.0116 - 0.00075 * i
    digit(
      m,
      (t) => {
        const t0 = [3.44, 3.55, 3.35, 3.04][i] * t - 1.82 - 0.053 * i
        const radius = wood * scale + width * (0.732 - 0.12 * t) + 0.0046 * (1 - t) ** 2
        return point(
          gripLength + radius * Math.cos(t0),
          level + 0.0018 * t - 0.00081 * t * i,
          gripDepth + radius * Math.sin(t0)
        ).toArray()
      },
      width,
      skin,
      back,
      0.86,
      1,
      i + 1
    )
  }
  sweep(
    m,
    [
      [...point(0.012, 0.009, 0.002), 0.008, 0.008],
      [...point(0.032, 0.016, 0.011), 0.021, 0.016],
      [...point(0.046, 0.022, 0.018), 0.021, 0.016],
      [...point(0.052, 0.027, 0.027), 0.014, 0.011],
      [...point(0.054, 0.029, 0.031), 0.006, 0.005],
    ],
    () => dusk,
    w.cpu ? 10 : 14,
    back
  )
  digit(
    m,
    (t) => {
      const angle = -0.51 + 2.22 * t
      const r = 0.0336 + 0.016 * (1 - t) ** 3 - 0.0014 * smoothstep(t, 0.64, 1)
      return point(
        gripLength - r * Math.cos(angle),
        0.023 + 0.026 * Math.sin(2.02 * t),
        gripDepth + r * Math.sin(angle)
      ).toArray()
    },
    0.0153,
    skin,
    across.toArray(),
    0.86,
    1,
    0
  )
  for (const piece of m.shapes) {
    piece.setAttribute(
      'art',
      new BufferAttribute(new Float32Array(3 * piece.attributes.position.count), 3)
    )
    bind(piece, joint)
  }
  return m.shapes
}

function pike(w, a) {
  const m = new Model(w, a.u, a.v, 'Пика · Седой страж у костра')
  const dye = leather.clone()
  // The ends disappear inside the ferrule and socket. Use intermediate
  // rings so the worn section remains at the height of the hand.
  const levels = [0.049, 0.48, 0.91, 1.067, gripHeight, 1.27, 1.48, 1.76, 2.09]
  rings(
    m,
    levels.length,
    w.cpu ? 12 : 20,
    (row, angle) => {
      const y = levels[row]
      const r = woodRadius(y)
      return [r * Math.sin(angle), y, r * Math.cos(angle)]
    },
    (x, y, z) => {
      const grain = fb(62 * x + 61 * z, 4.9 * y)
      const polish = bell((y - gripHeight) / 0.21)
      return dye.copy(leather).lerp(flax, 0.18 + 0.27 * grain + 0.17 * polish)
    }
  )
  m.rod([0, 1.992, 0], [0, 2.161, 0], 0.025, 0.018, iron, 12)
  m.rod([0, 0, 0], [0, 0.092, 0], 0.012, 0.025, soot, 12)
  const blade = [
    [0.014, 2.119],
    [0.042, 2.183],
    [0.034, 2.229],
    [0.001, 2.429],
  ]
  rings(
    m,
    blade.length,
    4,
    (row, t) => {
      const [r, y] = blade[row]
      return [r * Math.sin(t), y, r * 0.44 * Math.cos(t)]
    },
    (x, y, z) => dye.copy(iron).lerp(reflection, 0.14 + 0.32 * smoothstep(x - 1.8 * z, -0.017, 0.036))
  )
  return m.place(a.o.scale.y)
}

export function brazier(w, o) {
  const a = o.actor
  const { b, body, character } = a
  const [period, at] = character.cue
  const { wrist } = body.arms[1]
  const grasp = graspFrame(body.arms[1])
  reshape(w, a, grasp)
  a.bank = w.ground
  a.restBend = 0.031
  a.restYaw = -0.117
  a.restPitch = 0.059
  a.restTilt = -0.055
  const x = X(1768),
    z = Z(302)
  a.focusTarget = new Vector3(x, terrainY(w.ground, x, z) + 1.03, z)

  let intake = 0
  let check = 0
  let settle = 0
  let recoil = 0
  a.study = (t) => {
    const beat = euclideanModulo(t, period) - at
    const light = pulse(beat, -2.09, -0.95, 0.08, 1.58)
    intake = pulse(beat, -1.42, -0.72, -0.38, 0.12)
    check = pulse(beat, -0.49, 0.01, 0.16, 1.18)
    recoil = pulse(beat, -0.19, 0.23, 0.34, 1.37)
    settle = pulse(beat, 0.32, 0.82, 1.22, 2.09)
    return {
      fix: 0.82 * light,
      yaw: -0.067 * intake + 0.056 * settle,
      pitch: 0.058 * intake - 0.089 * check + 0.031 * settle,
      tilt: -0.034 * light + 0.042 * check,
      incline: -0.019 * intake + 0.04 * check - 0.013 * settle,
      brow: 0.135 * intake - 0.212 * check,
      squint: 0.163 * light + 0.18 * check,
      smile: -0.16 * check,
      blink: 0.41 * pulse(beat, 0.21, 0.48, 0.52, 0.86),
      breath: 0.365 * intake - 0.3 * settle,
      part: 0.066 * intake,
      leftCurl: 0.158 * recoil - 0.073 * settle,
    }
  }

  const gripAxis = grasp.across
  const grip = grasp.point(gripLength, 0, gripDepth)
  const shaft = pike(w, a)
  const up = new Vector3(0, 1, 0)
  const rest = new Vector3(0.031, 0.999, 0.032).normalize()
  const pose = new Quaternion().setFromUnitVectors(gripAxis, rest)
  // Measure the lever in the same space as the hand. The actor has
  // unequal X, Y and Z scales while the wooden shaft is circular.
  const length = (dir) =>
    (gripHeight * shaft.scale.y) / Math.hypot(dir.x * o.scale.x, dir.y * o.scale.y, dir.z * o.scale.z)
  const root = new Vector3(...wrist)
  const anchor = grip
    .clone()
    .sub(root)
    .applyQuaternion(pose)
    .add(root)
    .addScaledVector(rest, -length(rest))
  anchor.x += 0.023
  const q = new Quaternion()
  const axis = new Vector3()
  const contact = new Vector3()
  const bottom = new Vector3()
  const turn = new Vector3(1, 0, 0)
  const target = new Vector3()
  function seat(hand) {
    contact.copy(grip).applyMatrix4(hand).applyMatrix4(o.matrixWorld)
    axis.copy(gripAxis).transformDirection(hand).transformDirection(o.matrixWorld)
    bottom.copy(contact).addScaledVector(axis, -gripHeight * shaft.scale.y)
  }
  a.elbowDirection = { '-1': [-0.52, -0.43, -0.73], 1: [0.65, -0.76, -0.48] }
  a.carry = (side, origin, hand) => {
    const stride = a.stride?.weight ?? 0
    if (side < 0) {
      pivot(
        hand,
        b[2],
        origin,
        -0.1 - 0.22 * recoil + 0.041 * settle - 0.48 * (a.stride?.swing ?? 0),
        0.13 + 0.21 * recoil,
        -0.14,
        -0.066,
        0.04 + 0.107 * check - 0.038 * settle,
        0.031 + 0.057 * intake + 0.022 * recoil
      )
      return
    }
    // Rock about the ferrule while standing. Take the shaft with the
    // wrist once the foot leaves the ground.
    const lean = 0.019 * intake - 0.029 * check + 0.009 * settle
    q.setFromAxisAngle(turn, lean + 0.16 * stride).multiply(pose)
    axis.copy(gripAxis).applyQuaternion(q)
    target.copy(anchor).addScaledVector(axis, length(axis)).sub(contact.copy(grip).applyQuaternion(q))
    contact.copy(root).applyQuaternion(q).negate().add(root)
    contact.x += 0.023
    hand.makeRotationFromQuaternion(q).setPosition(target.lerp(contact, stride))
    seat(hand)
    hand.elements[13] +=
      (terrainY(a.bank, bottom.x, bottom.z) + 0.005 - bottom.y) / o.scale.y + 0.14 * stride
  }
  function placePike() {
    seat(b[grasp.joint])
    const rise = 0.005 + 0.14 * (a.stride?.weight ?? 0) * o.scale.y
    // The clearance pass can lift the wrist. Let the wood slide through
    // the grip along its own axis while the ferrule finds the bank again.
    for (let i = 0; i < 3; i++) {
      const dy = terrainY(a.bank, bottom.x, bottom.z) + rise - bottom.y
      bottom.addScaledVector(axis, dy / axis.y)
    }
    shaft.position.copy(bottom)
    shaft.quaternion.setFromUnitVectors(up, axis)
    shaft.updateMatrixWorld(true)
  }
  o.updateMatrixWorld(true)
  a.carry(1, wrist, b[grasp.joint])
  placePike()
  // The footpath can carry the pike away from its starting point after the shadow bake.
  shaft.visible = false
  ;(w.afterHands ??= []).push(() => {
    shaft.visible = o.visible
    placePike()
  })
}
