import { BufferAttribute, Color, Vector3 } from 'three'
import { clamp, color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { bind, pulse, random } from '../rig.js'
import { rings } from '../sculpt.js'

export default {
  name: 'Шулер под лезвием',
  build: [0.29, 0.19, 0.29, -0.17],
  relief: [0.48, -0.32, 0.18, 0.65],
  face: [0.24, -0.51, 0.59, -0.19, 0.11, 0.24, -0.47, -0.28],
  tones: [-0.62, 0.23, 0.35, 0.32, 0.18],
  cue: 6.7,
  clutch: 0.86,
  look: -0.55,
  pitch: 0.23,
  brace: 0.56,
  answer: [1, 0.09, 1.12, 0.88],
  restArms: [
    [0.28, -0.22, -0.24],
    [0.09, -0.58, 0.34],
  ],
  gesture: [-1, -0.034, -0.081, 0.14, -0.065],
  expression: [0.73, -0.48, 0.105, -0.31],
  voice: 'huff',
  rate: 1.05,
  breath: 3.31,
  gain: 0.072,
}

const bell = (x) => Math.exp(-x * x)
const { sin, cos, PI } = Math

// Ochre on the forehead, a cooler half-tone at the eyes, and a rim
// of light descending along the exposed ear into the side of the neck.
function portrait(a, w) {
  const { o, pose, k, body } = a
  const shared = o.geometry
  const key = pose + k + (body.feminine ? 'f' : 'm')
  if (w.poses?.get(key) === o) w.poses.set(key, o.clone(false))
  const g = shared.clone()
  g.sitter = body
  const { slot, frame, inverse, h } = body.face
  const old = shared.attributes.joints
  const hairJoint = (i) => old.getX(i) === slot && old.getY(i) === 2
  // The neck has a few reversed weights on these joints, too. The
  // imported locks occupy the one uninterrupted band of hair vertices.
  let start = 0,
    end = 0
  for (let i = 0; i < old.count; i++) {
    if (!hairJoint(i)) continue
    const first = i
    while (i < old.count && hairJoint(i)) i++
    if (i - first > end - start) [start, end] = [first, i]
  }
  const span = end - start
  for (const [name, { array, itemSize, normalized }] of Object.entries(shared.attributes)) {
    const points = new array.constructor(array.length - span * itemSize)
    points.set(array.subarray(0, start * itemSize))
    points.set(array.subarray(end * itemSize), start * itemSize)
    g.setAttribute(name, new BufferAttribute(points, itemSize, normalized))
  }
  const indices = []
  const source = shared.index.array
  for (let i = 0; i < source.length; i += 3) {
    if (source[i] >= start && source[i] < end) continue
    for (let j = i; j < i + 3; j++) indices.push(source[j] < end ? source[j] : source[j] - span)
  }
  g.setIndex(indices)
  const { position, joints, color: pigment, normal } = g.attributes
  const rest = normal.array.slice()

  const p = new Vector3()
  const sienna = color(0xad7951)
  const copper = color(0xb47548)
  const ochre = color(0xd8a579)
  const shadow = color(0x584335)
  const tint = new Color()
  const { theta, dip, yaw, pelvis } = body
  const scale = 1 / h
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    p.fromBufferAttribute(position, i)
    tint.fromBufferAttribute(pigment, i)
    if (bone >= slot && bone <= slot + 9) {
      p.applyMatrix4(inverse).multiplyScalar(scale)
      const { x, y, z } = p
      const side = Math.abs(x)
      const front = clamp((z - 0.39) * 3.2)
      const skull = bone === slot && joints.getY(i) === slot
      const orbit = bell((side - 0.265) / 0.18) * bell((y - 0.035 - 0.11 * x) / 0.102)
      const malar = bell((x - 0.367) / 0.157) * bell((y + 0.177) / 0.151)
      const forehead = bell((x - 0.115) / 0.383) * bell((y - 0.441) / 0.24)
      const ear = clamp((side - 0.568) * 6.1) * bell((y + 0.071) / 0.219)
      const rim = ear * bell((y - 0.026) / 0.092) * bell((z + 0.033) / 0.085)
      const lower = front * bell((y + 0.57) / 0.193) * bell((x - 0.04) / 0.36)
      const bridge = front * bell((x + 0.02) / 0.079) * bell((y + 0.163) / 0.24)
      const skin = skull || [4, 5, 8].includes(bone - slot)
      if (skin) {
        tint.lerp(sienna, 0.37 + 0.12 * lower)
        tint.lerp(copper, 0.34 * ear + 0.16 * front * malar)
        tint.lerp(ochre, front * (0.23 * forehead + 0.16 * malar) + 0.27 * rim + 0.16 * bridge)
        tint.lerp(shadow, front * (0.22 * orbit) + 0.09 * lower)
      } else if (bone === slot + 1) tint.lerp(shadow, 0.2)
      // The cheek passes into a firmer jaw and the short nose leans
      // slightly left. Move the lips, eyelids and the underlying skin together.
      const chin = bell((y + 0.732) / 0.181) * front * bell(x / 0.31)
      p.z += front * (0.034 * malar - 0.034 * orbit) + 0.034 * chin
      p.x -= 0.026 * bridge
      p.multiplyScalar(h).applyMatrix4(frame)
      position.setXYZ(i, p.x, p.y, p.z)
    } else {
      const { x, y, z } = p
      const dy = y - pelvis
      const local = cos(theta) * dy + sin(theta) * z - x * dip
      const front = cos(theta) * z - sin(theta) * dy + x * sin(yaw)
      const shoulder = bell((x - 0.154) / 0.114) * bell((local - 0.471) / 0.135)
      const neck = bell(x / 0.09) * bell((local - 0.642) / 0.117)
      const collar = clamp((front - 0.023) * 17) * bell((local - 0.497 - 0.14 * Math.abs(x)) / 0.022)
      tint
        .lerp(sienna, 0.36)
        .lerp(copper, 0.27 * shoulder)
        .lerp(ochre, 0.12 * collar * shoulder)
      tint.lerp(shadow, 0.21 * neck)
    }
    pigment.setXYZ(i, tint.r, tint.g, tint.b)
  }
  g.computeVertexNormals()
  for (let i = 0; i < normal.count; i++) {
    const bone = joints.getX(i)
    if (bone < slot || bone > slot + 9) normal.setXYZ(i, rest[3 * i], rest[3 * i + 1], rest[3 * i + 2])
  }
  g.computeBoundingSphere()
  o.geometry = g
}

