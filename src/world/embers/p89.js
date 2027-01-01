import { nativePalm } from '../nativeHand.js'
import { supporting } from '../cast.js'
import { BufferAttribute, MathUtils, Object3D, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { color, fb } from '../../paint.js'
import { Model, gold, teal } from '../art.js'
import { plant } from '../acting.js'
import { limbs } from '../clearance.js'
import { digit, hand } from '../extremities.js'
import { terrainY } from '../grove.js'
import { skins } from '../portrait.js'
import { bind, pivot, pulse } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const profile = {
  name: 'Старый страж с железной луной',
  build: [0.97, 0.47, 0.68, -0.18],
  face: [0.44, 0.54, 0.73, -0.32, 0.41, 0.5, -0.47, -0.52],
  tones: [0.52, -0.37, 0.47, 0.14, -0.22],
  cloth: 0x512829,
  metal: 'iron',
  cut: 'round',
  look: -0.67,
  pitch: 0.17,
  brace: 0.16,
  voice: 'huff',
  rate: 0.81,
  breath: 4.61,
}
export default profile

const { smoothstep, euclideanModulo } = MathUtils
const bell = (x, r) => Math.exp(-((x / r) ** 2))
const soot = color(0x251e1b)
const wool = color(profile.cloth)
const madder = color(0x9e624d)
const faded = color(0x8f8272)
const leather = color(0x514035)
const iron = color(0x505457)
const edge = color(0xb4bbb4)
const oxide = color(0x8a5943)
const umber = color(0x704e3f)
const flesh = color(0xbc9675)
const originalMetal = [color(gold), color(teal)]
const gripHeight = 1.202
const pikeLength = 2.287

function surface(g, tag) {
  const art = new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, tag)
  g.setAttribute('art', art)
  return g
}

// The lit edge is discontinuous where the rolled brim has been battered.
function cap(w, a) {
  const m = new Model(w, a.u, a.v, '')
  const rows = w.cpu ? 14 : 25
  const sides = w.cpu ? 36 : 76
  const dye = iron.clone()
  const bowl = rings(
    m,
    rows,
    sides,
    (row, angle) => {
      const s = Math.sin(angle)
      const c = Math.cos(angle)
      const rise = Math.max(0, row - 4) / (rows - 5)
      const arc = rise * Math.PI * 0.5
      const brim =
        0.308 +
        0.24 * c -
        0.037 * s +
        0.026 * Math.sin(4 * angle + 0.7) -
        0.06 * bell(s - 0.67, 0.19) * Math.max(0, c)
      const dent = 0.043 * bell(s + 0.67, 0.19) * bell(rise - 0.26, 0.16) * smoothstep(c, 0.11, 0.39)
      const hammer = 0.008 * Math.sin(15 * angle + 18 * rise) + 0.014 * Math.cos(6 * angle - 10 * rise)
      const rolled = [0.918, 1.007, 1.054, 1.039, 1][row] ?? 1
      const radius = Math.max(0.0004, Math.cos(arc) ** 0.87) * (rolled + hammer - dent)
      return [
        s * (0.794 + 0.082 * Math.max(0, -c)) * radius - 0.075 * rise,
        brim + (1.146 - brim) * Math.sin(arc) + ([0.009, -0.03, -0.026, 0.009, 0.036][row] ?? 0.036),
        c * (0.91 + 0.07 * Math.max(0, c)) * radius - 0.067 - 0.103 * rise,
      ]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      const mottled = fb(15 * x - 16 * z, 22 * y + 9 * z)
      const sideLight = smoothstep(z, -0.18, 0.64) * bell(y - 0.72 + 0.38 * x, 0.118)
      const nick = bell(y - 0.784 + 0.63 * x, 0.018) * bell(x - 0.43, 0.15)
      const rim = row === 2 || row === 3 ? smoothstep(z, -0.34, 0.85) : 0
      return dye
        .copy(soot)
        .lerp(iron, 0.42 + 0.55 * mottled)
        .lerp(oxide, 0.29 * mottled * bell(y - 0.36, 0.214))
        .lerp(edge, (0.24 + 0.27 * mottled) * sideLight + 0.34 * nick + 0.38 * rim)
        .multiplyScalar(row < 2 ? 0.63 : 1)
    }
  )
  return bind(surface(bowl, -0.29), 3).applyMatrix4(a.b[28])
}

