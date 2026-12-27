import { BufferAttribute, Color, MathUtils, Vector3 } from 'three'
import { color } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { bind, pulse, random } from '../rig.js'
import { rings } from '../sculpt.js'

export default {
  name: 'Склонённая голова за игроками',
  build: [-0.34, -0.53, 0.21, -0.22],
  relief: [0.59, -0.51, 0.33, 0.31],
  face: [0.31, 0.34, -0.27, 0.41, -0.63, 0.32, -0.54, 0.16],
  tones: [-0.58, -0.23, 0.49, -0.28, -0.22],
  cue: 5.54,
  clutch: 0.63,
  look: 0.27,
  pitch: 0.36,
  brace: 0.18,
  answer: [1, 0.39, 1.37, 0.48],
  restArms: [
    [0.33, -0.27, 0.15, 0.115],
    [0.41, -0.34, -0.08, 0.169],
  ],
  gesture: [1, 0.018, 0.059, 0.061, -0.031],
  expression: [0.37, -0.19, 0.18, -0.28],
  voice: 'huff',
  rate: 0.72,
  breath: 4.89,
  gain: 0.053,
}

const { abs, acos, cos, exp, sin, PI } = Math
const { smoothstep, clamp } = MathUtils
const bell = (x) => exp(-x * x)
const earth = color(0x8e5e3a)
const light = color(0xc18a53)
const shade = color(0x4a3426)
const red = color(0x8e503a)
const roots = color(0x2c231b)
const locks = color(0x60513e)

// The lit patch on the original forehead passes down towards the nose.
// Put the highlights in the pigment, with finer strokes following the shape.
function stain(tint, x, y, z) {
  const side = abs(x)
  const front = smoothstep(z, 0.09, 0.65)
  const brow = bell((side - 0.29) / 0.199) * bell((y - 0.126) / 0.084)
  const hollow = bell((side - 0.28) / 0.181) * bell((y - 0.021) / 0.119)
  const cheek = bell((side - 0.412) / 0.18) * bell((y + 0.186) / 0.147)
  const temple = bell((side - 0.536) / 0.138) * bell((y - 0.335) / 0.299)
  const glint = bell((x - 0.155 + 0.23 * y) / 0.271) * bell((y - 0.461) / 0.257)
  const ridge = bell((x + 0.014) / 0.085) * bell((y + 0.107) / 0.203)
  const mouth = bell((x - 0.01) / 0.19) * bell((y + 0.534) / 0.083)
  const grain = sin(44 * (x + 0.22 * y) + 7.5 * sin(7 * z + 5 * y))
  const fleck = cos(102 * x + 55 * y - 21 * z)
  tint
    .lerp(earth, 0.78)
    .lerp(
      shade,
      0.12 * smoothstep(-y, 0.26, 0.81) + front * (0.44 * hollow + 0.16 * brow + 0.25 * temple)
    )
    .lerp(red, front * (0.28 * mouth + 0.18 * cheek))
    .lerp(light, front * (0.68 * glint + 0.24 * ridge + 0.16 * cheek))
    .multiplyScalar(0.98 + 0.03 * grain + 0.016 * fleck)
}