// Short locks roll out of an uneven hairline, especially on the temple
// over the visible ear. The nape follows the lower half of the skull.
function hairline(a) {
  const front = Math.max(0, cos(a))
  const back = Math.max(0, -cos(a))
  return (
    0.22 +
    front * (0.31 + 0.056 * sin(3.2 * a - 0.61)) -
    0.65 * back -
    0.19 * bell((Math.abs(a) - 1.03) / 0.26) -
    0.064 * bell((a - 0.48) / 0.16) +
    0.027 * sin(11 * a) +
    0.019 * cos(21 * a + 0.89)
  )
}
const arcAt = (a) => Math.acos((hairline(a) - 0.14) / 0.916)
function scalp(a, arc, lift = 0) {
  const s = sin(arc),
    c = cos(arc)
  const rise = 0.012 * s * (sin(5 * a + 4 * arc) + 0.56 * sin(17 * a - 12 * arc))
  const r = lift + rise + 0.05 * Math.max(0, -cos(a)) * s + 0.021 * c
  return new Vector3((0.711 + r) * s * sin(a), 0.14 + (0.916 + r) * c, -0.061 + (0.819 + r) * s * cos(a))
}

function curls(w, a) {
  const m = new Model(w, a.u, a.v, 'Короткие завитки шулера')
  const umber = color(0x3f2d1b)
  const burnish = color(0x825731)
  const capRows = w.cpu ? 15 : 23
  const columns = w.cpu ? 48 : 72
  rings(
    m,
    capRows,
    columns,
    (j, angle) => {
      const a = angle > PI ? angle - TAU : angle
      const f = 1 - Math.max(0, j - 1) / (capRows - 2)
      return scalp(a, Math.max(0.002, f * arcAt(a)), j ? 0 : -0.074).toArray()
    },
    (x, y, z) =>
      umber.clone().multiplyScalar(0.9 + 0.104 * sin(36 * x - 19 * y) + 0.068 * cos(31 * z + 8 * y))
  )
  const count = w.cpu ? 124 : 216
  const edge = w.cpu ? 32 : 45
  for (let i = 0; i < count + edge; i++) {
    const fringe = i >= count
    const a = fringe ? -PI + (TAU * (i - count + 0.27 * sin(i))) / edge : ((2.399963 * i) % TAU) - PI
    const max = arcAt(a)
    const arc = fringe ? max - 0.032 : Math.acos(1 - (1 - cos(max)) * ((i + 0.58) / count))
    const center = scalp(a, arc)
    const tangent = scalp(a + 0.01, arc)
      .sub(scalp(a - 0.01, arc))
      .normalize()
    const down = scalp(a, arc + 0.01)
      .sub(scalp(a, arc - 0.01))
      .normalize()
    const normal = new Vector3().crossVectors(down, tangent).normalize()
    const across = new Vector3().crossVectors(normal, tangent).normalize()
    const phase = i * 1.752 + 0.38 * cos(a)
    const grain = random(i, 507)
    const size = (fringe ? 0.087 : 0.102) * (0.69 + 0.57 * grain)
    const bend = random(i, 521)
    const path = Array.from({ length: 12 }, (_, j) => {
      const t = j / 11
      const turn = phase + (3.86 + 3.21 * bend) * t
      const radius = size * (0.35 + 0.79 * sin(PI * t ** (0.44 + 0.33 * grain)))
      const lift = -0.022 + (0.052 + 0.017 * grain) * sin(PI * t ** 0.72) - 0.01 * t
      return center
        .clone()
        .addScaledVector(tangent, radius * cos(turn))
        .addScaledVector(across, radius * sin(turn) * (0.77 + 0.18 * grain))
        .addScaledVector(normal, lift)
        .toArray()
    })
    const width = size * (0.3 + 0.19 * grain)
    const dye = umber.clone().lerp(burnish, 0.1 + 0.26 * grain)
    const g = m.curl(
      path,
      [0.005, width * 0.81, width, width * 0.83, width * 0.5, 0.002],
      () => dye,
      18,
      7
    )
    const { position, normal: n, color: pigment } = g.attributes
    const outward = new Vector3()
    for (let v = 0; v < position.count; v++) {
      const t = v / (position.count - 1)
      const ridge = clamp(outward.fromBufferAttribute(n, v).dot(normal))
      const brush = (0.42 + 0.58 * cos(t * 8.6 + phase) ** 2) * ridge ** 2 * sin(PI * t)
      const tint = dye
        .clone()
        .lerp(burnish, 0.62 * brush)
        .multiplyScalar(0.81 + 0.22 * ridge)
      pigment.setXYZ(v, tint.r, tint.g, tint.b)
    }
  }

  const { slot, frame, h } = a.body.face
  for (const g of m.shapes) {
    // The curl roots use the same individual corrections as the hair and
    // all locks move with the skull, including when he turns to the catch.
    g.scale(h, h, h).applyMatrix4(frame)
    bind(g, slot, 2)
    const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
    g.setAttribute('art', art)
  }
  const mesh = mount(m, a.o, [0, 0, 0])
  mesh.material = w.flesh
  mesh.onBeforeRender = a.o.onBeforeRender
}

export function finish(w, a) {
  portrait(a, w)
  curls(w, a)
  a.restTilt = 0.092
  a.restPitch = 0.185
  a.restYaw = -0.107
  a.pitch = 0.31
  a.yaw = -0.21
  const watch = a.study
  const [period, at] = a.character.cue
  a.study = (t) => {
    const cue = watch(t)
    const elapsed = t - at
    const d = elapsed - period * Math.round(elapsed / period)
    const gather = pulse(d, -0.73, -0.31, -0.09, 0.15)
    const release = pulse(d, -0.065, 0.19, 0.32, 1.11)
    const settle = pulse(d, 0.32, 0.81, 1.09, 1.73)
    cue.pitch += 0.039 * release - 0.026 * gather
    cue.yaw -= 0.065 * settle
    cue.tilt += 0.027 * release
    cue.brow -= 0.145 * gather + 0.11 * release
    cue.squint += 0.082 + 0.041 * release
    cue.smile -= 0.101 + 0.062 * release
    cue.breath += 0.11 * gather - 0.08 * release
    cue.incline += 0.029 * release - 0.019 * settle
    return cue
  }
}
