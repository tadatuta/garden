import { nativePalm } from '../nativeHand.js'
import { supporting } from '../cast.js'
import { cueSpeed } from '../events.js'
import { BufferAttribute, MathUtils, Object3D, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { color, fb } from '../../paint.js'
import { Model, gold, teal } from '../art.js'
import { digit, hand } from '../extremities.js'
import { terrainY } from '../grove.js'
import { skins } from '../portrait.js'
import { bind, pivot, pulse } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const profile = {
  name: 'Копейщик ищет лазейку',
  build: [0.53, 0.61, 0.87, 0.35],
  face: [0.54, 0.08, -0.37, -0.34, 0.28, 0.34, -0.62, 0.43],
  tones: [-0.34, 0.69, 0.87, 0.57, -0.21],
  cloth: 0x233637,
  metal: 'iron',
  cut: 'leaf',
  look: 0.67,
  pitch: -0.21,
  brace: 0.26,
  voice: 'sigh',
  rate: 1.191,
  breath: 3.07,
}
export default profile

const { smoothstep, euclideanModulo } = MathUtils
const ink = color(0x201b1c)
const blue = color(0x293a3b)
const seam = color(0x777264)
const leather = color(0x594031)
const steel = color(0x4b5051)
const highlight = color(0xbfc4bc)
const rust = color(0x925239)
const ochre = color(0xcb8c5c)
const originalTrim = [color(gold), color(teal)]
const bell = (x, r) => Math.exp(-((x / r) ** 2))
const shaftRadius = 0.0165

function part(g, joint, surface) {
  const art = new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, surface)
  g.setAttribute('art', art)
  return bind(g, joint)
}

// The shell flares in profile and closes under its own rim. A slanting
// highlight follows the face of the iron and breaks at the turned edge.
function cap(w, a) {
  const model = new Model(w, a.u, a.v, '')
  const rows = w.cpu ? 15 : 27
  const sides = w.cpu ? 36 : 70
  const tint = steel.clone()
  const shell = rings(
    model,
    rows,
    sides,
    (row, angle) => {
      const x = Math.sin(angle),
        z = Math.cos(angle)
      const edge = 0.205 + 0.273 * z - 0.054 * x + 0.029 * bell(x, 0.47) * Math.max(0, z)
      const rise = Math.max(0, row - 3) / (rows - 4)
      const angleUp = rise * Math.PI * 0.5
      const hammer = 0.012 * Math.sin(7 * angle + 3 * rise) + 0.007 * Math.cos(17 * angle - 4 * rise)
      const flare = [0.947, 1.012, 1.021, 1][row] ?? 1
      const round = Math.max(0.0006, Math.cos(angleUp) ** 0.79) * (flare + hammer)
      const ridge = 0.042 * bell(x + 0.04, 0.16) * Math.sin(Math.PI * rise) * Math.max(0, z)
      return [
        0.909 * x * round - 0.083 * rise,
        edge + (1.215 - edge) * Math.sin(angleUp) + ([0.006, -0.032, -0.014, 0][row] ?? 0) + ridge,
        (0.964 + 0.113 * Math.max(0, z)) * z * round - 0.106 - 0.15 * rise,
      ]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      const worn = fb(13 * x - 4 * y, 30 * y + 17 * z)
      const patch = bell(x - 0.34, 0.28) * bell(y - 0.623 + x * 0.27, 0.22) * smoothstep(z, 0.13, 0.39)
      const stria = bell(y - 0.72 - 0.43 * x, 0.043) * bell(x - 0.46, 0.23)
      return tint
        .copy(ink)
        .lerp(steel, 0.66 + 0.31 * worn)
        .lerp(highlight, patch * (0.17 + 0.42 * worn) + 0.29 * stria + (row === 2 ? 0.15 * worn : 0))
        .lerp(leather, 0.19 * bell(y - 0.289, 0.13) * worn)
        .multiplyScalar(row === 0 ? 0.63 : 1)
    }
  )
  return part(shell, 3, -0.4).applyMatrix4(a.b[28])
}

