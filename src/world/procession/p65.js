import { nativePalm } from '../nativeHand.js'
import { supporting } from '../cast.js'
import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { Forms } from '../../forms.js'
import { color, fb } from '../../paint.js'
import { gold, teal } from '../art.js'
import { digit } from '../extremities.js'
import { skins } from '../portrait.js'
import { sweep } from '../sculpt.js'
import { bind, pivot, pulse } from '../rig.js'

export default {
  name: 'Седой хранитель знамени',
  build: [0.81, -0.54, 0.52, -0.19],
  face: [-0.46, 0.43, 0.31, 0.57, -0.56, 0.86, -0.43, -0.65],
  tones: [0.29, -0.33, 0.45, -0.19, -0.14],
  cloth: 0x302a25,
  thread: 0x574731,
  metal: 'iron',
  cut: 'round',
  look: -0.31,
  pitch: -0.33,
  brace: 0.46,
  voice: 'chain',
  rate: 0.91,
  breath: 5.23,
}

const { smoothstep: smooth, euclideanModulo } = T.MathUtils
const wash = (x, y, w, h) => Math.exp(-((x / w) ** 2 + (y / h) ** 2))
const soot = color(0x26221f)
const umber = color(0x4c3527)
const ash = color(0x766f60)
const ochre = color(0xae834e)

function painted(g, code) {
  const p = g.attributes.position
  const art = new T.BufferAttribute(new Float32Array(3 * p.count), 3)
  for (let i = 0; i < p.count; i++)
    art.setXYZ(i, (p.getX(i) + 0.31 * p.getZ(i)) * 0.15, p.getY(i) * 0.15, code)
  g.setAttribute('art', art)
}

// The dark head under the hoist has no distinct ornaments. Turn the
// lip under the brow and drop the back of the shell over the grey hair.
function helm(a) {
  const section = [
    [0.58, 0.37],
    [0.75, 0.228],
    [0.835, 0.213],
    [0.874, 0.229],
    [0.882, 0.257],
    [0.868, 0.283],
    [0.835, 0.302],
  ]
  for (let i = 0; i <= 20; i++) {
    const angle = (i * Math.PI) / 40
    section.push([0.831 * Math.cos(angle), 0.324 + 0.907 * Math.sin(angle)])
  }
  const shell = new Forms().lathe([0, 0, 0], section, 0, 62)
  const { position: p, color: dye } = shell.attributes
  const iron = color(0x403e37)
  const tint = iron.clone()
  for (let i = 0; i < p.count; i++) {
    const row = i % section.length
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const t = Math.atan2(x, z)
    const crown = smooth(y, 0.3, 1.231)
    const fall = 0.624 * ((1 - Math.cos(t)) / 2) ** 1.63
    const dent = 0.017 * Math.sin(3 * t + 1.2 * y) - 0.014 * Math.sin(5 * t - 1.5 * y)
    p.setXYZ(
      i,
      x * (1 + dent) + 0.028 * crown,
      y + (1 - crown) * (0.042 * x - fall + dent),
      z * (1.154 + dent) - 0.069 - 0.111 * crown
    )
    const grain = fb(19 * x + 6 * z, 12 * y - 5 * z)
    const streak = wash(x + 0.43 + 0.25 * (y - 0.56), y - 0.56, 0.069, 0.33) * smooth(z, 0.15, 0.47)
    const lip = row === 4 ? smooth(-x + 0.25 * z, 0.06, 0.79) : 0
    tint
      .copy(soot)
      .lerp(iron, 0.57 + 0.25 * grain + 0.18 * crown)
      .lerp(ash, (0.29 * streak + 0.38 * lip) * (0.7 + 0.46 * grain))
      .multiplyScalar((row < 3 ? 0.57 : 1) + 0.19 * grain)
    dye.setXYZ(i, tint.r, tint.g, tint.b)
  }
  shell.deleteAttribute('normal')
  const g = mergeVertices(shell, 1e-5)
  g.computeVertexNormals()
  painted(g, -0.38)
  // Rigid metal, independent of the skin's expression and age weights.
  bind(g, 0, a.body.face.slot, 1)
  return g.applyMatrix4(a.b[28])
}

