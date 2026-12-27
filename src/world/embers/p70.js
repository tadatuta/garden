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

export default {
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

const { euclideanModulo, smoothstep } = MathUtils
const bell = (x) => Math.exp(-x * x)
const soot = color(0x302d27)
const silver = color(0xa7a294)
const iron = color(0x424747)
const reflection = color(0xb7a17a)
const ash = color(0x615b51)
const flax = color(0xa28c65)
const leather = color(0x403024)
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
      const grain = fb(19 * x + 11 * z, 15 * y - 4 * z)
      const scuff = bell((x + 0.35 + 0.38 * z) / 0.32) * bell((y - 0.62 - 0.19 * z) / 0.26)
      return dye
        .copy(soot)
        .lerp(iron, 0.39 + 0.36 * grain)
        .lerp(reflection, 0.31 * scuff * (0.41 + 0.59 * grain))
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
      const hem = 0.18 + 0.4 * Math.max(0, front) + 0.57 * Math.min(0, front) + 0.16 * ear
      const arc = (1 - t) * Math.acos((hem - 0.145) / 0.9)
      const r = Math.sin(arc) * (row ? 1 : 0.92)
      const lock =
        0.018 * Math.sin(24 * angle + 8 * t + 1.2 * Math.sin(7 * angle)) +
        0.012 * Math.sin(37 * angle - 3 * t)
      const sweep = angle + 0.075 * Math.sin(Math.PI * t) * (0.5 + 0.5 * front)
      const y = 0.145 + 0.925 * Math.cos(arc) + side * 0.023 * r + 0.73 * lock * r
      const rim = capRim(front)
      const fit = 1 - 0.22 * smoothstep(y, rim - 0.072, rim + 0.17)
      return [
        (0.736 + lock - 0.042 * ear) * r * fit * Math.sin(sweep),
        y,
        -0.075 + (0.849 + lock) * r * fit * Math.cos(sweep),
      ]
    },
    (x, y, z, i) => {
      const angle = ((i % sides) * 2 * Math.PI) / sides
      const flow = 0.5 + 0.5 * Math.sin(24 * angle + 7 * y + 1.2 * Math.sin(7 * angle))
      const grain = fb(27 * x + 2 * z, 17 * y + 22 * z)
      return dye.copy(soot).lerp(silver, 0.25 + 0.23 * flow + 0.22 * grain)
    }
  )
  hair.setAttribute('art', new BufferAttribute(new Float32Array(3 * hair.attributes.position.count), 3))
  return bind(hair, 3, 2).applyMatrix4(a.b[28])
}

