import { nativePalm } from '../nativeHand.js'
import { supporting } from '../cast.js'
import { cueSpeed } from '../events.js'
import { BufferAttribute, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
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
  name: 'Новобранец с латунной луной',
  build: [0.09, -0.52, 0.27, 0.48],
  face: [-0.55, -0.72, 0.58, 0.19, -0.42, 0.34, -0.26, 0.53],
  tones: [-0.84, 0.16, -0.71, 0.67, 0.29],
  cloth: 0x472f21,
  metal: 'brass',
  cut: 'round',
  look: 0.79,
  pitch: 0.64,
  brace: 0.83,
  voice: 'chain',
  rate: 1.18,
  breath: 2.81,
}
export default profile

const { smoothstep, euclideanModulo } = MathUtils
const bell = (x, r) => Math.exp(-((x / r) ** 2))
const soot = color(0x272423)
const wool = color(profile.cloth)
const lighterWool = color(0x85604a)
const leather = color(0x41312a)
const ash = color(0x6e6b61)
const iron = color(0x514c40)
const steel = color(0xaba18a)
const rust = color(0x986047)
const wax = color(0xbab286)
const brass = color(0x936437)
const polished = color(0xd8ad5f)
const displacedRim = [color(gold), color(teal)]
const haft = { radius: 0.0165, length: 0.079, depth: 0.032, height: 1.167 }
const pikeLength = 2.363
const badgeRadius = 0.0275
const touchX = -0.015
const touchY = -0.016

function material(g, tag = 0) {
  const art = new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, tag)
  g.setAttribute('art', art)
  return g
}

// A shallow, slightly off-centre crown. The open rim is turned under,
// raised above the forehead and pulled down over the back of the skull.
function helmet(w, a) {
  const m = new Model(w, a.u, a.v, '')
  const rows = w.cpu ? 16 : 27
  const sides = w.cpu ? 40 : 84
  const paint = iron.clone()
  const bowl = rings(
    m,
    rows,
    sides,
    (row, angle) => {
      const f = Math.cos(angle),
        s = Math.sin(angle)
      const h = 0.297 + 0.225 * f + 0.066 * bell(Math.abs(s) - 0.84, 0.36) - 0.019 * s
      const t = Math.max(0, row - 3) / (rows - 4)
      const arc = (Math.PI / 2) * t
      const dent = 0.035 * bell(s + 0.63, 0.17) * bell(t - 0.37, 0.21) * smoothstep(f, 0.04, 0.57)
      const wave = 0.012 * Math.sin(7 * angle + 0.6) + 0.008 * Math.cos(17 * angle - 13 * t)
      const flange = [0.865, 0.99, 1.021, 1][row] ?? 1
      const radius = Math.cos(arc) ** 0.83 * (flange + wave - dent)
      return [
        s * 0.772 * radius - 0.044 * t,
        h + (1.094 - h) * Math.sin(arc) + ([0.007, -0.031, -0.021, 0][row] ?? 0),
        (0.832 + 0.048 * Math.max(0, f)) * f * radius - 0.066 - 0.103 * t,
      ]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      const scumble = fb(20 * x - 7 * z, 27 * y + 9 * z)
      const rubbed = bell(y - 0.64 + 0.47 * x, 0.143) * smoothstep(z, -0.11, 0.55)
      const scrape = bell(y - 0.711 - 0.28 * x, 0.024) * bell(x + 0.55, 0.17)
      const rim = row === 2 ? 0.22 + 0.16 * smoothstep(z, -0.55, 0.88) : 0
      return paint
        .copy(soot)
        .lerp(iron, 0.34 + 0.64 * scumble)
        .lerp(steel, 0.42 * rubbed * scumble + 0.22 * scrape + rim)
        .multiplyScalar(row === 0 ? 0.55 : 1)
    }
  )
  return bind(material(bowl, -0.28), 3).applyMatrix4(a.b[28])
}

