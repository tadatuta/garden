import { nativePalm } from '../nativeHand.js'
import { supporting } from '../cast.js'
import { cueSpeed } from '../events.js'
import { BufferAttribute, MathUtils, Matrix4, Object3D, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { color, fb } from '../../paint.js'
import { plant } from '../acting.js'
import { Model, gold, teal } from '../art.js'
import { limbs } from '../clearance.js'
import { digit } from '../extremities.js'
import { terrainY } from '../grove.js'
import { skins } from '../portrait.js'
import { bind, pivot, pulse } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const profile = {
  name: 'Дозорный слушает сталь',
  build: [0.73, -0.36, 0.52, -0.19],
  face: [-0.74, 0.44, 0.87, 0.72, 0.85, 0.61, -0.82, -0.47],
  tones: [0.36, -0.43, 0.54, 0.24, 0.41],
  cloth: 0x293342,
  metal: 'iron',
  cut: 'lozenge',
  look: -0.58,
  pitch: 0.36,
  brace: 0.17,
  voice: 'chain',
  rate: 0.82,
  breath: 5.43,
}
export default profile

const { euclideanModulo, smoothstep } = MathUtils
const bell = (x, width) => Math.exp(-((x / width) ** 2))
const ink = color(0x242322)
const wool = color(profile.cloth)
const slate = color(0x777979)
const hose = color(0x3d3b3b)
const wax = color(0xbfa680)
const rust = color(0x9f5a3f)
const clay = color(0x783e2a)
const umber = color(0x48352a)
const oxide = color(0x49494b)
const steel = color(0xb1aea0)
const stock = [color(gold), color(teal)]
const haft = 0.014

function surface(g, kind, joint) {
  const art = new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, kind)
  g.setAttribute('art', art)
  return joint == null ? g : bind(g, joint)
}

// The umber head at (1718, 297) has a low dark perimeter above the face.
// Turn the recess under the edge into a lining as it curves over the nape.
function helm(w, a) {
  const m = new Model(w, a.u, a.v, '')
  const rows = w.cpu ? 16 : 28
  const sides = w.cpu ? 35 : 72
  const dye = oxide.clone()
  const edge = (t) => 0.265 + 0.24 * Math.cos(t) + 0.041 * Math.sin(t - 0.34) + 0.035 * Math.cos(2 * t)
  const rim = [0.879, 0.98, 1.027, 1.014, 1]
  const lip = [0.006, -0.029, -0.021, 0.021, 0.049]
  rings(
    m,
    rows,
    sides,
    (row, t) => {
      const s = Math.sin(t),
        c = Math.cos(t)
      const f = Math.max(0, row - 4) / (rows - 5)
      const arc = f * Math.PI * 0.5
      const knocks = 0.013 * Math.sin(7 * t + 1.8 * f) + 0.009 * Math.cos(13 * t - 5 * f)
      const dent = -0.044 * bell(s + 0.61, 0.22) * bell(f - 0.49, 0.21) * smoothstep(c, -0.3, 0.33)
      const radius = Math.max(0.001, Math.cos(arc)) ** 0.72 * ((rim[row] ?? 1) + knocks + dent)
      return [
        0.811 * s * radius - 0.07 * Math.sin(arc),
        edge(t) + (1.096 - edge(t)) * Math.sin(arc) + (lip[row] ?? lip[4]),
        (0.912 + 0.027 * c) * c * radius - 0.122 - 0.027 * f,
      ]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      const scale = fb(29 * x - 13 * z, 31 * y + 11 * z)
      const cold = bell(y - 0.68 + 0.42 * x, 0.144) * smoothstep(z, -0.21, 0.68)
      const chip = bell(x - 0.49, 0.086) * bell(y - 0.61 - 0.14 * x, 0.032)
      const rubbed = row === 2 ? (0.17 + 0.29 * scale) * smoothstep(z, -0.49, 0.77) : 0
      return dye
        .copy(ink)
        .lerp(oxide, 0.41 + 0.41 * scale)
        .lerp(clay, 0.32 * scale * (1 - cold))
        .lerp(steel, rubbed + 0.46 * cold * (0.3 + 0.7 * scale) + 0.31 * chip)
        .multiplyScalar(row < 2 ? 0.65 : 1)
    }
  )
  const hairRows = w.cpu ? 8 : 14
  rings(
    m,
    hairRows,
    sides,
    (row, t) => {
      const q = row / (hairRows - 1)
      const x = Math.sin(t),
        z = Math.cos(t)
      const fade = smoothstep(-z, 0.09, 0.79)
      const locks = 0.021 * Math.sin(27 * t - 3 * q) + 0.009 * Math.cos(43 * t + 6 * q)
      const bottom = edge(t) - 0.077 - 0.32 * fade
      return [
        x * (0.739 + locks + 0.027 * q),
        bottom + 0.26 * q + locks * (1 - q),
        (0.865 + locks - 0.029 * q) * z - 0.116,
      ]
    },
    (x, y, z) => dye.copy(ink).lerp(umber, 0.34 + 0.6 * fb(63 * x + 19 * z, 15 * y))
  )
  return m.shapes.map((g) => surface(g, -0.22, 3).applyMatrix4(a.b[28]))
}