function sculpt(w, a) {
  const source = a.o.geometry
  const g = source.clone()
  g.sitter = source.sitter
  const { position, joints, color: pigment, normal } = g.attributes
  const { slot, inverse, frame, h } = a.body.face
  const capWeight = (i) => joints.getX(i) === slot && joints.getY(i) === 2
  let first = 0,
    last = 0
  for (let i = 0; i < position.count;) {
    if (!capWeight(i)) {
      i++
      continue
    }
    const start = i
    while (i < position.count && capWeight(i)) i++
    if (i - start > last - first) [first, last] = [start, i]
  }
  const oldCap = (i) => i >= first && i < last
  const keep = []
  const tris = source.index.array
  for (let i = 0; i < tris.length; i += 3) {
    const p = tris[i],
      q = tris[i + 1],
      r = tris[i + 2]
    if (!oldCap(p) && !oldCap(q) && !oldCap(r)) keep.push(p, q, r)
  }
  g.setIndex(keep)
  const p = new Vector3()
  const tint = new Color()
  for (let i = 0; i < position.count; i++) {
    const j = joints.getX(i),
      other = joints.getY(i)
    if (oldCap(i)) continue
    tint.fromBufferAttribute(pigment, i)
    if (j < slot || j > slot + 9 || capWeight(i)) {
      // Carry the warm ground and the subdued shadow down the throat.
      tint.lerp(earth, j === 2 || capWeight(i) ? 0.48 : 0.35)
    } else {
      p.fromBufferAttribute(position, i)
        .applyMatrix4(inverse)
        .multiplyScalar(1 / h)
      const { x, y, z } = p
      const side = abs(x)
      const front = smoothstep(z, 0.12, 0.67)
      const orbit = bell((side - 0.28) / 0.181) * bell((y - 0.034) / 0.154)
      const ridge = bell((x + 0.011) / 0.087) * bell((y + 0.135) / 0.176)
      const tip = bell((x + 0.027) / 0.09) * bell((y + 0.27) / 0.081)
      const cheek = bell((side - 0.404) / 0.178) * bell((y + 0.198) / 0.147)
      const chin = bell((x - 0.038) / 0.19) * bell((y + 0.731) / 0.12)
      const brow = bell((side - 0.259) / 0.179) * bell((y - 0.159) / 0.093)
      // Lower the outer corner and keep the broad upper skull against
      // a narrower jaw. Move eyelid and globe vertices with the orbit.
      p.x = x * (1 - 0.08 * smoothstep(-y, 0.27, 0.84)) - 0.027 * front * tip
      p.y = y + front * (0.031 * chin - 0.039 * tip - orbit * (0.083 * (y - 0.028) + 0.033 * x))
      p.z = z + front * (0.045 * cheek + 0.067 * ridge + 0.051 * tip - 0.021 * orbit + 0.037 * brow)
      if (j === slot + 1) tint.lerp(shade, 0.42)
      else if (j === slot + 2 || j === slot + 3) tint.lerp(shade, 0.22).multiplyScalar(0.81)
      else if (other === slot + 6) tint.lerp(roots, 0.82)
      else if (other === slot + 7) tint.lerp(red, 0.48).multiplyScalar(0.88)
      else stain(tint, p.x, p.y, p.z)
      p.multiplyScalar(h).applyMatrix4(frame)
      position.setXYZ(i, p.x, p.y, p.z)
    }
    pigment.setXYZ(i, tint.r, tint.g, tint.b)
  }

  g.computeVertexNormals()
  const previous = source.attributes.normal
  for (let i = 0; i < normal.count; i++) {
    if (joints.getX(i) === slot && joints.getY(i) === slot && !oldCap(i)) continue
    normal.setXYZ(i, previous.getX(i), previous.getY(i), previous.getZ(i))
  }
  g.computeBoundingSphere()
  for (const [key, cached] of w.poses ?? []) if (cached === a.o) w.poses.set(key, a.o.clone(false))
  a.o.geometry = g
}

