import { cueSpeed } from '../events.js'
import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Forms } from '../../forms.js'
import { color, fb } from '../../paint.js'
import { Model, gold, ivory, teal } from '../art.js'
import { digit } from '../extremities.js'
import { terrainY } from '../grove.js'
import { skins } from '../portrait.js'
import { bind, pivot, pulse } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const profile = {
  name: 'Рыжий копейщик',
  build: [0.17, -0.55, 0.27, -0.34],
  face: [-0.61, -0.48, 0.73, 0.61, 0.32, 0.57, 0.16, -0.54],
  tones: [-0.24, 0.78, -0.54, 0.38, -0.18],
  cloth: 0x422b26,
  thread: 0x544135,
  metal: 'iron',
  cut: 'leaf',
  look: 0.38,
  pitch: 0.41,
  brace: 0.52,
  voice: 'chain',
  rate: 1.18,
  breath: 3.06,
}
export default profile

const { smoothstep, euclideanModulo } = MathUtils
const bell = (x) => Math.exp(-x * x)
const coal = color(0x262421)
const iron = color(0x414340)
const gleam = color(0xb4a788)
const earth = color(0x39251d)
const flax = color(0x876448)
const sienna = color(0x805035)
const ochre = color(0xb17850)
const copper = color(0xa05732)
const umber = color(0x462b21)
const collar = color(0x685043)
const leather = color(0x453a30)
const wool = color(profile.cloth)
const templateMetal = [color(teal), color(gold)]
const lidGlint = color(ivory)
const samePigment = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 1e-6
const grip = { height: 1.215, length: 0.084, depth: 0.039, radius: 0.0185 }

function cap(w, a) {
  const sides = w.cpu ? 32 : 58
  const rows = w.cpu ? 15 : 24
  const dye = coal.clone()
  const shell = rings(
    new Forms(),
    rows,
    sides,
    (row, angle) => {
      const front = Math.cos(angle)
      const side = Math.sin(angle)
      const t = Math.max(0, row - 3) / (rows - 4)
      const arc = 0.5 * Math.PI * t
      const rim = 0.228 + 0.103 * front + 0.204 * Math.max(0, front) ** 4 + 0.031 * side
      const roll = [0.955, 1.008, 1.02][row] ?? 1
      const fold = 0.008 * Math.sin(7 * angle + 3 * t) + 0.004 * Math.cos(12 * angle - 2 * t)
      const r = Math.cos(arc) * (roll + fold)
      return [
        0.79 * r * side + 0.013 * t,
        rim + (1.138 - rim) * Math.sin(arc) + ([0.003, -0.023, -0.007][row] ?? 0),
        (0.868 + 0.024 * Math.max(0, front)) * r * front - 0.114 - 0.048 * t,
      ]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      const grain = fb(21 * x + 7 * z, 19 * y - 4 * z)
      const falloff = bell((x + 0.38 + 0.34 * z) / 0.29) * bell((y - 0.65 - 0.23 * z) / 0.25)
      const hammer = 0.46 + 0.54 * grain
      return dye
        .copy(coal)
        .lerp(iron, 0.43 + 0.42 * grain)
        .lerp(gleam, falloff * hammer * (row === 2 ? 0.57 : 0.4))
        .multiplyScalar(row < 2 ? 0.62 : 0.86 + 0.23 * grain)
    }
  )
  paintKind(shell, -0.42)
  return bind(shell, 3).applyMatrix4(a.b[28])
}

function paintKind(g, kind) {
  const attr = new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3)
  for (let i = 0; i < attr.count; i++) attr.setZ(i, kind)
  g.setAttribute('art', attr)
}

function graspFrame({ wrist, elbow, id }) {
  const origin = new Vector3(...wrist)
  const along = origin
    .clone()
    .sub(new Vector3(...elbow))
    .normalize()
  const inner = new Vector3(-1, 0, 0.18)
  inner.addScaledVector(along, -along.dot(inner)).normalize().applyAxisAngle(along, -0.09)
  const axis = new Vector3().crossVectors(inner, along).normalize()
  return {
    inner,
    axis,
    joint: id + 2,
    point: (l, s, d) =>
      origin.clone().addScaledVector(along, l).addScaledVector(axis, s).addScaledVector(inner, d),
  }
}