function visage(p, dye, a, joint) {
  const { x, y, z } = p.applyMatrix4(a.b[29])
  const s = Math.abs(x)
  const front = smoothstep(z, 0.25, 0.65)
  const brow = front * bell(s - 0.23, 0.188) * bell(y - 0.13 + 0.15 * x, 0.093)
  const bridge = front * bell(x + 0.018, 0.1) * bell(y + 0.174, 0.188)
  const tip = front * bell(x + 0.028, 0.096) * bell(y + 0.255, 0.09)
  const malar = front * bell(s - 0.36, 0.155) * bell(y + 0.19 + 0.16 * x, 0.108)
  const hollow = front * bell(s - 0.39, 0.15) * bell(y + 0.375 + 0.19 * x, 0.111)
  const socket = front * bell(s - 0.256, 0.166) * bell(y + 0.09 + 0.21 * x, 0.079)
  const masseter = bell(s - 0.463, 0.161) * bell(y + 0.493, 0.166)
  const chin = front * bell(x - 0.016, 0.224) * bell(y + 0.681, 0.142)
  const philtrum = front * bell(y + 0.396, 0.057) * bell(s - 0.046, 0.031)
  const lid = joint >= 4 && joint < 10
  p.x += Math.sign(x) * (0.043 * masseter + 0.025 * malar) - 0.018 * bridge
  p.y -= 0.032 * tip - 0.018 * malar + 0.012 * chin
  p.z += 0.025 * brow + 0.077 * bridge + 0.029 * tip + 0.058 * malar - 0.039 * hollow + 0.041 * chin
  p.z += 0.014 * philtrum - (lid ? 0.005 : 0.017) * socket
  if (joint === 3) {
    const scumble = fb(45 * x - 13 * z, 34 * y + 16 * z)
    const planes = fb(15 * x + 21 * z, 18 * y + 8 * x)
    const stubble = smoothstep(-y, 0.411, 0.686) * (0.41 + 0.59 * front)
    const fold = front * bell(s - 0.121 + 0.39 * (y + 0.312), 0.027) * bell(y + 0.404, 0.111)
    dye
      .lerp(rust, 0.26 * malar + 0.21 * tip + 0.12 * planes)
      .lerp(umber, 0.39 * hollow + 0.37 * socket + 0.19 * fold + stubble * (0.16 + 0.28 * scumble))
      .lerp(wax, 0.22 * malar * (0.35 + 0.65 * planes) + 0.19 * brow + 0.15 * bridge + 0.13 * chin)
      .multiplyScalar(0.84 + 0.29 * scumble)
  }
  p.applyMatrix4(a.b[28])
}

