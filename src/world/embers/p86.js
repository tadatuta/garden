import { nativePalm } from '../nativeHand.js'
import { supporting } from '../cast.js'
import { BufferAttribute, CubicBezierCurve3, MathUtils, Object3D, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { cuts } from '../../foley.js'
import { color, fb } from '../../paint.js'
import { eyes } from '../acting.js'
import { Model } from '../art.js'
import { digit } from '../extremities.js'
import { skins } from '../portrait.js'
import { setHair } from '../procession/portrait.js'
import { bind, pulse } from '../rig.js'
import { sweep } from '../sculpt.js'

export default {
  name: 'Гончарка с пеплом на щеках',
  build: [0.19, 0.3, 0.49, 0.1],
  face: [0.39, -0.56, 0.86, -0.42, -0.31, 0.16, 0.55, -0.38],
  tones: [-0.51, 0.52, -0.59, 0.41, 0.58],
  look: 0.3,
  pitch: 0.53,
  brace: 0.63,
  voice: 'sigh',
  rate: 1.16,
  breath: 3.47,
}

const { clamp, euclideanModulo, smoothstep } = MathUtils
const mark = (x, y, w, h) => Math.exp(-((x / w) ** 2) - (y / h) ** 2)
const umber = color(0x624332)
const ochre = color(0xaf7758)
const light = color(0xd2a179)
const blush = color(0x995b46)
const ash = color(0x5b5148)
const dust = color(0xa0947c)
const roots = color(0x32231e)
const locks = color(0x735041)
const clay = color(0x8b5140)
const [, sighLength, sigh] = cuts.sigh
const envelope = sigh.map((v, i) => v * clamp((sighLength - i / 20) / 0.22, 0, 1))

function portrait(p, pigment, tint, joint) {
  const { x, y, z } = p
  const side = Math.abs(x)
  const front = smoothstep(z, 0.28, 0.66)
  const grain = fb(29 * x + 9 * z, 27 * y - 8 * x)
  const cheek = front * mark(side - 0.398, y + 0.196 - 0.15 * x, 0.171, 0.116)
  const hollow = front * mark(side - 0.425, y + 0.333 - 0.18 * x, 0.114, 0.092)
  const orbit = front * mark(side - 0.277, y + 0.087 + 0.084 * x, 0.153, 0.06)
  const nose = front * mark(x + 0.016 + 0.078 * y, y + 0.248, 0.113, 0.181)
  const chin = front * mark(x + 0.016, y + 0.651, 0.204, 0.083)
  const corner = front * mark(side - 0.168, y + 0.491 + 0.106 * x, 0.072, 0.075)
  p.y -= (0.025 + 0.03 * x) * corner
  if (joint === 12) return
  p.z += 0.041 * cheek - 0.021 * hollow - 0.012 * orbit + 0.019 * nose + 0.017 * chin
  // Powder collects below the cheekbone, with a lighter broken edge.
  const smear =
    smoothstep(z, 0.25, 0.57) *
    mark(side - 0.414, y + 0.27 - 0.51 * (side - 0.4) - 0.12 * x, 0.174, 0.086)
  const powder = smoothstep(grain, 0.28, 0.71)
  pigment
    .lerp(ochre, 0.19 + 0.15 * grain)
    .lerp(light, (0.46 * cheek + 0.32 * nose + 0.24 * chin) * (0.62 + 0.48 * grain))
    .lerp(blush, 0.19 * cheek + 0.24 * nose)
    .lerp(umber, 0.27 * orbit + 0.19 * corner)
    .lerp(ash, smear * (0.49 + 0.39 * powder + 0.1 * Math.sign(x)))
    .lerp(dust, 0.34 * smear * (1 - powder))
  if (joint !== 3) return

  const angle = Math.atan2(x, z + 0.1)
  const forward = Math.cos(angle)
  const wave = Math.sin(angle - 0.37)
  const comb = angle + 0.39 * y * wave
  const strand = 0.65 * Math.cos(34 * comb + 10 * y) + 0.35 * Math.sin(57 * comb + 2.2 * grain)
  const temple = mark(side - 0.539, y - 0.234, 0.077, 0.219) * smoothstep(forward, 0.17, 0.59)
  const crown = mark(angle - 0.29 - 0.59 * (0.81 - y), y - 0.706, 0.061, 0.25)
  const ear = (1 - smoothstep(y, 0.09, 0.272)) * smoothstep(side, 0.555, 0.73)
  const loose =
    mark(x + 0.475 - 0.16 * (y - 0.38), y - 0.381, 0.096, 0.225) * smoothstep(forward, 0.17, 0.53)
  const edge = 0.245 + 0.3 * forward + 0.051 * wave - 0.078 * temple - 0.139 * loose + 0.022 * strand
  const cover = (1 - ear) * smoothstep(y - edge, -0.057, 0.061)
  const nape = (1 - smoothstep(forward, -0.85, -0.38)) * mark(x + 0.113, y - 0.142, 0.286, 0.22)
  const relief =
    cover * (0.027 + 0.013 * strand + 0.05 * nape + 0.019 * temple + 0.018 * loose - 0.012 * crown)
  p.x += Math.sin(angle) * relief
  p.y += 0.023 * cover * smoothstep(y, 0.36, 0.88)
  p.z += forward * relief
  tint.copy(roots).lerp(locks, 0.17 + 0.21 * grain + 0.106 * strand + 0.21 * crown)
  pigment.lerp(tint, cover)
}

function backAndRibs(p, pigment, body, c, s) {
  const { x, y, z } = p
  const h = c * (y - body.pelvis) + s * z - x * body.dip
  const depth = c * z - s * (y - body.pelvis) + x * Math.sin(body.yaw)
  const side = Math.abs(x)
  const back = 1 - smoothstep(depth, -0.131, -0.029)
  const front = smoothstep(depth, 0.062, 0.133)
  const flank = smoothstep(side, 0.079, 0.163)
  const bent = x + 0.016 * Math.sin(7.8 * h)
  const blade =
    back * mark(Math.abs(bent) - 0.102 - 0.37 * (h - 0.405), h - 0.409 + 0.22 * x, 0.049, 0.108)
  const spine = back * mark(bent, h - 0.339, 0.027, 0.164)
  const lumbar = back * mark(side - 0.075 + 0.13 * (h - 0.179), h - 0.157 - 0.12 * x, 0.034, 0.131)
  const crest = back * mark(side - 0.121, h - 0.036 + 0.2 * x, 0.069, 0.109)
  const crestHollow = back * mark(side - 0.054, h - 0.079 + 0.17 * x, 0.024, 0.043)
  const clavicle = front * mark(side - 0.098, h - 0.529 + 0.26 * side, 0.059, 0.035)
  const ribs =
    (front + 0.44 * flank) * mark(side - 0.123, h - 0.308 + 0.43 * side - 0.13 * x, 0.047, 0.068)
  const fold = front * mark(x - 0.018, h - 0.156 + 0.205 * side - 0.12 * x, 0.132, 0.033)
  const grain = fb(38 * x + 19 * depth, 27 * h + 8 * x)
  const stroke = 0.77 + 0.23 * Math.cos(89 * h + 11 * x + 2.3 * grain)
  const relief =
    -0.017 * blade +
    (0.004 - 0.01 * stroke) * spine +
    0.008 * lumbar -
    0.012 * crest +
    0.004 * crestHollow +
    0.006 * clavicle +
    0.007 * ribs * stroke -
    0.006 * fold
  p.y -= s * relief
  p.z += c * relief
  p.x -= Math.sign(x) * flank * 0.006 * lumbar
  pigment
    .lerp(ochre, 0.23 + 0.19 * grain)
    .lerp(light, (0.4 * blade + 0.29 * crest + 0.24 * clavicle + 0.27 * ribs) * (0.57 + 0.51 * grain))
    .lerp(blush, (0.24 * crest + 0.13 * ribs) * (1 - grain))
    .lerp(umber, 0.22 * lumbar + 0.2 * crestHollow + 0.22 * fold)
    .multiplyScalar(1 - 0.13 * spine - 0.16 * fold)
}

function limbs(p, pigment, body, joint) {
  const { x, y, z } = p
  const grain = fb(49 * x - 7 * z, 35 * y + 7 * z)
  pigment.lerp(ochre, 0.19 + 0.24 * grain)
  if (joint >= 19 && joint <= 24) {
    const { knee, ankle } = body.legs[Number(joint >= 22)]
    const cap = mark(y - knee[1] - 0.013, z - knee[2] - 0.055, 0.08, 0.078)
    const shin =
      mark(x - ankle[0], y - ankle[1] - 0.2, 0.038, 0.16) * smoothstep(z - ankle[2], 0.011, 0.082)
    const trail = (1 - smoothstep(y, 0.024, 0.169)) * (0.52 + 0.37 * grain)
    pigment
      .lerp(blush, 0.19 * cap)
      .lerp(light, 0.29 * cap * grain + 0.23 * shin)
      .lerp(ash, 0.45 * trail)
    return
  }
  const { d, elbow, wrist } = body.arms[Number((joint >= 16 && joint <= 18) || joint === 26)]
  const bend = mark(x - elbow[0] - d * 0.025, y - elbow[1], 0.056, 0.084)
  const tendon = mark(x - wrist[0] - d * 0.009, z - wrist[2] + 0.31 * (y - wrist[1]), 0.022, 0.057)
  const stain = (1 - smoothstep(y - wrist[1], -0.021, 0.125)) * (0.38 + 0.53 * grain)
  pigment
    .lerp(blush, 0.32 * bend)
    .lerp(light, 0.24 * tendon)
    .lerp(ash, 0.46 * stain)
}

function sculpt(a) {
  const { b, body, o } = a
  const skin = o.geometry.clone()
  const { position, joints, color: dye } = skin.attributes
  const p = new Vector3()
  const pigment = ochre.clone()
  const tint = roots.clone()
  const c = Math.cos(body.theta)
  const s = Math.sin(body.theta)
  let eyes = false
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const nape = joint === 3 && joints.getY(i) === 2
    eyes ||= joint === 4
    if ((nape && eyes) || (joint >= 4 && joint <= 6)) continue
    p.fromBufferAttribute(position, i)
    pigment.fromBufferAttribute(dye, i)
    if (joint < 3 || nape) backAndRibs(p, pigment, body, c, s)
    else if (joint <= 12) {
      portrait(p.applyMatrix4(b[29]), pigment, tint, joint)
      p.applyMatrix4(b[28])
    } else limbs(p, pigment, body, joint)
    position.setXYZ(i, p.x, p.y, p.z)
    dye.setXYZ(i, pigment.r, pigment.g, pigment.b)
  }
  setHair(a, skin)
}

