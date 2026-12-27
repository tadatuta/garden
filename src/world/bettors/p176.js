import { BufferAttribute, Color, MathUtils, Vector3 } from 'three'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { bind, pulse, random } from '../rig.js'
import { rings } from '../sculpt.js'

export default {
  name: 'Профиль с тёмной чёлкой у рамы',
  build: [0.56, 0.24, -0.31, 0.43],
  relief: [0.52, 0.18, 0.22, 0.46],
  face: [0.52, 0.44, -0.41, -0.32, 0.47, 0.62, -0.48, 0.36],
  tones: [-0.66, 0.38, 0.56, -0.35, -0.22],
  cue: 12.6,
  clutch: 0.64,
  look: 0.39,
  pitch: -0.08,
  brace: 0.34,
  answer: [2, 0.22, 1.34, 0.52],
  restArms: [
    [0.18, -0.38, 0.11, -0.05],
    [0.25, -0.446, -0.085, 0.01],
  ],
  gesture: [-1, 0.029, 0.055, 0.072, -0.052],
  expression: [0.49, -0.26, 0.12, -0.31],
  voice: 'huff',
  rate: 0.81,
  breath: 4.63,
  gain: 0.052,
}

const { abs, acos, cos, exp, sin } = Math
const { clamp, smoothstep } = MathUtils
const bell = (x) => exp(-x * x)
const glaze = color(0x886039)
const ochre = color(0xb38450)
const shadow = color(0x422c1d)
const carmine = color(0x8a4d38)
const root = color(0x292218)
const highlight = color(0x614c30)

function portrait(w, a) {
  const source = a.o.geometry
  const geometry = source.clone()
  geometry.sitter = source.sitter
  const { position, normal, joints, color: pigment } = geometry.attributes
  const { frame, inverse, slot, h } = a.body.face
  const p = new Vector3()
  const tint = new Color()
  let first = 0,
    last = 0
  for (let i = 0; i < position.count; i++) {
    if (joints.getX(i) !== slot || joints.getY(i) !== 2) continue
    const start = i
    while (i < position.count && joints.getX(i) === slot && joints.getY(i) === 2) i++
    if (i - start > last - first) [first, last] = [start, i]
  }
  const removed = (i) => i >= first && i < last
  const indices = source.index.array
  const kept = []
  for (let i = 0; i < indices.length; i += 3) {
    const triangle = [indices[i], indices[i + 1], indices[i + 2]]
    if (!triangle.some(removed)) kept.push(...triangle)
  }
  geometry.setIndex(kept)

  for (let i = 0; i < position.count; i++) {
    if (removed(i)) continue
    const bone = joints.getX(i)
    const partner = joints.getY(i)
    tint.fromBufferAttribute(pigment, i)
    p.fromBufferAttribute(position, i)
    if (bone < slot || bone > slot + 9 || partner === 2) {
      const neck = bell((p.y - a.body.pelvis - 0.69) / 0.19)
      const rib = bell((p.y - a.body.pelvis - 0.45) / 0.26)
      tint.lerp(glaze, 0.39 + 0.26 * neck).lerp(shadow, (0.08 + 0.1 * rib) * smoothstep(-p.z, 0.02, 0.17))
      pigment.setXYZ(i, tint.r, tint.g, tint.b)
      continue
    }
    p.applyMatrix4(inverse).multiplyScalar(1 / h)
    const { x, y, z } = p
    const u = abs(x)
    const front = smoothstep(z, 0.13, 0.65)
    const orbitalY = 0.032 - 0.09 * x
    const eye = bell((u - 0.28) / 0.172) * bell((y - orbitalY) / 0.121)
    const cheek = bell((u - 0.391) / 0.168) * bell((y + 0.189 + 0.07 * x) / 0.153)
    const jaw = bell((u - 0.31) / 0.184) * bell((y + 0.522) / 0.19)
    const tip = bell((x - 0.022) / 0.102) * bell((y + 0.259) / 0.083)
    const bridge = bell((x - 0.019) / 0.081) * bell((y + 0.111) / 0.184)
    const muzzle = bell((x + 0.038) / 0.224) * bell((y + 0.507) / 0.103)
    const chin = bell((x + 0.026) / 0.281) * bell((y + 0.742) / 0.13)
    p.x = x * (1 + 0.039 * cheek - 0.08 * jaw) + front * (0.027 * tip - 0.022 * muzzle)
    p.y += front * (0.026 * cheek + 0.019 * chin - 0.035 * tip - (0.024 + 0.051 * x) * eye)
    p.z +=
      front * (0.034 * cheek - 0.033 * jaw + 0.046 * bridge + 0.079 * tip - 0.036 * chin - 0.028 * eye)
    if (bone === slot + 1) {
      tint.lerp(ochre, 0.2).multiplyScalar(0.58)
    } else if (bone === slot + 2 || bone === slot + 3) {
      // Preserve the specular point and keep the lid over the dark iris.
      const light = smoothstep(Math.max(tint.r, tint.g), 0.4, 0.8)
      tint.lerp(shadow, 0.28 * (1 - light)).multiplyScalar(0.74 + 0.26 * light)
      p.y -= 0.017
    } else if (partner === slot + 6) {
      tint.lerp(root, 0.61)
    } else if (partner === slot + 7) {
      tint.lerp(carmine, 0.46).lerp(shadow, 0.24)
    } else {
      const forehead = bell((x - 0.09) / 0.36) * bell((y - 0.41) / 0.23)
      const temple = bell((u - 0.57) / 0.19) * bell((y - 0.26) / 0.28)
      const ear = bell((u - 0.7) / 0.19) * bell((y + 0.067) / 0.19) * (1 - front)
      const strokes = sin(56 * p.x + 83 * p.y + 5 * sin(9 * p.z)) * cos(21 * p.y - 33 * p.z)
      tint
        .lerp(glaze, 0.7)
        .lerp(carmine, 0.22 * cheek * front + 0.21 * ear)
        .lerp(shadow, front * (0.43 * eye + 0.17 * jaw) + 0.18 * temple)
        .lerp(ochre, front * (0.38 * bridge + 0.17 * cheek + 0.16 * forehead + 0.12 * chin))
        .multiplyScalar(0.98 + 0.047 * strokes)
    }
    p.multiplyScalar(h).applyMatrix4(frame)
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, tint.r, tint.g, tint.b)
  }

  geometry.computeVertexNormals()
  // Retain the smoothed normal field of the shoulders and lid ribbons.
  const before = source.attributes.normal
  for (let i = 0; i < normal.count; i++) {
    if (joints.getX(i) === slot && joints.getY(i) === slot && !removed(i)) continue
    normal.setXYZ(i, before.getX(i), before.getY(i), before.getZ(i))
  }
  geometry.computeBoundingSphere()
  for (const [key, cached] of w.poses ?? []) if (cached === a.o) w.poses.set(key, a.o.clone(false))
  a.o.geometry = geometry
}

