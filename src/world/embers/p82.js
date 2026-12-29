import { cueCycle, cueOffset, cueSpeed } from '../events.js'
import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { color, fb } from '../../paint.js'
import { Model, gold, teal } from '../art.js'
import { digit } from '../extremities.js'
import { terrainY } from '../grove.js'
import { skins } from '../portrait.js'
import { bind, pivot, pulse } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const profile = {
  name: 'Волчий оскал у моста',
  build: [0.48, -0.34, 0.78, 0.09],
  face: [0.61, 0.88, 0.76, -0.19, -0.36, 0.83, 0.69, -0.71],
  tones: [0.26, 0.61, 0.74, -0.24, 0.32],
  cloth: 0x382935,
  metal: 'iron',
  cut: 'cross',
  look: 0.68,
  pitch: -0.33,
  brace: 0.27,
  voice: 'chain',
  rate: 0.93,
  breath: 4.17,
}
export default profile

const { smoothstep } = MathUtils
const ink = color(0x252126)
const wool = color(profile.cloth)
const thread = color(0x74544c)
const russet = color(0x94583d)
const ash = color(0x5b5857)
const iron = color(0x535454)
const light = color(0xb09e82)
const rimPaint = [color(gold), color(teal)]
const grip = { radius: 0.018, length: 0.088, depth: 0.035, height: 1.155 }
const bell = (x, r) => Math.exp(-((x / r) ** 2))

function finish(g, joint, material = 0) {
  const art = new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, material)
  g.setAttribute('art', art)
  return bind(g, joint)
}

// A low iron crown, folded under the rim. The rear rim covers the nape;
// the front stays above the eyebrows and leaves the whole jaw visible.
function helmet(w, a) {
  const model = new Model(w, a.u, a.v, '')
  const rows = w.cpu ? 16 : 26
  const sides = w.cpu ? 36 : 72
  const tint = iron.clone()
  const shell = rings(
    model,
    rows + 3,
    sides,
    (i, angle) => {
      // Three inner courses turn the rim back until it meets the sitter's brow and nape.
      const row = i - 3
      const z = Math.cos(angle),
        x = Math.sin(angle)
      const rim = 0.289 + 0.245 * z + 0.066 * bell(z - 0.51, 0.29) - 0.014 * x
      const rise = Math.max(0, row - 3) / (rows - 4)
      const tilt = 0.5 * Math.PI * rise
      const plane = 0.014 * Math.cos(6 * angle - 0.5) + 0.006 * Math.sin(17 * angle + 5 * rise)
      const fold = [0.54, 0.691, 0.813, 0.916, 1.005, 1.027, 1][i] ?? 1
      const radius = Math.cos(tilt) ** 0.78 * (fold + plane)
      const hem = [0.007, 0.033, 0.047, 0.018, -0.038, -0.024, 0][i] ?? 0
      const ridge = 0.052 * bell(x, 0.18) * Math.sin(Math.PI * rise) * Math.max(0, z)
      return [
        0.889 * x * radius - 0.037 * rise,
        rim + (1.153 - rim) * Math.sin(tilt) + hem + ridge,
        (0.95 + 0.09 * Math.max(0, z)) * z * radius - 0.111 - 0.139 * rise,
      ]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / sides) - 3
      const grain = fb(22 * x - 7 * z, 30 * y + 11 * z)
      const glint = bell(y - 0.59 + 0.43 * x, 0.115) * smoothstep(z, -0.27, 0.22)
      const scratch = bell(y - 0.71 - 0.59 * x, 0.027) * bell(x + 0.41, 0.21)
      const rear = 1 - smoothstep(z, -0.91, -0.32)
      const burnish = rear * bell(y - 0.43 + x * 0.26, 0.102) * bell(x - 0.37, 0.36)
      const rust = bell(y - 0.156 - 0.26 * x, 0.087) * rear * fb(64 * x + 11 * y, 58 * y - 14 * z)
      if (row <= 0)
        return tint
          .copy(ink)
          .lerp(thread, 0.05 + 0.22 * grain)
          .multiplyScalar(0.69)
      return tint
        .copy(ink)
        .lerp(iron, 0.42 + 0.46 * grain)
        .lerp(light, 0.26 * glint * grain + 0.32 * scratch + (row === 2 ? 0.25 * grain : 0))
        .lerp(russet, 0.46 * rust)
        .multiplyScalar(0.91 + 0.28 * burnish + 0.18 * grain)
    }
  )
  return finish(shell, 3, -0.4).applyMatrix4(a.b[28])
}

