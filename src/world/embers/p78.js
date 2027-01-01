import { nativePalm } from '../nativeHand.js'
import { supporting } from '../cast.js'
import { cueCycle, cueSpeed } from '../events.js'
import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Forms } from '../../forms.js'
import { color, fb } from '../../paint.js'
import { Model, gold, ivory, teal } from '../art.js'
import { digit } from '../extremities.js'
import { terrainY } from '../grove.js'
import { X, Z } from '../map.js'
import { skins } from '../portrait.js'
import { bind, pivot, pulse } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const profile = {
  name: 'Ястреб с багрового склона',
  build: [0.58, -0.44, 0.39, -0.22],
  face: [-0.48, -0.19, 0.87, 0.67, 0.71, 0.94, -0.63, -0.32],
  tones: [-0.74, -0.48, 0.69, 0.54, 0.41],
  cloth: 0x303942,
  metal: 'brass',
  cut: 'lozenge',
  look: -0.34,
  pitch: 0.91,
  brace: 0.19,
  voice: 'chain',
  rate: 0.87,
  breath: 4.86,
}
export default profile

const { smoothstep } = MathUtils
const bell = (x) => Math.exp(-x * x)
const soot = color(0x252422)
const steel = color(0x414749)
const rimLight = color(0xad9981)
const umber = color(0x584035)
const red = color(0x9b5749)
const cloth = color(profile.cloth)
const trim = [color(gold), color(ivory), color(teal)]
const seat = 1.235
const shaftRadius = 0.0162
const gripLength = 0.082
const gripDepth = 0.037

function mark(g, joint, kind) {
  const art = new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, kind)
  g.setAttribute('art', art)
  return bind(g, joint)
}

function helmet(w, a) {
  const shell = new Forms()
  const rows = w.cpu ? 16 : 24
  const sides = w.cpu ? 34 : 58
  const tint = soot.clone()
  const cap = rings(
    shell,
    rows,
    sides,
    (row, angle) => {
      const front = Math.cos(angle)
      const side = Math.sin(angle)
      const back = Math.max(0, -front)
      const t = Math.max(0, row - 4) / (rows - 5)
      const rim = 0.265 + 0.22 * Math.max(0, front) ** 5 - 0.43 * back ** 1.7 + 0.028 * side
      const roll = [0.923, 1.035, 1.021, 0.99][row] ?? 1
      const arc = t * Math.PI * 0.5
      const dent = bell((angle - 4.81) / 0.19) * bell((t - 0.34) / 0.22)
      const radius = Math.cos(arc) ** 0.94 * (roll - 0.027 * dent)
      const crown = 0.113 * Math.sin(Math.PI * t) * Math.abs(front) ** 12
      return [
        side * radius * 0.804 - 0.033 * t,
        rim + (1.184 - rim) * Math.sin(arc) + crown + ([0.006, -0.028, -0.004, 0.026][row] ?? 0),
        front * radius * (0.947 + 0.042 * Math.max(0, front)) - 0.119 - 0.134 * t,
      ]
    },
    (x, y, z, i) => {
      const grain = fb(x * 23 + z * 6, y * 18 - z * 6)
      const scratch = bell((x + 0.37 + z * 0.29) / 0.115) * bell((y - 0.661 + x * 0.24) / 0.27)
      const rim = Math.floor(i / sides) === 2
      const glint = bell((x + 0.269 - 0.31 * z) / 0.17) * bell((y - 0.69 - 0.27 * x) / 0.141)
      const edge = rim ? 0.14 + 0.42 * bell((x - 0.275 * z) / 0.299) : 0
      return tint
        .copy(soot)
        .lerp(steel, 0.33 + 0.54 * grain)
        .lerp(rimLight, (0.52 + 0.7 * grain) * (edge + 0.39 * scratch + 0.46 * glint))
    }
  )
  return mark(cap, 3, -0.27).applyMatrix4(a.b[28])
}