function fist(w, a, { point, inner, joint }) {
  const m = new Model(w, a.u, a.v, '')
  const skin = skins[a.k]
  const dye = color(skin)
  const flat = dye.clone().lerp(sienna, 0.23)
  const lit = dye.clone().lerp(gleam, 0.19)
  const rows = [
    [-0.022, 0, 0, 0.019, 0.019],
    [0, 0, 0, 0.024, 0.021],
    [0.024, 0, 0.001, 0.031, 0.021],
    [0.045, 0.001, 0.002, 0.035, 0.02],
    [0.064, 0.002, 0.002, 0.038, 0.017],
    [0.081, 0.003, 0.003, 0.034, 0.013],
    [0.092, 0.003, 0.006, 0.018, 0.004],
  ]
  sweep(
    m,
    rows.map(([l, s, d, r, thickness]) => [...point(l, s, d), r, thickness]),
    (x, y, z) => dye.copy(flat).lerp(lit, 0.32 + 0.41 * fb(48 * x - 12 * z, 55 * y + 11 * z)),
    w.cpu ? 12 : 19,
    inner.toArray()
  )
  const back = inner.clone().negate().toArray()
  for (let i = 0; i < 4; i++) {
    const level = (1.5 - i) * 0.0183
    digit(
      m,
      (t) => {
        const bend = 3.36 * t - 1.86 - 0.065 * i
        const radius = 0.0256 + 0.0068 * (1 - t) ** 2 + 0.00065 * i
        return point(
          grip.length + radius * Math.cos(bend),
          level + t * (0.0037 - 0.0013 * i),
          grip.depth + radius * Math.sin(bend)
        ).toArray()
      },
      0.0112 - 0.00067 * i,
      skin,
      back
    )
  }
  digit(
    m,
    (t) =>
      point(
        0.025 + 0.056 * t - 0.01 * t ** 3,
        0.023 + 0.043 * t - 0.018 * t * t,
        0.005 + t * (0.047 + 0.016 * t)
      ).toArray(),
    0.0158,
    skin,
    back
  )
  for (const piece of m.shapes) {
    paintKind(piece, 0)
    bind(piece, joint)
  }
  return m.shapes
}