function handFrame(arm) {
  const wrist = new Vector3(...arm.wrist)
  const along = wrist
    .clone()
    .sub(new Vector3(...arm.elbow))
    .normalize()
  const inward = new Vector3(-1, 0.07, 0.15)
  inward.addScaledVector(along, -inward.dot(along)).normalize()
  const axis = new Vector3().crossVectors(inward, along).normalize()
  return {
    wrist,
    axis,
    joint: arm.id + 2,
    inward,
    point: (l, h, d) =>
      wrist.clone().addScaledVector(along, l).addScaledVector(axis, h).addScaledVector(inward, d),
  }
}

function fist(w, a, frame) {
  const model = new Model(w, a.u, a.v, '')
  const skin = skins[a.k]
  const flesh = color(skin),
    tint = flesh.clone()
  const palm = [
    [-0.018, 0, 0, 0.022, 0.019],
    [0.004, 0, 0, 0.025, 0.022],
    [0.032, 0.002, -0.003, 0.034, 0.021],
    [0.057, 0.003, 0.001, 0.04, 0.021],
    [0.077, 0.002, 0.003, 0.039, 0.019],
    [0.089, 0.001, 0.004, 0.033, 0.014],
    [0.097, 0.001, 0.005, 0.022, 0.006],
  ]
  sweep(
    model,
    palm.map(([l, h, d, width, depth]) => [...frame.point(l, h, d), width, depth]),
    (x, y, z) => tint.copy(flesh).lerp(russet, 0.18 + 0.24 * fb(43 * x + 9 * z, 55 * y - 13 * x)),
    w.cpu ? 12 : 20,
    frame.inward.toArray()
  )
  const back = frame.inward.clone().negate().toArray()
  for (let i = 0; i < 4; i++) {
    digit(
      model,
      (t) => {
        const angle = -2.04 + [3.66, 3.82, 3.61, 3.2][i] * t
        const radius = grip.radius + 0.0057 - 0.00034 * i + 0.007 * (1 - t) ** 2
        return frame
          .point(
            grip.length + radius * Math.cos(angle),
            (1.5 - i) * 0.0189 + (0.001 - 0.0014 * i) * t,
            grip.depth + radius * Math.sin(angle)
          )
          .toArray()
      },
      0.011 - 0.00058 * i,
      skin,
      back
    )
  }
  digit(
    model,
    (t) =>
      frame
        .point(
          0.021 + 0.054 * t,
          0.022 + 0.023 * Math.sin(2.47 * t) + 0.004 * t,
          0.004 + 0.047 * t + 0.013 * t * t
        )
        .toArray(),
    0.0153,
    skin,
    frame.axis.toArray()
  )

  // Fit the finger pads in the shaft's circular section. The skeleton
  // has different breadth and depth scales, but the wood is uniform.
  const upright = new Quaternion().setFromUnitVectors(frame.axis, new Vector3(0, 1, 0))
  const centre = frame.point(grip.length, 0, grip.depth)
  const p = new Vector3(),
    radial = new Vector3(),
    scaled = new Vector3()
  for (const g of model.shapes) {
    const { position, color: pigment } = g.attributes
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i)
      radial.subVectors(p, centre).projectOnPlane(frame.axis)
      const radius =
        scaled.copy(radial).applyQuaternion(upright).multiply(a.o.scale).length() / a.o.scale.y
      const gap = radius - grip.radius
      if (gap < 0) {
        p.addScaledVector(radial, -gap / radius)
        position.setXYZ(i, p.x, p.y, p.z)
      }
      tint
        .fromBufferAttribute(pigment, i)
        .lerp(russet, 0.25 * bell(gap - 0.008, 0.005))
        .lerp(ink, 0.29 * (1 - smoothstep(gap, 0, 0.009)))
      pigment.setXYZ(i, tint.r, tint.g, tint.b)
    }
    g.computeVertexNormals()
    finish(g, frame.joint)
  }
  return model.shapes
}

