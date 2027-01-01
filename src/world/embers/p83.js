import { nativePalm } from '../nativeHand.js'
import { supporting } from '../cast.js'
import { cueSpeed } from '../events.js'
import { BufferAttribute, MathUtils, Matrix4, Object3D, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { color, fb } from '../../paint.js'
import { Model, gold, teal } from '../art.js'
import { limbs } from '../clearance.js'
import { plant } from '../acting.js'
import { digit } from '../extremities.js'
import { terrainY } from '../grove.js'
import { X, Z } from '../map.js'
import { skins } from '../portrait.js'
import { bind, pulse } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const profile = {
  name: 'Сыч на краю ущелья',
  build: [0.64, 0.27, 0.72, 0.14],
  face: [0.84, -0.31, 0.63, -0.48, 0.43, 0.91, -0.76, 0.29],
  tones: [-0.37, -0.62, 0.81, 0.72, 0.36],
  cloth: 0x333b2d,
  metal: 'brass',
  cut: 'leaf',
  look: -0.93,
  pitch: 0.12,
  brace: 0.14,
  voice: 'huff',
  rate: 0.76,
  breath: 5.32,
}
export default profile

const { smoothstep, euclideanModulo } = MathUtils
const bell = (x, width) => Math.exp(-((x / width) ** 2))
const soot = color(0x292723)
const olive = color(profile.cloth)
const yarn = color(0x858455)
const linen = color(0x9c9470)
const earth = color(0x73513c)
const clay = color(0xac6245)
const iron = color(0x626c64)
const glint = color(0xc8bea0)
const hair = color(0x46352a)
const stock = [color(teal), color(gold)]
const poleRadius = 0.014

function finish(g, joint, kind = 0, link = joint, weight = 0) {
  const art = new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, kind)
  g.setAttribute('art', art)
  return bind(g, joint, link, weight)
}

// The procession shows a russet profile below a narrow pale cap (1687, 295).
// The band returns over the nape. Soot sits in the low spots in the iron.
function headwear(w, a) {
  const m = new Model(w, a.u, a.v, '')
  const rows = w.cpu ? 17 : 29
  const sides = w.cpu ? 38 : 74
  const dye = iron.clone()
  function edge(t) {
    const front = Math.cos(t)
    return 0.272 + 0.279 * front + 0.075 * bell(front - 0.1, 0.355) + 0.021 * Math.sin(t)
  }
  rings(
    m,
    rows,
    sides,
    (j, t) => {
      const x = Math.sin(t),
        z = Math.cos(t)
      const dome = (0.5 * Math.PI * Math.max(0, j - 4)) / (rows - 5)
      const beaten = 0.016 * Math.cos(5 * t) + 0.01 * Math.cos(13 * t + 2 * dome)
      const dent = -0.06 * bell(t - 5.07, 0.437) * bell(dome - 0.497, 0.263)
      const hem = [0.917, 1.013, 1.035, 1.018, 1][j] ?? 1
      const width = (hem + beaten + dent) * Math.max(0.002, Math.cos(dome)) ** 0.85
      const rise = Math.sin(dome)
      const roll = [0.011, -0.037, -0.023, 0.025, 0.038][j] ?? 0.038
      return [
        0.828 * x * width + 0.043 * rise,
        edge(t) * (1 - rise) + 1.16 * rise + roll,
        (0.96 + 0.027 * z) * z * width - 0.112 - 0.099 * rise,
      ]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      const fleck = fb(35 * x + 12 * z, 30 * y - 9 * z)
      const reflection = bell(y - 0.62 + 0.18 * x, 0.169) * smoothstep(z, -0.3, 0.56)
      return dye
        .copy(soot)
        .lerp(iron, 0.55 + 0.35 * fleck)
        .lerp(glint, 0.4 * reflection * (0.49 + fleck) + (row === 2 ? 0.21 + 0.18 * fleck : 0))
        .multiplyScalar(row < 2 ? 0.66 : 1)
    }
  )
  // Close-cropped hair, with the ears exposed and the nape under the band.
  rings(
    m,
    w.cpu ? 10 : 15,
    sides,
    (j, t) => {
      const rear = -Math.cos(t)
      const root = edge(t) - 0.106 - 0.286 * smoothstep(rear, 0.21, 0.64)
      const r = j / (w.cpu ? 9 : 14)
      const locks = Math.cos(32 * t + 2.6 * r) + 0.51 * Math.sin(17 * t + 5.9 * r)
      const body = 0.997 + 0.017 * locks - 0.079 * bell(r, 0.24) - 0.14 * r ** 3
      return [
        0.758 * Math.sin(t + 0.038 * r) * body,
        root + r * (0.62 - 0.29 * Math.max(0, -rear)) + 0.023 * locks * (1 - r),
        0.885 * Math.cos(t + 0.038 * r) * body - 0.122,
      ]
    },
    (x, y, z, i) =>
      dye.copy(hair).lerp(earth, 0.38 * fb(38 * x + 19 * z, 11 * y) + 0.14 * (1 + Math.cos(i * 23)))
  )
  return m.shapes.map((g) => finish(g, 3, -0.23).applyMatrix4(a.b[28]))
}