function portrait(p, tint, head, a, joint) {
  head.copy(p).applyMatrix4(a.b[29])
  const { x, y, z } = head
  const width = Math.abs(x)
  const front = smoothstep(z, 0.29, 0.66)
  const orbit = front * bell(width - 0.295, 0.168) * bell(y + 0.015 + 0.096 * x, 0.108)
  const crest = front * bell(width - 0.39, 0.18) * bell(y + 0.218 - 0.14 * x, 0.099)
  const cheek = front * bell(width - 0.348, 0.154) * bell(y + 0.397 - 0.225 * x, 0.118)
  const tip = front * bell(x + 0.028 - 0.12 * y, 0.087) * bell(y + 0.232, 0.169)
  const ala = front * bell(width - 0.115, 0.048) * bell(y + 0.319 + 0.085 * x, 0.039)
  const upperLip = front * bell(width - 0.122 + 0.36 * (y + 0.34), 0.034) * bell(y + 0.418, 0.128)
  const chin = front * bell(x - 0.018, 0.196) * bell(y + 0.7, 0.136)
  const jaw = bell(y + 0.59, 0.197) * smoothstep(width, 0.19, 0.5)
  if (joint === 3 || joint >= 10) {
    head.x += Math.sign(x) * (0.049 * crest - 0.099 * jaw) - 0.082 * tip
    head.y += 0.037 * chin - 0.031 * tip - 0.021 * upperLip
    head.z += 0.084 * crest - 0.089 * cheek + 0.082 * tip + 0.034 * ala + 0.045 * chin - 0.024 * upperLip
    p.copy(head).applyMatrix4(a.b[28])
  }
  const glaze = fb(29 * x + 8 * z, 24 * y - 21 * z)
  if (joint === 3) {
    const bag = front * bell(width - 0.28, 0.142) * bell(y + 0.124 + 0.055 * x, 0.045)
    const crow = front * bell(width - 0.443, 0.096) * bell(y + 0.052, 0.076)
    const creases = 0.5 + 0.5 * Math.sin(170 * y + 46 * width + 14 * z)
    const beardLine = -0.465 + 0.24 * smoothstep(width, 0.33, 0.61) - 0.03 * x
    const beard = (1 - smoothstep(y, beardLine - 0.115, beardLine)) * smoothstep(z, -0.4, 0.41)
    const nape = 1 - smoothstep(z, -0.42, 0.22)
    const bristles = fb(83 * x + 44 * z, 62 * y - 17 * x)
    const temple = nape * smoothstep(y, -0.15 + 0.34 * (1 - nape), 0.11 + 0.18 * (1 - nape))
    tint
      .lerp(oxide, 0.22 * crest + 0.24 * tip + 0.21 * ala)
      .lerp(umber, 0.36 * orbit + 0.32 * cheek + 0.3 * upperLip + 0.26 * crow * creases)
      .lerp(flesh, 0.29 * crest + 0.39 * bag + 0.12 * chin)
      .lerp(soot, beard * (0.14 + 0.35 * bristles) + temple * (0.43 + 0.27 * bristles))
      .lerp(faded, (beard * 0.49 + temple * 0.23) * bristles)
      .multiplyScalar(0.86 + 0.27 * glaze)
  } else if (joint === 4 || joint === 5) tint.lerp(iron, 0.14)
  else if (joint >= 10) tint.lerp(umber, 0.22 + 0.19 * glaze)
}