function face(p, tint, a, joint) {
  const { x, y, z } = p.applyMatrix4(a.b[29])
  const side = Math.abs(x)
  const front = smoothstep(z, 0.24, 0.65)
  const cheek = front * bell(side - 0.38, 0.16) * bell(y + 0.186 - 0.19 * x, 0.114)
  const hollow = front * bell(side - 0.397, 0.131) * bell(y + 0.382 + 0.15 * x, 0.106)
  const bridge = front * bell(x - 0.017, 0.079) * bell(y + 0.132, 0.207)
  const wing = front * bell(side - 0.101, 0.047) * bell(y + 0.293, 0.063)
  const jaw = smoothstep(side, 0.13, 0.37) * bell(y + 0.59, 0.164)
  const sneer = front * bell(x - 0.18, 0.088) * bell(y + 0.473, 0.099)
  const grain = fb(28 * x + 9 * z, 23 * y - 11 * x)
  const brow = front * bell(side - 0.283, 0.189) * bell(y - 0.147 - 0.14 * x, 0.081)
  const socket = front * bell(side - 0.291, 0.143) * bell(y - 0.018, 0.09)
  const fold = front * bell(side - 0.387 - 0.59 * y, 0.037) * bell(y + 0.389, 0.109)
  const chin = front * bell(x - 0.012, 0.23) * bell(y + 0.698, 0.118)
  // Recess the eyeballs and moving lids by the same amount as the sockets.
  p.z += 0.027 * brow - 0.012 * socket - 0.019 * fold + 0.022 * chin
  if (joint === 3 || joint >= 10) {
    p.y += 0.056 * sneer
    p.z += 0.049 * cheek - 0.027 * hollow + 0.061 * bridge + 0.022 * wing
    p.x += Math.sign(x) * (0.04 * jaw + 0.013 * cheek)
  }
  if (joint === 3) {
    const stubble = smoothstep(-y, 0.478, 0.746) * smoothstep(z, 0.09, 0.57)
    const burn = bell(side - 0.575, 0.115) * bell(y + 0.066, 0.229) * smoothstep(z, 0.01, 0.47)
    const strands = 0.5 + 0.5 * Math.sin(83 * x + 41 * y + 9 * z + 6 * grain)
    const nape =
      (1 - smoothstep(z, -0.61, -0.096)) * smoothstep(y, -0.39 + 0.29 * side, -0.252 + 0.24 * side)
    const whiskers =
      front *
      smoothstep(side, 0.024, 0.068) *
      bell(side - 0.118, 0.106) *
      bell(y + 0.395 - 0.112 * x, 0.044)
    const temple = bell(side - 0.565, 0.115) * bell(y - 0.068, 0.157) * front
    const orbit = front * bell(side - 0.29, 0.133) * bell(y + 0.089, 0.078)
    tint
      .lerp(russet, 0.39 * cheek + 0.3 * wing)
      .lerp(ash, 0.29 * hollow + 0.27 * orbit + 0.13 * temple)
      .lerp(ink, (0.51 * stubble + 0.57 * burn + 0.77 * nape + 0.43 * whiskers) * (0.64 + 0.32 * strands))
      .multiplyScalar(0.78 + 0.36 * grain + 0.11 * bridge + 0.112 * brow - 0.26 * fold - 0.15 * socket)
  }
  p.applyMatrix4(a.b[28])
}

