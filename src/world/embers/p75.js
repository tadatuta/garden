import { nativePalm } from '../nativeHand.js'
import { supporting } from '../cast.js'
// The bank supplies the dark cap, sliver of reflected fire and slender pike.
// The snub profile, hand on the shaft and response to the salter belong
// to the guard placed behind the fire in the walk (1699.43, 283.56).
import { cueCycle, cueOffset, cueSpeed } from '../events.js'
import { BufferAttribute, MathUtils, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Forms } from '../../forms.js'
import { color, fb } from '../../paint.js'
import { Model, gold, teal } from '../art.js'
import { digit } from '../extremities.js'
import { terrainY } from '../grove.js'
import { skins } from '../portrait.js'
import { bind, pivot, pulse } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const profile = {
  name: 'Курносый латник за костром',
  build: [0.39, 0.78, 0.86, 0.57],
  face: [0.81, 0.53, 0.19, -0.76, -0.73, -0.42, 0.68, 0.51],
  tones: [-0.67, 0.31, 0.46, -0.19, -0.36],
  cloth: 0x41402c,
  thread: 0x62513a,
  metal: 'iron',
  cut: 'round',
  look: 0.77,
  pitch: 0.46,
  brace: 0.53,
  voice: 'chain',
  rate: 0.79,
  breath: 3.73,
}
export default profile

const { smoothstep } = MathUtils
const bell = (v) => Math.exp(-v * v)
const soot = color(0x272823)
const ash = color(0x483b2d)
const iron = color(0x55594e)
const edge = color(0xb4a182)
const wool = color(profile.cloth)
const rust = color(0x79503b)
const flush = color(0xa95842)
const hair = color(0x42291f)
const metalTrim = [color(gold), color(teal)]
const similar = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 1e-6
const seat = 1.19
const gripRadius = 0.0178
const palmLength = 0.087
const palmDepth = 0.037

function surface(g, kind) {
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  const p = g.attributes.position
  for (let i = 0; i < art.count; i++) art.setXYZ(i, p.getX(i) + 0.46 * p.getZ(i), p.getY(i), kind)
  g.setAttribute('art', art)
  return g
}

function helmet(w, a) {
  const rows = w.cpu ? 15 : 23
  const sides = w.cpu ? 32 : 64
  const dye = soot.clone()
  const cap = rings(
    new Forms(),
    rows,
    sides,
    (row, angle) => {
      const front = Math.cos(angle)
      const side = Math.sin(angle)
      const rim = 0.14 + 0.36 * Math.max(0, front) ** 2 + 0.15 * Math.max(0, -front)
      // Turn the underside of the rolled edge back against the temples.
      const fold = [0.59, 0.922, 1.008, 1.017, 0.972][row] ?? 1
      const rise = Math.max(0, row - 4) / (rows - 5)
      const dome = rise * Math.PI * 0.5
      const hammer = 0.009 * Math.sin(13 * angle + 6 * rise) + 0.007 * Math.sin(7 * angle - 9 * rise)
      const spread = Math.cos(dome) ** 0.86 * (fold + hammer)
      const ridge = 0.089 * Math.abs(front) ** 10 * Math.sin(Math.PI * rise)
      return [
        0.88 * side * spread + 0.039 * rise,
        rim + (1.22 - rim) * Math.sin(dome) + ridge + ([0.019, 0.004, -0.039, -0.018][row] ?? 0),
        (0.99 + 0.07 * Math.max(0, front)) * front * spread - 0.128 - 0.073 * rise,
      ]
    },
    (x, y, z, i) => {
      const grain = fb(23 * x - 9 * z, 19 * y + 6 * z)
      const ridge = bell(x / 0.14) * bell((y - 0.71) / 0.46)
      const scuff = bell((x + 0.36 + 0.41 * z) / 0.22) * bell((y - 0.51) / 0.27)
      const lip = Math.floor(i / sides) === 3
      const scrape = bell((x + 0.31 + 0.39 * z - 0.22 * y) / 0.067) * bell((y - 0.77 + 0.21 * x) / 0.23)
      const fire = (0.48 + 0.39 * grain) * (0.67 * scrape + 0.32 * scuff)
      return dye
        .copy(soot)
        .lerp(iron, 0.37 + 0.53 * grain)
        .lerp(edge, 0.21 * ridge + fire + (lip ? 0.12 + 0.24 * grain : 0))
        .multiplyScalar(i < 3 * sides ? 0.47 : 1)
    }
  )
  return bind(surface(cap, -0.42), 3).applyMatrix4(a.b[28])
}