function tunic(p, tint, art, i, a, pin, skin) {
  const { pelvis, theta, dip, yaw } = a.body
  const { x, y, z } = p
  const c = Math.cos(theta)
  const s = Math.sin(theta)
  const h = c * (y - pelvis) + s * z - x * dip
  const d = c * z - s * (y - pelvis) + x * Math.sin(yaw)
  const side = Math.abs(x)
  const front = smoothstep(d, 0.031, 0.106)
  const back = 1 - smoothstep(d, -0.116, -0.033)
  const grain = fb(28 * x + 19 * d, 37 * h - 11 * d)
  const nap = 0.5 + 0.5 * Math.sin(171 * h + 68 * x + 4 * Math.sin(24 * d))
  const neckline = 0.635 + 0.16 * side - 0.045 * front - 0.036 * x
  const bare = smoothstep(h, neckline + 0.007, neckline + 0.036)
  const collar = bell(h - neckline, 0.014)
  const closure = front * bell(x + 0.047 + 0.095 * (h - 0.34), 0.011)
  const yoke = back * bell(h - 0.442 + 0.33 * side, 0.016)
  const shoulder = back * bell(side - 0.107 - 0.22 * (h - 0.41), 0.064) * bell(h - 0.408, 0.116)
  const spine = back * bell(x + 0.024, 0.022) * bell(h - 0.34, 0.147)
  const fold = bell(h - 0.187 - 0.59 * side, 0.117) * Math.sin(76 * h + 40 * x - 12 * d)
  const binding = bell(h - 0.083 + 0.13 * x, 0.018)
  const hem = bell(h + 0.027 + 0.08 * x + 0.01 * Math.sin(32 * d), 0.02)
  const relief =
    (0.011 * collar +
      0.008 * shoulder -
      0.005 * spine +
      0.004 * fold +
      0.005 * closure +
      0.005 * binding +
      0.006 * hem) *
    smoothstep(p.distanceTo(pin), 0.024, 0.058) *
    (1 - bare)
  p.z += Math.sign(d) * c * relief
  p.y -= Math.sign(d) * s * relief
  tint
    .copy(soot)
    .lerp(wool, 0.59 + 0.4 * grain)
    .lerp(madder, 0.075 * nap + 0.17 * grain + 0.14 * shoulder + 0.13 * Math.max(0, fold))
    .lerp(leather, 0.86 * binding)
    .lerp(soot, 0.34 * spine + 0.31 * closure + 0.28 * yoke)
    .lerp(faded, 0.25 * collar + 0.13 * hem + 0.08 * yoke * nap)
    .lerp(skin, bare * (0.8 + 0.13 * grain))
  art.setXYZ(i, x + d * 0.46, h, -0.38 + 0.38 * bare)
}

function limbsPaint(p, tint, art, i, a, joint) {
  const { x, y, z } = p
  const grain = fb(43 * x + 14 * z, 49 * y - 11 * z)
  if (joint < 19) {
    const { elbow, wrist } = a.body.arms[Number(joint >= 16)]
    const e = Math.hypot(x - elbow[0], y - elbow[1], z - elbow[2])
    const r = Math.hypot(x - wrist[0], y - wrist[1], z - wrist[2])
    const cuff = bell(r - 0.042, 0.019)
    const folds = bell(e - 0.063, 0.043) * (0.5 + 0.5 * Math.sin(163 * e + 27 * y))
    const seam = bell(z - elbow[2] + 0.05, 0.012)
    tint
      .copy(wool)
      .lerp(madder, 0.3 * grain + 0.12 * seam)
      .lerp(soot, 0.42 * folds)
      .lerp(leather, 0.8 * cuff)
      .lerp(faded, 0.16 * bell(r - 0.034, 0.006))
    art.setXYZ(i, x + 0.37 * y, r, -0.38)
  } else {
    const { ankle } = a.body.legs[Number(joint >= 22)]
    const top = ankle[1] + 0.19 - 0.126 * (z - ankle[2])
    const boot = 1 - smoothstep(y, top - 0.024, top + 0.015)
    const instep = smoothstep(z, ankle[2] + 0.033, ankle[2] + 0.134)
    const wrinkle = bell(y - ankle[1] - 0.087, 0.058) * (0.5 + 0.5 * Math.sin(154 * y - 25 * z))
    tint
      .copy(soot)
      .lerp(wool, 0.14 + 0.08 * grain)
      .lerp(leather, boot * (0.69 + 0.28 * grain))
      .lerp(faded, boot * (0.15 * wrinkle + 0.13 * instep) + 0.14 * bell(y - top, 0.011))
    art.setXYZ(i, x + z * 0.33, y, -0.38 + 0.12 * boot)
  }
}