function graspFrame(arm) {
  const wrist = new Vector3(...arm.wrist)
  const along = wrist
    .clone()
    .sub(new Vector3(...arm.elbow))
    .normalize()
  const inward = new Vector3(-1, 0, 0.17)
  inward.addScaledVector(along, -inward.dot(along)).normalize()
  const axis = new Vector3().crossVectors(inward, along).normalize()
  const at = (l, h, d) =>
    wrist.clone().addScaledVector(along, l).addScaledVector(axis, h).addScaledVector(inward, d)
  return { wrist, inward, axis, at, point: at(0.084, 0, 0.032), joint: arm.id + 2 }
}

function hands(w, a, frame) {
  const model = new Model(w, a.u, a.v, '')
  const skin = skins[a.k],
    tint = color(skin),
    base = tint.clone()
  const palm = [
    [-0.02, 0, 0, 0.019, 0.018],
    [0.002, 0, 0, 0.024, 0.02],
    [0.026, -0.002, -0.002, 0.029, 0.019],
    [0.05, 0, -0.005, 0.035, 0.018],
    [0.069, 0.002, -0.002, 0.037, 0.015],
    [0.081, 0.002, 0.002, 0.034, 0.011],
    [0.094, 0.001, 0.003, 0.025, 0.003],
  ]
  sweep(
    model,
    palm.map(([l, h, d, r, z]) => [...frame.at(l, h, d), r, z]),
    (x, y, z) => tint.copy(base).lerp(rust, 0.16 + 0.24 * fb(39 * x + 16 * z, 56 * y + 17 * z)),
    w.cpu ? 12 : 24,
    frame.inward.toArray()
  )
  nativePalm(model.shapes.at(-1), supporting(), w.cpu ? 12 : 24)
  const back = frame.inward.clone().negate().toArray()
  for (let i = 0; i < 4; i++) {
    digit(
      model,
      (t) => {
        const turn = -1.95 + (3.87 - 0.16 * i) * t
        const radius = shaftRadius + 0.007 + 0.008 * (1 - t) ** 2
        return frame
          .at(
            0.084 + radius * Math.cos(turn),
            (1.5 - i) * 0.0181 - 0.004 * t,
            0.032 + radius * Math.sin(turn)
          )
          .toArray()
      },
      0.0115 - 0.00073 * i,
      skin,
      back,
      0.86,
      1,
      i + 1
    )
  }
  digit(
    model,
    (t) => frame.at(0.025 + 0.069 * t, 0.02 + 0.032 * Math.sin(1.86 * t), 0.008 + 0.042 * t).toArray(),
    0.0146,
    skin,
    back,
    0.86,
    1,
    0
  )
  const shell = model.shapes.map((g) => part(g, frame.joint, 0))
  model.shapes.length = 0
  const { elbow, wrist, d, id, finger } = a.body.arms[0]
  hand(model, elbow, wrist, d, skin, false, 0.42, 0.49)
  for (const g of model.shapes) {
    part(g, id + 2, 0)
    bind(g, id + 2, finger, (x, y, z) =>
      smoothstep(Math.hypot(x - wrist[0], y - wrist[1], z - wrist[2]), 0.09, 0.155)
    )
    shell.push(g)
  }
  return shell
}