// The fringe sweeps diagonally across one brow. A thinner lock lies
// across the opposite temple, leaving the edge of the ear visible.
function fringe(w, a) {
  const { slot } = a.body.face
  const m = new Model(w, a.u, a.v, 'Тёмная чёлка у рамы')
  const scalp = (s, angle, inset = 0) => {
    const signed = angle > Math.PI ? angle - TAU : angle
    const front = Math.max(0, cos(signed))
    const temple = bell((abs(signed) - 1.43) / 0.3)
    const fringe = bell((signed + 0.32) / 0.54)
    const edge =
      0.16 +
      0.33 * front -
      0.27 * fringe -
      0.62 * Math.max(0, -cos(signed)) -
      0.17 * temple +
      0.028 * sin(29 * signed) +
      0.025 * sin(17 * signed + 0.9)
    const y = acos(edge) * clamp(s, 0.001, 1.04)
    const r = sin(y)
    const ridge = 0.016 * sin(27 * angle + 5 * s) + 0.016 * sin(13 * angle - 9 * s)
    return [
      (0.762 + ridge + inset) * r * sin(angle),
      0.085 + (1.005 + inset) * cos(y),
      -0.058 + (0.889 + ridge + inset) * r * cos(angle),
    ]
  }
  const rows = w.cpu ? 16 : 23
  rings(
    m,
    rows,
    w.cpu ? 50 : 75,
    (i, angle) => scalp(i === 0 ? 1.018 : 1 - (i - 1) / (rows - 2), angle, i === 0 ? -0.055 : 0),
    (x, y, z) =>
      root
        .clone()
        .lerp(
          highlight,
          0.19 + 0.093 * sin(73 * x + 43 * z + 23 * y + 3.4 * sin(6 * y)) + 0.15 * smoothstep(y, 0.39, 1)
        )
  )
  const locks = w.cpu ? 42 : 81
  for (let i = 0; i < locks; i++) {
    const angle = (i * 2.399963) % TAU
    const start = 0.18 + 0.64 * random(i, 327)
    const length = Math.min(1.013 - start, 0.17 + 0.22 * random(i, 93))
    const path = Array.from({ length: 9 }, (_, j) => {
      const t = j / 8
      return scalp(start + length * t, (angle + 0.29 * t + TAU) % TAU, -0.004 + 0.031 * sin(Math.PI * t))
    })
    const tint = root.clone().lerp(highlight, 0.12 + 0.2 * random(i, 753))
    m.curl(path, [0.001, 0.011, 0.013, 0.008, 0.001], tint, 9, 5)
  }
  for (const g of m.shapes) {
    bind(g, slot, 2, (_, y) => 0.04 * smoothstep(-y, 0.2, 0.48))
    g.applyMatrix4(a.b[28])
    const art = new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3)
    for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
    g.setAttribute('art', art)
  }
  const hair = mount(m, a.o, [0, 0, 0])
  hair.material = w.flesh
  hair.onBeforeRender = a.o.onBeforeRender
}

export function finish(w, a) {
  if (w.flesh) {
    portrait(w, a)
    fringe(w, a)
  }
  a.restYaw = 0.16
  a.restPitch = 0.29
  a.restTilt = -0.12
  a.yaw = a.body.face.angles[1] + a.restYaw
  a.pitch = a.body.face.angles[0] + a.restPitch
  const track = a.study
  const [period, at] = a.character.cue
  a.study = (t) => {
    const cue = track(t)
    const elapsed = t - at
    const offset = elapsed - period * Math.round(elapsed / period)
    const listen = pulse(offset, -1.08, -0.55, -0.21, 0.42)
    const breath = pulse(offset, -0.12, 0.11, 0.22, 0.69)
    const release = pulse(offset, 0.53, 0.86, 1.13, 1.65)
    cue.fix = Math.max(cue.fix, 0.61 * listen + 0.28 * release)
    cue.yaw += 0.066 * listen - 0.03 * release
    cue.pitch += 0.067 * listen - 0.035 * release
    cue.tilt += -0.028 * listen + 0.018 * release
    cue.incline = 0.63 * cue.incline + 0.009 * breath
    cue.breath += 0.19 * listen - 0.18 * breath
    cue.squint += 0.055 + 0.095 * listen
    cue.brow -= 0.098 * breath
    cue.blink = Math.max(cue.blink, 0.57 * pulse(offset, 0.49, 0.59, 0.65, 0.79))
    cue.part = Math.max(cue.part, 0.012 + 0.13 * breath)
    return cue
  }
}