function handFrame({ wrist, elbow, id }) {
  const origin = new Vector3(...wrist)
  const length = origin
    .clone()
    .sub(new Vector3(...elbow))
    .normalize()
  const inward = new Vector3(-1, 0.05, 0.27)
  inward.addScaledVector(length, -length.dot(inward)).normalize()
  const axis = new Vector3().crossVectors(inward, length).normalize()
  return {
    axis,
    inward,
    joint: id + 2,
    at: (l, v, d) =>
      origin.clone().addScaledVector(length, l).addScaledVector(axis, v).addScaledVector(inward, d),
  }
}

function fist(w, a, { axis, inward, joint, at }) {
  const m = new Model(w, a.u, a.v, '')
  const flesh = skins[a.k]
  const dye = color(flesh)
  const dusk = dye.clone().lerp(ash, 0.38)
  const light = dye.clone().lerp(edge, 0.34)
  const rows = [
    [-0.023, 0, 0, 0.023, 0.021],
    [0.006, 0, -0.002, 0.027, 0.024],
    [0.024, 0.003, -0.003, 0.032, 0.023],
    [0.041, 0.004, -0.003, 0.035, 0.022],
    [0.064, 0.003, 0.001, 0.039, 0.02],
    [0.079, 0.001, 0.003, 0.038, 0.017],
    [0.088, 0, 0.004, 0.034, 0.012],
    [0.093, 0, 0.006, 0.021, 0.004],
  ]
  sweep(
    m,
    rows.map(([length, level, depth, breadth, thickness]) => [
      ...at(length, level, depth),
      breadth,
      thickness,
    ]),
    (x, y, z) => dye.copy(dusk).lerp(light, 0.33 + 0.48 * fb(x * 45 + z * 17, y * 57 - z * 12)),
    w.cpu ? 12 : 20,
    inward.toArray()
  )
  nativePalm(m.shapes.at(-1), supporting(), w.cpu ? 12 : 20)
  const back = inward.clone().negate().toArray()
  for (let i = 0; i < 4; i++) {
    const level = (1.5 - i) * 0.0187
    digit(
      m,
      (t) => {
        const angle = -2.01 + t * [3.69, 3.88, 3.65, 3.26][i]
        const arc = gripRadius + 0.0056 - 0.0003 * i + 0.009 * (1 - t) ** 2
        return at(
          palmLength + arc * Math.cos(angle),
          level + t * (0.002 - 0.0016 * i),
          palmDepth + arc * Math.sin(angle)
        ).toArray()
      },
      0.0114 - i * 0.0007,
      flesh,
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
        0.02 + t * (0.058 - 0.004 * t),
        0.02 + 0.023 * Math.sin(2.28 * t) + 0.004 * t,
        0.002 + t * (0.038 + 0.022 * t)
      ).toArray(),
    0.0156,
    flesh,
    axis.toArray(),
    0.86,
    1,
    0
  )
  // Press the pads flat against the wood. Leave the backs of the
  // knuckles and the pale crescent at the tip of each nail intact.
  const centre = at(palmLength, 0, palmDepth)
  // The guard has different shoulder breadth and depth scales, while
  // the pike stays circular. Fit the grip in the upright wrist frame.
  const upright = new Quaternion().setFromUnitVectors(axis, new Vector3(0, 1, 0))
  const projected = new Vector3()
  const radial = new Vector3(),
    point = new Vector3()
  for (const g of m.shapes) {
    const { position: p, color: c } = g.attributes
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i)
      radial.subVectors(point, centre).projectOnPlane(axis)
      projected.copy(radial).applyQuaternion(upright).multiply(a.o.scale)
      const gap = projected.length() / a.o.scale.y - gripRadius
      if (gap < 0) {
        point.addScaledVector(radial, -gap / (gripRadius + gap))
        p.setXYZ(i, point.x, point.y, point.z)
      }
      const shade = 1 - smoothstep(gap, 0, 0.013)
      dye
        .fromBufferAttribute(c, i)
        .lerp(ash, 0.35 * shade)
        .lerp(flush, 0.16 * bell((gap - 0.006) / 0.004))
      c.setXYZ(i, dye.r, dye.g, dye.b)
    }
    g.computeVertexNormals()
    bind(surface(g, 0), joint)
  }
  return m.shapes
}