function grasp({ wrist, elbow, d, id }) {
  const origin = new Vector3(...wrist)
  const along = origin
    .clone()
    .sub(new Vector3(...elbow))
    .normalize()
  const inward = new Vector3(-d, 0, 0.07)
  inward.addScaledVector(along, -inward.dot(along)).normalize()
  const shaft = new Vector3().crossVectors(inward, along).multiplyScalar(d)
  const inverse = new Matrix4().makeBasis(along, shaft, inward.clone().multiplyScalar(d)).transpose()
  const point = (length, level, depth) =>
    origin
      .clone()
      .addScaledVector(along, length)
      .addScaledVector(shaft, level)
      .addScaledVector(inward, depth)
  return { joint: id + 2, point, inward, inverse, centre: point(0.105, 0, 0.031), d }
}

function hand(w, a, grip) {
  const { point, inward, joint, d } = grip
  const m = new Model(w, a.u, a.v, '')
  const skin = skins[a.k]
  const base = color(skin)
  const dye = base.clone()
  const palm = [
    [-0.018, 0.002, 0.001, 0.022, 0.02],
    [0.006, 0.001, 0.001, 0.025, 0.022],
    [0.035, -0.001, 0.001, 0.033, 0.024],
    [0.054, -0.002, -0.004, 0.036, 0.021],
    [0.077, -0.001, -0.002, 0.038, 0.017],
    [0.094, -0.002, 0.005, 0.033, 0.015],
    [0.102, -0.001, 0.01, 0.025, 0.007],
  ]
  sweep(
    m,
    palm.map(([l, h, f, width, thickness]) => [...point(l, d * h, f), width, thickness]),
    (x, y, z) => dye.copy(base).lerp(earth, 0.22 + 0.3 * fb(56 * x + 11 * z, 38 * y - 8 * z)),
    w.cpu ? 12 : 20,
    inward.toArray()
  )
  nativePalm(m.shapes.at(-1), supporting(), w.cpu ? 12 : 20)
  const back = inward.clone().negate().toArray()
  for (let i = 0; i < 4; i++) {
    digit(
      m,
      (t) => {
        const angle = -2.13 + (4.2 - 0.118 * i) * t
        const radius = poleRadius + 0.0064 + 0.01 * (1 - t) ** 2
        return point(
          0.105 + radius * Math.cos(angle),
          d * ((1.5 - i) * 0.0184 + 0.0024 * t),
          0.031 + radius * Math.sin(angle)
        ).toArray()
      },
      0.0106 - 0.00055 * i,
      skin,
      back,
      0.86,
      1,
      i + 1
    )
  }
  digit(
    m,
    (t) =>
      point(
        0.026 + 0.101 * t - 0.019 * t ** 3,
        d * (0.021 + 0.031 * Math.sin(2.28 * t)),
        0.011 + 0.041 * t + 0.011 * t ** 2
      ).toArray(),
    0.015,
    skin,
    back,
    0.86,
    1,
    0
  )
  return m.shapes.map((g) => finish(g, joint))
}

