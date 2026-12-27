import { BufferAttribute, BufferGeometry, Color, MathUtils, Vector3 } from 'three'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { ribbon } from '../eyes.js'
import { bind, pulse, random } from '../rig.js'
import { rings, surfaceSampler } from '../sculpt.js'

export default {
  name: 'Человек с поднятым лицом у края толпы',
  build: [0.41, -0.48, -0.58, 0.32],
  relief: [0.62, -0.28, 0.24, 0.54],
  face: [-0.56, 0.16, 0.54, 0.49, -0.34, 0.82, 0.12, 0.48],
  tones: [0.11, 0.88, 0.43, 0.17, -0.52],
  cue: 7.8,
  clutch: 0.9,
  look: 0.39,
  pitch: 0.74,
  brace: 0.26,
  answer: [0, 0.23, 1.12, 0.59],
  restArms: [
    [0.14, -0.32, 0.18, 0.018],
    [0.085, -0.24, -0.11, 0.023],
  ],
  gesture: [-1, 0.033, -0.105, -0.146, 0.056],
  expression: [0.42, 0.18, 0.11, -0.44],
  voice: 'huff',
  rate: 1.16,
  breath: 3.43,
  gain: 0.067,
}

const { abs, cos, sin, PI } = Math
const { clamp, lerp, smoothstep } = MathUtils
const bell = (x) => Math.exp(-x * x)
const ochre = color(0xa37143)
const light = color(0xd29c63)
const rust = color(0x955136)
const brown = color(0x523323)
const eyeShade = color(0x71624b)
const hairDye = color(0x302018)
const strands = color(0x684028)
const mouthX = -0.018
const mouthWidth = 0.178

function lipsAt(t) {
  const taper = Math.max(0, 1 - t * t) ** 0.71
  const line = -0.493 - 0.019 * t + 0.009 * t * t
  return [line + 0.004 * taper, line - 0.035 * taper, taper]
}

function skin(tint, x, y, z) {
  const u = abs(x)
  const front = smoothstep(z, 0.08, 0.59)
  const orbit = bell((u - 0.259) / 0.182) * bell((y - 0.088 - 0.12 * (0.27 - u)) / 0.13)
  const arch = bell((u - 0.37) / 0.185) * bell((y + 0.157 + 0.19 * (u - 0.37)) / 0.148)
  const socketEdge = bell((u - 0.318) / 0.134) * bell((y + 0.045) / 0.036)
  const lower = bell((u - 0.408) / 0.158) * bell((y + 0.421) / 0.169)
  const forehead = bell((x + 0.125) / 0.326) * bell((y - 0.397) / 0.32)
  const bridge = bell((x + 0.021) / 0.063) * bell((y + 0.14) / 0.236)
  const ear = smoothstep(u, 0.59, 0.7) * bell((y + 0.075) / 0.186) * bell((z + 0.048) / 0.16)
  const grain = sin(73 * x + 31 * y + 6.4 * sin(8 * z)) * cos(24 * y - 11 * z)
  const strokes = sin(24 * x + 36 * y + 16 * z + sin(15 * y))
  return tint
    .lerp(ochre, 0.76)
    .lerp(rust, 0.28 * front * arch + 0.49 * ear)
    .lerp(brown, front * (0.425 * orbit + 0.23 * lower) + 0.17 * smoothstep(-y, 0.52, 0.88))
    .lerp(light, front * (0.37 * forehead + 0.25 * bridge + 0.24 * arch + 0.18 * socketEdge))
    .multiplyScalar(0.98 + 0.042 * grain + 0.035 * strokes)
}