function face(p, paint, art, i, a, joint) {
  const { x, y, z } = p.applyMatrix4(a.b[29])
  const side = Math.abs(x)
  const front = smoothstep(z, 0.3, 0.65)
  const cheek = front * bell(side - 0.37, 0.16) * bell(y + 0.23 - 0.082 * x, 0.121)
  const hollow = front * bell(side - 0.36, 0.16) * bell(y + 0.385 - 0.258 * x, 0.091)
  const chin = front * bell(x + 0.038, 0.196) * bell(y + 0.63, 0.136)
  const jaw = bell(y + 0.56, 0.181) * smoothstep(side, 0.16, 0.49)
  const nose = front * bell(x - 0.028, 0.083) * bell(y + 0.228, 0.16)
  const wing = front * bell(side - 0.099, 0.047) * bell(y + 0.321 + 0.074 * x, 0.061)
  const wary = front * bell(x + 0.155, 0.11) * bell(y + 0.479, 0.094)
  if (joint === 3 || joint >= 10) {
    p.x += 0.037 * nose - Math.sign(x) * 0.035 * jaw
    p.y += 0.021 * wary + 0.034 * chin
    p.z += 0.039 * cheek - 0.026 * hollow + 0.029 * chin + 0.044 * nose + 0.014 * wing
  }
  if (joint === 3) {
    const grain = fb(24 * x - 8 * z, 27 * y + 5 * z)
    const tired = front * bell(side - 0.286, 0.14) * bell(y + 0.104 + 0.104 * x, 0.069)
    const fire = bell(x + 0.36, 0.24) * bell(y + 0.218, 0.35)
    const smudge = bell(side - 0.56, 0.091) * bell(y + 0.186, 0.189)
    const nape = 1 - smoothstep(z, -0.64, 0.02)
    const scalp = smoothstep(y, -0.31 + 0.47 * (1 - nape), -0.225 + 0.47 * (1 - nape))
    const stubble = fb(51 * x - 22 * z, 29 * y + 19 * x) * scalp * nape
    paint
      .lerp(rust, 0.27 * cheek + 0.5 * wing + 0.14 * fire)
      .lerp(ash, 0.29 * tired + 0.31 * hollow)
      .lerp(soot, smudge * (0.27 + 0.33 * grain))
      .lerp(soot, 0.42 * scalp * nape + 0.29 * stubble)
      .lerp(wax, 0.12 * chin + 0.13 * nose + 0.12 * fire)
      .multiplyScalar(0.83 + 0.27 * grain)
    art.setZ(i, 0)
  }
  p.applyMatrix4(a.b[28])
}