function face(p, tint, headSpace, headBind, joint) {
  const { x, y, z } = headSpace
  const side = Math.abs(x)
  const front = smoothstep(z, 0.26, 0.64)
  const orbit = front * bell(side - 0.281, 0.141) * bell(y + 0.043 + 0.2 * x, 0.089)
  const cheek = front * bell(side - 0.405 - 0.11 * y, 0.129) * bell(y + 0.174 + 0.21 * x, 0.095)
  const hollow = smoothstep(z, 0.09, 0.64) * bell(side - 0.437, 0.154) * bell(y + 0.397 + 0.11 * x, 0.142)
  const nose = front * bell(x + 0.019 + 0.15 * y, 0.105) * bell(y + 0.179, 0.171)
  const chin = front * bell(x + 0.018, 0.235) * bell(y + 0.671, 0.096)
  if (joint === 3 || joint >= 10) {
    headSpace.x += Math.sign(x) * (0.084 * cheek - 0.067 * hollow) - 0.046 * nose
    headSpace.z += 0.086 * cheek - 0.079 * hollow + 0.09 * nose + 0.065 * chin
    headSpace.y -= 0.044 * chin + 0.033 * nose
    p.copy(headSpace).applyMatrix4(headBind)
  }
  const pigment = fb(33 * x + 9 * z, 17 * y - 6 * z)
  if (joint === 3) {
    const beard = smoothstep(-y, 0.49, 0.83) * smoothstep(side + 0.44 * z, 0.19, 0.52)
    tint
      .lerp(ochre, 0.31 * cheek + 0.19 * nose)
      .lerp(rust, 0.16 * cheek + 0.22 * orbit + 0.19 * pigment)
      .lerp(ink, 0.28 * orbit + 0.23 * hollow + beard * (0.29 + 0.24 * pigment))
  } else if (joint === 4 || joint === 5) tint.lerp(steel, 0.21)
  else if (joint >= 10) tint.lerp(rust, 0.17 + 0.24 * pigment)
}

function cloth(p, tint, art, i, a, pin, flesh) {
  const { pelvis, theta, yaw, dip } = a.body
  const { x, y, z } = p
  const c = Math.cos(theta),
    s = Math.sin(theta)
  const height = c * (y - pelvis) + s * z - x * dip
  const depth = c * z - s * (y - pelvis) + x * Math.sin(yaw)
  const grain = fb(42 * x + 12 * depth, 36 * height - 13 * depth)
  const nap = 0.5 + 0.5 * Math.sin(height * 164 + 61 * x + 2 * Math.sin(19 * depth))
  const front = smoothstep(depth, 0.027, 0.109)
  const back = 1 - smoothstep(depth, -0.113, -0.028)
  const side = Math.abs(x)
  const collar = 0.542 + 0.25 * side - 0.064 * front
  const neck = smoothstep(height - collar, 0.009, 0.039)
  const hem = bell(height - collar, 0.014)
  const belt = height - 0.154 + 0.104 * x
  const welt = 1 - smoothstep(Math.abs(belt), 0.016, 0.026)
  const weltEdge = bell(belt - 0.017, 0.009)
  const skirt = height + 0.039 + 0.09 * x + 0.007 * Math.sin(22 * depth + 11 * x)
  const edge = bell(skirt, 0.016)
  const hose = 1 - smoothstep(skirt, -0.036, 0.013)
  const closing = front * bell(x + 0.048 + 0.09 * Math.sin(5.3 * height), 0.017)
  const blade = back * bell(side - 0.092 - 0.37 * (height - 0.423), 0.057) * bell(height - 0.421, 0.117)
  const spine = back * bell(x - 0.005, 0.024) * bell(height - 0.31, 0.166)
  const gather = bell(height - 0.224 - 0.17 * side, 0.09) * Math.sin(55 * x + 17 * height - 6 * depth)
  const flank = bell(side - 0.155, 0.126) * bell(height - 0.202, 0.16)
  const relief =
    (0.013 * blade -
      0.006 * spine +
      0.005 * gather +
      0.005 * hem +
      0.004 * closing +
      0.006 * welt +
      0.008 * edge) *
    (1 - neck) *
    smoothstep(p.distanceTo(pin), 0.03, 0.073)
  p.z += Math.sign(depth) * relief * c
  p.y -= Math.sign(depth) * relief * s
  tint
    .copy(ink)
    .lerp(blue, 0.69 + 0.27 * grain)
    .lerp(seam, 0.11 * nap + 0.15 * hem + 0.15 * blade + 0.1 * Math.max(0, gather) + 0.08 * edge)
    .lerp(ink, 0.18 * flank + 0.29 * spine + 0.23 * closing)
    .lerp(steel, 0.29 * hose)
    .lerp(leather, 0.94 * welt)
    .lerp(seam, 0.28 * weltEdge * (0.42 + grain * 0.58))
    .lerp(flesh, neck * (0.81 + 0.19 * grain))
  art.setXYZ(i, x + depth * 0.56, height, -0.39 + 0.33 * neck)
}