// In the bearer's frame the pole slopes back across the palm. Model
// the hollow of the grasp around that line, including the opposing thumb.
function grasp(a, centre, axis) {
  const { wrist, id } = a.body.arms[1]
  const form = new Forms()
  const side = new T.Vector3(1, 0, 0).addScaledVector(axis, -axis.x).normalize()
  const front = new T.Vector3().crossVectors(side, axis)
  const at = (x, y, z) =>
    centre.clone().addScaledVector(side, x).addScaledVector(axis, y).addScaledVector(front, z).toArray()
  const skin = color(skins[a.k]).lerp(umber, 0.36)
  const pigment = skin.getHex(T.LinearSRGBColorSpace)
  const ink = skin.clone()
  sweep(
    form,
    [
      [wrist[0], wrist[1] - 0.005, wrist[2] - 0.012, 0.022, 0.018],
      [...at(0.025, -0.012, -0.058), 0.028, 0.021],
      [...at(0.035, -0.006, -0.039), 0.036, 0.021],
      [...at(0.04, -0.001, -0.018), 0.041, 0.019],
      [...at(0.04, 0, 0.005), 0.042, 0.019],
      [...at(0.038, 0.002, 0.022), 0.041, 0.016],
      [...at(0.033, 0.004, 0.032), 0.035, 0.009],
      [...at(0.029, 0.005, 0.037), 0.024, 0.001],
    ],
    (x, y, z) => ink.copy(skin).lerp(ochre, 0.08 + 0.12 * fb(90 * x + 9 * z, 55 * y)),
    14,
    side.toArray()
  )
  nativePalm(form.shapes.at(-1), supporting(), 14)
  for (let i = 0; i < 4; i++) {
    const path = (t) => {
      const theta = 0.57 + [2.94, 3.08, 2.85, 2.46][i] * t
      const radius = 0.031 - 0.0007 * i + 0.015 * (1 - t) ** 4 - 0.002 * t
      return at(
        radius * Math.cos(theta),
        [0.034, 0.011, -0.0105, -0.0316][i] - 0.009 * t,
        radius * Math.sin(theta)
      )
    }
    digit(form, path, 0.0119 - 0.00065 * i, pigment, front.toArray(), 0.86, 1, i + 1)
  }
  digit(
    form,
    (t) => at(0.031 - 0.067 * t, 0.002 + 0.052 * t - 0.024 * t * t, -0.045 + 0.029 * t - 0.002 * t ** 3),
    0.0155,
    pigment,
    [0, 0, -1],
    0.93,
    1.23,
    0
  )
  const g = form.mesh().geometry
  bind(g, id + 2)
  painted(g, 0)
  return g
}