function reshape(w, a, grasp) {
  const skin = a.o.geometry.clone()
  const { position, joints, color: colors } = skin.attributes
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
      if (joint === 3 && link !== 2) {
        const socket = bell((side - 0.267) / 0.167) * bell((y + 0.034 + 0.26 * (side - 0.27)) / 0.086)
        const jaw = smoothstep(-y, 0.49, 0.76) * smoothstep(z, 0.05, 0.49)
        const whisker = 0.6 + 0.4 * Math.sin(82 * x + 28 * y + 11 * z)
        const fold = bell((side - 0.379 - 0.68 * y) / 0.036) * bell((y + 0.359) / 0.17)
        p.z += front * (0.025 * jaw - 0.019 * socket - 0.012 * fold)
        dye
          .lerp(ash, 0.31 * front * socket + 0.34 * jaw * (0.54 + 0.46 * whisker))
          .multiplyScalar(0.85 + 0.22 * grain - 0.095 * front * fold)
      }
      p.applyMatrix4(a.b[28])
      position.setXYZ(i, p.x, p.y, p.z)
    } else if (joint !== 15) {
      // Broken diagonals follow the sleeves and the back of the wool coat.
      const grain = fb(58 * p.x - 11 * p.y, 44 * p.z + 19 * p.y)
      const worn = 0.5 + 0.5 * Math.sin(87 * p.y + 24 * p.x + 16 * Math.sin(3 * p.z + 0.65 * p.y))
      dye.lerp(ash, 0.14 * grain * worn).multiplyScalar(0.77 + 0.27 * grain + 0.084 * worn)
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
const gripRadius = 0.023
const gripLength = 0.092
const gripDepth = 0.041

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

function fist(w, a, { point, inside, joint }) {
  const m = new Model(w, a.u, a.v, '')
  const skin = skins[a.k]
  const dusk = color(skin).lerp(ash, 0.38)
  const light = color(skin).lerp(reflection, 0.27)
  const dye = color(skin)
  const rows = [
    [-0.021, 0, 0, 0.02, 0.018],
    [0, 0, 0, 0.025, 0.021],
    [0.026, 0.002, 0.001, 0.033, 0.022],
    [0.052, 0.002, 0.001, 0.038, 0.02],
    [0.073, 0.003, 0.002, 0.039, 0.017],
    [0.089, 0.005, 0.005, 0.033, 0.013],
    [0.097, 0.004, 0.006, 0.015, 0.003],
  ]
  sweep(
    m,
    rows.map(([l, s, d, r, depth]) => [...point(l, s, d), r, depth]),
    (x, y, z) => dye.copy(dusk).lerp(light, 0.22 + 0.51 * fb(47 * x - 9 * z, 52 * y + 15 * z)),
    w.cpu ? 13 : 20,
    inside.toArray()
  )
  const back = inside.clone().negate().toArray()
  for (let i = 0; i < 4; i++) {
    const level = (1.5 - i) * 0.0189
    digit(
      m,
      (t) => {
        const t0 = 3.34 * t - 1.83 - 0.052 * i
        const radius = 0.0298 + 0.0061 * (1 - t) ** 2 + 0.00056 * i
        return point(
          gripLength + radius * Math.cos(t0),
          level + 0.0035 * t - (0.0055 * t * i) / 3,
          gripDepth + radius * Math.sin(t0)
        ).toArray()
      },
      0.0113 - 0.00072 * i,
      skin,
      back
    )
  }
  digit(
    m,
    (t) =>
      point(
        0.028 + 0.052 * t - 0.008 * t ** 3,
        0.022 + 0.045 * t - 0.017 * t * t,
        0.004 + 0.042 * t + 0.025 * t * t
      ).toArray(),
    0.0165,
    skin,
    back,
    0.86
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
  m.rod(
    [0, 0.049, 0],
    [0, 2.09, 0],
    gripRadius,
    0.019,
    (x, y, z) => {
      const grain = fb(62 * x + 61 * z, 4.9 * y)
      const polish = bell((y - gripHeight) / 0.21)
      return dye.copy(leather).lerp(flax, 0.18 + 0.27 * grain + 0.17 * polish)
    },
    16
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
  a.study = (t) => {
    const beat = euclideanModulo(t, period) - at
    const light = pulse(beat, -2.09, -0.95, 0.08, 1.58)
    intake = pulse(beat, -1.42, -0.72, -0.38, 0.12)
    check = pulse(beat, -0.49, 0.01, 0.16, 1.18)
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
      blink: 0.33 * pulse(beat, 0.27, 0.51, 0.61, 0.97),
      breath: 0.365 * intake - 0.3 * settle,
      part: 0.066 * intake,
      leftCurl: 0.133 * check - 0.073 * settle,
    }
  }

  const gripAxis = grasp.across
  const grip = grasp.point(gripLength, 0, gripDepth)
  const shaft = pike(w, a)
  const up = new Vector3(0, 1, 0)
  const pose = new Quaternion().setFromUnitVectors(gripAxis, new Vector3(0.031, 0.999, 0.032).normalize())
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
  a.elbowDirection = { '-1': [-0.52, -0.43, -0.73], 1: [0.46, -0.76, -0.48] }
  a.carry = (side, origin, hand) => {
    const stride = a.stride?.weight ?? 0
    if (side < 0) {
      pivot(
        hand,
        b[2],
        origin,
        -0.1 - 0.24 * check - 0.48 * (a.stride?.swing ?? 0),
        0.13 + 0.21 * check,
        -0.14,
        -0.066,
        0.04 + 0.107 * check - 0.038 * settle,
        0.031 + 0.057 * intake
      )
      return
    }
    q.setFromAxisAngle(turn, -0.091 * check + 0.16 * stride).multiply(pose)
    hand.makeRotationFromQuaternion(q).setPosition(
      target
        .fromArray(wrist)
        .setX(wrist[0] + 0.023 + 0.009 * check)
        .setZ(wrist[2] + 0.023 * intake)
        .sub(contact.fromArray(wrist).applyQuaternion(q))
    )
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