function sleeve(p, tint, art, i, arm) {
  const wrist = Math.hypot(p.x - arm.wrist[0], p.y - arm.wrist[1], p.z - arm.wrist[2])
  const elbow = Math.hypot(p.x - arm.elbow[0], p.y - arm.elbow[1], p.z - arm.elbow[2])
  const grain = fb(p.x * 58 + p.y * 17, p.z * 59 - 11 * p.y)
  const folds = bell(elbow - 0.049, 0.039) * (0.5 + 0.5 * Math.sin(wrist * 176 + 44 * p.z))
  const hem = bell(wrist - 0.031, 0.012)
  tint
    .copy(blue)
    .lerp(seam, 0.28 * grain + 0.17 * hem)
    .lerp(ink, 0.39 * folds + 0.18 * hem)
  art.setXYZ(i, p.x + p.y * 0.4, p.z + p.y * 0.35, -0.37)
}

function fit(w, a, frame) {
  const mesh = a.o.geometry.clone()
  const { position, color: pigment, joints, art } = mesh.attributes
  const keep = new Int32Array(position.count).fill(-1)
  const p = new Vector3(),
    head = new Vector3(),
    pin = new Vector3(...a.character.pin),
    tint = ink.clone(),
    flesh = color(skins[a.k]).lerp(rust, 0.13)
  const { arms, legs } = a.body
  const bootTop = (legs[0].ankle[1] + legs[1].ankle[1]) * 0.5 + 0.146
  let count = 0,
    features = false
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i),
      link = joints.getY(i)
    tint.fromBufferAttribute(pigment, i)
    // The guard template includes a fixed spear and gilt helmet. Keep the
    // neck (before expression meshes) but remove longer locks under the cap.
    const neck = joint === 3 && link === 2 && !features
    features ||= joint === 4
    if (
      joint === 0 ||
      joint === 15 ||
      joint === frame.joint ||
      (joint === 3 &&
        (originalTrim.some(
          (c) => Math.abs(tint.r - c.r) + Math.abs(tint.g - c.g) + Math.abs(tint.b - c.b) < 1e-6
        ) ||
          (link === 2 && !neck)))
    )
      continue
    keep[i] = count++
    p.fromBufferAttribute(position, i)
    if (joint >= 3 && joint <= 12 && !neck)
      face(p, tint, head.copy(p).applyMatrix4(a.b[29]), a.b[28], joint)
    else if (joint <= 3) cloth(p, tint, art, i, a, pin, flesh)
    else if (joint >= 13 && joint <= 17) sleeve(p, tint, art, i, arms[Number(joint >= 16)])
    else if (joint >= 19 && joint <= 24) {
      const grain = fb(p.x * 55 + 9 * p.y, p.z * 49 - 23 * p.y)
      const cuff = bell(p.y - bootTop, 0.016)
      const seamLine =
        bell(p.x - legs[Number(joint >= 22)].ankle[0], 0.013) * smoothstep(p.z, 0.02, 0.077)
      tint.copy(ink).lerp(leather, 0.24 * grain + 0.42 * cuff + 0.18 * seamLine)
      tint.lerp(steel, 0.23 * smoothstep(p.y, bootTop - 0.038, bootTop + 0.005))
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, tint.r, tint.g, tint.b)
  }
  const index = []
  const triangles = mesh.index.array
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
  const eyelidNormals = mesh.attributes.normal.clone()
  mesh.computeVertexNormals()
  const { joints: fitted, normal } = mesh.attributes
  for (let i = 0; i < count; i++) {
    const link = fitted.getY(i)
    if (fitted.getX(i) === 3 && (link === 7 || link === 8)) normal.copyAt(i, eyelidNormals, i)
  }
  const parts = [mesh, cap(w, a), ...hands(w, a, frame)]
  const geometry = mergeGeometries(parts)
  geometry.sitter = a.body
  geometry.computeBoundingSphere()
  a.o.geometry = geometry
  for (const item of parts) item.dispose()
}