function gripFrame({ wrist, elbow, id }) {
  const root = new Vector3(...wrist)
  const forward = root
    .clone()
    .sub(new Vector3(...elbow))
    .normalize()
  const inner = new Vector3(-1, 0, 0.15)
  inner.addScaledVector(forward, -forward.dot(inner)).normalize()
  const axis = new Vector3().crossVectors(inner, forward).normalize()
  return {
    joint: id + 2,
    inner,
    axis,
    at: (length, height, depth) =>
      root
        .clone()
        .addScaledVector(forward, length)
        .addScaledVector(axis, height)
        .addScaledVector(inner, depth),
  }
}

function fist(w, a, frame) {
  const m = new Model(w, a.u, a.v, '')
  const skin = skins[a.k]
  const dye = color(skin)
  const warm = dye.clone().lerp(red, 0.29)
  const grime = dye.clone().lerp(umber, 0.39)
  const { at, inner, joint } = frame
  const rows = [
    [-0.027, 0, 0, 0.019, 0.018],
    [-0.009, 0, 0, 0.022, 0.023],
    [0.022, -0.001, 0.002, 0.028, 0.024],
    [0.049, -0.001, 0.004, 0.035, 0.022],
    [0.068, -0.001, 0.006, 0.039, 0.019],
    [0.082, 0, 0.004, 0.036, 0.015],
    [0.094, 0.001, 0.004, 0.018, 0.004],
  ]
  sweep(
    m,
    rows.map(([l, h, d, r, s]) => [...at(l, h, d), r, s]),
    (x, y, z) => dye.copy(grime).lerp(warm, 0.32 + 0.66 * fb(69 * x - 19 * z, 46 * y + 34 * z)),
    w.cpu ? 11 : 19,
    inner.toArray()
  )
  nativePalm(m.shapes.at(-1), supporting(), w.cpu ? 11 : 19)
  const back = inner.clone().negate().toArray()
  for (let i = 0; i < 4; i++) {
    const height = (1.5 - i) * 0.0181
    const radius = 0.0111 - i * 0.00064
    digit(
      m,
      (t) => {
        const angle = -1.924 - 0.037 * i + t * [3.68, 3.91, 3.64, 3.27][i]
        const arc = shaftRadius + 0.0059 - 0.00042 * i + 0.0089 * (1 - t) ** 2
        return at(
          gripLength + arc * Math.cos(angle),
          height + t * (0.0014 + 0.00076 * i),
          gripDepth + arc * Math.sin(angle)
        ).toArray()
      },
      radius,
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
      at(
        0.019 + 0.061 * t,
        0.012 + 0.035 * Math.sin(t * 2.38),
        0.002 + 0.061 * t + 0.004 * Math.sin(t * Math.PI)
      ).toArray(),
    0.015,
    skin,
    frame.axis.toArray(),
    0.93,
    1.22,
    0
  )
  // Only compress the skin pressing into the wood. The shadow fades
  // from the contact patch towards the knuckles and the thumbnail.
  const center = at(gripLength, 0, gripDepth)
  const { scale } = a.o
  const wood = (shaftRadius * scale.y) / Math.sqrt(scale.x * scale.z)
  const radius = new Vector3()
  const point = new Vector3()
  for (const piece of m.shapes) {
    const { position, color: pigment } = piece.attributes
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i)
      radius.subVectors(point, center)
      radius.addScaledVector(frame.axis, -radius.dot(frame.axis))
      const r = radius.length()
      const gap = r - wood
      if (gap < 0) {
        point.addScaledVector(radius, -gap / r)
        position.setXYZ(i, point.x, point.y, point.z)
      }
      dye
        .fromBufferAttribute(pigment, i)
        .lerp(umber, 0.16 + 0.33 * (1 - smoothstep(gap, 0, 0.013)))
        .lerp(red, 0.19 * fb(80 * point.x + 19 * point.y, 51 * point.z))
      pigment.setXYZ(i, dye.r, dye.g, dye.b)
    }
    piece.computeVertexNormals()
    mark(piece, joint, 0)
  }
  return m.shapes
}