function coat(p, tint, art, i, joints, body, flesh, pin) {
  const joint = joints.getX(i),
    link = joints.getY(i)
  const { x, y, z } = p
  const { pelvis, theta, dip, yaw } = body
  const c = Math.cos(theta),
    s = Math.sin(theta)
  const h = c * (y - pelvis) + s * z - x * dip
  const d = c * z - s * (y - pelvis) + x * Math.sin(yaw)
  const side = Math.abs(x)
  const grain = fb(x * 49 + d * 19, h * 26 - d * 14)
  const bias = 0.5 + 0.5 * Math.sin(h * 157 + 61 * x + 3 * Math.sin(21 * d))
  // Carry the seam with the ribs during a step. The original waist
  // rotation dragged the inner sleeve across the left flank.
  const pit = bell(h - 0.373, 0.099) * smoothstep(side, 0.088, 0.148)
  const weight = joints.getZ(i) / 255
  const shoulder =
    (joint === 13 || joint === 16 ? 1 - weight : 0) + (link === 13 || link === 16 ? weight : 0)
  if (joint <= 3 || shoulder > 0) p.x += Math.sign(x) * (0.039 * shoulder - 0.014) * pit
  if (shoulder > 0 && joint === 1) joints.setX(i, 2)
  if (shoulder > 0 && link === 1) joints.setY(i, 2)
  if ((joint === 1 && link === 2) || (joint === 2 && link === 1)) {
    const waist = (joint === 1 ? 1 - weight : weight) * (1 - smoothstep(h, 0.173, 0.385))
    joints.setZ(i, Math.round(255 * (joint === 1 ? 1 - waist : waist)))
  }
  if (joint <= 3) {
    const front = smoothstep(d, 0.025, 0.108)
    const back = 1 - smoothstep(d, -0.108, -0.024)
    const collar = 0.567 + 0.24 * side - 0.049 * front
    const bare = smoothstep(h, collar + 0.011, collar + 0.036)
    const collarEdge = bell(h - collar, 0.017)
    const belt = bell(h - 0.139 + 0.048 * x, 0.024)
    const seam = front * bell(x + 0.075 - 0.19 * (h - 0.33), 0.014)
    const blade = back * bell(side - 0.088 - 0.21 * (h - 0.39), 0.061) * bell(h - 0.419, 0.101)
    const spine = back * bell(x + 0.009, 0.021) * bell(h - 0.328, 0.159)
    const fold = Math.sin(47 * x - 22 * h + 9 * d) * bell(h - 0.258 - 0.195 * side, 0.131)
    const drag = bell(h - 0.347 - 0.49 * x, 0.026) * smoothstep(x, -0.16, 0.121) * front
    const throat = bare * bell(side - 0.03 - 0.52 * (h - 0.59), 0.021) * front
    const nape = bare * bell(x, 0.024) * back
    const relief =
      (0.005 * throat -
        0.004 * nape +
        (0.01 * blade -
          0.004 * spine +
          0.004 * fold +
          0.005 * collarEdge +
          0.003 * belt +
          0.003 * seam -
          0.005 * drag) *
          (1 - bare)) *
      smoothstep(p.distanceTo(pin), 0.028, 0.068)
    const depth = smoothstep(d, -0.037, 0.037) * 2 - 1
    p.z += depth * c * relief
    p.y -= depth * s * relief
    tint
      .copy(wool)
      .lerp(thread, 0.11 * bias + 0.23 * grain + 0.29 * collarEdge + 0.17 * seam + 0.13 * blade)
      .lerp(ink, 0.6 * belt + 0.19 * spine)
      .lerp(flesh, bare * (0.71 + 0.16 * grain) + 0.11 * throat)
      .multiplyScalar(0.89 + 0.19 * grain - 0.22 * pit - 0.17 * drag - 0.29 * nape + 0.09 * fold)
    art.setXYZ(i, x + 0.47 * d, h, -0.38 * (1 - bare))
  } else if (joint <= 18 && link !== body.arms[0].finger) {
    const arm = body.arms[Number(joint >= 16)]
    const wrist = Math.hypot(x - arm.wrist[0], y - arm.wrist[1], z - arm.wrist[2])
    const elbow = Math.hypot(x - arm.elbow[0], y - arm.elbow[1], z - arm.elbow[2])
    const cuff = bell(wrist - 0.053, 0.016)
    const crease = bell(elbow - 0.049, 0.025) * bias
    tint
      .copy(wool)
      .lerp(thread, 0.28 * grain + 0.14 * bias)
      .lerp(ink, 0.54 * cuff + 0.24 * crease)
      .multiplyScalar(
        0.86 +
          0.23 * grain -
          0.25 * pit +
          0.14 * bell(elbow - 0.105, 0.073) * Math.sin(97 * elbow + 41 * x)
      )
    art.setXYZ(i, wrist, h, -0.38)
  } else if (joint >= 19 && joint <= 24) {
    const boot = 1 - smoothstep(y, 0.146 + 0.21 * z, 0.181 + 0.21 * z)
    const sole = 1 - smoothstep(y, 0.012, 0.025)
    tint
      .lerp(ink, 0.34 + 0.24 * grain)
      .lerp(ash, 0.13 * bias)
      .lerp(thread, boot * (0.09 + 0.11 * grain))
      .multiplyScalar(
        0.78 + 0.32 * grain - 0.37 * sole + 0.12 * bell(y - 0.512, 0.062) * Math.sin(y * 123 - 37 * z)
      )
  }
}