function fitGuard(w, a, grasp) {
  const { body, b, o } = a
  const skin = o.geometry.clone()
  const { position, joints, color: pigment, art } = skin.attributes
  const map = new Int32Array(position.count)
  const point = new Vector3()
  const dye = coal.clone()
  const hair = coal.clone()
  const flesh = color(skins[a.k])
  const neck = flesh.clone()
  const cos = Math.cos(body.theta)
  const sin = Math.sin(body.theta)
  const twist = Math.sin(body.yaw)
  let eyes = false
  let count = 0
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const link = joints.getY(i)
    dye.fromBufferAttribute(pigment, i)
    eyes ||= joint === 4
    const trim = joint === 3 && templateMetal.some((m) => samePigment(m, dye))
    const wetRim = joint === 3 && link === 8 && samePigment(lidGlint, dye)
    // The stock pike, crest and locks are shared with the unfitted guard.
    if (!joint || trim || wetRim || (eyes && joint === 3 && link === 2) || joint === grasp.joint) {
      map[i] = -1
      continue
    }
    map[i] = count++
    point.fromBufferAttribute(position, i)
    if (joint >= 3 && joint <= 12 && link !== 2) {
      const { x, y, z } = point.applyMatrix4(b[29])
      const side = Math.abs(x)
      const azimuth = Math.atan2(x, z + 0.126)
      const front = Math.cos(azimuth)
      const flow = 0.5 + 0.5 * Math.sin(22 * azimuth + 6.1 * y + 0.86 * Math.sin(6 * azimuth + 2 * y))
      const grain = fb(x * 17 + z * 8, y * 22 - z * 5)
      const face = smoothstep(z, 0.18, 0.68)
      const socket = bell((side - 0.27) / 0.15) * bell((y + 0.026 + 0.32 * (side - 0.27)) / 0.11) * face
      const cheek = bell((side - 0.39) / 0.17) * bell((y + 0.184 + 0.2 * x) / 0.133) * face
      const fold = bell((side - 0.39 - 0.66 * y) / 0.046) * bell((y + 0.344) / 0.16) * face
      point.z += 0.019 * cheek - 0.011 * socket - 0.007 * fold
      if (joint === 3) {
        const chin = smoothstep(-y, 0.54, 0.76) * smoothstep(z, 0.26, 0.66)
        const bridge = bell(x / 0.14) * bell((y + 0.166) / 0.209) * face
        const stubble = 0.5 + 0.5 * Math.sin(85 * x + 19 * y + 16 * z)
        const warmth = 0.51 * cheek + 0.33 * bridge
        dye.lerp(ochre, warmth).lerp(umber, 0.12 * socket + 0.13 * fold + 0.24 * chin * stubble)
        dye.multiplyScalar(0.97 + 0.16 * grain + 0.12 * (bridge + cheek))
        // Follow the skull from a broken temple edge to close-cut hair at the nape.
        const line =
          0.14 +
          0.42 * front -
          0.067 * bell((front - 0.34) / 0.15) +
          0.043 * Math.sin(azimuth) +
          0.043 * flow
        const ear = bell(front / 0.31) * smoothstep(side, 0.632, 0.737) * (1 - smoothstep(y, 0.07, 0.23))
        const crop = (1 - ear) * smoothstep(y - line, -0.041, 0.042)
        hair.copy(umber).lerp(copper, 0.2 + 0.34 * flow + 0.32 * grain)
        hair.lerp(ochre, 0.23 * flow * grain)
        dye.lerp(hair, crop)
        const raised = crop * (0.013 + 0.023 * flow)
        point.x += raised * Math.sin(azimuth)
        point.z += raised * front
      }
      point.applyMatrix4(b[28])
      position.setXYZ(i, point.x, point.y, point.z)
    } else if (
      joint === 1 ||
      joint === 2 ||
      joint === 13 ||
      joint === 16 ||
      joint === 19 ||
      joint === 22
    ) {
      const { x, y, z } = point
      const h = cos * (y - body.pelvis) + sin * z - x * body.dip
      const depth = cos * z - sin * (y - body.pelvis) + x * twist
      const side = Math.abs(x)
      const grain = fb(43 * x - 11 * z, 34 * h + 13 * z)
      const fold = Math.sin(47 * x + 8 * h + 2.8 * Math.sin(16 * h + 4 * x))
      const back = 1 - smoothstep(depth, -0.102, -0.039)
      const front = smoothstep(depth, 0.032, 0.085)
      const scapula =
        back * bell((side - 0.078 - 0.31 * (h - 0.42)) / 0.053) * bell((h - 0.428 + 0.13 * x) / 0.083)
      const spine = back * bell((x - 0.023 * (h - 0.34)) / 0.025) * bell((h - 0.355) / 0.17)
      const waist = back * bell((h - 0.29 + 0.62 * side) / 0.041)
      const chest = front * bell((h - 0.428 + 0.32 * side) / 0.118)
      const belt = bell((h - 0.187 - 0.006 * fold) / 0.025)
      const trunk = joint <= 2
      dye.copy(wool).lerp(sienna, grain * (0.23 + 0.17 * (scapula + chest)))
      dye.multiplyScalar(
        0.84 + 0.24 * grain + 0.065 * fold + 0.119 * scapula - 0.12 * spine - 0.11 * waist
      )
      if (trunk) {
        const collarHeight = 0.601 - front * 0.067 * bell(x / 0.085) + 0.012 * back
        const collarEdge = h - collarHeight
        const exposed = smoothstep(collarEdge, -0.016, 0.025)
        const edging = bell((collarEdge + 0.018) / 0.019)
        const seam = back * bell((x + 0.012) / 0.014) * bell((h - 0.383) / 0.136)
        const tendon = front * bell((side - 0.026 - 0.51 * (h - 0.654)) / 0.019)
        neck
          .copy(flesh)
          .lerp(sienna, 0.31 + 0.22 * back)
          .multiplyScalar(0.73 + 0.21 * grain + 0.11 * tendon)
        dye.lerp(leather, belt * 0.62).lerp(collar, (0.35 + 0.32 * grain) * edging)
        dye.lerp(earth, 0.19 * seam).lerp(neck, exposed)
        const relief =
          0.0072 * scapula - 0.0041 * spine - 0.0024 * waist + chest * 0.0052 * fold + 0.0036 * edging
        point.y -= sin * relief
        point.z += cos * Math.sign(depth) * relief
        position.setXYZ(i, point.x, point.y, point.z)
        art.setZ(i, -0.38 + 0.375 * exposed)
      } else {
        dye.multiplyScalar(joint >= 19 ? 0.74 : 0.93)
        art.setZ(i, -0.38)
      }
    } else if (
      joint === 14 ||
      joint === 17 ||
      joint === 20 ||
      joint === 23 ||
      joint === 21 ||
      joint === 24
    ) {
      const { x, y, z } = point
      const grain = fb(39 * x + 11 * z, 53 * y + 9 * z)
      const lowerArm = joint === 14 || joint === 17
      const side = lowerArm ? Number(joint === 17) : Number(joint >= 23)
      const [sx, sy, sz] = lowerArm ? body.arms[side].wrist : body.legs[side].ankle
      const rim = bell(Math.hypot(x - sx, z - sz) / (lowerArm ? 0.032 : 0.051)) * bell((y - sy) / 0.05)
      dye.lerp(leather, 0.66).lerp(collar, rim * (0.15 + 0.26 * grain))
      dye.multiplyScalar(0.82 + 0.3 * grain)
      art.setZ(i, -0.29)
    } else {
      const grain = fb(57 * point.x - 13 * point.y, 29 * point.z + 31 * point.y)
      dye.lerp(earth, 0.12 + 0.12 * grain).multiplyScalar(0.88 + 0.19 * grain)
    }
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  const visible = []
  const { array: index } = skin.index
  for (let i = 0; i < index.length; i += 3) {
    const a = map[index[i]],
      b = map[index[i + 1]],
      c = map[index[i + 2]]
    if (Math.min(a, b, c) >= 0) visible.push(a, b, c)
  }
  for (const [name, source] of Object.entries(skin.attributes)) {
    const copy = new BufferAttribute(
      new source.array.constructor(count * source.itemSize),
      source.itemSize,
      source.normalized
    )
    for (let i = 0; i < map.length; i++) if (map[i] >= 0) copy.copyAt(map[i], source, i)
    skin.setAttribute(name, copy)
  }
  skin.setIndex(visible)
  const parts = [skin, cap(w, a), ...fist(w, a, grasp)]
  o.geometry = mergeGeometries(parts)
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  for (const piece of parts) piece.dispose()
}