function features(p, dye, b, joint) {
  const { x, y, z } = p.applyMatrix4(b[29])
  const side = Math.abs(x)
  const front = smoothstep(z, 0.27, 0.67)
  const nose = front * bell(x + 0.022, 0.092) * bell(y + 0.223, 0.155)
  const ridge = front * bell(side - 0.391, 0.124) * bell(y + 0.175 - 0.17 * x, 0.099)
  const socket = front * bell(side - 0.255, 0.159) * bell(y + 0.07 + 0.17 * side, 0.065)
  const hollow = front * bell(side - 0.389, 0.145) * bell(y + 0.385 + 0.26 * x, 0.112)
  const chin = smoothstep(z, 0.17, 0.6) * bell(side, 0.234) * bell(y + 0.7, 0.123)
  const beard = front * smoothstep(-y, 0.39, 0.68) * bell(side - 0.24, 0.28)
  const grain = fb(36 * x + 9 * z, 26 * y + 17 * z)
  const mouthCorner = front * bell(side - 0.177, 0.061) * bell(y + 0.475, 0.069)
  p.y -= 0.025 * chin + 0.036 * nose + 0.03 * mouthCorner
  p.z += 0.074 * nose + 0.052 * ridge - 0.027 * hollow + 0.04 * chin
  p.x += Math.sign(x) * 0.042 * (ridge - 0.51 * hollow)
  if (joint === 3) {
    dye
      .lerp(linen, 0.26 * ridge)
      .lerp(clay, 0.26 * nose + 0.18 * ridge * grain)
      .lerp(earth, 0.36 * socket + 0.38 * hollow + beard * (0.18 + 0.31 * grain))
      .multiplyScalar(0.88 + 0.25 * grain)
  }
  p.applyMatrix4(b[28])
}

function tailoring(p, dye, art, i, joint, body, flesh) {
  const { x, y, z } = p
  const c = Math.cos(body.theta)
  const s = Math.sin(body.theta)
  const h = c * (y - body.pelvis) + s * z - body.dip * x
  const depth = c * z - s * (y - body.pelvis) + x * Math.sin(body.yaw)
  const front = smoothstep(depth, 0.031, 0.114)
  const back = smoothstep(-depth, 0.032, 0.111)
  const noise = fb(39 * x + 13 * depth, 37 * y - 19 * x)
  const weave = 0.5 + 0.5 * Math.sin(169 * h + 26 * x + 1.1 * Math.sin(81 * x + 27 * depth))
  let kind = -0.38
  if (joint <= 3) {
    const collar = 0.579 + 0.22 * Math.abs(x) - 0.054 * front - 0.033 * x
    const bare = smoothstep(h, collar, collar + 0.021)
    const hem = bell(h - collar + 0.013, 0.014)
    const lap = front * bell(x + 0.081 + 0.28 * (h - 0.337), 0.015)
    const fold = bell(h - 0.23 - 0.53 * Math.abs(x), 0.099) * Math.sin(69 * x + 21 * h + 0.6 * front)
    const blade =
      back * bell(Math.abs(x) - 0.088 - 0.23 * (h - 0.42), 0.049) * bell(h - 0.434 + 0.08 * x, 0.083)
    const spine = back * bell(x - 0.009, 0.017) * bell(h - 0.326, 0.172)
    const belt = bell(h - 0.113 - 0.09 * x, 0.024)
    const relief = (1 - bare) * (0.008 * blade - 0.004 * spine + 0.004 * fold + 0.006 * hem + 0.004 * lap)
    p.z += Math.sign(depth) * c * relief
    p.y -= Math.sign(depth) * s * relief
    dye
      .copy(olive)
      .lerp(yarn, 0.07 + 0.23 * noise + 0.085 * weave + 0.16 * blade + 0.18 * lap)
      .lerp(soot, 0.59 * belt + 0.17 * spine)
      .lerp(linen, 0.44 * hem)
      .lerp(flesh, bare * (0.8 + 0.14 * noise))
    kind *= 1 - bare
  } else if (joint <= 17) {
    const arm = body.arms[Number(joint >= 16)]
    const wrist = Math.hypot(x - arm.wrist[0], y - arm.wrist[1], z - arm.wrist[2])
    const elbow = Math.hypot(x - arm.elbow[0], y - arm.elbow[1], z - arm.elbow[2])
    const cuff = 1 - smoothstep(wrist, 0.024, 0.062)
    const line = bell(wrist - 0.039, 0.009)
    const wrinkle = bell(elbow - 0.039, 0.029) * (0.5 + 0.5 * Math.sin(88 * x - 22 * z))
    dye
      .copy(olive)
      .lerp(yarn, 0.21 * noise + 0.08 * weave + 0.21 * line)
      .lerp(soot, 0.22 * wrinkle)
      .lerp(flesh, 0.86 * cuff)
    kind *= 1 - cuff
  } else {
    const boot = 1 - smoothstep(y, 0.31, 0.358)
    const knee = bell(y - 0.463, 0.053) * (0.46 + 0.54 * smoothstep(z, -0.02, 0.21))
    const roll = boot * bell(y - 0.318, 0.021)
    dye
      .copy(soot)
      .lerp(olive, (1 - boot) * (0.26 + 0.25 * noise))
      .lerp(earth, boot * (0.33 + 0.22 * noise) + 0.24 * knee + 0.14 * roll)
  }
  art.setXYZ(i, x + 0.63 * depth, h, kind)
}