function portrait(o, a, centre, axis) {
  const g = o.geometry.clone()
  const { position: p, normal, joints, color: dye, art } = g.attributes
  const point = new T.Vector3(),
    shade = new T.Color()
  const helmet = color(teal),
    trim = color(gold),
    wool = color(0x332b26)
  const hidden = new Uint8Array(p.count)
  const near = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 0.0001
  const { theta, pelvis, dip, yaw } = a.body
  let pastEyes = false
  for (let i = 0; i < p.count; i++) {
    const joint = joints.getX(i),
      link = joints.getY(i)
    point.fromBufferAttribute(p, i)
    shade.fromBufferAttribute(dye, i)
    // Discard the template pike and rings, its helmet and the short grip.
    if (
      joint === 0 ||
      (joint === 3 && (near(shade, helmet) || near(shade, trim))) ||
      (joint === 18 && link === 26)
    ) {
      hidden[i] = 1
      continue
    }
    if (joint >= 3 && joint <= 12) {
      const { x, y, z } = point.applyMatrix4(a.b[29])
      const grain = fb(17 * x + 4 * z, 22 * y - 5 * z)
      pastEyes ||= joint === 4
      // The neck also blends joints 3 and 2, before the facial features.
      if (pastEyes && joint === 3 && link === 2) {
        const root = smooth(y, -0.27, 0.47)
        point.x *= 0.94 - 0.12 * root
        point.z *= 0.94 - 0.12 * root
        point.y -= 0.104 * root
        const temple = smooth(Math.abs(x), 0.29, 0.71)
        shade
          .lerp(ash, 0.21 + 0.33 * temple + 0.22 * grain)
          .multiplyScalar(0.82 + 0.16 * Math.sin(x * 58 + z * 23 + 5 * y))
      } else {
        const face = smooth(z, 0.11, 0.62)
        const ridge = wash(Math.abs(x) - 0.389, y + 0.173 + 0.22 * (Math.abs(x) - 0.39), 0.183, 0.106)
        const hollow = wash(Math.abs(x) - 0.391, y + 0.371, 0.18, 0.156)
        const crease = wash(Math.abs(x) - 0.156 + 0.43 * (y + 0.302), y + 0.404, 0.039, 0.118)
        const cheek = wash(x + 0.34 + 0.44 * (y + 0.19), y + 0.19, 0.11, 0.085)
        const socket = wash(Math.abs(x) - 0.261, y + 0.027, 0.215, 0.115)
        const chin = wash(x + 0.014, y + 0.711, 0.25, 0.15)
        point.x *= 1 - 0.072 * smooth(-y, 0.32, 0.8)
        point.z += face * (0.033 * ridge - 0.044 * hollow - 0.017 * crease + 0.029 * chin)
        const eye = joint >= 4 && joint <= 8
        shade
          .lerp(soot, eye ? 0.66 : 0.3)
          .lerp(ochre, eye ? 0 : face * cheek * (0.5 + 0.39 * grain))
          .multiplyScalar(
            0.8 + 0.14 * grain + face * (0.14 * ridge - 0.13 * hollow - 0.19 * crease - 0.17 * socket)
          )
      }
      point.applyMatrix4(a.b[28])
    } else if (link === 25) {
      shade.lerp(umber, 0.36)
    } else {
      const { x, y, z } = point
      const h = Math.cos(theta) * (y - pelvis) + Math.sin(theta) * z - x * dip
      const depth = Math.cos(theta) * z - Math.sin(theta) * (y - pelvis) + x * Math.sin(yaw)
      const grain = fb(63 * x + 15 * z, 34 * h - 5 * z)
      const back = smooth(-depth, 0.04, 0.104)
      // Two oblique wool folds converge below the loaded shoulder.
      // Taper before the neck, clasp and waist so their anchors stay put.
      const gathered = wash(x - 0.051, h - 0.348, 0.132, 0.156) * back
      const fold = Math.sin(79 * (h - 0.46 * x) + 1.2 * Math.sin(16 * x) + grain)
      const sleeve = joint >= 13 && joint <= 18
      const crease = sleeve ? wash(x - 0.29, z - 0.148, 0.106, 0.097) * Math.sin(115 * z - 49 * y) : 0
      const rise = 0.009 * gathered * fold + 0.0037 * crease
      point.x += rise * normal.getX(i)
      point.y += rise * normal.getY(i)
      point.z += rise * normal.getZ(i)
      const boot = joint === 21 || joint === 24
      shade
        .copy(wool)
        .lerp(soot, 0.22 + 0.32 * back)
        .lerp(ash, 0.083 * gathered * (1 + fold))
        .multiplyScalar((boot ? 0.73 : 1) + 0.29 * grain + 0.14 * crease + 0.065 * fold)
      if (sleeve || back > 0) art.setXYZ(i, x + 0.42 * depth, h, -0.38)
    }
    p.setXYZ(i, point.x, point.y, point.z)
    dye.setXYZ(i, shade.r, shade.g, shade.b)
  }
  const index = g.index.array
  const visible = []
  for (let i = 0; i < index.length; i += 3)
    if (!hidden[index[i]] && !hidden[index[i + 1]] && !hidden[index[i + 2]])
      visible.push(index[i], index[i + 1], index[i + 2])
  g.setIndex(visible)
  const skin = mergeVertices(g, 1e-6)
  skin.computeVertexNormals()
  const cap = helm(a),
    hand = grasp(a, centre, axis)
  o.geometry = mergeGeometries([skin, cap, hand])
  o.geometry.sitter = a.body
  o.geometry.computeBoundingSphere()
  for (const part of [g, skin, cap, hand]) part.dispose()
}