function dress(p, paint, art, i, joint, a, pin, skin) {
  const { pelvis, theta, dip, yaw, arms } = a.body
  const { x, y, z } = p
  const cos = Math.cos(theta),
    sin = Math.sin(theta)
  const h = cos * (y - pelvis) + sin * z - x * dip
  const d = cos * z - sin * (y - pelvis) + x * Math.sin(yaw)
  const grain = fb(36 * x + 16 * d, 38 * h - 15 * d)
  const nap = 0.5 + 0.5 * Math.sin(122 * h + 59 * x + 7 * Math.sin(d * 12))
  if (joint <= 3) {
    const front = smoothstep(d, 0.042, 0.097)
    const back = 1 - smoothstep(d, -0.105, -0.032)
    const side = Math.abs(x)
    const collar = 0.625 + 0.14 * side - 0.024 * front + x * 0.071
    const bare = smoothstep(h, collar + 0.003, collar + 0.037)
    const lip = bell(h - collar, 0.017)
    const welt = front * bell(x + 0.058 + 0.22 * (h - 0.42), 0.014)
    const blade = back * bell(side - 0.092 + 0.25 * (h - 0.42), 0.063) * bell(h - 0.412, 0.114)
    const spine = back * bell(x + 0.012, 0.015) * bell(h - 0.443, 0.143)
    const hang = Math.sin(46 * x + 63 * h - 9 * d) * bell(h - 0.266 - 0.61 * side, 0.113)
    const waist = bell(h - 0.123 - 0.09 * x, 0.024)
    const relief =
      (0.004 * lip + 0.005 * welt + 0.008 * blade - 0.003 * spine + 0.006 * waist + 0.004 * hang) *
      (1 - bare) *
      smoothstep(p.distanceTo(pin), 0.009, 0.058)
    p.z += Math.sign(d) * relief * cos
    p.y -= Math.sign(d) * relief * sin
    paint
      .copy(wool)
      .lerp(
        lighterWool,
        0.13 * nap + 0.22 * grain + 0.37 * lip + 0.19 * welt + 0.16 * blade + 0.14 * hang
      )
      .lerp(soot, 0.58 * waist + 0.23 * spine)
      .lerp(skin, bare * (0.76 + 0.23 * grain))
    art.setXYZ(i, x + 0.42 * d, h, -0.38 * (1 - bare))
  } else if (joint === 13 || joint === 14 || joint === 16 || joint === 17) {
    const arm = arms[Number(joint > 15)]
    const elbow = Math.hypot(x - arm.elbow[0], y - arm.elbow[1], z - arm.elbow[2])
    const wrist = Math.hypot(x - arm.wrist[0], y - arm.wrist[1], z - arm.wrist[2])
    const cuff = bell(wrist - 0.042, 0.021)
    const crease = bell(elbow - 0.052, 0.029)
    const fold = crease * Math.sin(161 * elbow + h * 38 + 12 * d)
    paint
      .copy(wool)
      .lerp(lighterWool, 0.18 * nap + 0.26 * grain + 0.17 * fold)
      .lerp(leather, 0.72 * cuff)
      .lerp(soot, 0.33 * crease * (1 - nap))
    art.setXYZ(i, wrist, h, -0.38)
  } else if (joint >= 19 && joint <= 24) {
    const boot = 1 - smoothstep(y, 0.27 + 0.03 * d, 0.31 + 0.03 * d)
    const wrinkle = bell(y - 0.151, 0.069) * (0.5 + 0.5 * Math.sin(131 * y - 36 * z))
    paint
      .copy(soot)
      .lerp(wool, 0.23 + 0.35 * grain)
      .lerp(leather, boot * (0.34 + 0.47 * grain))
      .lerp(ash, 0.14 * nap * (1 - boot) + 0.22 * boot * wrinkle)
    art.setXYZ(i, x - d, h, -0.38 + 0.14 * boot)
  }
}

function frame({ id, d, elbow, wrist }) {
  const root = new Vector3(...wrist)
  const long = root
    .clone()
    .sub(new Vector3(...elbow))
    .normalize()
  const palm = new Vector3(-d, 0.055, 0.13)
  palm.addScaledVector(long, -palm.dot(long)).normalize()
  const side = new Vector3().crossVectors(palm, long)
  return {
    root,
    joint: id + 2,
    long,
    palm,
    side,
    point: (l, s, p) =>
      root.clone().addScaledVector(long, l).addScaledVector(side, s).addScaledVector(palm, p),
  }
}

function indexPath(t) {
  return [
    0.075 + 0.041 * Math.sin(t * 1.85),
    -0.027 - 0.004 * t,
    -0.001 + 0.052 * (1 - Math.cos(t * 1.59)),
  ]
}