function tailoring(p, dye, art, i, joint, a, flesh) {
  const { x, y, z } = p
  const { arms, hips, pelvis, theta, dip, yaw } = a.body
  const c = Math.cos(theta),
    s = Math.sin(theta)
  const h = c * (y - pelvis) + s * z - dip * x
  const depth = c * z - s * (y - pelvis) + Math.sin(yaw) * x
  const side = Math.abs(x - hips * (1 - 1.28 * MathUtils.clamp(h / 0.53, 0, 1)))
  const noise = fb(35 * x + 15 * depth, 29 * y - 18 * z)
  const nap = 0.5 + 0.5 * Math.cos(223 * h + 63 * x + 12 * Math.sin(31 * depth + 7 * h))
  let bare = 0
  if (joint <= 3) {
    const front = smoothstep(depth, 0.035, 0.108)
    const back = smoothstep(-depth, 0.027, 0.102)
    const throat = 0.603 + 0.24 * side - 0.064 * front - 0.019 * x
    bare = smoothstep(h, throat - 0.003, throat + 0.034)
    const rim = bell(h - throat, 0.017)
    const seam = front * bell(x + 0.062 + 0.23 * (h - 0.31), 0.017)
    const waist = h - 0.143 - 0.087 * x
    const belt = bell(waist, 0.024)
    const piping = bell(Math.abs(waist) - 0.019, 0.006)
    const shirtTail = h - 0.019 + 0.033 * front + 0.018 * Math.sin(26 * x)
    const hem = bell(shirtTail, 0.018)
    const skirt = smoothstep(shirtTail, -0.013, 0.018) * (1 - smoothstep(h, 0.075, 0.14))
    const blade = back * bell(side - 0.088 - 0.29 * (h - 0.45), 0.055) * bell(h - 0.417 - 0.2 * x, 0.106)
    const channel = back * bell(x - 0.012, 0.019) * bell(h - 0.373, 0.184)
    const load = front * bell(h - 0.39 - 0.64 * x, 0.111) * bell(side - 0.082, 0.091)
    const pleat = Math.cos(84 * x + 14 * h + 9 * depth) * bell(h - 0.086, 0.087)
    const drag = front * bell(h - 0.217 - 0.69 * x, 0.036) * bell(side - 0.076, 0.108)
    const flange = 0.012 * skirt + 0.006 * hem + 0.006 * belt
    p.x += (x - hips) * flange * 3.8
    const relief =
      (1 - bare) *
      (0.014 * blade -
        0.007 * channel +
        0.009 * load +
        0.007 * seam +
        0.008 * rim +
        0.008 * pleat +
        0.008 * drag +
        flange)
    p.z += Math.sign(depth) * c * relief
    p.y -= Math.sign(depth) * s * relief
    dye
      .copy(wool)
      .lerp(slate, 0.08 + 0.25 * noise + 0.057 * nap + 0.27 * blade + 0.21 * load)
      .lerp(hose, 0.66 * (1 - smoothstep(shirtTail, -0.027, 0.016)))
      .lerp(ink, 0.77 * belt + 0.27 * channel + 0.18 * hem)
      .lerp(wax, 0.41 * rim + 0.17 * seam + 0.2 * piping + 0.12 * drag)
      .lerp(flesh, bare * (0.82 + 0.14 * noise))
  } else if (joint < 19) {
    const arm = arms[Number(joint >= 16)]
    const [wx, wy, wz] = arm.wrist
    const delta = Math.hypot(x - wx, y - wy, z - wz)
    const [ex, ey, ez] = arm.elbow
    const bend = bell(y - ey + 0.4 * (z - ez), 0.087)
    const gathering = bend * (0.5 + 0.5 * Math.cos(142 * (y - ey) + 61 * z + 38 * x))
    const cuff = bell(delta - 0.042, 0.012)
    bare = 1 - smoothstep(delta, 0.022, 0.057)
    p.x += arm.d * 0.008 * (gathering - 0.27 * bend)
    dye.copy(wool).lerp(slate, 0.13 + 0.24 * noise + 0.098 * nap + 0.18 * cuff)
    dye.lerp(ink, 0.23 * gathering).lerp(flesh, bare * (0.84 + 0.15 * noise))
  } else {
    const boot = 1 - smoothstep(y + 0.26 * z, 0.319, 0.361)
    const roll = boot * bell(y - 0.308 + 0.27 * z, 0.019)
    const crease = bell(y - 0.141 + 0.23 * z, 0.091) * (0.5 + 0.5 * Math.cos(112 * y + 33 * z))
    const sideSeam = bell(z + 0.054 + 0.21 * y, 0.017)
    // The leather pinches above the ankle. Leave the whole sole in the
    // original foot frame so the shared terrain solver sees its outline.
    const cuff = roll * (0.009 + 0.004 * noise) * smoothstep(y, 0.171, 0.228)
    p.x += Math.sign(x - hips) * cuff
    p.z += Math.sign(z) * (cuff + 0.003 * crease * smoothstep(y, 0.095, 0.141))
    dye
      .copy(hose)
      .lerp(slate, 0.19 * noise + 0.16 * sideSeam)
      .lerp(umber, boot * (0.79 + 0.19 * noise))
      .lerp(ink, 0.4 * crease + 0.19 * boot * smoothstep(-y, -0.049, 0.006))
      .lerp(slate, 0.25 * roll)
  }
  art.setXYZ(i, x + depth * 0.66, h, -0.37 * (1 - bare))
}