// Turn the lining back under the jacket. The high side cuts leave the
// thigh clear when the toe leaves the ground and the coat stays on the hip.
function hems(w, a) {
  const m = new Model(w, a.u, a.v, '')
  const sides = w.cpu ? 24 : 48
  const dye = olive.clone()
  const skirt = [
    [0.879, 0.184, 0.152],
    [0.878, 0.196, 0.162],
    [0.892, 0.198, 0.163],
    [0.918, 0.191, 0.158],
    [0.958, 0.182, 0.15],
    [1.019, 0.169, 0.139],
    [1.055, 0.154, 0.118],
  ]
  const hem = rings(
    m,
    skirt.length,
    sides,
    (i, angle) => {
      const [y, width, depth] = skirt[i]
      const x = Math.sin(angle)
      const z = Math.cos(angle)
      const fall = 1 - smoothstep(y, 0.886, 0.991)
      const vent = 0.07 * bell(Math.abs(x) - 1, 0.105) - 0.033 * bell(z - 1, 0.235)
      const fold = (0.006 * Math.sin(11 * angle + 14 * y) + 0.004 * Math.sin(19 * angle + 3 * y)) * fall
      return [0.034 + (width + fold) * x, y + vent * fall, -0.011 + (depth + fold) * z]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      const pigment = fb(74 * x + 23 * z, 22 * y - 11 * z)
      const fleck = fb(136 * x, 65 * y + 39 * z)
      return dye
        .copy(olive)
        .lerp(yarn, 0.12 + 0.23 * pigment + 0.12 * fleck)
        .lerp(row < 2 ? earth : soot, row < 2 ? 0.25 : 0.18)
    }
  )
  finish(hem, 1, -0.38, 2, (_, y) => 0.22 * smoothstep(y, 0.948, 1.064))

  const lining = [
    [1.49, 0.101, 0.084],
    [1.503, 0.095, 0.081],
    [1.522, 0.077, 0.074],
    [1.548, 0.069, 0.068],
    [1.553, 0.068, 0.068],
    [1.554, 0.064, 0.064],
    [1.547, 0.061, 0.059],
  ]
  const collar = rings(
    m,
    lining.length,
    sides,
    (i, t) => {
      const fore = Math.cos(t)
      const x = Math.sin(t)
      const [y, width, depth] = lining[i]
      const fold = 0.004 * Math.sin(5 * t + 1.4 * i)
      return [-0.023 + x * (width + fold), y - 0.023 * fore - 0.007 * x, 0.044 + fore * (depth + fold)]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      const grain = fb(48 * x + 64 * z, 78 * y)
      return dye.copy(olive).lerp(linen, 0.31 + 0.36 * grain + (row === 4 ? 0.25 : 0))
    }
  )
  finish(collar, 2, -0.38, 3, (_, y) => 0.65 * smoothstep(y, 1.492, 1.583))
  return m.shapes
}