function fit(w, a, grasp) {
  const skin = a.o.geometry.clone()
  const { position, color: pigment, joints, art } = skin.attributes
  const keep = new Int32Array(position.count).fill(-1)
  const p = new Vector3()
  const dye = soot.clone()
  const skinTone = color(skins[a.k])
  const paint = soot.clone()
  const { pelvis, theta, dip, yaw } = a.body
  const cos = Math.cos(theta)
  const sin = Math.sin(theta)
  const twist = Math.sin(yaw)
  let face = false
  let count = 0
  for (let i = 0; i < keep.length; i++) {
    const joint = joints.getX(i)
    const link = joints.getY(i)
    dye.fromBufferAttribute(pigment, i)
    face ||= joint === 4
    const trim = joint === 3 && metalTrim.some((m) => similar(m, dye))
    // The last rings of the forearm also carry the wrist joint. Keep
    // them and remove only the old hand weighted to the finger joint.
    const oldHand = joint === grasp.joint && link === a.body.arms[1].finger
    if (!joint || trim || (face && joint === 3 && link === 2) || oldHand) continue
    keep[i] = count++
    p.fromBufferAttribute(position, i)
    if (joint >= 3 && joint <= 12 && link !== 2) {
      p.applyMatrix4(a.b[29])
      const { x, y, z } = p
      const side = Math.abs(x)
      const grain = fb(28 * x - 4 * z, 30 * y + 7 * z)
      const front = smoothstep(z, 0.25, 0.72)
      const bridge = bell((x + 0.014) / 0.13) * bell((y + 0.042) / 0.19) * front
      const tip = bell((x + 0.014) / 0.18) * bell((y + 0.255) / 0.106) * front
      const bags = bell((side - 0.3) / 0.147) * bell((y + 0.122 + 0.13 * x) / 0.071) * front
      const cheek = bell((side - 0.36) / 0.168) * bell((y + 0.225 - 0.19 * x) / 0.165) * front
      const fold = bell((side - 0.392 - 0.54 * y) / 0.045) * bell((y + 0.37) / 0.112) * front
      const brow = front * bell((side - 0.244) / 0.188) * bell((y - 0.171 + 0.19 * (side - 0.27)) / 0.066)
      const hollow = front * bell((side - 0.45) / 0.118) * bell((y + 0.382 + 0.1 * x) / 0.107)
      const chin = front * bell((x + 0.025) / 0.227) * bell((y + 0.679) / 0.106)
      const lipShadow = front * bell(x / 0.172) * bell((y + 0.6) / 0.04)
      p.z += 0.025 * brow - 0.019 * hollow + 0.013 * chin - 0.011 * lipShadow
      p.z += 0.025 * cheek - 0.08 * bridge + 0.036 * tip - 0.017 * fold
      p.y += 0.057 * tip
      if (joint >= 4 && joint <= 6) p.z += 0.025
      if (joint === 3) {
        const around = Math.atan2(x, z + 0.15)
        const facing = Math.cos(around)
        const strand = 0.5 + 0.5 * Math.sin(31 * around + 13 * y + 1.4 * Math.cos(8 * around))
        const sideburn = 0.21 * bell((facing - 0.41) / 0.19)
        const nape = 0.11 + 0.56 * Math.max(0, facing) + 0.62 * Math.min(0, facing) - sideburn
        const ear = bell(facing / 0.31) * smoothstep(side, 0.62, 0.725) * (1 - smoothstep(y, 0.09, 0.23))
        const crop = (1 - ear) * smoothstep(y - nape, -0.052 + 0.065 * strand, 0.13)
        const stubble = smoothstep(-y, 0.48, 0.78) * smoothstep(z, 0.21, 0.63)
        const dot = 0.5 + 0.5 * Math.cos(91 * x + 22 * y) * Math.sin(95 * y + 14 * z)
        dye.lerp(flush, 0.37 * cheek + 0.49 * tip)
        dye.lerp(ash, 0.21 * bags + 0.2 * fold + 0.32 * stubble * dot)
        dye.multiplyScalar(
          0.82 +
            0.28 * grain +
            0.13 * cheek +
            0.11 * brow +
            0.079 * chin -
            0.16 * hollow -
            0.17 * lipShadow
        )
        dye.lerp(
          paint
            .copy(hair)
            .lerp(soot, 0.29 + 0.44 * strand)
            .lerp(rust, 0.22 * grain),
          crop
        )
        const lift = (0.026 + 0.027 * strand) * crop
        p.x += lift * Math.sin(around)
        p.z += lift * Math.cos(around)
      }
      p.applyMatrix4(a.b[28])
    } else if (joint <= 3 || joint === 13 || joint === 16) {
      const { x, y, z } = p
      const h = cos * (y - pelvis) + sin * z - x * dip
      const d = cos * z - sin * (y - pelvis) + x * twist
      const side = Math.abs(x)
      const grain = fb(47 * x + 14 * z, 51 * h - 6 * z)
      const collar = smoothstep(h, 0.502 + 0.31 * side, 0.544 + 0.31 * side)
      const beltHeight = 0.173 + 0.13 * side
      const below = smoothstep(h, beltHeight + 0.007, beltHeight + 0.047)
      const trunk = joint <= 3
      const rim = 0.145 + 0.032 * bell((h - 0.415) / 0.15)
      const coverage = trunk ? below * (1 - collar) * (1 - smoothstep(side, rim - 0.01, rim + 0.023)) : 0
      const rib = bell(x / 0.029) * smoothstep(d, 0.022, 0.077)
      const flange =
        bell((h - 0.271 - 0.27 * side) / 0.029) + 0.77 * bell((h - 0.34 - 0.17 * side) / 0.022)
      const binding = bell((h - beltHeight) / 0.03)
      const seam = bell((side - rim + 0.019) / 0.016) * below * (1 - collar)
      const neckband = bell((h - 0.561 - 0.12 * side) / 0.021) * smoothstep(Math.abs(d), 0.044, 0.073)
      const brush = 0.5 + 0.5 * Math.sin(138 * h + 43 * x + 1.8 * Math.sin(34 * h))
      // Follow the shoulder blades under the back plate, fading into
      // the waist where the cloth gathers above the binding.
      const back = 1 - smoothstep(d, -0.09, -0.035)
      const blade =
        back * bell((side - 0.079 - 0.23 * (h - 0.39)) / 0.041) * bell((h - 0.406 + 0.12 * x) / 0.083)
      const channel = back * bell(x / 0.023) * bell((h - 0.34) / 0.176)
      const crease = back * bell((h - 0.237 + 0.32 * side) / 0.016)
      const steel = paint
        .copy(iron)
        .lerp(soot, 0.17 + 0.39 * grain)
        .lerp(edge, 0.39 * rib + 0.29 * flange + 0.11 * blade)
        .multiplyScalar(1 - 0.22 * channel)
      dye
        .copy(wool)
        .lerp(rust, 0.21 * grain)
        .multiplyScalar(0.76 + 0.29 * grain + 0.13 * brush - 0.18 * crease)
      dye.lerp(steel, coverage)
      if (trunk) {
        dye.lerp(soot, 0.73 * binding).lerp(edge, 0.23 * seam + 0.21 * neckband)
        const relief =
          coverage * (0.008 + 0.015 * rib + 0.006 * flange + 0.007 * blade - 0.004 * channel) +
          0.005 * binding
        p.z += Math.sign(d) * cos * relief
        p.y += Math.sign(d) * sin * relief
        const exposed = smoothstep(h, 0.596, 0.645)
        const tendon = bell((side - 0.032 - 0.57 * (h - 0.61)) / 0.017) * smoothstep(d, 0.018, 0.056)
        const throat = bell((h - 0.605) / 0.031) * bell(x / 0.021) * smoothstep(d, 0.015, 0.045)
        dye.lerp(skinTone, exposed * (0.63 + 0.2 * grain + 0.18 * tendon - 0.2 * throat))
        art.setZ(i, -0.38 + 0.205 * coverage + 0.38 * exposed)
        art.setXY(i, x + 0.47 * d, h)
      } else art.setXYZ(i, x + 0.42 * z, h, -0.38)
    } else if (joint !== 15) {
      const grain = fb(52 * p.x - 13 * p.y, 38 * p.z + 49 * p.y)
      const arm = joint === 14 || joint === 17 || joint === grasp.joint
      if (arm) {
        const [x, h, z] = a.body.arms[joint === 14 ? 0 : 1].wrist
        const cuffs = bell((Math.hypot(p.x - x, p.y - h, p.z - z) - 0.049) / 0.017)
        dye
          .copy(ash)
          .lerp(iron, 0.2 + 0.41 * grain)
          .lerp(edge, 0.38 * cuffs)
        art.setXYZ(i, p.x + 0.49 * p.z, p.y, -0.22)
      } else
        dye
          .lerp(soot, 0.23 + 0.12 * grain)
          .lerp(rust, 0.16 * grain)
          .multiplyScalar(0.83 + grain * 0.26)
    }
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, dye.r, dye.g, dye.b)
  }
  const indices = skin.index.array
  const triangles = []
  for (let i = 0; i < indices.length; i += 3) {
    const x = keep[indices[i]]
    const y = keep[indices[i + 1]]
    const z = keep[indices[i + 2]]
    if (Math.min(x, y, z) >= 0) triangles.push(x, y, z)
  }
  for (const [name, old] of Object.entries(skin.attributes)) {
    const attr = new BufferAttribute(
      new old.array.constructor(count * old.itemSize),
      old.itemSize,
      old.normalized
    )
    for (let i = 0; i < keep.length; i++) if (keep[i] >= 0) attr.copyAt(keep[i], old, i)
    skin.setAttribute(name, attr)
  }
  skin.setIndex(triangles)
  skin.computeVertexNormals()
  const parts = [skin, helmet(w, a), ...fist(w, a, grasp)]
  const geometry = mergeGeometries(parts)
  geometry.sitter = a.body
  geometry.computeBoundingSphere()
  a.o.geometry = geometry
  for (const part of parts) part.dispose()

  const clasp = a.o.children.find((child) => child.name === 'Застёжка · ' + a.o.name)
  const normal = new Vector3(-0.24, -sin, cos).normalize()
  const anchor = new Vector3(...a.character.pin)
  const fastener = clasp.geometry.attributes.position
  for (let i = 0; i < fastener.count; i++) {
    p.fromBufferAttribute(fastener, i).sub(anchor)
    const lift = 0.009 + 0.009 * smoothstep(p.dot(normal), -0.005, 0.002)
    p.add(anchor).addScaledVector(normal, lift)
    fastener.setXYZ(i, p.x, p.y, p.z)
  }
  clasp.geometry.computeVertexNormals()
  clasp.geometry.computeBoundingSphere()
  a.character.pin = anchor.addScaledVector(normal, 0.018).toArray()
  return clasp
}

