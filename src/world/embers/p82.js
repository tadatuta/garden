import { nativePalm } from '../nativeHand.js'
import { supporting } from '../cast.js'
import { cueSpeed } from '../events.js'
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

const { euclideanModulo, smoothstep } = MathUtils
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
    rows,
    sides,
    (row, angle) => {
      const z = Math.cos(angle),
        x = Math.sin(angle)
      const rim = 0.289 + 0.245 * z + 0.066 * bell(z - 0.51, 0.29) - 0.014 * x
      const rise = Math.max(0, row - 3) / (rows - 4)
      const tilt = 0.5 * Math.PI * rise
      const plane = 0.014 * Math.cos(6 * angle - 0.5) + 0.006 * Math.sin(17 * angle + 5 * rise)
      const fold = [0.916, 1.005, 1.027, 1][row] ?? 1
      const radius = Math.cos(tilt) ** 0.78 * (fold + plane)
      const hem = [0.018, -0.038, -0.024, 0][row] ?? 0
      const ridge = 0.052 * bell(x, 0.18) * Math.sin(Math.PI * rise) * Math.max(0, z)
      return [
        0.889 * x * radius - 0.037 * rise,
        rim + (1.153 - rim) * Math.sin(tilt) + hem + ridge,
        (0.95 + 0.09 * Math.max(0, z)) * z * radius - 0.111 - 0.139 * rise,
      ]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      const grain = fb(22 * x - 7 * z, 30 * y + 11 * z)
      const glint = bell(y - 0.59 + 0.43 * x, 0.115) * smoothstep(z, -0.27, 0.22)
      const scratch = bell(y - 0.71 - 0.59 * x, 0.027) * bell(x + 0.41, 0.21)
      return tint
        .copy(ink)
        .lerp(iron, 0.42 + 0.46 * grain)
        .lerp(light, 0.26 * glint * grain + 0.32 * scratch + (row === 2 ? 0.25 * grain : 0))
        .multiplyScalar(row === 0 ? 0.62 : 1)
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
    [0.057, 0.003, -0.003, 0.038, 0.019],
    [0.077, 0.002, 0.001, 0.036, 0.015],
    [0.094, 0.001, 0.005, 0.022, 0.006],
  ]
  sweep(
    model,
    palm.map(([l, h, d, width, depth]) => [...frame.point(l, h, d), width, depth]),
    (x, y, z) => tint.copy(flesh).lerp(russet, 0.18 + 0.24 * fb(43 * x + 9 * z, 55 * y - 13 * x)),
    w.cpu ? 12 : 20,
    frame.inward.toArray()
  )
  nativePalm(model.shapes.at(-1), supporting(), w.cpu ? 12 : 20)
  const back = frame.inward.clone().negate().toArray()
  for (let i = 0; i < 4; i++) {
    digit(
      model,
      (t) => {
        const angle = -1.9 + (3.63 - 0.12 * i) * t
        const radius = grip.radius + 0.007 + 0.006 * (1 - t) ** 2
        return frame
          .point(
            grip.length + radius * Math.cos(angle),
            (1.5 - i) * 0.0183 + 0.004 * t,
            grip.depth + radius * Math.sin(angle)
          )
          .toArray()
      },
      0.011 - 0.00058 * i,
      skin,
      back,
      0.86,
      1,
      i + 1
    )
  }
  digit(
    model,
    (t) =>
      frame
        .point(
          0.022 + 0.041 * t + 0.021 * t ** 3,
          0.021 + 0.027 * Math.sin(1.45 * t) + 0.005 * t,
          0.005 + 0.052 * t
        )
        .toArray(),
    0.0153,
    skin,
    back,
    0.86,
    1,
    0
  )
  return model.shapes.map((g) => finish(g, frame.joint))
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
  if (joint === 3 || joint >= 10) {
    p.y += 0.056 * sneer
    p.z += 0.049 * cheek - 0.027 * hollow + 0.061 * bridge + 0.022 * wing
    p.x += Math.sign(x) * (0.04 * jaw + 0.013 * cheek)
  }
  if (joint === 3) {
    const stubble = smoothstep(-y, 0.478, 0.746) * smoothstep(z, 0.09, 0.57)
    const burn = bell(side - 0.575, 0.115) * bell(y + 0.066, 0.229) * smoothstep(z, 0.01, 0.47)
    const strands = 0.5 + 0.5 * Math.sin(83 * x + 41 * y + 9 * z)
    const orbit = front * bell(side - 0.29, 0.133) * bell(y + 0.089, 0.078)
    tint
      .lerp(russet, 0.39 * cheek + 0.3 * wing)
      .lerp(ash, 0.29 * hollow + 0.27 * orbit)
      .lerp(ink, (0.43 * stubble + 0.51 * burn) * (0.5 + 0.5 * strands))
      .multiplyScalar(0.83 + 0.31 * grain + 0.11 * bridge)
  }
  p.applyMatrix4(a.b[28])
}