function refinePortrait(p, dye, joint) {
  const { x, y, z } = p
  const side = Math.abs(x)
  const front = smoothstep(z, 0.18, 0.66)
  const bridge = bell((x - 0.017) / 0.126) * bell((y + 0.114) / 0.198) * front
  const tip = bell((x - 0.028) / 0.159) * bell((y + 0.301) / 0.081) * front
  const plane = bell((side - 0.372) / 0.135) * bell((y + 0.164 - 0.16 * x) / 0.135) * front
  const hollow = bell((side - 0.34) / 0.124) * bell((y + 0.367 + 0.06 * x) / 0.089) * front
  const crease = bell((side - 0.493 + 0.14 * y) / 0.046) * bell((y + 0.074) / 0.096) * front
  const brow = front * bell((side - 0.255) / 0.213) * bell((y - 0.108 - 0.146 * x) / 0.061)
  const socket = front * bell((side - 0.272) / 0.172) * bell((y + 0.048) / 0.091)
  const jaw = front * bell((side - 0.37) / 0.13) * bell((y + 0.517 - 0.11 * x) / 0.11)
  const furrow = front * bell((side - 0.21 + 0.57 * (y + 0.395)) / 0.035) * bell((y + 0.395) / 0.122)
  p.z += 0.096 * bridge + 0.042 * tip + 0.038 * plane - 0.042 * hollow
  p.z += 0.023 * brow - 0.014 * furrow + 0.014 * jaw
  p.x += Math.sign(x) * 0.018 * jaw
  p.y -= 0.042 * tip
  if (joint !== 3) return
  const grain = fb(41 * x - 5 * z, 39 * y + 7 * z)
  const angle = Math.atan2(x, z + 0.18)
  const facing = Math.cos(angle)
  const curl = 0.5 + 0.5 * Math.sin(39 * angle + 9 * y + 0.8 * Math.sin(11 * angle))
  // Carry the dark fringe down from the metal into the nape.
  const line =
    0.117 + 0.54 * Math.max(0, facing) + 0.494 * Math.min(0, facing) + 0.047 * Math.sin(3 * angle)
  const ear = bell(facing / 0.32) * smoothstep(side, 0.57, 0.76) * (1 - smoothstep(y, 0.05, 0.26))
  const locks = (1 - ear) * smoothstep(y - line + 0.034 * curl, -0.04, 0.11)
  const moustache =
    bell((y + 0.411 + 0.17 * side) / 0.071) *
    smoothstep(side, 0.04, 0.1) *
    (1 - smoothstep(side, 0.231, 0.31)) *
    front
  const chin = bell((y + 0.646) / 0.123) * front
  const whiskers = (0.38 + 0.62 * grain) * (0.49 * chin + 0.83 * moustache)
  const shadow = smoothstep(y, 0.011, 0.466) * front
  dye.lerp(red, 0.24 * plane + 0.33 * tip + 0.17 * brow)
  dye.lerp(rimLight, 0.19 * plane + 0.12 * jaw)
  dye.lerp(steel, 0.18 * socket + 0.28 * shadow)
  dye.lerp(umber, 0.31 * hollow + 0.27 * crease + 0.28 * furrow)
  dye.multiplyScalar(0.86 + 0.22 * grain - 0.18 * socket - 0.18 * shadow)
  dye.lerp(soot, whiskers + locks * (1 - whiskers) * (0.76 + 0.21 * curl))
  const hair = locks * (0.016 + 0.019 * curl)
  p.x += hair * Math.sin(angle)
  p.z += hair * Math.cos(angle)
}