function fit(w, a, frame, pin) {
  const mesh = a.o.geometry.clone()
  const { position, color: pigment, joints, art } = mesh.attributes
  const keep = new Int32Array(position.count).fill(-1)
  const p = new Vector3(),
    tint = ink.clone(),
    flesh = color(skins[a.k])
  let count = 0
  let eyes = false
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i),
      link = joints.getY(i)
    tint.fromBufferAttribute(pigment, i)
    eyes ||= joint === 4
    const oldRim =
      joint === 3 &&
      rimPaint.some(
        (c) => Math.abs(c.r - tint.r) + Math.abs(c.g - tint.g) + Math.abs(c.b - tint.b) < 1e-6
      )
    const neck = joint === 3 && link === 2
    const oldHand = joint === frame.joint && link === a.body.arms[1].finger
    if (!joint || oldRim || (eyes && neck) || oldHand) continue
    keep[i] = count++
    p.fromBufferAttribute(position, i)
    if (joint >= 3 && joint <= 12 && !neck) face(p, tint, a, joint)
    else coat(p, tint, art, i, joints, a.body, flesh, pin)
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, tint.r, tint.g, tint.b)
  }
  const triangles = mesh.index.array
  const index = []
  for (let i = 0; i < triangles.length; i += 3) {
    const x = keep[triangles[i]],
      y = keep[triangles[i + 1]],
      z = keep[triangles[i + 2]]
    if (Math.min(x, y, z) >= 0) index.push(x, y, z)
  }
  for (const [name, source] of Object.entries(mesh.attributes)) {
    const attr = new BufferAttribute(
      new source.array.constructor(count * source.itemSize),
      source.itemSize,
      source.normalized
    )
    for (let i = 0; i < keep.length; i++) if (keep[i] >= 0) attr.copyAt(keep[i], source, i)
    mesh.setAttribute(name, attr)
  }
  mesh.setIndex(index)
  mesh.computeVertexNormals()
  const parts = [mesh, helmet(w, a), ...fist(w, a, frame)]
  const geometry = mergeGeometries(parts)
  geometry.sitter = a.body
  geometry.computeBoundingSphere()
  a.o.geometry = geometry
  for (const part of parts) part.dispose()
}