function pike(w, a) {
  const m = new Model(w, a.u, a.v, 'Пика · Рыжий копейщик')
  const dye = earth.clone()
  m.rod(
    [0, 0.046, 0],
    [0, 2.09, 0],
    grip.radius,
    0.014,
    (x, y, z) => {
      const grain = fb(78 * x + 71 * z, 5.3 * y + 16 * x)
      const wear = bell((y - grip.height) / 0.17)
      return dye.copy(earth).lerp(flax, 0.14 + 0.36 * grain + 0.22 * wear)
    },
    w.cpu ? 12 : 18
  )
  m.rod([0, 0, 0], [0, 0.078, 0], 0.0105, 0.019, coal, 10)
  m.rod([0, 1.988, 0], [0, 2.157, 0], 0.019, 0.016, iron, 10)
  const rows = [
    [0.009, 2.124],
    [0.028, 2.164],
    [0.032, 2.203],
    [0.026, 2.245],
    [0.001, 2.383],
  ]
  rings(
    m,
    rows.length,
    4,
    (row, angle) => {
      const [r, y] = rows[row]
      return [r * Math.sin(angle), y, 0.34 * r * Math.cos(angle)]
    },
    (x, y, z) => dye.copy(iron).lerp(gleam, 0.075 + 0.3 * smoothstep(x - 1.7 * z, -0.02, 0.026))
  )
  return m.place(a.o.scale.y)
}