function dress(a, p, dye, art, i, joint, skinTone) {
  const { pelvis, dip, theta, yaw } = a.body
  const sin = Math.sin(theta),
    cos = Math.cos(theta)
  const { x, y, z } = p
  const h = cos * (y - pelvis) + sin * z - x * dip
  const depth = cos * z - sin * (y - pelvis) + x * Math.sin(yaw)
  const side = Math.abs(x)
  const grain = fb(53 * x + 31 * depth, 62 * h - 19 * depth)
  // The cloth draws obliquely from the raised shoulder into the belt.
  const pull = 1 - smoothstep(h, 0.19, 0.47)
  const pleat =
    0.5 + 0.5 * Math.cos(87 * side - 21 * h * Math.sign(depth) + 1.2 * Math.sin(16 * h) - 4 * x * pull)
  if (
    joint <= 2 ||
    joint === 13 ||
    joint === 16 ||
    joint === 19 ||
    joint === 20 ||
    joint === 22 ||
    joint === 23
  ) {
    const torso = joint <= 2
    const belt = torso ? bell((h - 0.171 - 0.028 * x) / 0.031) : 0
    const neck = torso ? bell((h - 0.533 - 0.53 * side) / 0.024) : 0
    const seam = torso
      ? bell((x + 0.079 - 0.094 * (h - 0.21)) / 0.014) * smoothstep(depth, 0.032, 0.105)
      : 0
    const open = torso ? smoothstep(h, 0.55 + 0.51 * side, 0.604 + 0.51 * side) : 0
    dye.copy(cloth).multiplyScalar(0.77 + 0.26 * grain + 0.21 * pleat)
    dye.lerp(umber, 0.2 * grain + 0.53 * belt)
    dye.lerp(soot, 0.21 * seam)
    dye.lerp(rimLight, 0.21 * neck + 0.1 * seam * grain)
    dye.lerp(skinTone, open)
    const leather = joint >= 19 ? 1 - smoothstep(y, 0.246, 0.396) : 0
    dye.lerp(soot, 0.58 * leather).lerp(umber, 0.23 * leather * grain)
    const relief = (0.004 + 0.006 * pleat) * (1 - open) + 0.005 * belt + 0.004 * neck
    if (torso) {
      const back = 1 - smoothstep(depth, -0.102, -0.038)
      const shoulder =
        back * bell((side - 0.085 - 0.29 * (h - 0.413)) / 0.061) * bell((h - 0.414 + 0.13 * x) / 0.089)
      const fold = bell((h - 0.271 - 0.37 * x + 0.12 * depth) / 0.026) * bell((side - 0.089) / 0.1)
      const spine = back * bell((x - 0.012) / 0.025) * bell((h - 0.365) / 0.155)
      const gather = (0.006 * pleat - 0.002) * bell((h - 0.218) / 0.063)
      const layer =
        (relief + gather + 0.008 * shoulder + 0.005 * fold - 0.004 * spine) *
        MathUtils.clamp(depth / 0.039, -1, 1)
      p.z += layer * cos
      p.y -= layer * sin
      p.x += Math.sign(x) * (0.006 * belt + 0.005 * fold) * smoothstep(side, 0.082, 0.147)
      dye
        .lerp(rimLight, (0.11 * shoulder + 0.071 * fold) * (0.68 + 0.48 * grain))
        .multiplyScalar(1 - 0.31 * spine - 0.12 * pull * (1 - pleat) - 0.19 * neck)
    } else if (joint === 13 || joint === 16) {
      const {
        d,
        shoulder: [sx, sy, sz],
        elbow: [ex, ey],
      } = a.body.arms[Number(joint === 16)]
      const outer = d * (x - MathUtils.lerp(sx, ex, (sy - y) / (sy - ey)))
      const cap = smoothstep(outer, 0, 0.056) * bell((sy - y - 0.064) / 0.082)
      const tuck = bell((y - ey - 0.043 - 0.49 * (z - sz)) / 0.022)
      p.x += d * (0.008 * cap - 0.004 * tuck)
      dye.lerp(rimLight, 0.11 * cap * grain).lerp(soot, 0.37 * tuck)
    } else {
      const {
        d,
        knee: [kx, ky, kz],
      } = a.body.legs[Number(joint >= 22)]
      const cap = bell((z - kz - 0.053) / 0.044) * bell((y - ky - 0.012) / 0.054)
      const fold = bell((y - ky + 0.025 - 0.23 * d * (x - kx)) / 0.019)
      const edge = bell((y - 0.314 + 0.21 * (x - kx)) / 0.02)
      p.z += 0.006 * cap
      p.x += (x - kx) * (0.092 * edge - 0.045 * fold)
      dye
        .lerp(umber, 0.38 * edge)
        .lerp(rimLight, 0.092 * cap)
        .multiplyScalar(1 - 0.19 * fold)
    }
    art.setXYZ(i, x + 0.47 * depth, h, -0.38 * (1 - open) + 0.11 * leather)
  } else if (joint === 21 || joint === 24) {
    const seam = bell((y - 0.037) / 0.009)
    dye.copy(soot).lerp(umber, 0.24 * grain + 0.12 * seam)
    art.setXYZ(i, x + z, y, -0.27)
  } else if (joint === 14 || joint === 17) {
    const arm = a.body.arms[Number(joint === 17)]
    const cuff = bell((Math.hypot(x - arm.wrist[0], y - arm.wrist[1], z - arm.wrist[2]) - 0.052) / 0.013)
    const [ex, ey, ez] = arm.elbow
    const [wx, wy, wz] = arm.wrist
    const dx = wx - ex,
      dy = wy - ey,
      dz = wz - ez
    const along = ((x - ex) * dx + (y - ey) * dy + (z - ez) * dz) / (dx * dx + dy * dy + dz * dz)
    const pleats = bell((along - 0.26) / 0.21) * Math.cos(36 * along + 19 * x - 13 * z)
    const fullness = 0.084 + 0.135 * cuff + 0.064 * pleats
    p.x += (x - ex - along * dx) * fullness
    p.y += (y - ey - along * dy) * fullness
    p.z += (z - ez - along * dz) * fullness
    dye
      .copy(cloth)
      .lerp(steel, 0.16 + 0.27 * grain + 0.096 * pleats)
      .lerp(rimLight, 0.21 * cuff * grain)
      .multiplyScalar(0.94 + 0.1 * pleats)
    art.setXYZ(i, x + z, y, -0.38)
  } else dye.lerp(umber, 0.16 + 0.21 * grain).multiplyScalar(0.75 + 0.26 * grain)
}