function grip(arm) {
  const wrist = new Vector3(...arm.wrist)
  const along = wrist
    .clone()
    .sub(new Vector3(...arm.elbow))
    .normalize()
  const palm = new Vector3(-1, 0.045, 0.14)
  palm.addScaledVector(along, -palm.dot(along)).normalize()
  const axis = new Vector3().crossVectors(palm, along)
  const at = (l, h, d) =>
    wrist.clone().addScaledVector(along, l).addScaledVector(axis, h).addScaledVector(palm, d)
  return { wrist, palm, axis, at, point: at(0.089, 0, 0.032), joint: arm.id + 2 }
}

function hands(w, a, grasp) {
  const m = new Model(w, a.u, a.v, '')
  const skin = skins[a.k]
  const tone = color(skin)
  const warm = tone.clone().lerp(oxide, 0.55)
  const dye = warm.clone()
  const { at, palm } = grasp
  const palmRows = [
    [-0.024, -0.001, 0, 0.021, 0.021],
    [0.005, 0, 0, 0.024, 0.021],
    [0.028, 0, -0.004, 0.031, 0.019],
    [0.051, -0.001, -0.008, 0.038, 0.022],
    [0.069, -0.002, -0.006, 0.04, 0.018],
    [0.085, -0.002, -0.001, 0.034, 0.012],
    [0.093, 0.002, -0.002, 0.019, 0.003],
  ]
  sweep(
    m,
    palmRows.map(([l, h, d, r, z]) => [...at(l, h, d), r, z]),
    (x, y, z) => dye.copy(tone).lerp(warm, 0.26 + 0.57 * fb(41 * x - 22 * z, 49 * y + 11 * z)),
    w.cpu ? 12 : 20,
    palm.toArray()
  )
  nativePalm(m.shapes.at(-1), supporting(), w.cpu ? 12 : 20)
  const back = palm.clone().negate().toArray()
  for (let i = 0; i < 4; i++) {
    digit(
      m,
      (t) => {
        const curl = -0.55 + Math.PI * 1.07 * t
        const radius = 0.0275 - i * 0.0008
        return at(
          0.089 + radius * Math.sin(curl),
          0.028 - 0.0184 * i + 0.006 * t,
          0.032 - radius * Math.cos(curl)
        ).toArray()
      },
      0.0093 - 0.00058 * i,
      skin,
      back,
      0.86,
      1,
      i + 1
    )
  }
  digit(
    m,
    (t) => at(0.031 + 0.086 * t, 0.024 + 0.024 * Math.sin(2.5 * t), 0.003 + 0.052 * t).toArray(),
    0.015,
    skin,
    back,
    0.86,
    1,
    0
  )
  const shapes = m.shapes.splice(0).map((g) => bind(surface(g, 0), grasp.joint))
  const { elbow, wrist, d, id, finger } = a.body.arms[0]
  hand(m, elbow, wrist, d, skin, false, 0.32, -0.17)
  for (const g of m.shapes)
    shapes.push(
      bind(surface(g, 0), id + 2, finger, (x, y, z) =>
        smoothstep(Math.hypot(x - wrist[0], y - wrist[1], z - wrist[2]), 0.082, 0.149)
      )
    )
  return shapes
}