function hands(w, a, grips) {
  const m = new Model(w, a.u, a.v, '')
  const skin = skins[a.k]
  const flesh = color(skin)
  const paint = flesh.clone()
  for (const { point, joint, palm } of grips) {
    const first = m.shapes.length
    const right = joint === 18
    const back = palm.clone().negate().toArray()
    const rows = [
      [-0.019, 0, 0.001, 0.023, 0.021],
      [0.004, 0, 0, 0.025, 0.023],
      [0.022, 0.002, -0.001, 0.027, 0.024],
      [0.041, 0.002, -0.003, 0.034, 0.02],
      [0.067, 0.001, -0.002, 0.038, 0.015],
      [0.081, 0.001, 0, 0.033, 0.009],
      [0.093, 0, 0.001, 0.018, 0.004],
    ]
    sweep(
      m,
      rows.map(([l, h, d, r, k]) => [...point(l, h, d), r, k]),
      (x, y, z) => paint.copy(flesh).lerp(rust, 0.17 + 0.37 * fb(46 * x + 13 * z, 40 * y - 16 * x)),
      w.cpu ? 12 : 20,
      palm.toArray()
    )
    nativePalm(m.shapes.at(-1), supporting(), w.cpu ? 12 : 20)
    for (let i = 0; i < 4; i++) {
      const r = 0.0106 - 0.00059 * i
      const path = (t) => {
        if (right) {
          const angle = -1.66 + (3.62 - 0.13 * i) * t
          const radius = haft.radius + 0.008 + 0.01 * (1 - t) ** 3
          return point(
            haft.length + radius * Math.cos(angle),
            (1.5 - i) * 0.0182,
            haft.depth + radius * Math.sin(angle)
          )
        }
        if (i === 0) return point(...indexPath(t))
        return point(
          0.079 + (0.034 - 0.003 * i) * Math.sin((1.98 + i * 0.23) * t),
          (i - 1.5) * 0.0187 + 0.002 * t,
          0.002 + (0.029 - i * 0.003) * (1 - Math.cos(2.38 * t))
        )
      }
      digit(m, (t) => path(t).toArray(), r, skin, back, 0.86, 1, i + 1)
    }
    const sign = right ? 1 : -1
    digit(
      m,
      (t) =>
        point(
          0.023 + 0.034 * t + 0.023 * t ** 3,
          sign * (0.018 + 0.035 * Math.sin(1.97 * t)),
          0.004 + (right ? 0.048 : 0.032) * t
        ).toArray(),
      0.0148,
      skin,
      back,
      0.86,
      1,
      0
    )
    for (const g of m.shapes.slice(first)) bind(material(g), joint)
  }
  return m.shapes
}

function fit(w, a, grips, pin) {
  const mesh = a.o.geometry.clone()
  const { position, color: pigment, joints, art } = mesh.attributes
  const map = new Int32Array(position.count).fill(-1)
  const p = new Vector3()
  const paint = soot.clone()
  const skin = color(skins[a.k])
  let count = 0
  let passedEyes = false
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    const link = joints.getY(i)
    paint.fromBufferAttribute(pigment, i)
    passedEyes ||= joint === 4
    const trim =
      joint <= 3 &&
      displacedRim.some(
        (c) => Math.abs(c.r - paint.r) + Math.abs(c.g - paint.g) + Math.abs(c.b - paint.b) < 1e-6
      )
    const neck = joint === 3 && link === 2
    const oldHand = joint === 15 || joint === 18
    if (!joint || trim || (passedEyes && neck) || oldHand) continue
    map[i] = count++
    p.fromBufferAttribute(position, i)
    if (joint >= 3 && joint <= 12 && !neck) face(p, paint, art, i, a, joint)
    else dress(p, paint, art, i, joint, a, pin, skin)
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, paint.r, paint.g, paint.b)
  }
  const indices = []
  const triangles = mesh.index.array
  for (let i = 0; i < triangles.length; i += 3) {
    const x = map[triangles[i]],
      y = map[triangles[i + 1]],
      z = map[triangles[i + 2]]
    if (Math.min(x, y, z) >= 0) indices.push(x, y, z)
  }
  for (const [name, source] of Object.entries(mesh.attributes)) {
    const attr = new BufferAttribute(
      new source.array.constructor(count * source.itemSize),
      source.itemSize,
      source.normalized
    )
    for (let i = 0; i < map.length; i++) if (map[i] >= 0) attr.copyAt(map[i], source, i)
    mesh.setAttribute(name, attr)
  }
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  const parts = [mesh, helmet(w, a), ...hands(w, a, grips)]
  const geometry = mergeGeometries(parts)
  geometry.sitter = a.body
  geometry.computeBoundingSphere()
  a.o.geometry = geometry
  for (const part of parts) part.dispose()
}