function handFrame({ d, wrist, knuckle }) {
  const root = new Vector3(...wrist)
  const length = new Vector3(...knuckle).sub(root).normalize()
  const palm = new Vector3(-d, 0, 0.18)
  palm.addScaledVector(length, -palm.dot(length)).normalize()
  const across = new Vector3().crossVectors(palm, length).multiplyScalar(-d)
  const point = (l, x, h) =>
    root.clone().addScaledVector(length, l).addScaledVector(across, x).addScaledVector(palm, h)
  return { length, palm, across, point }
}

function pinchingHand(w, a, frame) {
  const base = a.o.geometry
  const { joints } = base.attributes
  const hand = a.body.arms[1].id + 2
  const indices = []
  for (let i = 0; i < base.index.count; i += 3) {
    const tri = [base.index.getX(i), base.index.getX(i + 1), base.index.getX(i + 2)]
    if (tri.every((v) => joints.getX(v) !== hand)) indices.push(...tri)
  }
  base.setIndex(indices)
  const { point, palm, across, length } = frame
  const m = new Model(w, a.u, a.v, '')
  const stain = ochre.clone().lerp(ash, 0.27)
  const tint = light.clone()
  const wrist = point(0, 0, 0)
  const cuff = color(skins[a.k]).lerp(ochre, 0.31).lerp(ash, 0.13)
  const back = palm.clone().negate().toArray()
  const brush = (x, y, z) => {
    const grain = fb(42 * x + 12 * z, 46 * y)
    const along = (x - wrist.x) * length.x + (y - wrist.y) * length.y + (z - wrist.z) * length.z
    return tint.copy(cuff).lerp(stain, smoothstep(along, 0, 0.081) * (0.41 + 0.46 * grain))
  }
  const rows = [
    [-0.024, 0, 0, 0.02, 0.02],
    [0.002, 0, 0, 0.027, 0.021],
    [0.035, -0.002, 0.002, 0.036, 0.02],
    [0.068, -0.001, 0.005, 0.039, 0.016],
    [0.087, -0.001, 0.006, 0.033, 0.012],
    [0.097, -0.004, 0.007, 0.015, 0.003],
  ]
  sweep(
    m,
    rows.map(([l, x, h, r, depth]) => [...point(l, x, h), r, depth]),
    brush,
    w.cpu ? 12 : 16,
    palm.toArray()
  )
  nativePalm(m.shapes.at(-1), supporting(), w.cpu ? 12 : 16)
  // The index and thumb oppose each other across the shard. The other
  // three fingers have a relaxed, staggered curl.
  const curve = (start, first, second, end) =>
    new CubicBezierCurve3(point(...start), point(...first), point(...second), point(...end))
  const tip = curve(
    [0.078, -0.029, 0.002],
    [0.112, -0.038, 0.009],
    [0.147, -0.041, 0.018],
    [0.1336, -0.0458, 0.0432]
  )
  digit(m, (t) => tip.getPoint(t).toArray(), 0.0106, stain.getHex(), back, 0.86, 1, 1)
  for (let i = 0; i < 3; i++) {
    const x = -0.01 + 0.019 * i
    const l = [0.159, 0.147, 0.131][i]
    const finger = curve(
      [0.079 - 0.003 * i, x, 0.004],
      [l, x + 0.006, 0.01],
      [l + 0.006, x + 0.008, 0.035],
      [l - 0.025, x + 0.007, 0.05]
    )
    digit(m, (t) => finger.getPoint(t).toArray(), 0.011 - 0.001 * i, ochre.getHex(), back, 0.86, 1, i + 2)
  }
  const thumb = curve(
    [0.032, -0.025, 0.007],
    [0.062, -0.064, 0.025],
    [0.108, -0.065, 0.0616],
    [0.129, -0.049, 0.0527]
  )
  digit(
    m,
    (t) => thumb.getPoint(t).toArray(),
    0.015,
    stain.getHex(),
    across.clone().negate().toArray(),
    0.86,
    1,
    0
  )
  for (const g of m.shapes) {
    bind(g, hand)
    g.setAttribute('art', new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3))
  }
  const result = mergeGeometries([base, ...m.shapes])
  result.sitter = a.body
  result.computeBoundingSphere()
  a.o.geometry = result
  base.dispose()
  for (const g of m.shapes) g.dispose()
}