function palmFrame(arm) {
  const wrist = new Vector3(...arm.wrist)
  const long = wrist
    .clone()
    .sub(new Vector3(...arm.elbow))
    .normalize()
  const inside = new Vector3(-1, 0, 0.07)
  inside.addScaledVector(long, -inside.dot(long)).normalize()
  const shaft = new Vector3().crossVectors(inside, long)
  const point = (l, h, d) =>
    wrist.clone().addScaledVector(long, l).addScaledVector(shaft, h).addScaledVector(inside, d)
  return { point, shaft, inside, centre: point(0.103, 0, 0.031), joint: arm.id + 2 }
}

function fist(w, a, { point, inside, joint }) {
  const m = new Model(w, a.u, a.v, '')
  const skin = skins[a.k]
  const flesh = color(skin)
  const tint = flesh.clone()
  const back = inside.clone().negate().toArray()
  const rows = [
    [-0.019, 0.022, 0.02],
    [0.006, 0.025, 0.022],
    [0.035, 0.032, 0.023],
    [0.058, 0.037, 0.021],
    [0.077, 0.038, 0.018],
    [0.093, 0.034, 0.015],
    [0.1, 0.026, 0.008],
  ]
  sweep(
    m,
    rows.map(([l, width, depth]) => [...point(l, -0.001, (0.005 * l) / 0.1), width, depth]),
    (x, y, z) => tint.copy(flesh).lerp(rust, 0.17 + 0.34 * fb(78 * x + 17 * z, 53 * y)),
    w.cpu ? 12 : 20,
    inside.toArray()
  )
  nativePalm(m.shapes.at(-1), supporting(), w.cpu ? 12 : 20)
  for (let k = 0; k < 4; k++) {
    digit(
      m,
      (t) => {
        const angle = -2.11 + (4.19 - 0.151 * k) * t
        const radius = haft + 0.0075 + 0.008 * (1 - t) ** 2
        return point(
          0.103 + radius * Math.cos(angle),
          (1.5 - k) * 0.0185,
          0.031 + radius * Math.sin(angle)
        ).toArray()
      },
      0.01 - 0.00053 * k,
      skin,
      back,
      0.86,
      1,
      k + 1
    )
  }
  digit(
    m,
    (t) =>
      point(
        0.026 + 0.106 * t - 0.027 * t ** 3,
        0.024 + 0.031 * Math.sin(2.4 * t),
        0.009 + 0.051 * t
      ).toArray(),
    0.014,
    skin,
    back,
    0.86,
    1,
    0
  )
  return m.shapes.map((g) => surface(g, 0, joint))
}

function carve(w, a, grip) {
  const mesh = a.o.geometry.clone()
  const { position, color: pigment, joints, art } = mesh.attributes
  const keep = new Int32Array(position.count).fill(-1)
  const vertex = new Vector3()
  const dye = ink.clone()
  const flesh = color(skins[a.k])
  const anchor = new Vector3(...a.character.pin)
  let seam
  let count = 0
  let eyes = false
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const link = joints.getY(i)
    dye.fromBufferAttribute(pigment, i)
    eyes ||= joint === 4
    const oldCap =
      joint === 3 &&
      stock.some((c) => Math.abs(c.r - dye.r) + Math.abs(c.g - dye.g) + Math.abs(c.b - dye.b) < 1e-6)
    const neck = joint === 3 && link === 2
    if (!joint || oldCap || (neck && eyes) || joint === grip.joint) continue
    keep[i] = count++
    vertex.fromBufferAttribute(position, i)
    const stitch = joint === 2 && vertex.distanceToSquared(anchor) < 1e-10
    if (joint >= 3 && joint <= 12 && !neck) visage(vertex, dye, a, joint)
    else if (joint === 15) dye.lerp(rust, 0.13 + 0.12 * fb(41 * vertex.x, 77 * vertex.y + 12 * vertex.z))
    else if (joint <= 17 || (joint >= 19 && joint <= 24)) tailoring(vertex, dye, art, i, joint, a, flesh)
    if (stitch) seam = { pin: vertex.clone(), link, weight: joints.getZ(i) / 255 }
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
  const parts = [mesh, ...helm(w, a), ...fist(w, a, grip)]
  const geometry = mergeGeometries(parts)
  geometry.sitter = a.body
  geometry.computeBoundingSphere()
  a.o.geometry = geometry
  for (const part of parts) part.dispose()
  return seam
}