function lunarClasp(w, a, pin) {
  const name = 'Застёжка · ' + a.o.name
  const previous = a.o.getObjectByName(name)
  previous.removeFromParent()
  previous.geometry.dispose()

  const m = new Model(w, a.u, a.v, name)
  const paint = brass.clone()
  const sides = w.cpu ? 24 : 44
  m.oval([0, 0, 0.003], [badgeRadius, badgeRadius, 0.008], soot, undefined, w.cpu ? 10 : 16)
  const bevel = [
    [0.002, 0.004],
    [0.0238, 0.004],
    [0.0271, 0.008],
    [0.0275, 0.0114],
    [0.0244, 0.0146],
    [0.0219, 0.0137],
    [0.0203, 0.0114],
    [0.0116, 0.012],
    [0, 0.0116],
  ]
  rings(
    m,
    bevel.length,
    sides,
    (row, a) => {
      const [r, z] = bevel[row]
      const k = r * (1 + 0.018 * Math.cos(11 * a + 0.32) + 0.013 * Math.sin(5 * a))
      return [k * Math.cos(a), k * Math.sin(a), z + 0.00055 * (r / badgeRadius) * Math.sin(13 * a)]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      const tarnish = fb(171 * x + 11 * y, 198 * y - 63 * x)
      const rim = row === 4 || row === 3 ? 0.27 : 0
      return paint
        .copy(soot)
        .lerp(brass, 0.44 + 0.52 * tarnish)
        .lerp(polished, 0.12 + rim + 0.35 * rim * Math.sin(i * 0.41))
    }
  )
  // Both sides of the relief meet at its crescent tips.
  const arc = Array.from({ length: 19 }, (_, i) => {
    const t = i / 18
    const angle = (0.32 + 1.39 * t) * Math.PI
    const size = 0.0003 + 0.0036 * Math.sin(Math.PI * t) ** 1.25
    return [0.0142 * Math.cos(angle) + 0.0014, 0.0142 * Math.sin(angle), 0.0124, size, size * 0.48]
  })
  sweep(
    m,
    arc,
    (x, y) => paint.copy(brass).lerp(polished, 0.51 + 0.39 * fb(234 * x, 181 * y)),
    8,
    [0, 0, 1]
  )
  m.oval([0.005, 0.003, 0.013], [0.0032, 0.0032, 0.0012], wax, undefined, 6)
  for (const g of m.shapes) material(g, -0.24)
  const clasp = m.place()
  a.o.add(clasp)
  clasp.position.copy(pin)
  return clasp
}

function pike(w, a) {
  const m = new Model(w, a.u, a.v, 'Пика · ' + a.o.name)
  const paint = wool.clone()
  m.rod(
    [0, 0.065, 0],
    [0, 1.91, 0],
    haft.radius,
    haft.radius,
    (x, y, z) => {
      const grain = fb(162 * x + 97 * z, 7 * y + 4 * x)
      const worn = bell(y - 1.16, 0.18)
      return paint.copy(soot).lerp(lighterWool, 0.15 + 0.39 * grain + 0.12 * worn)
    },
    w.cpu ? 12 : 20
  )
  m.rod([0, 0, 0], [0, 0.085, 0], 0.008, 0.019, iron, 10)
  m.rod([0, 1.866, 0], [0, 2.034, 0], 0.0205, 0.015, iron, 12)
  for (const y of [1.892, 1.927]) m.ring([0, y, 0], 0.0185, 0.0021, brass, [Math.PI / 2, 0, 0], 12)
  const edge = [
    [0.012, 2.005],
    [0.039, 2.071],
    [0.032, 2.153],
    [0.019, 2.235],
    [0.0004, pikeLength],
  ]
  rings(
    m,
    edge.length,
    4,
    (i, angle) => {
      const [r, y] = edge[i]
      return [Math.sin(angle) * r + 0.006 * (y - 2), y, Math.cos(angle) * r * 0.34]
    },
    (x, y, z) =>
      paint
        .copy(iron)
        .lerp(
          steel,
          0.18 +
            0.49 * smoothstep(x + 0.69 * z + 0.19 * (y - 2.17), -0.038, 0.068) +
            0.12 * fb(x * 34, y * 41)
        )
  )
  return m.place(a.o.scale.y)
}