function reshape(w, a, grips) {
  const mesh = a.o.geometry.clone()
  const { position, color: pigment, joints, art } = mesh.attributes
  const keep = new Int32Array(position.count).fill(-1)
  const vertex = new Vector3()
  const dye = soot.clone()
  const flesh = color(skins[a.k])
  let count = 0
  let eyes = false
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const link = joints.getY(i)
    dye.fromBufferAttribute(pigment, i)
    eyes ||= joint === 4
    const oldHelmet =
      joint === 3 &&
      stock.some((c) => Math.abs(c.r - dye.r) + Math.abs(c.g - dye.g) + Math.abs(c.b - dye.b) < 1e-6)
    const neck = joint === 3 && link === 2
    if (!joint || oldHelmet || (neck && eyes) || grips.some((grip) => joint === grip.joint)) continue
    keep[i] = count++
    vertex.fromBufferAttribute(position, i)
    if (joint >= 3 && joint <= 12 && !neck) features(vertex, dye, a.b, joint)
    else tailoring(vertex, dye, art, i, joint, a.body, flesh)
    position.setXYZ(i, vertex.x, vertex.y, vertex.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  const source = mesh.index.array
  const indices = []
  for (let i = 0; i < source.length; i += 3) {
    const x = keep[source[i]],
      y = keep[source[i + 1]],
      z = keep[source[i + 2]]
    if (x >= 0 && y >= 0 && z >= 0) indices.push(x, y, z)
  }
  for (const [name, attr] of Object.entries(mesh.attributes)) {
    const next = new BufferAttribute(
      new attr.array.constructor(count * attr.itemSize),
      attr.itemSize,
      attr.normalized
    )
    for (let i = 0; i < keep.length; i++) if (keep[i] >= 0) next.copyAt(keep[i], attr, i)
    mesh.setAttribute(name, next)
  }
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  const parts = [mesh, ...headwear(w, a), ...hems(w, a), ...grips.flatMap((grip) => hand(w, a, grip))]
  const geometry = mergeGeometries(parts)
  geometry.sitter = a.body
  geometry.computeBoundingSphere()
  a.o.geometry = geometry
  for (const part of parts) part.dispose()
}

function staff(w, a) {
  const m = new Model(w, a.u, a.v, 'Посох · ' + a.o.name)
  const dye = soot.clone()
  const profile = [
    [0.021, 0.012],
    [0.093, 0.015],
    [0.45, 0.016],
    [0.86, 0.0145],
    [1.07, poleRadius],
    [1.47, poleRadius],
    [1.61, 0.0131],
    [1.88, 0.0116],
    [2.021, 0.0104],
  ]
  rings(
    m,
    profile.length,
    w.cpu ? 12 : 22,
    (j, t) => {
      const [y, r] = profile[j]
      const grain = 1 + 0.065 * Math.cos(5 * t + y * 0.67)
      return [r * grain * Math.sin(t), y, r * grain * Math.cos(t)]
    },
    (x, y, z) => dye.copy(soot).lerp(earth, 0.27 + 0.66 * fb(154 * x + 56 * z, 7 * y + 39 * z))
  )
  m.rod([0, 0, 0], [0, 0.074, 0], 0.006, 0.0159, iron, 11)
  m.rod([0, 1.994, 0], [0, 2.035, 0], 0.0134, 0.0119, iron, 12)
  return m.place(a.o.scale.y)
}

export function owl(w, o) {
  const a = o.actor
  const { b, body, character } = a
  const grips = body.arms.map(grasp)
  reshape(w, a, grips)
  const pole = staff(w, a)
  const mouth = new Object3D()
  mouth.name = 'Выдох · ' + profile.name
  o.add(mouth)
  a.breathSource = {
    anchor: mouth,
    name: character.voice,
    cue: character.cue,
    pitch: character.rate,
    gain: 0.071,
  }
  const lip = new Vector3(0.015, -0.47, 0.806).applyMatrix4(b[28])
  const brink = new Vector3(X(1627.4), 0, Z(349.6))
  brink.y = terrainY(w.ground, brink.x, brink.z) + 0.083
  a.focusTarget = brink
  o.rotation.y -= 0.49
  a.restYaw = -0.24
  a.restPitch = 0.009
  a.restTilt = 0.043
  a.restBend = 0.05
  a.elbowDirection = { '-1': [-0.66, -0.85, 0.38], 1: [0.67, -0.73, -0.41] }

  const [period, at] = character.cue
  let draw = 0,
    release = 0,
    upperHeight = 1.336,
    hear = 0
  a.study = (t) => {
    const beat = euclideanModulo(t - at + 2.4, period) - 2.4
    const cycle = Math.floor((t - at) / period)
    const sample = beat * character.rate * cueSpeed(a.id, cycle)
    hear = pulse(beat, -2.21, -1.19, 0.08, 1.04)
    draw = pulse(beat, -0.86, -0.41, 0.29, 1.84)
    release = pulse(beat, 1.28, 1.91, 2.49, 4.38)
    const out = 0.28 * pulse(sample, 0.05, 0.24, 0.41, 0.74) + pulse(sample, 0.868, 1.072, 1.143, 1.53)
    return {
      fix: 0.96 * hear + 0.26 * release,
      yaw: -0.077 * hear + 0.134 * release,
      pitch: 0.046 * hear - 0.05 * draw - 0.076 * release,
      tilt: 0.065 * hear - 0.031 * release,
      incline: 0.044 * draw - 0.029 * release,
      brow: 0.23 * hear - 0.34 * draw,
      squint: 0.31 * hear + 0.09 * draw,
      smile: -0.19 * draw,
      part: 0.275 * out,
      blink: 0.675 * pulse(beat, 1.061, 1.5, 1.55, 2.04),
      breath: 0.39 * draw - 0.29 * out,
    }
  }

  const ground = new Vector3()
  const axis = new Vector3()
  const up = new Vector3(0, 1, 0)
  const along = new Vector3()
  const side = new Vector3()
  const centre = new Vector3()
  const inverse = new Matrix4()
  const origin = new Vector3()
  const finger = new Vector3()
  const worldAxis = new Vector3()
  const worldTip = new Vector3()
  const bottomGrip = 1.105
  const [upper, lower] = grips
  const axisProbe = lower.point(0.105, 1, 0.031)
  const point = new Vector3()
  const direction = new Vector3()
  const elbowPole = new Vector3()
  const shoulder = new Vector3()
  const target = new Matrix4()
  const space = new Vector3()
  const offset = new Vector3()
  const away = new Vector3()
  const tangent = new Vector3()
  const candidate = new Vector3()
  const best = new Vector3()
  const gap = new Vector3()
  const blocked = []
  const lift = () => 0.004 + 0.086 * (a.stride?.weight ?? 0) * o.scale.y
  function stance() {
    const stride = a.stride?.weight ?? 0
    const room = (1 - 0.78 * stride) * (1 - 0.63 * (a.tuck ?? 0))
    // Draw the shaft closer when another patrol passes. Ease the
    // displacement over the approach, before the elbow needs clearance.
    inverse.copy(o.matrixWorld).invert()
    space.set(0, 0, 0)
    for (const other of a.nearBodies ?? []) {
      offset.setFromMatrixPosition(other.o.matrixWorld).applyMatrix4(inverse).setY(0)
      const distance = offset.length()
      const close = 1 - smoothstep(distance, 0.51, 1.6)
      space.addScaledVector(offset, (-0.194 * close) / Math.max(0.1, distance))
    }
    space.clampLength(0, 0.18)
    // When the heel draws in from the right, bring the shaft upright.
    // Otherwise its lower end catches the passing guard's arm.
    const tilt = -0.198 - 0.039 * draw * room - 1.5 * Math.min(0, space.x)
    axis.set(tilt, 1, 0.025 - 0.074 * draw * room + 0.059 * stride).normalize()
    ground
      .set(
        0.292 - 0.021 * draw * room + space.x,
        0,
        Math.max(0.27, 0.403 + 0.038 * release * room + space.z)
      )
      .applyMatrix4(o.matrixWorld)
    ground.y = terrainY(a.bank, ground.x, ground.z) + lift()
    ground.applyMatrix4(inverse)
    upperHeight = 1.329 + (0.039 * draw - 0.074 * release) * room
  }
  function closeHand(grip, shaft, contact, bone) {
    const d = grip.d
    along
      .set(-0.21 * d, 0, 1)
      .addScaledVector(shaft, 0.21 * d * shaft.x - shaft.z)
      .normalize()
    side.crossVectors(along, shaft)
    bone.makeBasis(along, shaft, side).multiply(grip.inverse)
    bone.setPosition(origin.copy(contact).sub(finger.copy(grip.centre).applyMatrix4(bone)))
  }
  a.carry = (d, _wrist, bone) => {
    if (d < 0) stance()
    centre.copy(ground).addScaledVector(axis, d < 0 ? upperHeight : bottomGrip)
    closeHand(d < 0 ? upper : lower, axis, centre, bone)
  }
  function clearance(other, outward) {
    tangent.copy(outward).addScaledVector(worldAxis, -outward.dot(worldAxis))
    const projection = tangent.length()
    if (projection < 0.1) return Infinity
    tangent.divideScalar(projection)
    blocked.length = 0
    for (const balls of [other.shell, other.outline]) {
      for (const ball of balls ?? []) {
        gap.subVectors(worldTip, ball.centre)
        const h = -gap.dot(worldAxis)
        if (h < -0.04 || h > 2.035 * pole.scale.y + 0.04) continue
        gap.addScaledVector(worldAxis, h)
        const radius = ball.radius * other.size + 0.017
        const lateral = gap.dot(tangent)
        const reach = radius * radius - gap.lengthSq() + lateral * lateral
        if (reach <= 0) continue
        const length = Math.sqrt(reach)
        if (length > lateral) blocked.push([-lateral - length, -lateral + length])
      }
    }
    let shift = 0
    blocked.sort((first, second) => first[0] - second[0])
    for (const [near, far] of blocked) {
      if (near > shift) break
      shift = Math.max(shift, far)
    }
    return shift / projection
  }
  function clearShaft() {
    let moved = false
    for (const other of a.nearBodies) {
      away.subVectors(o.position, other.o.position).setY(0).normalize()
      let cost = clearance(other, away)
      if (cost === 0) continue
      best.copy(away).multiplyScalar(Math.min(cost, 0.155))
      for (const turn of [-0.72, 0.72, -1.44, 1.44]) {
        candidate.copy(away).applyAxisAngle(up, turn)
        const shift = clearance(other, candidate)
        const loss = shift + 0.012 * Math.abs(turn)
        if (loss >= cost) continue
        cost = loss
        best.copy(candidate).multiplyScalar(Math.min(shift, 0.155))
      }
      worldTip.add(best)
      moved = true
    }
    return moved
  }
  function alignGrip(grip, arm) {
    point.copy(worldTip).applyMatrix4(inverse)
    const { shoulder: root, elbow, wrist, id } = arm
    elbowPole
      .fromArray(elbow)
      .applyMatrix4(b[id + 1])
      .sub(shoulder.fromArray(root).applyMatrix4(b[2]))
    if (grip === lower) {
      // The planted tip slides along the shaft on a slope. Only the
      // sideways correction belongs to the wrist, which already sets its roll.
      const hand = b[grip.joint]
      offset.subVectors(point, finger.copy(grip.centre).applyMatrix4(hand))
      offset.addScaledVector(direction, -offset.dot(direction))
      target.copy(hand).setPosition(origin.setFromMatrixPosition(hand).add(offset))
    } else {
      // Slide the high grip up before the arm straightens across the chest.
      point.addScaledVector(direction, upperHeight)
      if (direction.y > 0.6) point.addScaledVector(direction, Math.max(0, 1.27 - point.y) / direction.y)
      closeHand(grip, direction, point, target)
    }
    b[grip.joint].copy(target)
    plant(b, id, root, elbow, wrist, b[2], target, elbowPole.toArray())
  }
  const scrape = { object: pole, point: new Vector3() }
  let previous
  function follow(t) {
    // Re-read the load-bearing wrist after clearance. Only slide the tip
    // along the shaft when the terrain and walking lift require it.
    finger.copy(lower.centre).applyMatrix4(b[lower.joint]).applyMatrix4(o.matrixWorld)
    worldAxis
      .copy(axisProbe)
      .applyMatrix4(b[lower.joint])
      .applyMatrix4(o.matrixWorld)
      .sub(finger)
      .normalize()
    worldTip.copy(finger).addScaledVector(worldAxis, -bottomGrip * pole.scale.y)
    const moved = a.last === t && clearShaft()
    for (let j = 0; j < 5; j++) {
      const gap = terrainY(a.bank, worldTip.x, worldTip.z) + lift() - worldTip.y
      worldTip.addScaledVector(worldAxis, gap / worldAxis.y)
    }
    pole.position.copy(worldTip)
    pole.quaternion.setFromUnitVectors(up, worldAxis)
    pole.updateMatrixWorld(true)
    if (a.last === t) {
      // The second hand can slide but cannot leave the shaft when clearance
      // shifts the lower wrist. Preserve the cleared direction of the elbow.
      inverse.copy(o.matrixWorld).invert()
      direction.copy(worldAxis).transformDirection(inverse)
      if (moved) alignGrip(lower, body.arms[1])
      alignGrip(upper, body.arms[0])
      if (a.nearBodies.length) limbs(a)
    }
    mouth.position.copy(lip).applyMatrix4(b[3])
    mouth.updateMatrixWorld(true)
    const seam = at + 1.84
    if (t - previous < 0.4 && Math.floor((t - seam) / period) > Math.floor((previous - seam) / period)) {
      scrape.point.set(0, upperHeight, 0)
      w.cue?.('poleSlip', pole, scrape)
    }
    previous = t
  }
  pole.visible = false
  ;(w.afterHands ??= []).push((t) => {
    if (a.last === undefined) return
    pole.visible = o.visible
    follow(t)
  })
}