function diamond(w, a) {
  const name = 'Застёжка · ' + a.o.name
  const old = a.o.getObjectByName(name)
  old.removeFromParent()
  old.geometry.dispose()
  const m = new Model(w, a.u, a.v, name)
  const dye = ink.clone()
  const profile = [
    [0.023, 0.028, 0],
    [0.024, 0.029, 0.006],
    [0.023, 0.028, 0.011],
    [0.019, 0.023, 0.015],
    [0.016, 0.018, 0.0155],
    [0.012, 0.014, 0.013],
    [0.0002, 0.0003, 0.017],
  ]
  const face = rings(
    m,
    profile.length,
    16,
    (row, t) => {
      const [rx, ry, z] = profile[row]
      const x = Math.sin(t),
        y = -Math.cos(t)
      const q = 1 / (Math.abs(x) + Math.abs(y))
      return [q * rx * x, q * ry * y, z + 0.045 * rx * x]
    },
    (x, y, z) => dye.copy(oxide).lerp(steel, 0.12 + 0.63 * smoothstep(x + y * 0.48 + z, -0.025, 0.045))
  )
  surface(face, -0.23)
  m.oval([0.003, 0.005, 0.017], [0.0044, 0.0044, 0.0029], steel, undefined, 9)
  // The metal back and the loop pass through the wool below the pin.
  m.rod([0, 0, -0.018], [0, 0, 0.005], 0.005, 0.009, oxide, 10)
  m.oval([0, 0, -0.004], [0.015, 0.018, 0.008], ink, [], 14)
  const clasp = m.place()
  a.o.add(clasp)
  return clasp
}

function pike(w, a) {
  const m = new Model(w, a.u, a.v, 'Пика · ' + a.o.name)
  const dye = umber.clone()
  const taper = [
    [0.04, 0.011],
    [0.14, 0.0158],
    [0.44, 0.0153],
    [0.83, 0.0147],
    [1.13, haft],
    [1.39, haft],
    [1.78, 0.0122],
    [1.96, 0.0106],
  ]
  rings(
    m,
    taper.length,
    w.cpu ? 12 : 22,
    (row, t) => {
      const [y, radius] = taper[row]
      return [Math.sin(t) * radius, y, Math.cos(t) * radius]
    },
    (x, y, z) => dye.copy(umber).lerp(ink, 0.2 + 0.68 * fb(175 * x + 91 * z, 4.4 * y + 13 * x))
  )
  m.rod([0, 0, 0], [0, 0.086, 0], 0.007, 0.016, oxide, 12)
  m.rod([0, 1.894, 0], [0, 2.035, 0], 0.0144, 0.0112, oxide, 12)
  const blade = [
    [2.011, 0.01],
    [2.058, 0.025],
    [2.119, 0.025],
    [2.22, 0.0135],
    [2.306, 0.0004],
  ]
  rings(
    m,
    blade.length,
    8,
    (row, t) => {
      const [y, width] = blade[row]
      const x = Math.sin(t),
        z = Math.cos(t)
      const q = 1 / (Math.abs(x) + Math.abs(z))
      return [q * x * width, y, q * z * width * 0.38]
    },
    (x, y, z) =>
      dye
        .copy(oxide)
        .lerp(steel, 0.14 + 0.65 * smoothstep(x + 1.48 * z + 0.08 * (y - 2.12), -0.034, 0.035))
  )
  m.ring([0, 1.937, 0], 0.0143, 0.0018, steel, [Math.PI / 2, 0, 0], 12)
  return m.place(a.o.scale.y)
}