function coat(p, tint, art, i, joint, body, flesh, pin) {
  const { x, y, z } = p
  const { pelvis, theta, dip, yaw } = body
  const c = Math.cos(theta),
    s = Math.sin(theta)
  const h = c * (y - pelvis) + s * z - x * dip
  const d = c * z - s * (y - pelvis) + x * Math.sin(yaw)
  const side = Math.abs(x)
  const grain = fb(x * 49 + d * 19, h * 26 - d * 14)
  const bias = 0.5 + 0.5 * Math.sin(h * 157 + 61 * x + 3 * Math.sin(21 * d))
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
    const relief =
      (0.009 * blade - 0.003 * spine + 0.004 * fold + 0.005 * collarEdge + 0.003 * belt) *
      (1 - bare) *
      smoothstep(p.distanceTo(pin), 0.028, 0.068)
    p.z += Math.sign(d) * c * relief
    p.y -= Math.sign(d) * s * relief
    tint
      .copy(wool)
      .lerp(thread, 0.11 * bias + 0.23 * grain + 0.29 * collarEdge + 0.17 * seam + 0.13 * blade)
      .lerp(ink, 0.6 * belt + 0.19 * spine)
      .lerp(flesh, bare * (0.77 + 0.16 * grain))
    art.setXYZ(i, x + 0.47 * d, h, -0.38 * (1 - bare))
  } else if (joint === 13 || joint === 14 || joint === 16 || joint === 17) {
    const arm = body.arms[Number(joint >= 16)]
    const wrist = Math.hypot(x - arm.wrist[0], y - arm.wrist[1], z - arm.wrist[2])
    const elbow = Math.hypot(x - arm.elbow[0], y - arm.elbow[1], z - arm.elbow[2])
    const cuff = bell(wrist - 0.053, 0.016)
    const crease = bell(elbow - 0.049, 0.025) * bias
    tint
      .copy(wool)
      .lerp(thread, 0.28 * grain + 0.14 * bias)
      .lerp(ink, 0.54 * cuff + 0.24 * crease)
    art.setXYZ(i, wrist, h, -0.38)
  } else if (joint >= 19 && joint <= 24) {
    tint.lerp(ink, 0.34 + 0.24 * grain).lerp(ash, 0.17 * bias)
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
    if (!joint || oldRim || (eyes && neck) || joint === frame.joint) continue
    keep[i] = count++
    p.fromBufferAttribute(position, i)
    if (joint >= 3 && joint <= 12 && !neck) face(p, tint, a, joint)
    else coat(p, tint, art, i, joint, a.body, flesh, pin)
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
  model.rod(
    [0, 0.063, 0],
    [0, 2.01, 0],
    grip.radius,
    grip.radius,
    (x, y, z) => dye.copy(ink).lerp(thread, 0.19 + 0.38 * fb(87 * x + 51 * z, 5 * y)),
    w.cpu ? 12 : 20
  )
  model.rod([0, 0, 0], [0, 0.082, 0], 0.008, 0.02, iron, 10)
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
  const [period, at] = character.cue
  const [neighborPeriod, neighborAt] = neighbor.character.cue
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
    ring = 0
  a.study = (t) => {
    const since = t - at
    const beat = euclideanModulo(since + 1.8, period) - 1.8
    const cycle = Math.floor(since / period)
    const sample = cycle < 0 ? -1 : beat * character.rate * cueSpeed(a.id, cycle)
    const heard = euclideanModulo(t - neighborAt, neighborPeriod)
    const distance = o.position.distanceTo(neighbor.o.position)
    listen = pulse(heard, 0.52, 1.33, 2.04, 3.35) * (1 - smoothstep(distance, 6.5, 7.6))
    tighten = pulse(beat, -1.15, -0.32, 0.49, 1.77)
    settle = pulse(sample, 2.29, 3.07, 3.85, 4.57)
    // Plate and shaft respond to the four transients of the spatial chain take.
    ring =
      0.37 * pulse(sample, 0.237, 0.304, 0.347, 0.53) +
      0.52 * pulse(sample, 0.72, 0.802, 0.855, 0.985) +
      0.66 * pulse(sample, 2.064, 2.151, 2.205, 2.351) +
      pulse(sample, 3.705, 3.806, 3.86, 4.025)
    return {
      fix: Math.max(0.94 * listen, 0.82 * pulse(beat, -1.21, -0.37, 0.65, 1.79)),
      yaw: -0.071 * listen + 0.096 * settle,
      pitch: 0.091 * listen - 0.048 * tighten + 0.077 * settle,
      tilt: -0.065 * listen + 0.043 * settle,
      incline: 0.038 * tighten - 0.02 * settle,
      brow: 0.22 * listen - 0.3 * tighten,
      squint: 0.16 * listen + 0.34 * tighten,
      smile: -0.28 * tighten + 0.12 * settle,
      part: 0.14 * tighten + 0.092 * ring,
      blink: 0.31 * pulse(sample, 3.583, 3.815, 3.881, 4.091),
      breath: 0.34 * tighten - 0.26 * settle,
      leftCurl: 0.22 * tighten - 0.12 * settle,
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
        0.09 * listen,
        0.13 * tighten,
        -0.026 + 0.025 * tighten * room,
        0.076 * tighten * room,
        0.062 * tighten * room
      )
      return
    }
    turn
      .setFromAxisAngle(side, 0.089 * stride + (0.046 * tighten - 0.031 * settle) * room)
      .multiply(rest)
      .premultiply(tilt.setFromAxisAngle(forward, -0.047 - 0.035 * tighten * room - 0.012 * ring))
    target.copy(frame.wrist)
    target.x += 0.048 + 0.013 * tighten * room
    target.z += 0.016 - 0.041 * tighten * room + 0.027 * settle * room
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