function fit(w, a, frame) {
  const skin = a.o.geometry.clone()
  const { position, color: pigment, joints, art } = skin.attributes
  const index = new Int32Array(position.count).fill(-1)
  const p = new Vector3()
  const dye = soot.clone()
  const skinTone = color(skins[a.k])
  let face = false
  let count = 0
  for (let i = 0; i < index.length; i++) {
    const joint = joints.getX(i)
    const link = joints.getY(i)
    dye.fromBufferAttribute(pigment, i)
    face ||= joint === 4
    const stockArmor =
      joint === 3 &&
      trim.some((c) => Math.abs(c.r - dye.r) + Math.abs(c.g - dye.g) + Math.abs(c.b - dye.b) < 1e-6)
    if (!joint || stockArmor || (face && joint === 3 && link === 2) || joint === frame.joint) continue
    index[i] = count++
    p.fromBufferAttribute(position, i)
    if (joint === 3 && link === 2) {
      // The moving skin between collar and jaw is in body coordinates.
      const neck = smoothstep(p.y - a.body.pelvis, 0.567, 0.631)
      dye
        .copy(cloth)
        .lerp(skinTone, neck)
        .lerp(umber, 0.27 * neck)
      art.setXYZ(i, p.x, p.y, -0.38 * (1 - neck))
    } else if (joint >= 3 && joint <= 12) {
      p.applyMatrix4(a.b[29])
      refinePortrait(p, dye, joint)
      p.applyMatrix4(a.b[28])
    } else dress(a, p, dye, art, i, joint, skinTone)
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  const source = skin.index.array
  const triangles = []
  for (let i = 0; i < source.length; i += 3) {
    const x = index[source[i]],
      y = index[source[i + 1]],
      z = index[source[i + 2]]
    if (Math.min(x, y, z) >= 0) triangles.push(x, y, z)
  }
  for (const [name, old] of Object.entries(skin.attributes)) {
    const attr = new BufferAttribute(
      new old.array.constructor(count * old.itemSize),
      old.itemSize,
      old.normalized
    )
    for (let i = 0; i < index.length; i++) if (index[i] >= 0) attr.copyAt(index[i], old, i)
    skin.setAttribute(name, attr)
  }
  skin.setIndex(triangles)
  skin.computeVertexNormals()
  const parts = [skin, helmet(w, a), ...fist(w, a, frame)]
  const geometry = mergeGeometries(parts)
  geometry.sitter = a.body
  geometry.computeBoundingSphere()
  a.o.geometry = geometry
  for (const part of parts) part.dispose()
}

function spear(w, a) {
  const m = new Model(w, a.u, a.v, 'Пика · ' + a.o.name)
  const tint = umber.clone()
  m.rod(
    [0, 0.068, 0],
    [0, 2.042, 0],
    shaftRadius,
    shaftRadius,
    (x, y, z) => {
      const grain = fb(x * 103 + z * 101, 7.6 * y + 11 * x)
      const grip = bell((y - seat) / 0.127)
      return tint
        .copy(umber)
        .lerp(soot, 0.19 + 0.46 * grain)
        .lerp(rimLight, 0.17 * grip * grain)
    },
    w.cpu ? 10 : 18
  )
  m.rod([0, 0, 0], [0, 0.082, 0], 0.0105, 0.0174, soot, 10)
  m.rod([0, 1.982, 0], [0, 2.126, 0], 0.02, 0.0165, steel, 10)
  const blade = [
    [0.015, 2.102],
    [0.032, 2.154],
    [0.031, 2.193],
    [0.022, 2.253],
    [0.0003, 2.423],
  ]
  rings(
    m,
    blade.length,
    4,
    (row, angle) => {
      const [r, y] = blade[row]
      return [r * Math.sin(angle), y, r * 0.39 * Math.cos(angle)]
    },
    (x, y, z) =>
      tint
        .copy(steel)
        .lerp(rimLight, 0.08 + 0.38 * smoothstep(x - 0.8 * z + 0.04 * (y - 2.12), -0.018, 0.034))
  )
  return m.place(a.o.scale.y)
}

export function hawk(w, o) {
  const a = o.actor
  const { b, body, character } = a
  const right = body.arms[1]
  const frame = gripFrame(right)
  const [period, at] = character.cue
  fit(w, a, frame)
  const haft = spear(w, a)

  const watchX = X(1712),
    watchZ = Z(351)
  a.focusTarget = new Vector3(watchX, terrainY(w.ground, watchX, watchZ) + 0.72, watchZ)
  a.restYaw = -0.17
  a.restPitch = 0.046
  a.restTilt = -0.046
  a.restBend = 0.027
  a.elbowDirection = { '-1': [-0.62, -0.44, -0.66], 1: [0.75, -0.56, -0.38] }

  let watch = 0
  let close = 0
  let release = 0
  let metal = 0
  let check = 0
  let loosen = 0
  a.study = (t) => {
    const cycle = cueCycle(t + 2.2, period, at)
    const now = t - (at + cycle * period)
    const variation = cueSpeed(a.id, cycle)
    const sample = now * character.rate * variation
    watch = pulse(now, -2.04, -0.67, 0.92, 2.31)
    close = pulse(now, -0.76, -0.07, 0.43, 1.52)
    release = pulse(sample, 2.57, 3.68, 3.94, 4.79)
    // The chin tucks on the second knock. His free hand opens
    // only when the last, heavier rattle has died away.
    check = pulse(sample, 0.68, 1.04, 1.16, 1.85)
    loosen = pulse(sample, 3.81, 4.32, 4.71, 5.29)
    metal =
      0.42 * pulse(sample, 0.266, 0.304, 0.34, 0.46) +
      0.58 * pulse(sample, 0.743, 0.801, 0.85, 0.95) +
      0.37 * pulse(sample, 2.09, 2.151, 2.21, 2.33) +
      pulse(sample, 3.715, 3.806, 3.86, 3.98)
    return {
      fix: 0.89 * watch,
      yaw: -0.086 * close + 0.069 * release,
      pitch: 0.071 * close + 0.045 * check - 0.064 * release,
      tilt: -0.057 * watch + 0.044 * release,
      incline: 0.038 * close - 0.016 * release,
      brow: 0.16 * watch - 0.29 * close - 0.081 * check,
      squint: 0.12 * watch + 0.19 * close + 0.105 * check,
      blink: 0.32 * pulse(sample, 3.41, 3.813, 3.869, 4.17),
      breath: -0.22 * close + 0.29 * release - 0.16 * loosen,
      smile: -0.2 * close + 0.066 * release,
      part: 0.082 * release,
      leftCurl: 0.22 * close + 0.069 * check - 0.103 * loosen,
    }
  }

  const point = frame.at(gripLength, 0, gripDepth)
  const support = new Vector3(0.267, 0, 0.328)
  const roll = new Quaternion()
  const up = new Vector3(0, 1, 0)
  const tilt = new Vector3(1, 0, 0)
  const vertical = new Quaternion().setFromUnitVectors(
    frame.axis,
    new Vector3(0.044, 1, 0.017).normalize()
  )
  const angle = new Quaternion()
  const contact = new Vector3()
  const direction = new Vector3()
  const base = new Vector3()
  const target = new Vector3()
  const lift = () => 0.004 + 0.108 * (a.stride?.weight ?? 0) * o.scale.y
  function readGrip(hand) {
    contact.copy(point).applyMatrix4(hand).applyMatrix4(o.matrixWorld)
    direction.copy(frame.axis).transformDirection(hand).transformDirection(o.matrixWorld)
    base.copy(contact).addScaledVector(direction, -seat * haft.scale.y)
  }
  a.carry = (side, origin, out) => {
    const walking = a.stride?.weight ?? 0
    if (side < 0) {
      pivot(
        out,
        b[2],
        origin,
        0.019 - 0.16 * close + 0.089 * loosen - 0.39 * (a.stride?.swing ?? 0) * (a.room ?? 1),
        -0.11 + 0.15 * watch - 0.12 * check,
        0.047 + 0.09 * release - 0.117 * loosen,
        -0.019 + 0.033 * close,
        0.007 + 0.021 * watch + 0.029 * close + 0.013 * check - 0.006 * loosen,
        0.035 + 0.05 * watch + 0.031 * check - 0.022 * loosen
      )
      return
    }
    // While planted, the haft pivots about its lower end. On patrol
    // the elbow rises first and the iron shoe swings behind the fist.
    const lean = 0.021 * watch - 0.013 * close - 0.009 * check + 0.016 * release - 0.008 * loosen
    angle.setFromAxisAngle(tilt, 0.074 * walking + lean + 0.002 * metal)
    angle.multiply(vertical).multiply(roll.setFromAxisAngle(frame.axis, -0.28 - 0.31 * walking))
    a.elbowDirection[1][1] = -0.56 + 0.51 * walking
    // His build scales the two horizontal axes independently. Measure
    // the length of the planted part along the transformed shaft.
    direction.copy(frame.axis).applyQuaternion(angle)
    const span = (seat * haft.scale.y) / contact.copy(direction).multiply(o.scale).length()
    target.copy(support).addScaledVector(direction, span).sub(contact.copy(point).applyQuaternion(angle))
    target.z -= 0.122 * walking
    out.makeRotationFromQuaternion(angle).setPosition(target)
    readGrip(out)
    out.elements[13] += (terrainY(w.ground, base.x, base.z) + lift() - base.y) / o.scale.y
  }

  const clasp = o.children.find((child) => child.name === 'Застёжка · ' + o.name)
  const pin = new Vector3(...character.pin)
  const chestNormal = new Vector3(-0.12, -0.04, 1).normalize()
  if (clasp) {
    const p = clasp.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      target.fromBufferAttribute(p, i).addScaledVector(chestNormal, 0.012)
      p.setXYZ(i, target.x, target.y, target.z)
    }
    clasp.geometry.computeBoundingSphere()
    pin.addScaledVector(chestNormal, 0.012)
    character.pin = pin.toArray()
  }
  function followHand() {
    readGrip(b[frame.joint])
    // Clearance may redirect the wrist. Let the ferrule find the slope
    // along the new shaft axis, so the same line still passes through the grip.
    const gap = lift()
    for (let i = 0; i < 4; i++) {
      const dy = terrainY(w.ground, base.x, base.z) + gap - base.y
      base.addScaledVector(direction, dy / direction.y)
    }
    haft.position.copy(base)
    haft.quaternion.setFromUnitVectors(up, direction)
    haft.updateMatrixWorld(true)
    if (clasp) {
      target.copy(pin).applyMatrix4(b[2])
      clasp.quaternion.setFromAxisAngle(tilt, 0.19 * metal)
      clasp.position.copy(target).sub(contact.copy(target).applyQuaternion(clasp.quaternion))
      clasp.updateMatrixWorld(true)
    }
  }

  a.bank = w.ground
  o.updateMatrixWorld(true)
  a.carry(1, right.wrist, b[frame.joint])
  followHand()
  haft.visible = false
  ;(w.afterHands ??= []).push(() => {
    haft.visible = o.visible
    followHand()
  })
}