function pike(w, a) {
  const model = new Model(w, a.u, a.v, 'Пика · ' + a.o.name)
  const dye = ink.clone()
  const rows = w.cpu ? 13 : 25
  rings(
    model,
    rows,
    w.cpu ? 12 : 20,
    (i, angle) => [
      grip.radius * Math.sin(angle),
      0.063 + (1.947 * i) / (rows - 1),
      grip.radius * Math.cos(angle),
    ],
    (x, y, z) =>
      dye
        .copy(ink)
        .lerp(thread, 0.19 + 0.37 * fb(87 * x + 51 * z, 3.1 * y))
        .lerp(light, 0.077 * bell(y - grip.height, 0.139))
  )
  // The tip has to seat on the steep bank when the shaft leans across it.
  const shoe = [
    [-0.0036, 0],
    [-0.0014, 0.0014],
    [0.003, 0.0041],
    [0.017, 0.011],
    [0.063, 0.0189],
    [0.074, 0.019],
    [0.077, 0.0208],
    [0.082, 0.0208],
    [0.083, 0.017],
  ]
  rings(
    model,
    shoe.length,
    12,
    (i, angle) => {
      const [y, r] = shoe[i]
      return [r * Math.sin(angle), y, r * Math.cos(angle)]
    },
    (x, y, z) =>
      dye
        .copy(ink)
        .lerp(iron, 0.46 + 0.44 * fb(92 * x - 71 * z, 54 * y))
        .lerp(light, 0.25 * bell(y - 0.082, 0.003))
  )
  model.rod([0, 1.966, 0], [0, 2.128, 0], 0.021, 0.017, iron, 10)
  const outline = [
    [0.014, 2.089],
    [0.035, 2.136],
    [0.044, 2.177],
    [0.029, 2.235],
    [0.0008, 2.431],
  ]
  rings(
    model,
    outline.length,
    4,
    (row, angle) => {
      const [width, y] = outline[row]
      return [Math.sin(angle) * width, y, Math.cos(angle) * width * 0.35]
    },
    (x, y, z) =>
      dye.copy(iron).lerp(light, 0.14 + 0.36 * smoothstep(x + 1.5 * z + 0.09 * (y - 2.23), -0.048, 0.039))
  )
  return model.place(a.o.scale.y)
}