// The skirts are a separate panel so the lower hem can clear the moving
// thighs. Above the hem the drape is carried by the pelvis.
function skirt(w, a) {
  const m = new Model(w, a.u, a.v, '')
  const { pelvis, hips, legs } = a.body
  const sides = w.cpu ? 44 : 80
  const dye = wool.clone()
  const rows = [
    [-0.145, 0.189, 0.161],
    [-0.156, 0.208, 0.183],
    [-0.143, 0.212, 0.186],
    [-0.113, 0.208, 0.181],
    [-0.075, 0.201, 0.168],
    [-0.019, 0.197, 0.161],
    [0.032, 0.188, 0.158],
    [0.074, 0.177, 0.146],
    [0.092, 0.171, 0.143],
    [0.111, 0.165, 0.135],
    [0.127, 0.147, 0.116],
  ]
  const g = rings(
    m,
    rows.length,
    sides,
    (row, angle) => {
      const [h, width, depth] = rows[row]
      const s = Math.sin(angle)
      const c = Math.cos(angle)
      const hang = 1 - smoothstep(h, -0.13, 0.102)
      const opening =
        bell(s + 0.052, 0.16) * Math.max(0, c) + 0.8 * bell(s - 0.045, 0.21) * Math.max(0, -c)
      const fold = 0.012 * Math.sin(9 * angle + 8 * h) + 0.009 * Math.cos(5 * angle - 18 * h)
      const radius = 1 + 0.6 * fold + 6 * hang * fold
      return [
        hips * 0.92 + s * radius * width,
        pelvis + h + hang * (0.047 * opening + 0.026 * s + 0.007 * Math.sin(7 * angle)),
        c * radius * depth + 0.012 * hang,
      ]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      const grain = fb(35 * x + 31 * z, 46 * y - 22 * z)
      const trim = Number(row === 2)
      const belt = Number(row === 8 || row === 9)
      return dye
        .copy(wool)
        .lerp(madder, 0.08 + 0.24 * grain + 0.11 * trim)
        .lerp(soot, row === 0 ? 0.6 : 0.21 - 0.14 * grain)
        .lerp(leather, 0.86 * belt)
        .lerp(faded, 0.095 * trim + 0.08 * belt * grain)
    }
  )
  surface(g, -0.38)
  const { position, art } = g.attributes
  const joints = new BufferAttribute(new Uint8Array(3 * position.count), 3)
  for (let i = 0; i < position.count; i++) {
    const [h] = rows[Math.floor(i / sides)]
    const x = position.getX(i) - hips * 0.92
    const z = position.getZ(i)
    const fit = 0.55 * smoothstep(-h, 0.027, 0.145) * smoothstep(Math.abs(x), 0.018, 0.126)
    joints.setXYZ(i, 1, legs[Number(x > 0)].thigh, Math.round(255 * fit))
    art.setXY(i, x + 0.38 * z, h)
  }
  g.setAttribute('joints', joints)
  return g
}

function fit(w, a, grasp, pin) {
  const mesh = a.o.geometry.clone()
  const { position, color: pigment, joints, art } = mesh.attributes
  const kept = new Int32Array(position.count).fill(-1)
  const point = new Vector3()
  const head = new Vector3()
  const tint = soot.clone()
  const skin = color(skins[a.k]).lerp(umber, 0.16)
  let count = 0
  let features = false
  let attachment
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const neck = joint === 3 && joints.getY(i) === 2
    tint.fromBufferAttribute(pigment, i)
    features ||= joint === 4
    const trim =
      joint <= 3 &&
      originalMetal.some(
        (c) => Math.abs(c.r - tint.r) + Math.abs(c.g - tint.g) + Math.abs(c.b - tint.b) < 1e-6
      )
    if (!joint || (features && neck) || trim || joint === 15 || joint === 18) continue
    kept[i] = count++
    point.fromBufferAttribute(position, i)
    if (joint === 2 && point.equals(pin))
      attachment = { toward: a.b[joints.getY(i)], weight: joints.getZ(i) / 255 }
    if (joint >= 3 && joint <= 12 && !neck) portrait(point, tint, head, a, joint)
    else if (joint <= 3) tunic(point, tint, art, i, a, pin, skin)
    else limbsPaint(point, tint, art, i, a, joint)
    position.setXYZ(i, point.x, point.y, point.z)
    pigment.setXYZ(i, tint.r, tint.g, tint.b)
  }
  const indices = []
  const source = mesh.index.array
  for (let i = 0; i < source.length; i += 3) {
    const [x, y, z] = [kept[source[i]], kept[source[i + 1]], kept[source[i + 2]]]
    if (Math.min(x, y, z) >= 0) indices.push(x, y, z)
  }
  for (const [name, from] of Object.entries(mesh.attributes)) {
    const to = new BufferAttribute(
      new from.array.constructor(count * from.itemSize),
      from.itemSize,
      from.normalized
    )
    for (let i = 0; i < kept.length; i++) if (kept[i] >= 0) to.copyAt(kept[i], from, i)
    mesh.setAttribute(name, to)
  }
  mesh.setIndex(indices)
  const lids = mesh.attributes.normal.clone()
  mesh.computeVertexNormals()
  const { joints: fitted, normal } = mesh.attributes
  for (let i = 0; i < count; i++) {
    if (fitted.getX(i) === 3 && (fitted.getY(i) === 7 || fitted.getY(i) === 8)) normal.copyAt(i, lids, i)
  }
  const parts = [mesh, cap(w, a), skirt(w, a), ...hands(w, a, grasp)]
  const geometry = mergeGeometries(parts)
  geometry.sitter = a.body
  geometry.computeBoundingSphere()
  a.o.geometry = geometry
  for (const g of parts) g.dispose()
  return attachment
}