function sculpt(w, a) {
  const { o, body } = a
  const source = o.geometry
  for (const [key, cached] of w.poses ?? []) {
    if (cached === o) w.poses.set(key, o.clone(false))
  }
  const g = source.clone()
  g.sitter = source.sitter
  const { position, joints, color: pigment, normal } = g.attributes
  const { slot, frame, inverse, h } = body.face
  const plain = (i) => joints.getX(i) === slot && joints.getY(i) === slot
  const hairJoint = (i) => joints.getX(i) === slot && joints.getY(i) === 2
  // The imported hair occupies the longest run with these weights.
  // Shorter runs connect the throat and the upper chest to the head.
  let hairStart = 0
  let hairEnd = 0
  for (let i = 0; i < position.count; i++) {
    if (!hairJoint(i)) continue
    const first = i
    while (i < position.count && hairJoint(i)) i++
    if (i - first > hairEnd - hairStart) [hairStart, hairEnd] = [first, i]
  }
  const removed = (i) => (i >= hairStart && i < hairEnd) || joints.getY(i) === slot + 7
  const indices = source.index.array
  const keep = []
  const skull = []
  for (let i = 0; i < indices.length; i += 3) {
    const p = indices[i],
      q = indices[i + 1],
      r = indices[i + 2]
    if (removed(p) || removed(q) || removed(r)) continue
    keep.push(p, q, r)
    if (plain(p) && plain(q) && plain(r)) skull.push(p, q, r)
  }
  g.setIndex(keep)

  const local = new Float32Array(3 * position.count)
  const p = new Vector3()
  const tint = new Color()
  for (let i = 0; i < position.count; i++) {
    if (removed(i)) continue
    p.fromBufferAttribute(position, i)
    tint.fromBufferAttribute(pigment, i)
    const joint = joints.getX(i) - slot
    const partner = joints.getY(i) - slot
    if (joint < 0 || joint > 9 || hairJoint(i)) {
      const height = p.y - body.pelvis
      const clavicle = bell((height - 0.507 - 0.14 * abs(p.x)) / 0.06)
      const throat = bell(p.x / 0.084) * bell((height - 0.666) / 0.135)
      tint
        .lerp(ochre, 0.49)
        .lerp(brown, 0.22 * throat)
        .lerp(light, 0.12 * clavicle)
      pigment.setXYZ(i, tint.r, tint.g, tint.b)
      continue
    }
    p.applyMatrix4(inverse).multiplyScalar(1 / h)
    const { x, y, z } = p
    const u = abs(x)
    const front = smoothstep(z, 0.14, 0.62)
    const eye = bell((u - 0.267) / 0.193) * bell((y - 0.051) / 0.169)
    const bridge = bell((x + 0.026) / 0.101) * bell((y + 0.126) / 0.209)
    const tip = bell((x + 0.019) / 0.09) * bell((y + 0.269) / 0.063)
    const wing = bell((u - 0.104) / 0.057) * bell((y + 0.284) / 0.051)
    const cheek = bell((u - 0.361) / 0.162) * bell((y + 0.192) / 0.171)
    const jaw = bell((y + 0.732) / 0.153) * bell(x / 0.291)
    const temple = bell((u - 0.61) / 0.194) * bell((y - 0.29) / 0.25)
    p.x = x * (1 + 0.071 * smoothstep(-y, 0.29, 0.73) - 0.05 * temple)
    p.x -= 0.027 * front * tip
    p.y = y + front * (0.067 * jaw + 0.022 * tip + 0.17 * (y - 0.051) * eye)
    p.z =
      z +
      front * (0.022 * bridge + 0.009 * tip + 0.049 * wing + 0.063 * cheek - 0.032 * jaw - 0.017 * eye)
    p.z *= 1 + 0.041 * smoothstep(-z, 0.17, 0.69)
    if (joint === 0 && partner === 0) {
      skin(tint, p.x, p.y, p.z)
      p.toArray(local, 3 * i)
      const t = (p.x - mouthX) / mouthWidth
      if (abs(t) < 1.24 && p.z > 0.49) {
        const [upper, lower] = lipsAt(clamp(t, -1, 1))
        const opening = Math.hypot(t, (p.y - 0.5 * (upper + lower)) / (0.037 + 0.5 * (upper - lower)))
        const recess = 1 - smoothstep(opening, 0.33, 1.22)
        p.z -= 0.115 * recess
        tint.lerp(brown, 0.67 * recess)
      }
    } else if (joint === 1) {
      tint.lerp(eyeShade, 0.65)
    } else if (joint === 2 || joint === 3) {
      // The pupils favour the upper lid even before the first head turn.
      p.y += 0.011
      const glint = smoothstep(tint.r, 0.29, 0.78)
      tint.multiplyScalar(0.57 + 0.31 * glint)
    } else if (partner === 6) {
      tint.lerp(hairDye, 0.69)
    } else if (partner === 4 || partner === 5) {
      skin(tint, p.x, p.y, p.z)
    }
    p.multiplyScalar(h).applyMatrix4(frame)
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, tint.r, tint.g, tint.b)
  }

  g.computeVertexNormals()
  const old = source.attributes.normal
  for (let i = 0; i < normal.count; i++) {
    if (!plain(i)) normal.setXYZ(i, old.getX(i), old.getY(i), old.getZ(i))
  }
  g.computeBoundingSphere()
  o.geometry = g
  const surface = new BufferGeometry().setIndex(skull)
  surface.setAttribute('position', new BufferAttribute(local, 3))
  return surfaceSampler(surface, -0.67, -0.39)
}