export function wolf(w, o, neighbor) {
  const a = o.actor
  const { b, body, character } = a
  const right = body.arms[1]
  const frame = handFrame(right)
  const pin = new Vector3(...character.pin)
  fit(w, a, frame, pin)

  const shaft = pike(w, a)
  const clasp = o.children.find((child) => child.name === 'Застёжка · ' + o.name)
  // The coat at the pin now follows the rib cage through the whole stride.
  bind(clasp.geometry, 2)
  const [period, at] = character.cue
  a.focusTarget = neighbor
  a.bank = w.ground
  o.rotation.y -= 0.43
  a.restYaw = -0.12
  a.restPitch = 0.074
  a.restTilt = 0.038
  a.restBend = 0.044
  a.elbowDirection = { '-1': [-0.74, -0.5, -0.51], 1: [0.76, -0.63, -0.32] }

  let listen = 0,
    tighten = 0,
    settle = 0,
    recoil = 0,
    ring = 0
  a.study = (t) => {
    const beat = cueOffset(t, character.cue, 1.8)
    const cycle = cueCycle(t + 1.8, period, at)
    const sample = cycle < 0 ? -1 : beat * character.rate * cueSpeed(a.id, cycle)
    const heard = cueOffset(t, neighbor.character.cue)
    const distance = o.position.distanceTo(neighbor.o.position)
    listen = pulse(heard, 0.52, 1.33, 2.04, 3.35) * (1 - smoothstep(distance, 6.5, 7.6))
    tighten = pulse(beat, -1.15, -0.32, 0.49, 1.77)
    settle = pulse(sample, 2.29, 3.07, 3.85, 4.57)
    // A late shrug follows the second metallic tick. The eyes move first.
    recoil = pulse(sample, 0.786, 1.124, 1.55, 2.39)
    const glance = pulse(heard, 0.31, 0.74, 0.79, 1.18) * listen
    // Plate and shaft respond to the four transients of the spatial chain take.
    ring =
      0.37 * pulse(sample, 0.237, 0.304, 0.347, 0.53) +
      0.52 * pulse(sample, 0.72, 0.802, 0.855, 0.985) +
      0.66 * pulse(sample, 2.064, 2.151, 2.205, 2.351) +
      pulse(sample, 3.705, 3.806, 3.86, 4.025)
    return {
      fix: Math.max(0.94 * listen, 0.82 * pulse(beat, -1.21, -0.37, 0.65, 1.79)),
      yaw: -0.097 * listen + 0.096 * settle + 0.048 * recoil,
      pitch: 0.091 * listen - 0.048 * tighten + 0.077 * settle,
      tilt: -0.065 * listen + 0.043 * settle - 0.026 * recoil,
      incline: 0.038 * tighten - 0.02 * settle - 0.024 * recoil,
      brow: 0.22 * listen - 0.3 * tighten,
      squint: 0.16 * listen + 0.34 * tighten,
      smile: -0.28 * tighten + 0.12 * settle + 0.126 * recoil,
      part: 0.173 * tighten + 0.083 * ring + 0.081 * listen,
      blink: 0.42 * glance + 0.31 * pulse(sample, 3.583, 3.815, 3.881, 4.091),
      breath: 0.34 * tighten - 0.26 * settle,
      leftCurl: 0.22 * tighten - 0.12 * settle - 0.157 * listen + 0.058 * recoil,
    }
  }

  const up = new Vector3(0, 1, 0),
    side = new Vector3(1, 0, 0),
    forward = new Vector3(0, 0, 1)
  const rest = new Quaternion().setFromUnitVectors(frame.axis, new Vector3(0.022, 1, 0.045).normalize())
  const turn = new Quaternion(),
    tilt = new Quaternion()
  const point = frame.point(grip.length, 0, grip.depth)
  const contact = new Vector3(),
    axis = new Vector3(),
    base = new Vector3(),
    target = new Vector3()
  const anchor = new Vector3(),
    pivotOffset = new Vector3()
  const lift = () => 0.004 + 0.103 * (a.stride?.weight ?? 0) * o.scale.y
  function readGrip(hand) {
    contact.copy(point).applyMatrix4(hand).applyMatrix4(o.matrixWorld)
    axis.copy(frame.axis).transformDirection(hand).transformDirection(o.matrixWorld)
    base.copy(contact).addScaledVector(axis, -grip.height * shaft.scale.y)
  }
  a.carry = (d, wrist, hand) => {
    const stride = a.stride?.weight ?? 0
    const room = (1 - 0.62 * (a.tuck ?? 0)) * (1 - 0.7 * stride)
    if (d < 0) {
      pivot(
        hand,
        b[2],
        wrist,
        -0.057 - 0.26 * tighten * room - 0.32 * (a.stride?.swing ?? 0),
        0.137 * listen - 0.102 * recoil,
        0.13 * tighten - 0.083 * listen,
        -0.034 - 0.037 * stride + 0.017 * tighten * room,
        0.022 * stride + (0.076 * tighten + 0.022 * listen + 0.027 * recoil) * room,
        (0.062 * tighten + 0.031 * listen) * room
      )
      return
    }
    turn
      .setFromAxisAngle(side, 0.089 * stride + (0.046 * tighten - 0.031 * settle) * room)
      .multiply(rest)
      .premultiply(tilt.setFromAxisAngle(forward, -0.047 - 0.035 * tighten * room - 0.012 * ring))
    target.copy(frame.wrist)
    target.x += 0.048 + 0.013 * tighten * room
    target.z += 0.016 + (-0.041 * tighten + 0.027 * settle + 0.017 * recoil) * room
    target.sub(contact.copy(frame.wrist).applyQuaternion(turn))
    hand.makeRotationFromQuaternion(turn).setPosition(target)
    readGrip(hand)
    hand.elements[13] += (terrainY(a.bank, base.x, base.z) + lift() - base.y) / o.scale.y
  }
  function place() {
    // Re-read the grip after clearance. Slide the ferrule along the same axis.
    readGrip(b[frame.joint])
    const footing = lift()
    for (let i = 0; i < 5; i++) {
      const dy = terrainY(a.bank, base.x, base.z) + footing - base.y
      base.addScaledVector(axis, dy / axis.y)
    }
    shaft.position.copy(base)
    shaft.quaternion.setFromUnitVectors(up, axis)
    shaft.updateMatrixWorld(true)
    anchor.copy(pin).applyMatrix4(b[2])
    clasp.quaternion.setFromAxisAngle(up, 0.24 * ring)
    clasp.position.copy(anchor).sub(pivotOffset.copy(anchor).applyQuaternion(clasp.quaternion))
    clasp.updateMatrixWorld(true)
  }
  o.updateMatrixWorld(true)
  a.carry(1, right.wrist, b[frame.joint])
  place()
  shaft.visible = false
  ;(w.afterHands ??= []).push(() => {
    shaft.visible = o.visible
    place()
  })
}