function pike(w, a) {
  const model = new Model(w, a.u, a.v, 'Пика · ' + a.o.name)
  const tint = ink.clone()
  const rows = w.cpu ? 17 : 42
  rings(
    model,
    rows,
    w.cpu ? 10 : 21,
    (row, angle) => {
      const t = row / (rows - 1)
      const r = shaftRadius * (1.034 - t * 0.057)
      return [r * Math.sin(angle), 0.039 + 1.977 * t, r * Math.cos(angle)]
    },
    (x, y, z) => {
      const grain = fb(184 * x + 217 * z + 0.8 * Math.sin(y * 6.7), 2.8 * y)
      const polish = bell(y - 1.154, 0.166) * (0.52 + grain * 0.48)
      return tint
        .copy(ink)
        .lerp(leather, 0.21 + 0.57 * grain)
        .lerp(seam, 0.22 * polish)
    }
  )
  model.rod([0, 0, 0], [0, 0.098, 0], 0.012, 0.018, steel, 10)
  model.rod([0, 1.943, 0], [0, 2.074, 0], 0.019, 0.017, steel, 10)
  const outline = [
    [0.015, 2.035],
    [0.025, 2.088],
    [0.036, 2.139],
    [0.028, 2.176],
    [0.0008, 2.32],
  ]
  rings(
    model,
    outline.length,
    4,
    (row, angle) => {
      const [width, y] = outline[row]
      return [width * Math.sin(angle), y, width * 0.34 * Math.cos(angle)]
    },
    (x, y, z) => tint.copy(steel).lerp(highlight, 0.19 + 0.45 * smoothstep(x - z, -0.024, 0.043))
  )
  return model.place(a.o.scale.y)
}