function mouth(m, slot, surface) {
  const n = m.world.cpu ? 18 : 26
  const corner = (x) => smoothstep(abs(x - mouthX), 0.097, mouthWidth)
  const rim = (t, upper) => {
    const x = mouthX + mouthWidth * t
    const [top, bottom, taper] = lipsAt(t)
    const y = upper ? top : bottom
    return [x, y, surface(x, y, 0.665) + (upper ? 0.021 : 0.022) * taper, taper]
  }
  const cavity = ribbon(
    m,
    n,
    8,
    (t, v) => {
      const [x, top, front, taper] = rim(t, true)
      const [, bottom, back] = rim(t, false)
      return [x, lerp(top, bottom, v), lerp(front, back, v) - 0.047 * taper * sin(PI * v) - 0.004]
    },
    0x392019
  )
  bind(cavity, slot, slot + 8, (x, y, z, i) => ((1 - corner(x)) * Math.floor(i / (n + 1))) / 8)
  for (const upper of [false, true]) {
    const dye = color(upper ? 0x743f2c : 0xa46848)
    const lip = ribbon(
      m,
      n,
      6,
      (t, v) => {
        const [x, y, z, taper] = rim(upper ? -t : t, upper)
        const bow = bell((abs(t) - 0.36) / 0.16)
        const height = y + taper * v * (upper ? 0.037 + 0.014 * bow : -0.063)
        const depth = surface(x, height, z) - 0.004
        return [x, height, lerp(z, depth, v) + taper * (upper ? 0.014 : 0.019) * sin(PI * v)]
      },
      (x, y, z, i) => dye.clone().lerp(skin(ochre.clone(), x, y, z), (Math.floor(i / (n + 1)) / 6) ** 1.9)
    )
    bind(lip, upper ? slot : slot + 8, slot, upper ? 0 : corner)
  }
}