function spear(w, a) {
  const m = new Model(w, a.u, a.v, 'Древко · Курносый латник за костром')
  const dye = soot.clone()
  // Keep a constant diameter where the pike slides through the hand.
  const wood = [
    [0.058, 0.021],
    [0.51, 0.019],
    [0.89, gripRadius],
    [1.09, gripRadius],
    [seat, gripRadius],
    [1.29, gripRadius],
    [1.53, gripRadius],
    [1.995, 0.0155],
  ]
  rings(
    m,
    wood.length,
    w.cpu ? 16 : 28,
    (i, angle) => {
      const [y, r] = wood[i]
      return [r * Math.sin(angle), y, r * Math.cos(angle)]
    },
    (x, y, z) => {
      const grain = fb(69 * x + 66 * z, 4.2 * y)
      return dye
        .copy(ash)
        .lerp(rust, 0.4 * grain)
        .lerp(edge, 0.21 * bell((y - seat) / 0.19) * grain)
    }
  )
  m.rod([0, 0, 0], [0, 0.09, 0], 0.011, 0.022, soot, 10)
  m.rod([0, 1.92, 0], [0, 2.102, 0], 0.023, 0.017, iron, 10)
  const outline = [
    [0.014, 2.06],
    [0.029, 2.114],
    [0.041, 2.149],
    [0.034, 2.187],
    [0.001, 2.382],
  ]
  rings(
    m,
    outline.length,
    4,
    (row, angle) => {
      const [r, y] = outline[row]
      return [r * Math.sin(angle), y, r * 0.36 * Math.cos(angle)]
    },
    (x, y, z) => dye.copy(iron).lerp(edge, 0.09 + 0.29 * smoothstep(y + x * 1.2, 2.1, 2.32))
  )
  return m.place(a.o.scale.y)
}