export function gapGuard(w, o) {
  const a = o.actor
  const { b, body, character } = a
  const frame = graspFrame(body.arms[1])
  fit(w, a, frame)

  const shaft = pike(w, a)
  const [period, at] = character.cue
  const mouth = new Vector3(0, -0.49, 0.73).applyMatrix4(b[28])
  const throat = new Object3D()
  throat.name = o.name + ' · выдох'
  o.add(throat)
  a.breathSource = {
    anchor: throat,
    name: character.voice,
    cue: character.cue,
    pitch: character.rate,
    gain: 0.067,
  }
  const gap = new Vector3(0.62, 0, 1.54).applyQuaternion(o.quaternion).add(o.position)
  gap.y = terrainY(w.ground, gap.x, gap.z) + 0.57
  a.focusTarget = gap
  a.restYaw = 0.17
  a.restPitch = 0.117
  a.restTilt = -0.054
  a.restBend = 0.057
  a.elbowDirection = { '-1': [-0.65, -0.43, -0.68], 1: [0.63, -0.68, -0.51] }
  let examine = 0,
    brace = 0,
    release = 0,
    brush = 0
  a.study = (t) => {
    const beat = euclideanModulo(t - at + 2.3, period) - 2.3
    const cycle = Math.floor((t - at) / period)
    const sample = beat * character.rate * cueSpeed(a.id, cycle)
    examine = pulse(beat, -2.12, -0.99, 0.45, 2.05)
    brace = pulse(beat, -1.49, -0.58, 0.16, 0.92)
    release = pulse(sample, 0.079, 0.329, 0.73, 1.28)
    brush = pulse(beat, 1.27, 1.61, 1.83, 2.42)
    return {
      fix: 0.91 * examine,
      yaw: -0.14 * examine + 0.053 * brush,
      pitch: 0.098 * brace - 0.06 * release,
      tilt: -0.069 * examine + 0.032 * release,
      incline: 0.044 * brace - 0.041 * release,
      brow: -0.3 * brace + 0.15 * release,
      squint: 0.34 * examine - 0.2 * release,
      smile: -0.17 * brace,
      blink: 0.662 * pulse(sample, 0.097, 0.66, 0.695, 1.261),
      breath: 0.381 * brace - 0.289 * release,
      leftCurl: 0.21 * brush - 0.24 * examine,
    }
  }

  const up = new Vector3(0, 1, 0),
    side = new Vector3(1, 0, 0),
    forward = new Vector3(0, 0, 1)
  const rest = new Quaternion().setFromUnitVectors(frame.axis, new Vector3(0.07, 1, -0.057).normalize())
  const turn = new Quaternion(),
    roll = new Quaternion()
  const contact = new Vector3(),
    axis = new Vector3(),
    foot = new Vector3(),
    wristTarget = new Vector3()
  const lift = () => 0.004 + 0.097 * (a.stride?.weight ?? 0) * o.scale.y
  function readGrip(hand) {
    contact.copy(frame.point).applyMatrix4(hand).applyMatrix4(o.matrixWorld)
    axis.copy(frame.axis).transformDirection(hand).transformDirection(o.matrixWorld)
    foot.copy(contact).addScaledVector(axis, -1.151 * shaft.scale.y)
  }
  a.carry = (d, wrist, hand) => {
    const stride = a.stride?.weight ?? 0
    const room = (a.room ?? 1) * (1 - 0.72 * stride)
    if (d < 0) {
      // The empty hand starts low, fingers forward. It rises and opens
      // as he inclines, then folds back toward the seam of his coat.
      pivot(
        hand,
        b[2],
        wrist,
        -0.078 - 0.47 * examine * room - 0.24 * (a.stride?.swing ?? 0),
        -0.19 + 0.11 * brush * room,
        -0.083 - 0.24 * examine * room,
        -0.044 - 0.063 * examine * room + 0.016 * brush,
        0.072 + 0.136 * examine * room,
        0.014 + 0.11 * examine * room - 0.017 * brush
      )
      return
    }
    turn
      .setFromAxisAngle(side, 0.046 * stride + (0.041 * brace - 0.036 * release) * room)
      .multiply(rest)
      .premultiply(roll.setFromAxisAngle(forward, -0.032 * examine * room + 0.022 * brush))
    wristTarget.copy(frame.wrist)
    wristTarget.x += 0.052 + 0.017 * examine * room
    wristTarget.z += 0.013 - 0.034 * brace * room + 0.031 * release * room
    wristTarget.sub(contact.copy(frame.wrist).applyQuaternion(turn))
    hand.makeRotationFromQuaternion(turn).setPosition(wristTarget)
    readGrip(hand)
    hand.elements[13] += (terrainY(w.ground, foot.x, foot.z) + lift() - foot.y) / o.scale.y
  }

  function place() {
    // Clearance can turn the wrist. The pole follows its final axis and
    // slides lengthwise in the fist until the ferrule meets the slope.
    readGrip(b[frame.joint])
    const footing = lift()
    for (let i = 0; i < 5; i++) {
      const dy = terrainY(w.ground, foot.x, foot.z) + footing - foot.y
      foot.addScaledVector(axis, dy / axis.y)
    }
    shaft.position.copy(foot)
    shaft.quaternion.setFromUnitVectors(up, axis)
    shaft.updateMatrixWorld(true)
    throat.position.copy(mouth).applyMatrix4(b[body.face.slot])
    throat.updateMatrixWorld(true)
  }
  o.updateMatrixWorld(true)
  a.carry(1, body.arms[1].wrist, b[frame.joint])
  place()
  shaft.visible = false
  let previous
  ;(w.afterHands ??= []).push((t) => {
    shaft.visible = o.visible
    place()
    const scuff = at + 1.61 + period * Math.floor((t - at - 1.61) / period)
    if (
      shaft.visible &&
      t - previous < 0.4 &&
      previous < scuff &&
      t >= scuff &&
      (a.stride?.weight ?? 0) < 0.06
    )
      w.cue?.('shaftBrush', shaft)
    previous = t
  })
}