function hair(m, slot) {
  const first = m.shapes.length
  const capRows = m.world.cpu ? 17 : 24
  const columns = m.world.cpu ? 48 : 72
  const scalp = (f, a, inset = 0) => {
    const front = Math.max(0, cos(a))
    const back = Math.max(0, -cos(a))
    const u = abs(a)
    const part =
      0.26 +
      front * (0.34 + 0.121 * sin(2.1 * a - 0.21)) -
      0.77 * back -
      0.146 * bell((u - 1.18) / 0.2) +
      0.14 * bell((u - 1.55) / 0.14)
    const edge = part + 0.027 * sin(9 * a) + 0.014 * cos(19 * a + 0.7)
    const arc = Math.acos(edge) * f
    const volume = inset + sin(arc) * (0.016 * cos(11 * a - 8 * f) + 0.009 * sin(24 * a + 15 * f))
    return [
      (0.727 + volume) * sin(arc) * sin(a),
      0.129 + (0.92 + volume) * cos(arc),
      -0.069 + (0.849 + 0.035 * back + volume) * sin(arc) * cos(a),
    ]
  }
  rings(
    m,
    capRows,
    columns,
    (i, angle) =>
      scalp(
        1 - (Math.max(0, i - 1) * 0.999) / (capRows - 2),
        angle > PI ? angle - TAU : angle,
        i ? 0 : -0.064
      ),
    (x, y, z) =>
      hairDye
        .clone()
        .lerp(strands, 0.15 + 0.13 * sin(34 * x + 13 * y - 21 * z) + 0.091 * smoothstep(y, 0.22, 0.94))
  )

  // Short uneven strands sweep backwards from the exposed temple.
  // Their pitch shifts gradually towards the nape.
  const count = m.world.cpu ? 83 : 163
  for (let i = 0; i < count; i++) {
    const angle = ((2.399963 * i) % TAU) - PI
    const f = 0.15 + 0.8 * Math.sqrt((i + 0.48) / count)
    const grain = random(i, 178)
    const amplitude = 0.72 + 0.47 * grain
    const turn = random(i, 94) * TAU
    const path = Array.from({ length: 11 }, (_, j) => {
      const t = j / 10
      const bend = turn + 3.71 * t
      return scalp(
        f + amplitude * (0.078 * (2 * t - 1) + 0.022 * sin(bend)),
        angle + (amplitude * (0.101 * (t - 0.44) + 0.029 * cos(bend))) / (0.33 + f),
        (0.019 + 0.012 * grain) * sin(PI * t) - 0.019
      )
    })
    const dye = hairDye.clone().lerp(strands, 0.13 + 0.33 * grain)
    m.curl(path, [0.001, 0.012 * amplitude, 0.017 * amplitude, 0.009 * amplitude, 0.001], dye, 14, 6)
  }
  for (const g of m.shapes.slice(first)) bind(g, slot, 2, (_, y) => 0.17 * smoothstep(-y, 0.2, 0.52))
}

export function finish(w, a) {
  if (w.flesh) {
    const surface = sculpt(w, a)
    const { slot } = a.body.face
    const m = new Model(w, a.u, a.v, 'Поднятое лицо и тёмно-рыжие пряди')
    mouth(m, slot, surface)
    hair(m, slot)
    for (const g of m.shapes) {
      g.applyMatrix4(a.b[28])
      const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
      for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
      g.setAttribute('art', art)
    }
    const mesh = mount(m, a.o, [0, 0, 0])
    mesh.material = w.flesh
    mesh.onBeforeRender = a.o.onBeforeRender
  }

  a.restPitch = -0.59
  a.restYaw = -0.44
  a.restTilt = -0.105
  a.pitch = -0.437
  a.yaw = -0.386
  const watch = a.study
  const [period, at] = a.character.cue
  a.study = (t) => {
    const cue = watch(t)
    const since = t - at
    const d = since - period * Math.round(since / period)
    // The eyes lift during the neighbour's whisper. A short intake
    // precedes the release, and the head settles after the mouth closes.
    const listen = pulse(d, -1.13, -0.59, -0.21, 0.17)
    const inhale = pulse(d, -0.48, -0.23, -0.083, 0.083)
    const release = pulse(d, -0.1, 0.14, 0.31, 0.93)
    const settle = pulse(d, 0.35, 0.61, 0.81, 1.43)
    const whisper = pulse(d, -0.81, -0.48, -0.31, 0.55)
    cue.fix *= 1 - 0.77 * listen
    cue.pitch -= 0.067 * listen + 0.025 * inhale - 0.049 * settle
    cue.yaw -= 0.018 * whisper - 0.033 * settle
    cue.tilt -= 0.007 * inhale - 0.047 * release
    cue.incline += 0.019 * listen - 0.013 * release
    cue.brow += 0.235 * listen + 0.064 * inhale - 0.08 * settle
    cue.smile -= 0.11 * release
    cue.squint += 0.061 * settle
    cue.breath += 0.35 * inhale - 0.33 * release
    cue.part = Math.max(cue.part, 0.05 + 0.17 * inhale + 0.37 * release)
    return cue
  }
}