function hair(m, slot) {
  const rows = m.world.cpu ? 18 : 26
  const sides = m.world.cpu ? 48 : 72
  const scalp = (along, angle, lift = 0) => {
    const front = Math.max(0, cos(angle))
    const side = abs(angle)
    const back = Math.max(0, -cos(angle))
    const ridge =
      0.18 +
      front * (0.37 + 0.092 * sin(angle + 0.4) + 0.052 * cos(3 * angle - 0.3)) -
      0.71 * back +
      0.146 * bell((side - 0.95) / 0.21) -
      0.11 * bell((side - 1.34) / 0.14) +
      0.018 * sin(11 * angle)
    const arc = acos(ridge) * clamp(along, 0.001, 1.025)
    const breadth = sin(arc)
    const wave = breadth * (0.025 * cos(12 * angle - 15 * along) + 0.012 * sin(21 * angle - 22 * along))
    return [
      (0.749 + lift + wave) * breadth * sin(angle),
      0.138 + (0.986 + lift + 0.016 * breadth * sin(3 * angle)) * cos(arc),
      -0.081 + (0.876 + 0.034 * back + lift + wave) * breadth * cos(angle),
    ]
  }
  rings(
    m,
    rows,
    sides,
    (i, angle) =>
      scalp(1 - Math.max(0, i - 1) / (rows - 2), angle > PI ? angle - 2 * PI : angle, i ? 0 : -0.064),
    (x, y, z) =>
      roots
        .clone()
        .lerp(locks, 0.17 + 0.095 * sin(71 * x - 30 * y + 14 * z) + 0.09 * smoothstep(y, 0.15, 0.9))
  )

  // Sweep the irregular masses from the bend above the temple through
  // the crown and leave their ends embedded in the surrounding hair.
  const count = m.world.cpu ? 87 : 154
  for (let i = 0; i < count; i++) {
    const angle = ((i * 2.399963) % (2 * PI)) - PI
    const position = 0.17 + 0.8 * Math.sqrt((i + 0.5) / count)
    const grain = random(i, 184)
    const width = 0.73 + 0.49 * grain
    const phase = random(i, 51) * 2 * PI
    const path = Array.from({ length: 13 }, (_, j) => {
      const t = j / 12
      const q = phase + 4.3 * t
      return scalp(
        position + width * (0.088 * (t - 0.5) + 0.04 * cos(q)),
        angle + (width * (0.112 * (t - 0.5) + 0.049 * sin(q))) / (0.4 + position),
        -0.022 + (0.041 + 0.014 * grain) * sin(PI * t)
      )
    })
    const dye = roots.clone().lerp(locks, 0.16 + grain * 0.25 + 0.11 * Math.max(0, cos(angle + 0.79)))
    m.curl(path, [0.001, 0.013 * width, 0.019 * width, 0.011 * width, 0.001], dye, 15, 6)
  }
  for (const g of m.shapes) bind(g, slot, 2, (_, y) => 0.08 * smoothstep(-y, 0.24, 0.52))
}

export function finish(w, a) {
  if (w.flesh) {
    sculpt(w, a)
    const m = new Model(w, a.u, a.v, 'Тёмные пряди над наклонённым лбом')
    hair(m, a.body.face.slot)
    for (const g of m.shapes) {
      g.applyMatrix4(a.b[28])
      const art = new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3)
      for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
      g.setAttribute('art', art)
    }
    const coiffure = mount(m, a.o, [0, 0, 0])
    coiffure.material = w.flesh
    coiffure.onBeforeRender = a.o.onBeforeRender
  }

  a.restTilt = -0.36
  a.restPitch = 0.27
  a.restYaw = 0.31
  a.pitch = 0.29
  a.yaw = 0.34
  const watch = a.study
  const [period, mark] = a.character.cue
  a.study = (t) => {
    const cue = watch(t)
    const time = t - mark
    const d = time - period * Math.round(time / period)
    // A shallow intake pauses the stare. He ducks towards the shoulder
    // in front of him with the exhale and waits a moment before rising.
    const listen = pulse(d, -1.19, -0.82, -0.52, -0.23)
    const draw = pulse(d, -0.62, -0.28, -0.11, 0.13)
    const release = pulse(d, -0.065, 0.14, 0.28, 0.83)
    const recover = pulse(d, 0.48, 0.91, 1.16, 1.64)
    cue.fix = Math.max(cue.fix, 0.52 * listen)
    cue.yaw += 0.044 * listen - 0.021 * recover
    cue.pitch += 0.044 * release - 0.029 * recover
    cue.tilt += -0.038 * release + 0.025 * recover
    cue.incline = 0.6 * cue.incline + 0.017 * release - 0.009 * recover
    cue.brow += 0.14 * listen - 0.098 * release
    cue.squint += 0.071 + 0.13 * release
    cue.blink = Math.max(cue.blink, 0.77 * pulse(d, 0.173, 0.279, 0.341, 0.503))
    cue.breath = 0.62 * cue.breath + 0.255 * draw - 0.28 * release
    cue.part = Math.max(cue.part, 0.025 + 0.118 * release)
    return cue
  }
}