export function moon(w, o, ringer) {
  const a = o.actor
  const { b, body, character } = a
  const left = frame(body.arms[0])
  const right = frame(body.arms[1])
  const pin = new Vector3(...character.pin)
  fit(w, a, [left, right], pin)
  const clasp = lunarClasp(w, a, pin)
  const shaft = pike(w, a)
  const [period, at] = character.cue
  const [callPeriod, callAt] = ringer.character.cue
  a.masque = {
    voice: character.voice,
    gain: 0.046,
    rate: character.rate,
    origin: character.pin,
    cue: character.cue,
    joint: 2,
  }
  a.bank = w.ground
  a.focusTarget = ringer
  a.restBend = 0.036
  a.restYaw = 0.057
  a.restPitch = -0.028
  a.restTilt = -0.052
  a.elbowDirection = { '-1': [-0.69, -0.64, 0.14], 1: [0.81, -0.53, -0.22] }

  let gather = 0,
    check = 0,
    chatter = 0
  a.study = (t) => {
    const since = t - at
    const beat = euclideanModulo(since + 2.2, period) - 2.2
    const cycle = Math.floor((since + 2.2) / period)
    const sample = beat * character.rate * cueSpeed(a.id, cycle)
    const heard = euclideanModulo(t - callAt, callPeriod)
    const listen =
      pulse(heard, 0.19, 1.04, 1.45, 2.91) *
      (1 - smoothstep(o.position.distanceTo(ringer.o.position), 2.9, 4.8))
    gather = pulse(beat, -1.56, -0.27, 1.56, 3.28)
    check = pulse(sample, 2.37, 3.62, 3.91, 4.91)
    // The small plate follows the four transients of the chain take.
    chatter =
      0.42 * pulse(sample, 0.22, 0.304, 0.347, 0.58) +
      0.68 * pulse(sample, 0.71, 0.802, 0.858, 1.071) +
      0.54 * pulse(sample, 2.066, 2.151, 2.23, 2.43) +
      pulse(sample, 3.72, 3.806, 3.87, 4.16)
    return {
      fix: 0.94 * listen,
      yaw: -0.115 * gather + 0.109 * check,
      pitch: 0.093 * gather - 0.092 * check,
      tilt: -0.055 * listen + 0.063 * gather,
      incline: 0.034 * gather - 0.019 * check,
      brow: 0.317 * listen - 0.24 * gather,
      squint: 0.29 * gather + 0.16 * listen,
      smile: -0.29 * gather + 0.095 * check,
      blink: 0.505 * pulse(sample, 0.395, 0.805, 0.866, 1.276),
      part: 0.07 * gather + 0.04 * check,
      breath: 0.386 * listen - 0.34 * gather,
    }
  }

  const up = new Vector3(0, 1, 0)
  const across = new Vector3(1, 0, 0)
  const front = new Vector3(0, 0, 1)
  const rotation = new Quaternion(),
    turn = new Quaternion(),
    chest = new Quaternion()
  const hover = new Quaternion(),
    chase = new Quaternion()
  const leftBasis = new Matrix4().makeBasis(left.palm, left.side, left.long).transpose()
  const fitHand = new Matrix4()
  const leftLong = new Vector3(0.64, 0.768, -0.027).normalize()
  const leftPalm = new Vector3(0, 0, -1).addScaledVector(leftLong, leftLong.z).normalize()
  const leftSide = new Vector3().crossVectors(leftPalm, leftLong)
  const reaching = new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(leftPalm, leftSide, leftLong).multiply(leftBasis)
  )
  const rest = new Quaternion().setFromUnitVectors(right.side, new Vector3(0.018, 1, -0.05).normalize())
  const point = right.point(haft.length, 0, haft.depth)
  const top = left.point(...indexPath(0.952)).addScaledVector(left.palm, 0.0061)
  const contact = new Vector3()
  const position = new Vector3()
  const anchor = new Vector3()
  const base = new Vector3()
  const axis = new Vector3()
  const badge = new Quaternion(),
    hinge = new Quaternion()
  const plate = new Vector3()
  const probe = new Vector3()
  const push = new Vector3()
  const slide = new Vector3()
  const elbow = new Vector3()
  const shoulder = new Vector3()
  const inverse = new Matrix4()
  const lift = () => 0.004 + 0.079 * (a.stride?.weight ?? 0) * o.scale.y

  function pinPose() {
    anchor.copy(pin).applyMatrix4(b[2])
    chest.setFromRotationMatrix(b[2])
    badge.copy(chest).multiply(hinge.setFromAxisAngle(up, -0.215 + 0.205 * chatter))
  }

  function readGrip(hand) {
    contact.copy(point).applyMatrix4(hand).applyMatrix4(o.matrixWorld)
    axis.copy(right.side).transformDirection(hand).transformDirection(o.matrixWorld)
    base.copy(contact).addScaledVector(axis, -haft.height * shaft.scale.y)
  }

  a.carry = (d, wrist, hand) => {
    const stride = a.stride?.weight ?? 0
    const room = 1 - 0.69 * (a.tuck ?? 0)
    if (d < 0) {
      const reach = Math.max(gather, 0.55 * check) * (1 - stride) * room
      pinPose()
      pivot(
        fitHand,
        b[2],
        wrist,
        -0.082 - 0.29 * (a.stride?.swing ?? 0),
        0.23,
        -0.113,
        -0.023,
        0.042,
        0.119
      )
      hover.setFromRotationMatrix(fitHand)
      chase.copy(chest).multiply(reaching)
      rotation.copy(hover).slerp(chase, reach)
      plate.set(touchX, touchY, 0.014).applyQuaternion(badge).add(anchor)
      position.copy(top).applyQuaternion(chase).negate().add(plate)
      position.add(contact.copy(left.root).applyQuaternion(chase))
      contact.copy(left.root).applyMatrix4(fitHand).lerp(position, reach)
      // Sweep out from the chest as the wrist rolls to present the pad.
      contact.z += 0.151 * reach * (1 - reach)
      position.copy(left.root).applyQuaternion(rotation).negate().add(contact)
      hand.makeRotationFromQuaternion(rotation).setPosition(position)
      return
    }
    // Bring the pike in before the kneeling bell-ringer reaches across its
    // path. Angle the heel out so the advancing knee still clears the shaft.
    const range = o.position.distanceTo(ringer.o.position) / o.scale.y
    const tuck = stride * (1 - smoothstep(range, 1.13, 1.54))
    rotation
      .setFromAxisAngle(across, 0.101 * stride - 0.038 * gather * room + 0.059 * check * room)
      .multiply(rest)
      .premultiply(turn.setFromAxisAngle(front, -0.046 - 0.012 * chatter + 0.2 * tuck))
    position.copy(right.root)
    position.x += 0.036 + 0.011 * gather * room - 0.018 * stride - 0.125 * tuck
    position.z += 0.012 - 0.035 * gather * room + 0.016 * check - 0.11 * stride + 0.17 * tuck
    position.sub(contact.copy(right.root).applyQuaternion(rotation))
    hand.makeRotationFromQuaternion(rotation).setPosition(position)
    readGrip(hand)
    hand.elements[13] += (terrainY(a.bank, base.x, base.z) + lift() - base.y) / o.scale.y
  }

  function steadyGrip() {
    // The elbow can be redirected to clear a neighbour. In that case the
    // grip counter-rotates at the wrist to keep the upper shaft close.
    const limit = 0.174
    if (axis.y >= Math.cos(limit)) return
    const hand = b[right.joint]
    inverse.copy(o.matrixWorld).invert()
    contact.copy(right.root).applyMatrix4(hand)
    probe.copy(right.side).transformDirection(hand)
    axis.setY(Math.hypot(axis.x, axis.z) / Math.tan(limit)).transformDirection(inverse)
    turn.setFromUnitVectors(probe, axis)
    rotation.setFromRotationMatrix(hand).premultiply(turn)
    position.copy(right.root).applyQuaternion(rotation).negate().add(contact)
    hand.makeRotationFromQuaternion(rotation).setPosition(position)
    readGrip(hand)
    if (a.nearBodies?.length) limbs(a)
  }

  function keepSpace() {
    if (!a.nearBodies?.length) return
    const shaftLength = pikeLength * shaft.scale.y
    const tube = 0.0205 * shaft.scale.y
    function gap(ball, owner) {
      probe.copy(ball.centre).sub(base)
      probe.addScaledVector(axis, -MathUtils.clamp(probe.dot(axis), 0, shaftLength))
      return probe.length() - ball.radius * owner.size - tube
    }
    // The walking corridor clears the body, but a kneeling neighbour can
    // still reach across the shaft. Ease the entire grip away, then replant
    // the forearm with the elbow direction from the cleared pose.
    const pad = 0.017
    const shift = 0.162 * o.scale.y
    for (let pass = 0; pass < 3; pass++) {
      let remaining = pad
      push.set(0, 0, 0)
      for (const other of a.nearBodies) {
        for (const probes of [other.shell, other.outline ?? []]) {
          for (const ball of probes) {
            const clearance = gap(ball, other)
            if (clearance >= remaining) continue
            remaining = clearance
            push.set(-probe.x, 0, -probe.z).normalize()
          }
        }
      }
      if (!push.lengthSq()) break
      const travel = Math.min(shift - slide.length(), pad - remaining)
      if (travel <= 0) break
      push.multiplyScalar(travel)
      base.add(push)
      slide.add(push)
    }
    let reserve = 1
    for (const ball of a.shell) reserve = Math.min(reserve, smoothstep(gap(ball, a), -0.005, 0.014))
    if (slide.lengthSq() <= 1e-12) return
    inverse.copy(o.matrixWorld).invert()
    const local = probe.set(0, 0, 0).applyMatrix4(inverse)
    slide.applyMatrix4(inverse).sub(local).multiplyScalar(reserve)
    const arm = body.arms[1]
    const hand = b[right.joint]
    const pole = elbow.fromArray(arm.elbow).applyMatrix4(b[arm.id])
    pole.sub(shoulder.fromArray(arm.shoulder).applyMatrix4(b[arm.id]))
    hand.elements[12] += slide.x
    hand.elements[14] += slide.z
    plant(b, arm.id, arm.shoulder, arm.elbow, arm.wrist, b[2], hand, pole.toArray())
    readGrip(hand)
    limbs(a)
  }

  function place(adjust = false) {
    // Use the cleared wrist for both the direction and centre of the shaft.
    // Solve along that line, so the heel can meet differently sloped stones.
    readGrip(b[right.joint])
    if (adjust) {
      steadyGrip()
      slide.set(0, 0, 0)
      keepSpace()
    }
    const gap = lift()
    for (let i = 0; i < 5; i++) {
      const dy = terrainY(a.bank, base.x, base.z) + gap - base.y
      base.addScaledVector(axis, dy / axis.y)
    }
    shaft.position.copy(base)
    shaft.quaternion.setFromUnitVectors(up, axis)
    shaft.updateMatrixWorld(true)
    pinPose()
    clasp.position.copy(anchor)
    clasp.quaternion.copy(badge)
    clasp.updateMatrixWorld(true)
  }
  o.updateMatrixWorld(true)
  a.carry(1, body.arms[1].wrist, b[right.joint])
  place()
  shaft.visible = false
  ;(w.afterHands ??= []).push((t) => {
    shaft.visible = o.visible
    place(a.last === t)
  })
}