function ironClasp(w, a, pin) {
  const name = 'Застёжка · ' + a.o.name
  const old = a.o.getObjectByName(name)
  old.removeFromParent()
  old.geometry.dispose()
  const m = new Model(w, a.u, a.v, name)
  const sides = w.cpu ? 24 : 48
  const dye = iron.clone()
  const bevel = [
    [0.001, -0.009],
    [0.027, 0.002],
    [0.031, 0.006],
    [0.031, 0.011],
    [0.027, 0.015],
    [0.024, 0.015],
    [0.021, 0.011],
    [0.015, 0.011],
    [0.0001, 0.009],
  ]
  rings(
    m,
    bevel.length,
    sides,
    (row, angle) => {
      const [r, z] = bevel[row]
      const worn = 1 + 0.019 * Math.sin(7 * angle) + 0.006 * Math.cos(19 * angle)
      return [r * worn * Math.cos(angle), r * worn * Math.sin(angle), z]
    },
    (x, y, z) => {
      const patina = fb(151 * x - 94 * y, 183 * y + 29 * x)
      return dye
        .copy(soot)
        .lerp(iron, 0.47 + 0.49 * patina)
        .lerp(oxide, 0.25 * bell(x + 0.015, 0.013) * patina)
        .lerp(edge, 0.43 * smoothstep(z, 0.011, 0.015) * smoothstep(x + y, -0.024, 0.031))
    }
  )
  // A crescent worn flush at its points. The lower half gathers oxide.
  const points = w.cpu ? 15 : 25
  const arc = Array.from({ length: points }, (_, i) => {
    const t = i / (points - 1)
    const angle = (0.345 + 1.39 * t) * Math.PI
    const width = 0.0003 + 0.0039 * Math.sin(Math.PI * t) ** 1.17
    return [0.0168 * Math.cos(angle) + 0.0029, 0.017 * Math.sin(angle), 0.013, width, 0.52 * width]
  })
  sweep(m, arc, (x, y) => dye.copy(iron).lerp(edge, 0.27 + 0.39 * fb(94 * x, 125 * y)), 8, [0, 0, 1])
  for (const g of m.shapes) surface(g, -0.29)
  const clasp = m.place()
  a.o.add(clasp)
  clasp.position.copy(pin)
  return clasp
}

function pike(w, a) {
  const m = new Model(w, a.u, a.v, 'Пика · ' + a.o.name)
  const tint = iron.clone()
  rings(
    m,
    w.cpu ? 17 : 34,
    w.cpu ? 11 : 18,
    (row, angle) => {
      const t = row / (w.cpu ? 16 : 33)
      const r = (0.017 - 0.003 * t) * (1 + 0.05 * Math.cos(4 * angle + t))
      return [r * Math.sin(angle), 0.037 + 1.99 * t, r * Math.cos(angle)]
    },
    (x, y, z) => {
      const grain = fb(178 * x + 118 * z + Math.sin(y * 7), 3.4 * y)
      return tint
        .copy(soot)
        .lerp(leather, 0.41 + 0.51 * grain)
        .lerp(faded, 0.22 * bell(y - gripHeight, 0.177))
    }
  )
  m.rod([0, 0, 0], [0, 0.086, 0], 0.011, 0.018, iron, 10)
  m.rod([0, 1.941, 0], [0, 2.061, 0], 0.019, 0.016, iron, 10)
  const blade = [
    [0.014, 2.024],
    [0.017, 2.055],
    [0.034, 2.104],
    [0.026, 2.151],
    [0.0006, pikeLength],
  ]
  rings(
    m,
    blade.length,
    4,
    (row, angle) => {
      const [r, y] = blade[row]
      return [r * Math.sin(angle), y, r * 0.32 * Math.cos(angle)]
    },
    (x, y, z) => tint.copy(iron).lerp(edge, 0.16 + 0.54 * smoothstep(x - z, -0.019, 0.028))
  )
  return m.place(a.o.scale.y)
}