export function redGuard(w, o, sentry) {
  const a = o.actor
  const { b, body, character } = a
  const [period, at] = character.cue
  const [sentryPeriod, sentryAt] = sentry.character.cue
  const { wrist } = body.arms[1]
  const grasp = graspFrame(body.arms[1])
  fitGuard(w, a, grasp)
  a.bank = w.ground
  a.restBend = 0.029
  a.restYaw = -0.101
  a.restPitch = 0.046
  a.restTilt = -0.024
  a.focusTarget = sentry

  let listen = 0
  let brace = 0
  let settle = 0
  let tremor = 0
  a.study = (t) => {
    const from = t - at
    const cycle = Math.floor(from / period)
    const beat = euclideanModulo(from + 2, period) - 2
    const rate = character.rate * cueSpeed(a.id, cycle)
    const sample = beat * rate
    const distance = o.position.distanceTo(sentry.o.position)
    const response = euclideanModulo(t - sentryAt, sentryPeriod)
    listen = pulse(response, 0.17, 0.84, 1.65, 2.88) * (1 - smoothstep(distance, 5.2, 6.35))
    const scan = pulse(beat, -1.78, -0.84, 0.12, 1.22)
    const ready = pulse(beat, -0.64, -0.13, 0.22, 0.94)
    brace = pulse(sample, 2.88, 3.49, 3.83, 3.988)
    settle = pulse(sample, 3.83, 4.22, 4.62, 5.31)
    // These taps follow the attacks in the recorded chain, in sample time.
    tremor =
      0.26 * pulse(sample, 0.266, 0.304, 0.342, 0.46) +
      0.31 * pulse(sample, 0.754, 0.801, 0.85, 0.96) +
      0.42 * pulse(sample, 2.1, 2.151, 2.206, 2.33) +
      0.99 * pulse(sample, 3.73, 3.806, 3.85, 3.95)
    return {
      fix: 0.9 * listen + 0.84 * scan,
      yaw: 0.043 * listen - 0.076 * settle,
      pitch: -0.068 * listen + 0.086 * brace - 0.038 * ready,
      tilt: -0.043 * listen + 0.025 * ready,
      incline: 0.028 * ready + 0.029 * brace - 0.017 * settle,
      brow: 0.21 * listen - 0.17 * brace,
      squint: 0.128 * scan + 0.162 * brace,
      smile: -0.18 * brace,
      blink: 0.35 * pulse(sample, 3.54, 3.835, 3.901, 4.214),
      breath: 0.27 * ready - 0.25 * settle,
      part: 0.089 * ready,
    }
  }

  const shaft = pike(w, a)
  const point = grasp.point(grip.length, 0, grip.depth)
  const up = new Vector3(0, 1, 0)
  const tiltAxis = new Vector3(1, 0, 0)
  const atRest = new Quaternion().setFromUnitVectors(grasp.axis, new Vector3(0.022, 1, 0.032).normalize())
  const pose = new Quaternion()
  const axis = new Vector3()
  const bottom = new Vector3()
  const contact = new Vector3()
  const wristBind = new Vector3(...wrist)
  const target = new Vector3()
  const pin = new Vector3(...character.pin)
  const clasp = o.children.find((child) => child.name === 'Застёжка · ' + o.name)
  const pinPose = new Vector3()
  const pinTurn = new Quaternion()
  const pinAxis = new Vector3(0, 1, 0)
  const pinCompensation = new Vector3()
  const lift = () => 0.0045 + 0.126 * (a.stride?.weight ?? 0) * o.scale.y
  function readGrip(hand) {
    contact.copy(point).applyMatrix4(hand).applyMatrix4(o.matrixWorld)
    axis.copy(grasp.axis).transformDirection(hand).transformDirection(o.matrixWorld)
    bottom.copy(contact).addScaledVector(axis, -grip.height * shaft.scale.y)
  }
  a.elbowDirection = { '-1': [-0.63, -0.35, -0.69], 1: [0.61, -0.63, -0.46] }
  a.carry = (side, origin, out) => {
    const weight = a.stride?.weight ?? 0
    if (side < 0) {
      pivot(
        out,
        b[2],
        origin,
        -0.055 + 0.12 * listen - 0.44 * (a.stride?.swing ?? 0),
        0.077 - 0.08 * brace,
        -0.14,
        -0.06,
        -0.018 + 0.034 * settle,
        0.057 + 0.024 * listen
      )
      return
    }
    pose.setFromAxisAngle(tiltAxis, 0.125 * weight - 0.061 * brace + 0.019 * tremor).multiply(atRest)
    out.makeRotationFromQuaternion(pose).setPosition(
      target
        .copy(wristBind)
        .add(new Vector3(0.039 + 0.008 * brace, 0, 0.014 + 0.027 * listen + 0.012 * settle))
        .sub(contact.copy(wristBind).applyQuaternion(pose))
    )
    readGrip(out)
    out.elements[13] += (terrainY(a.bank, bottom.x, bottom.z) + lift() - bottom.y) / o.scale.y
  }
  function placePike() {
    readGrip(b[grasp.joint])
    // Clearance can redirect a wrist. Recover the ferrule's seat by
    // sliding the haft along the corrected grip axis.
    for (let i = 0; i < 4; i++) {
      const dy = terrainY(a.bank, bottom.x, bottom.z) + lift() - bottom.y
      bottom.addScaledVector(axis, dy / axis.y)
    }
    shaft.position.copy(bottom)
    shaft.quaternion.setFromUnitVectors(up, axis)
    shaft.updateMatrixWorld(true)
    if (clasp) {
      pinPose.copy(pin).applyMatrix4(b[2])
      pinTurn.setFromAxisAngle(pinAxis, 0.16 * tremor)
      clasp.quaternion.copy(pinTurn)
      clasp.position.copy(pinPose).sub(pinCompensation.copy(pinPose).applyQuaternion(pinTurn))
      clasp.updateMatrixWorld(true)
    }
  }
  o.updateMatrixWorld(true)
  a.carry(1, wrist, b[grasp.joint])
  placePike()
  shaft.visible = false
  ;(w.afterHands ??= []).push(() => {
    shaft.visible = o.visible
    placePike()
  })
}