export function mailGuard(w, o, salter) {
  const a = o.actor
  const { b, body, character } = a
  const [period, at] = character.cue
  const { wrist } = body.arms[1]
  const grasp = handFrame(body.arms[1])
  const clasp = fit(w, a, grasp)
  a.bank = w.ground
  a.focusTarget = salter
  a.restBend = 0.041
  a.restYaw = 0.069
  a.restPitch = -0.123
  a.restTilt = 0.039

  let hesitate = 0
  let answer = 0
  let recoil = 0
  let settle = 0
  let links = 0
  a.study = (t) => {
    const cycle = cueCycle(t, period, at)
    const now = cueOffset(t, character.cue, 1.6)
    const sample = now * character.rate * cueSpeed(a.id, cycle)
    const reply = cueOffset(t, salter.character.cue)
    const range = o.position.distanceTo(salter.o.position)
    // The eyes go first. A moment later the open hand starts forward,
    // then falters while he is still looking towards the salter.
    const hears = 1 - smoothstep(range, 7, 10)
    const listen = pulse(reply, 0.16, 0.69, 1.94, 3.24) * hears
    answer = pulse(reply, 0.48, 1.17, 1.82, 3.16) * hears
    hesitate = pulse(reply, 0.91, 1.55, 1.86, 2.74) * hears
    recoil = pulse(now, -0.61, 0.17, 0.91, 1.75)
    settle = pulse(sample, 2.19, 2.87, 3.82, 4.56)
    links =
      0.34 * pulse(sample, 0.262, 0.304, 0.34, 0.43) +
      0.46 * pulse(sample, 0.74, 0.802, 0.84, 0.96) +
      0.57 * pulse(sample, 2.08, 2.151, 2.2, 2.31) +
      0.95 * pulse(sample, 3.7, 3.806, 3.85, 3.96)
    return {
      fix: Math.max(0.84 * listen, 0.76 * pulse(now, -0.96, -0.18, 0.44, 1.8)),
      yaw: 0.11 * recoil - 0.074 * settle,
      pitch: -0.083 * answer + 0.093 * recoil - 0.044 * settle,
      tilt: -0.064 * answer + 0.028 * recoil,
      incline: 0.044 * answer - 0.022 * recoil + 0.017 * settle,
      brow: 0.27 * listen - 0.2 * recoil,
      squint: 0.18 * answer + 0.29 * recoil,
      blink: 0.25 * pulse(now, 0.31, 0.52, 0.58, 0.86) + 0.49 * pulse(sample, 3.56, 3.828, 3.898, 4.16),
      smile: -0.22 * recoil,
      part: 0.076 * answer,
      breath: 0.25 * recoil - 0.29 * settle,
      leftCurl: 0.157 * recoil + 0.068 * links - 0.101 * hesitate,
    }
  }

  const haft = spear(w, a)
  const grip = grasp.at(palmLength, 0, palmDepth)
  const up = new Vector3(0, 1, 0)
  const side = new Vector3(0, 0, 1)
  const transverse = new Vector3(1, 0, 0)
  const pose = new Quaternion().setFromUnitVectors(grasp.axis, new Vector3(-0.029, 1, 0.022).normalize())
  const turn = new Quaternion()
  const retreat = new Quaternion()
  const axis = new Vector3()
  const contact = new Vector3()
  const base = new Vector3()
  const placement = new Vector3()
  const bindWrist = new Vector3(...wrist)
  const company = w.cast.filter((other) => other?.body && other !== a)
  const riser = () => 0.001 + 0.108 * (a.stride?.weight ?? 0) * o.scale.y
  const pin = new Vector3(...character.pin)
  const hinge = new Vector3(0.63, 0.75, 0.19).normalize()
  const pinPose = new Vector3()
  const ferrule = []
  const foot = haft.geometry.attributes.position
  for (let i = 0; i < foot.count; i++) {
    if (Math.abs(foot.getY(i)) > 1e-6) continue
    const p = new Vector3().fromBufferAttribute(foot, i).multiplyScalar(haft.scale.y)
    if (!ferrule.some((q) => q.distanceToSquared(p) < 1e-12)) ferrule.push(p)
  }
  function closeCompany() {
    let nearest = 1.49 ** 2
    for (const other of company) {
      const dx = other.o.position.x - o.position.x
      const dz = other.o.position.z - o.position.z
      if (Math.abs(other.o.position.y - o.position.y) < 1.5)
        nearest = Math.min(nearest, dx * dx + dz * dz)
    }
    return Math.max(a.tuck ?? 0, 1 - smoothstep(nearest, 0.86 ** 2, 1.49 ** 2))
  }
  function readGrip(hand) {
    contact.copy(grip).applyMatrix4(hand).applyMatrix4(o.matrixWorld)
    axis.copy(grasp.axis).transformDirection(hand).transformDirection(o.matrixWorld)
    base.copy(contact).addScaledVector(axis, -seat * haft.scale.y)
  }
  a.elbowDirection = { '-1': [-0.69, -0.56, -0.48], 1: [0.79, -0.57, -0.49] }
  a.carry = (d, origin, hand) => {
    const nearby = closeCompany()
    if (d < 0) {
      pivot(
        hand,
        b[2],
        origin,
        -0.07 - 0.16 * hesitate - 0.34 * (a.stride?.swing ?? 0) * (1 - 0.78 * nearby),
        -0.11 + 0.23 * recoil,
        0.084 + 0.12 * recoil,
        -0.019 + 0.049 * recoil,
        0.046 + 0.115 * recoil,
        0.034 + 0.077 * hesitate * (1 - nearby)
      )
      return
    }
    // The wrist draws back while the ferrule swings out from the lower
    // arms of the seated people the guard passes.
    turn
      .setFromAxisAngle(side, 0.16 * nearby - 0.045 * recoil + 0.054 * settle - 0.008 * links)
      .multiply(pose)
      .premultiply(retreat.setFromAxisAngle(transverse, 0.29 * nearby))
    placement.copy(bindWrist)
    placement.x += 0.043 + 0.02 * recoil + 0.032 * nearby
    placement.z += 0.017 + 0.032 * answer * (1 - nearby) - 0.305 * nearby
    placement.sub(contact.copy(bindWrist).applyQuaternion(turn))
    hand.makeRotationFromQuaternion(turn).setPosition(placement)
    readGrip(hand)
    hand.elements[13] += (terrainY(a.bank, base.x, base.z) + riser() - base.y) / o.scale.y
  }
  function placeHaft() {
    readGrip(b[grasp.joint])
    // Slide down the axis through the closed hand. The slope changes at
    // triangle edges, especially when an elbow is redirected on the path.
    const lift = riser()
    let lower = -0.65
    let upper = 0.65
    for (let i = 0; i < 22; i++) {
      const t = 0.5 * (upper + lower)
      const floor = terrainY(a.bank, base.x + axis.x * t, base.z + axis.z * t)
      if (base.y + axis.y * t > floor + lift) upper = t
      else lower = t
    }
    base.addScaledVector(axis, 0.5 * (upper + lower))
    haft.quaternion.setFromUnitVectors(up, axis)
    // Seat the lowest edge of the slanted ferrule.
    // Recheck after sliding along the wood on a change of slope.
    for (let pass = 0; pass < 4; pass++) {
      let gap = Infinity
      for (const q of ferrule) {
        placement.copy(q).applyQuaternion(haft.quaternion).add(base)
        gap = Math.min(gap, placement.y - terrainY(a.bank, placement.x, placement.z))
      }
      if (Math.abs(lift - gap) < 1e-7) break
      base.addScaledVector(axis, (lift - gap) / axis.y)
    }
    haft.position.copy(base)
    haft.updateMatrixWorld(true)
  }
  o.updateMatrixWorld(true)
  a.carry(1, wrist, b[grasp.joint])
  placeHaft()
  haft.visible = false
  ;(w.afterHands ??= []).push(() => {
    haft.visible = o.visible
    placeHaft()
    // Rock the plate on the same four attacks as the recorded chain.
    // The point fixed on the chest also anchors the sound.
    pinPose.copy(pin).applyMatrix4(b[2])
    clasp.quaternion.setFromAxisAngle(hinge, 0.135 * links)
    clasp.position.copy(pinPose).sub(placement.copy(pinPose).applyQuaternion(clasp.quaternion))
    clasp.updateMatrixWorld(true)
  })
}