export function ironMoon(w, o, recruit) {
  const a = o.actor
  const { b, body, character } = a
  const arm = body.arms[1]
  const grasp = grip(arm)
  const pin = new Vector3(...character.pin)
  const { toward, weight } = fit(w, a, grasp, pin)
  const clasp = ironClasp(w, a, pin)
  const shaft = pike(w, a)
  const mouth = new Vector3(-0.012, -0.49, 0.757).applyMatrix4(b[28])
  const throat = new Object3D()
  throat.name = o.name + ' · выдох'
  o.add(throat)
  a.breathSource = {
    anchor: throat,
    name: character.voice,
    cue: character.cue,
    pitch: character.rate,
    gain: 0.058,
  }
  const [period, at] = character.cue
  const [recruitPeriod, recruitAt] = recruit.character.cue
  a.focusTarget = recruit
  a.restBend = 0.084
  a.restYaw = 0.11
  a.restPitch = 0.075
  a.restTilt = -0.024
  a.elbowDirection = { '-1': [-0.69, -0.59, -0.39], 1: [0.67, -0.61, -0.6] }

  let watch = 0
  let set = 0
  let release = 0
  let claspTurn = 0
  a.study = (t) => {
    const beat = euclideanModulo(t - at + 2.5, period) - 2.5
    const heard = euclideanModulo(t - recruitAt, recruitPeriod)
    const close = 1 - smoothstep(o.position.distanceTo(recruit.o.position), 2.45, 4.1)
    watch = pulse(heard, 0.36, 1.28, 1.79, 3.17) * close
    set = pulse(beat, -2.14, -0.91, -0.29, 0.47)
    release = pulse(beat, 0.064, 0.38, 0.61, 1.19)
    claspTurn = 0.67 * pulse(beat, 1.21, 1.45, 1.52, 1.75) + 0.29 * pulse(beat, 1.63, 1.82, 1.9, 2.13)
    return {
      fix: 0.91 * watch,
      yaw: -0.101 * set + 0.041 * release,
      pitch: 0.082 * set - 0.025 * watch,
      tilt: -0.063 * watch + 0.034 * set,
      incline: 0.039 * set - 0.023 * release,
      brow: -0.24 * set + 0.19 * watch,
      squint: 0.19 * set + 0.15 * watch,
      smile: -0.11 * set + 0.08 * release,
      part: 0.14 * release,
      blink: 0.63 * pulse(beat, 0.02, 0.438, 0.486, 0.911),
      breath: 0.36 * set - 0.27 * release,
      leftCurl: 0.2 * set - 0.17 * release,
    }
  }

  const up = new Vector3(0, 1, 0)
  const across = new Vector3(1, 0, 0)
  const front = new Vector3(0, 0, 1)
  const rest = new Quaternion().setFromUnitVectors(grasp.axis, new Vector3(-0.021, 1, 0.025).normalize())
  const turn = new Quaternion()
  const roll = new Quaternion()
  const anchorTurn = new Quaternion()
  const centre = new Vector3()
  const axis = new Vector3()
  const foot = new Vector3()
  const local = new Vector3()
  const probe = new Vector3()
  const push = new Vector3()
  const slide = new Vector3()
  const inverse = new Quaternion()
  const direction = new Vector3()
  const shoulder = new Vector3()
  const lift = () => 0.004 + 0.081 * (a.stride?.weight ?? 0) * o.scale.y

  function readGrip(hand) {
    centre.copy(grasp.point).applyMatrix4(hand).applyMatrix4(o.matrixWorld)
    axis.copy(grasp.axis).transformDirection(hand).transformDirection(o.matrixWorld)
    foot.copy(centre).addScaledVector(axis, -gripHeight * shaft.scale.y)
  }

  a.carry = (d, wrist, hand) => {
    const stride = a.stride?.weight ?? 0
    const room = (1 - stride) * (1 - 0.74 * (a.tuck ?? 0)) * (a.room ?? 1)
    if (d < 0) {
      pivot(
        hand,
        b[2],
        wrist,
        0.117 - 0.31 * set * room - 0.29 * (a.stride?.swing ?? 0),
        0.13 - 0.22 * set * room,
        0.073 * release * room - 0.041,
        -0.012 - 0.029 * release * room,
        0.032 + 0.051 * set * room,
        -0.049 + 0.084 * release * room
      )
      return
    }
    turn
      .setFromAxisAngle(across, 0.05 * stride + (0.039 * set - 0.035 * release) * room)
      .multiply(rest)
      .premultiply(roll.setFromAxisAngle(front, -0.024 * set * room))
    local.copy(grasp.wrist)
    local.x += 0.069 - 0.014 * stride + 0.018 * set * room
    local.z -= 0.05 + 0.074 * stride - 0.021 * release * room
    local.sub(centre.copy(grasp.wrist).applyQuaternion(turn))
    hand.makeRotationFromQuaternion(turn).setPosition(local)
    readGrip(hand)
    hand.elements[13] += (terrainY(w.ground, foot.x, foot.z) + lift() - foot.y) / o.scale.y
  }

  function clearShaft(hand) {
    if (!a.nearBodies?.length) return
    const length = pikeLength * shaft.scale.y
    const padding = 0.023 * shaft.scale.y
    const reach = 0.217 * o.scale.y
    const margin = 0.031
    slide.set(0, 0, 0)
    // Move the complete hand and shaft if a passing elbow uses this
    // strip of ground. Replant the elbow with its cleared direction.
    for (let pass = 0; pass < 5; pass++) {
      let nearest = margin
      push.set(0, 0, 0)
      for (const other of a.nearBodies) {
        for (const group of [other.shell, other.outline ?? []]) {
          for (const ball of group) {
            probe.copy(ball.centre).sub(foot).sub(slide)
            probe.addScaledVector(axis, -MathUtils.clamp(probe.dot(axis), 0, length))
            const gap = probe.length() - ball.radius * other.size - padding
            if (gap >= nearest) continue
            nearest = gap
            push.set(-probe.x, 0, -probe.z).normalize()
          }
        }
      }
      if (!push.lengthSq()) break
      slide.addScaledVector(push, Math.min(reach - slide.length(), margin - nearest))
    }
    if (slide.lengthSq() < 1e-8) return
    slide.applyQuaternion(inverse.copy(o.quaternion).invert()).divideScalar(o.scale.y)
    direction.fromArray(arm.elbow).applyMatrix4(b[arm.id])
    direction.sub(shoulder.fromArray(arm.shoulder).applyMatrix4(b[arm.id]))
    hand.elements[12] += slide.x
    hand.elements[14] += slide.z
    plant(b, arm.id, arm.shoulder, arm.elbow, arm.wrist, b[2], hand, direction.toArray())
    readGrip(hand)
    limbs(a)
  }

  function place(clink, clear = false) {
    // A cleared wrist is authoritative. Plant the ferrule along the
    // shaft itself so changing height cannot separate wood and fingers.
    const hand = b[grasp.joint]
    readGrip(hand)
    if (clear) clearShaft(hand)
    const gap = lift()
    for (let i = 0; i < 5; i++)
      foot.addScaledVector(axis, (terrainY(w.ground, foot.x, foot.z) + gap - foot.y) / axis.y)
    shaft.position.copy(foot)
    shaft.quaternion.setFromUnitVectors(up, axis)
    shaft.updateMatrixWorld(true)
    clasp.position.copy(pin).applyMatrix4(b[2]).lerp(local.copy(pin).applyMatrix4(toward), weight)
    clasp.quaternion
      .setFromRotationMatrix(b[2])
      .slerp(anchorTurn.setFromRotationMatrix(toward), weight)
      .multiply(roll.setFromAxisAngle(up, -0.19 + 0.18 * claspTurn))
    clasp.updateMatrixWorld(true)
    throat.position.copy(mouth).applyMatrix4(b[body.face.slot])
    throat.updateMatrixWorld(true)
    if (clink) w.cue?.('peakClink', clasp)
  }

  o.updateMatrixWorld(true)
  a.carry(1, body.arms[1].wrist, b[grasp.joint])
  place(false)
  shaft.visible = false
  let previous = -Infinity
  ;(w.afterHands ??= []).push((t) => {
    shaft.visible = o.visible
    const clink = at + 1.43 + period * Math.floor((t - at - 1.43) / period)
    place(o.visible && t - previous < 0.25 && previous < clink && t >= clink, a.last === t)
    previous = t
  })
}