export function steelWatch(w, o, owl) {
  const a = o.actor
  const { b, body, character } = a
  const grip = palmFrame(body.arms[1])
  const { pin, link, weight } = carve(w, a, grip)
  const clasp = diamond(w, a)
  const staff = pike(w, a)
  const owlStaff = w.scene.getObjectByName('Посох · ' + owl.o.name)
  const mouth = new Object3D()
  o.add(mouth)
  mouth.name = 'Дыхание · ' + o.name
  const secondary = new Quaternion()
  const post = new Vector3()
  pin.z += 0.009
  const lip = new Vector3(-0.012, -0.475, 0.783).applyMatrix4(b[28])
  a.masque = {
    voice: character.voice,
    cue: character.cue,
    rate: character.rate,
    gain: 0.041,
    frame: clasp.matrix,
    origin: [0, 0, 0],
  }
  a.focusTarget = owl
  a.restYaw = 0.1
  a.restTilt = -0.047
  a.restBend = 0.03
  a.elbowDirection = { '-1': [-0.64, -0.79, -0.1], 1: [0.62, -0.76, -0.26] }
  o.rotation.y -= 0.91
  const [period, at] = character.cue
  const [, owlAt] = owl.character.cue
  const breatheAt = at + 5.31
  let listen = 0
  let gather = 0
  let tick = 0
  a.study = (t) => {
    const beat = euclideanModulo(t - at + 2.21, period) - 2.21
    const heard = euclideanModulo(t - owlAt, period)
    const round = Math.floor((t - at + 2.21) / period)
    const sample = beat * character.rate * cueSpeed(a.id, round)
    const close = 1 - smoothstep(o.position.distanceTo(owl.o.position), 3.1, 5.7)
    listen = close * pulse(heard, 0.26, 1.03, 2.24, 4.45)
    gather = pulse(beat, -1.42, -0.45, 0.4, 2.19)
    tick =
      0.63 * pulse(sample, 0.217, 0.304, 0.351, 0.566) +
      pulse(sample, 0.691, 0.802, 0.871, 1.087) +
      0.71 * pulse(sample, 2.028, 2.151, 2.224, 2.51) +
      0.43 * pulse(sample, 3.68, 3.806, 3.87, 4.14)
    const out = pulse(beat, 5.31, 5.52, 5.7, 6.09)
    return {
      fix: 0.96 * listen,
      yaw: 0.108 * listen - 0.072 * gather,
      pitch: -0.072 * listen + 0.039 * gather + 0.034 * out,
      tilt: -0.062 * listen + 0.042 * gather,
      incline: 0.04 * listen - 0.021 * out,
      brow: 0.25 * listen - 0.21 * gather,
      squint: 0.24 * listen + 0.09 * gather,
      smile: -0.15 * listen - 0.12 * gather,
      part: 0.23 * out,
      breath: 0.26 * gather - 0.12 * listen - 0.255 * out,
      blink: 0.54 * pulse(heard, 2.39, 2.75, 2.88, 3.27),
      leftCurl: 0.12 * gather - 0.17 * listen,
    }
  }

  const point = new Vector3()
  const axis = new Vector3()
  const heel = new Vector3()
  const up = new Vector3(0, 1, 0)
  const owlAxis = new Vector3()
  const away = new Vector3()
  const offset = new Vector3()
  const transverse = new Vector3()
  const candidate = new Vector3()
  const elbow = new Vector3()
  const shoulder = new Vector3()
  const inverse = new Matrix4()
  const gripHeight = 1.231
  const lift = () => 0.004 + 0.076 * (a.stride?.weight ?? 0) * o.scale.y
  function take(hand) {
    point.copy(grip.centre).applyMatrix4(hand).applyMatrix4(o.matrixWorld)
    axis.copy(grip.shaft).transformDirection(hand).transformDirection(o.matrixWorld)
    heel.copy(point).addScaledVector(axis, -gripHeight * staff.scale.y)
  }

  a.carry = (d, wrist, hand) => {
    const step = a.stride?.weight ?? 0
    const room = (1 - 0.71 * (a.tuck ?? 0)) * (1 - step)
    const swing = a.stride?.swing ?? 0
    if (d < 0) {
      pivot(
        hand,
        b[2],
        wrist,
        -0.069 - 0.21 * listen * room - 0.21 * swing,
        0.13 - 0.12 * listen,
        -0.066 + 0.14 * listen * room,
        -0.027 + 0.018 * listen * room,
        0.018 + 0.028 * gather * room,
        0.013 + 0.068 * listen * room
      )
      return
    }
    // Draw the pike alongside the hip as the two patrols converge.
    // Waiting for shaft contact gives the wrist only one frame to react.
    const range = o.position.distanceTo(owl.o.position) / o.scale.y
    const tuck = 1 - smoothstep(range, 1.08, 1.56)
    pivot(
      hand,
      b[0],
      wrist,
      0.407 + 0.093 * step - 0.073 * gather * room,
      -0.069 + 0.083 * listen * room,
      -0.061 + 0.036 * tick,
      0.026 - 0.03 * step,
      -0.07,
      -0.03 - 0.067 * step - 0.021 * gather * room - 0.18 * tuck
    )
    take(hand)
    hand.elements[13] += (terrainY(a.bank, heel.x, heel.z) + lift() - heel.y) / o.scale.y
  }

  function support() {
    for (let k = 0; k < 5; k++) {
      const gap = terrainY(a.bank, heel.x, heel.z) + lift() - heel.y
      heel.addScaledVector(axis, gap / axis.y)
    }
  }

  function keepShaftRoom() {
    if (!owlStaff || o.position.distanceToSquared(owl.o.position) > 2.16) return
    owlAxis.set(0, 1, 0).transformDirection(owlStaff.matrixWorld)
    // Use the entire length of both shafts. The neighbour's tip reaches
    // across the track before his shoulder does.
    const span = 2.306 * staff.scale.y
    const end = 2.035 * owlStaff.scale.y
    const radius = 0.061
    let distance = radius
    for (let i = 0; i <= 24; i++) {
      offset
        .copy(heel)
        .addScaledVector(axis, (i / 24) * span)
        .sub(owlStaff.position)
      offset.addScaledVector(owlAxis, -MathUtils.clamp(offset.dot(owlAxis), 0, end))
      if (offset.lengthSq() >= distance * distance) continue
      distance = offset.length()
      away.copy(offset).setY(0)
    }
    if (distance >= radius || away.lengthSq() < 1e-10) return
    away.normalize()
    transverse.copy(away).addScaledVector(owlAxis, -away.dot(owlAxis))
    const projection = Math.max(0.27, transverse.length())
    away.multiplyScalar(Math.min(0.11, (radius - distance) / projection))
    inverse.copy(o.matrixWorld).invert()
    candidate.copy(away).add(o.position).applyMatrix4(inverse)
    const arm = body.arms[1]
    elbow.fromArray(arm.elbow).applyMatrix4(b[arm.id + 1])
    shoulder.fromArray(arm.shoulder).applyMatrix4(b[2])
    const hand = b[grip.joint]
    hand.elements[12] += candidate.x
    hand.elements[14] += candidate.z
    plant(b, arm.id, arm.shoulder, arm.elbow, arm.wrist, b[2], hand, elbow.sub(shoulder).toArray())
    limbs(a)
    take(hand)
    support()
  }

  let previous
  const exhale = { object: mouth, point: new Vector3() }
  function follow(t) {
    take(b[grip.joint])
    // Slide along the cleared wrist axis. The hand keeps its circumferential
    // grip even when the lower ferrule meets a higher patch of the slope.
    support()
    if (a.last === t) keepShaftRoom()
    staff.position.copy(heel)
    staff.quaternion.setFromUnitVectors(up, axis)
    staff.updateMatrixWorld(true)
    // Follow the exact blend of spine and ribs at the tailored stitch.
    post.copy(pin).applyMatrix4(b[link])
    clasp.position.copy(pin).applyMatrix4(b[2]).lerp(post, weight)
    secondary.setFromRotationMatrix(b[link])
    clasp.quaternion.setFromRotationMatrix(b[2]).slerp(secondary, weight)
    clasp.rotateY(-0.224 + 0.124 * tick)
    clasp.updateMatrixWorld(true)
    mouth.position.copy(lip).applyMatrix4(b[3])
    mouth.updateMatrixWorld(true)
    if (
      t - previous < 0.4 &&
      Math.floor((t - breatheAt) / period) > Math.floor((previous - breatheAt) / period)
    ) {
      w.cue?.('visorBreath', mouth, exhale)
    }
    previous = t
  }
  o.updateMatrixWorld(true)
  a.carry(1, body.arms[1].wrist, b[grip.joint])
  follow(0)
  staff.visible = false
  ;(w.afterHands ??= []).push((t) => {
    staff.visible = o.visible
    follow(t)
  })
}