export function bearer(o, period) {
  const a = o.actor
  const { b, body, character } = a
  const at = character.cue[1]
  o.updateMatrixWorld(true)
  // Same line as pennon.support, expressed in the scaled guard's local frame.
  const axis = new T.Vector3(0.15, 1, -0.026).transformDirection(o.matrixWorld.clone().invert())
  const centre = new T.Vector3(0.3, body.arms[1].wrist[1] + 0.025, 0.325)
  portrait(o, a, centre, axis)
  a.restYaw = -0.21
  a.restPitch = 0.033
  a.restBend = 0.019
  const sight = new T.Vector3()
  let brace = 0,
    slide = 0,
    catchClasp = 0
  a.focusTarget = sight
  a.study = (t) => {
    const phase = euclideanModulo(t, period)
    const listen = pulse(phase, at - 0.91, at - 0.37, at - 0.19, at + 0.35)
    catchClasp = pulse(phase, at - 0.32, at, at + 0.16, at + 0.91)
    const lift = pulse(phase, 8.48, 9.22, 9.83, 11.65)
    brace = pulse(phase, 8.85, 9.61, 10.12, 11.52)
    const exhale = pulse(phase, 9.83, 10.53, 10.78, 11.89)
    const settle = pulse(phase, 14.48, 15.1, 15.45, 16.47)
    slide = pulse(phase, 14.87, 15.37, 15.68, 18.22)
    // His gaze climbs the staff before the silk snaps. Later it drops
    // to the palm just before the wood brushes through his grasp.
    sight
      .copy(centre)
      .addScaledVector(axis, 0.92 * lift - 0.057 * slide)
      .applyMatrix4(o.matrixWorld)
    return {
      fix: 0.43 * lift + 0.49 * settle,
      yaw: 0.135 * lift - 0.097 * settle - 0.058 * listen,
      pitch: -0.098 * lift + 0.061 * settle + 0.077 * catchClasp,
      tilt: -0.038 * lift + 0.026 * settle - 0.051 * catchClasp,
      brow: 0.19 * lift - 0.17 * brace + 0.14 * listen,
      smile: -0.24 * brace - 0.08 * settle - 0.13 * catchClasp,
      squint: 0.24 * brace + 0.075 * settle + 0.12 * listen,
      blink: 0.36 * pulse(phase, 9.41, 9.64, 9.74, 10.07),
      part: 0.071 * exhale,
      breath: 0.24 * lift - 0.31 * exhale + 0.19 * listen - 0.25 * catchClasp,
      incline: 0.036 * brace - 0.012 * lift + 0.02 * catchClasp,
      leftCurl: -0.23 * settle + 0.11 * brace + 0.19 * catchClasp,
    }
  }
  const offset = new T.Vector3()
  a.elbowDirection = { '-1': [-1.7, -0.56, -0.45], 1: [1.12, -0.69, -0.28] }
  a.carry = (side, wrist, target) => {
    if (side < 0) {
      const draw = 0.49 * catchClasp + brace
      pivot(
        target,
        b[2],
        wrist,
        -0.34 - 0.36 * draw,
        0.17 + 0.15 * draw,
        -0.056 - 0.19 * draw,
        -0.061 - 0.023 * draw,
        0.08 + 0.096 * draw,
        0.055 + 0.053 * draw
      )
    } else {
      // Roll and slide along the pole, leaving the ferrule planted.
      target.makeRotationAxis(axis, 0.149 * brace - 0.095 * slide)
      offset.copy(centre).applyMatrix4(target).negate().add(centre)
      target.setPosition(offset.addScaledVector(axis, 0.021 * brace - 0.057 * slide))
    }
  }
}