function fragment(w, a, frame) {
  const m = new Model(w, a.u, a.v, 'Глиняный осколок · ' + a.o.name)
  const tint = clay.clone()
  const axis = frame.palm.clone().addScaledVector(frame.length, -0.58).normalize()
  const rows = [
    [-0.073, 0.134, 0.049, 0.001, 0.001],
    [-0.067, 0.133, 0.047, 0.008, 0.0025],
    [-0.052, 0.132, 0.046, 0.008, 0.0028],
    [-0.043, 0.132, 0.046, 0.006, 0.0025],
    [-0.036, 0.134, 0.047, 0.001, 0.001],
  ]
  sweep(
    m,
    rows.map(([x, l, h, r, depth]) => [...frame.point(l, x, h), r, depth]),
    (x, y, z) =>
      tint.copy(clay).lerp(light, 0.53 * smoothstep(fb(149 * x + 53 * z, 123 * y), 0.28, 0.78)),
    w.cpu ? 6 : 10,
    axis.toArray()
  )
  const shard = m.place()
  shard.matrixAutoUpdate = false
  a.o.add(shard)
  return shard
}

export function potter(w, o, neighbour) {
  const a = o.actor
  const { b, body, character } = a
  sculpt(a)
  const frames = body.arms.map(handFrame)
  pinchingHand(w, a, frames[1])
  const shard = fragment(w, a, frames[1])

  // Under the ochre pennant at (1665,302), the arm disappears behind
  // the green figure. The hidden hand and the shard are inferred here.
  o.rotation.y = 1.49
  a.restBend = -0.02
  a.restPitch = 0.097
  a.restYaw = -0.087
  a.restTilt = 0.062
  a.yaw = 0.03
  a.pitch = 0.56
  a.elbowDirection = { '-1': [-0.72, -0.6, -0.27], 1: [0.78, -0.61, -0.29] }
  character.envelope = envelope
  character.clutch = 0.067

  // Let the measured sigh animate her jaw, with a quieter emitter than
  // the voices on the open bank. It travels with the turn of her head.
  const mouth = new Object3D()
  mouth.name = 'Дыхание · ' + o.name
  o.add(mouth)
  const lip = new Vector3(0, -0.49, 0.73).multiplyScalar(body.face.h).applyMatrix4(body.face.frame)
  a.breathSource = {
    anchor: mouth,
    name: character.voice,
    cue: character.cue,
    pitch: character.rate,
    gain: 0.075,
  }
  const [period, at] = character.cue
  const [callPeriod, heard] = neighbour.character.cue

  const target = new Vector3()
  const otherFace = new Vector3()
  const knuckle = new Vector3()
  const wristOffset = new Vector3()
  const aim = new Vector3()
  const facing = new Vector3()
  const palm = new Vector3()
  const cross = new Vector3()
  const turn = new Quaternion()
  const roll = new Quaternion()
  let examine = 0
  let settle = 0
  let listen = 0
  a.focusTarget = () => {
    target.set(0.15, 0.71, 0.82).applyMatrix4(o.matrixWorld)
    return target.lerp(eyes(neighbour, otherFace), listen)
  }

  a.carry = (side, wrist, out) => {
    const frame = frames[Number(side > 0)]
    if (side < 0) {
      knuckle.set(-0.265 - 0.019 * listen, 0.534 - 0.026 * settle, 0.451 + 0.037 * examine)
      aim.set(-0.052, -0.97, 0.24)
      facing.set(0.87, 0.04, 0.27)
    } else {
      knuckle.set(
        0.159 - 0.038 * examine,
        0.614 + 0.154 * examine - 0.028 * settle,
        0.581 + 0.075 * examine
      )
      aim.set(-0.61 * examine - 0.11, -0.78 + 0.88 * examine, 0.59 + 0.27 * examine)
      facing.set(-0.78 + 0.7 * examine, 0.67 + 0.13 * examine, -0.13)
    }
    aim.normalize()
    facing.addScaledVector(aim, -facing.dot(aim)).normalize()
    turn.setFromUnitVectors(frame.length, aim)
    palm.copy(frame.palm).applyQuaternion(turn)
    turn.premultiply(
      roll.setFromAxisAngle(aim, Math.atan2(aim.dot(cross.crossVectors(palm, facing)), palm.dot(facing)))
    )
    knuckle.sub(wristOffset.fromArray(wrist).applyQuaternion(turn))
    out.makeRotationFromQuaternion(turn).setPosition(knuckle).premultiply(b[2])
  }

  a.study = (t) => {
    const beat = euclideanModulo(t - at + 3.1, period) - 3.1
    const call = euclideanModulo(t - heard, callPeriod)
    listen = pulse(call, 0.21, 0.79, 1.44, 2.73)
    const intake = pulse(beat, -1.41, -0.49, -0.08, 0.21)
    const release = pulse(beat, 0.06, 0.41, 0.85, 1.53)
    examine =
      Math.max(pulse(beat, -2.96, -1.93, -1.16, 0.67), 0.62 * pulse(beat, 12.33, 13.04, 13.88, 15.36)) *
      (1 - 0.61 * listen)
    settle = Math.max(release, 0.26 * pulse(beat, 1.8, 2.2, 2.61, 3.2))
    return {
      fix: Math.max(0.83 * listen, 0.91 * examine),
      pitch: 0.081 * examine - 0.075 * listen + 0.055 * release,
      yaw: -0.06 * examine + 0.041 * listen,
      tilt: 0.06 * examine - 0.069 * listen,
      incline: 0.037 * examine - 0.03 * intake + 0.024 * release,
      breath: 0.39 * intake - 0.36 * release,
      brow: 0.27 * listen + 0.19 * intake - 0.13 * examine,
      squint: 0.21 * examine + 0.18 * release,
      smile: -0.15 * release - 0.06 * examine,
      part: 0.05 * intake,
      blink: 0.43 * pulse(beat, 0.81, 1.17, 1.24, 1.59),
      leftCurl: 0.18 * examine - 0.13 * release,
    }
  }

  ;(w.afterHands ??= []).push(() => {
    shard.matrix.copy(b[18])
    shard.matrixWorldNeedsUpdate = true
    mouth.position.copy(lip).applyMatrix4(b[3])
    mouth.updateMatrixWorld()
  })
}
