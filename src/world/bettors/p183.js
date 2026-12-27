import { BufferAttribute, Color, MathUtils, Vector3 } from 'three'
import { color } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { bind, pulse, random } from '../rig.js'
import { rings } from '../sculpt.js'

export default {
  name: 'Лицо со светлым надбровьем',
  build: [0.48, -0.32, 0.35, -0.54],
  relief: [0.64, 0.14, 0.42, 0.57],
  face: [-0.37, 0.48, 0.58, 0.44, 0.48, 0.27, 0.59, 0.21],
  tones: [-0.34, 0.36, 0.63, -0.2, -0.31],
  cue: 6.36,
  clutch: 0.21,
  look: 0.29,
  pitch: 0.18,
  brace: 0.3,
  answer: [1, 0.46, 1.35, 0.72],
  restArms: [
    [0.21, -0.33, 0.12, 0.103],
    [0.28, -0.39, -0.11, 0.126],
  ],
  gesture: [1, 0.025, 0.051, 0.092, -0.032],
  expression: [0.37, 0.29, 0.27, 0.24],
  voice: 'huff',
  rate: 0.961,
  breath: 3.34,
  gain: 0.054,
}

const { abs, acos, cos, exp, max, sin, PI } = Math
const { smoothstep } = MathUtils
const bell = (x) => exp(-x * x)
const ochre = color(0xa77a50)
const light = color(0xcaa171)
const shade = color(0x523b29)
const rust = color(0x9b5f45)
const hair = color(0x483321)
const strand = color(0x7a5b3a)

function repaint(w, a) {
  const source = a.o.geometry
  const geometry = source.clone()
  geometry.sitter = source.sitter
  const { position, joints, color: pigment, normal } = geometry.attributes
  const { slot, frame, inverse, h } = a.body.face
  const followsNeck = (i) => joints.getX(i) === slot && joints.getY(i) === 2
  let start = 0,
    end = 0
  // The scalp is the longest contiguous run of head-to-neck weights.
  // Preserve the shorter run that joins the throat to the shoulders.
  for (let i = 0; i < position.count; i++) {
    if (!followsNeck(i)) continue
    const first = i
    while (i < position.count && followsNeck(i)) i++
    if (i - first > end - start) [start, end] = [first, i]
  }
  const isScalp = (i) => i >= start && i < end
  const keep = []
  const original = source.index.array
  for (let i = 0; i < original.length; i += 3) {
    const [j, k, l] = [original[i], original[i + 1], original[i + 2]]
    if (!isScalp(j) && !isScalp(k) && !isScalp(l)) keep.push(j, k, l)
  }
  geometry.setIndex(keep)

  const point = new Vector3(),
    tint = new Color()
  for (let i = 0; i < position.count; i++) {
    if (isScalp(i)) continue
    const primary = joints.getX(i) - slot
    const secondary = joints.getY(i) - slot
    point.fromBufferAttribute(position, i)
    tint.fromBufferAttribute(pigment, i)
    if (primary >= 0 && primary <= 9 && !followsNeck(i)) {
      point.applyMatrix4(inverse).multiplyScalar(1 / h)
      const { x, y, z } = point
      const side = abs(x)
      const front = smoothstep(z, 0.17, 0.64)
      const orbit = bell((side - 0.265) / 0.166) * bell((y - 0.062) / 0.119)
      const brow = bell((x - 0.256) / 0.179) * bell((y - 0.229) / 0.081)
      const forehead = bell((x - 0.092) / 0.321) * bell((y - 0.389) / 0.269)
      const cheek = bell((side - 0.393) / 0.189) * bell((y + 0.168) / 0.146)
      const bridge = bell((x - 0.015) / 0.085) * bell((y + 0.073) / 0.231)
      const nose = bell((x - 0.019) / 0.139) * bell((y + 0.255) / 0.081)
      const jaw = smoothstep(-y, 0.238, 0.836)
      const temple = bell((side - 0.61) / 0.21) * bell((y - 0.315) / 0.285)
      const zygoma = bell((side - 0.42) / 0.18) * bell((y + 0.394) / 0.194)
      // A broad forehead and full brow slope into the recessed visible eye.
      point.x = x * (1 + 0.052 * temple + 0.069 * cheek - 0.126 * jaw) + 0.017 * front * nose
      point.y = y + front * (0.029 * cheek + 0.033 * jaw + (0.029 + 0.079 * x) * orbit)
      point.z = z + front * (0.033 * bridge + 0.025 * nose + 0.044 * cheek + 0.047 * brow - 0.023 * orbit)
      if (primary === 1) {
        tint.lerp(shade, 0.26)
      } else if (primary === 2 || primary === 3) {
        const glint = smoothstep(tint.r, 0.3, 0.78)
        tint.lerp(shade, 0.24 * (1 - glint)).multiplyScalar(0.7 + 0.29 * glint)
      } else if (secondary === 6) {
        tint.lerp(hair, 0.7).lerp(strand, 0.14 * brow)
      } else {
        tint
          .lerp(ochre, 0.72)
          .lerp(rust, 0.24 * cheek * front)
          .lerp(shade, 0.19 * jaw + front * (0.38 * orbit + 0.19 * zygoma))
          .lerp(light, front * (0.39 * forehead + 0.4 * brow + 0.19 * bridge))
          .multiplyScalar(
            0.981 + 0.036 * sin(63 * y - 27 * x + 7 * cos(6 * z)) + 0.016 * cos(68 * x + 41 * z)
          )
        if (secondary === 7) tint.lerp(rust, 0.49).multiplyScalar(primary === 9 ? 0.68 : 0.94)
      }
      point.multiplyScalar(h).applyMatrix4(frame)
      position.setXYZ(i, point.x, point.y, point.z)
    } else {
      const rise = point.y - a.body.pelvis
      const throat = bell(point.x / 0.102) * bell((rise - 0.636) / 0.128)
      const collar = bell((rise - 0.468 - 0.27 * abs(point.x)) / 0.057)
      tint
        .lerp(ochre, 0.39)
        .lerp(shade, 0.19 * throat)
        .lerp(light, 0.15 * collar * smoothstep(point.z, -0.025, 0.15))
    }
    pigment.setXYZ(i, tint.r, tint.g, tint.b)
  }
  geometry.computeVertexNormals()
  const old = source.attributes.normal
  for (let i = 0; i < normal.count; i++) {
    if (joints.getX(i) === slot && joints.getY(i) === slot) continue
    normal.setXYZ(i, old.getX(i), old.getY(i), old.getZ(i))
  }
  geometry.computeBoundingSphere()
  for (const [key, cached] of w.poses ?? []) if (cached === a.o) w.poses.set(key, a.o.clone(false))
  a.o.geometry = geometry
}

function locks(w, a) {
  const m = new Model(w, a.u, a.v, 'Бурый венец над светлым лбом')
  const { slot } = a.body.face
  const rows = w.cpu ? 19 : 27
  const wrap = (angle) => (angle > PI ? angle - 2 * PI : angle)
  const scalp = (f, angle, lift = 0) => {
    const front = max(0, cos(angle))
    const back = max(0, -cos(angle))
    const recession = 0.05 * sin(2 * angle + 0.23) * front
    const fringe = 0.211 + 0.238 * front - 0.723 * back + recession + 0.039 * sin(9 * angle - 0.42)
    const arc = acos(fringe) * MathUtils.clamp(f, 0.001, 1.025)
    const curve = sin(arc)
    const ridge = 0.021 * sin(13 * angle - f * 12) + 0.018 * cos(23 * angle + 8 * f)
    return [
      (0.776 + lift + curve * ridge) * curve * sin(angle),
      0.102 + (1.026 + lift + curve * ridge) * cos(arc),
      -0.081 + (0.883 + lift + curve * ridge) * curve * cos(angle),
    ]
  }
  rings(
    m,
    rows,
    w.cpu ? 50 : 76,
    (i, angle) => scalp(1 - max(0, i - 1) / (rows - 2), wrap(angle), i ? 0 : -0.092),
    (x, y, z) =>
      hair
        .clone()
        .lerp(strand, 0.125 + 0.19 * smoothstep(y, 0.35, 1.02) + 0.084 * sin(41 * x - 22 * z + 14 * y))
  )
  // Dense, broad curls over the brow are cut by darker channels.
  const count = w.cpu ? 105 : 185
  for (let i = 0; i < count; i++) {
    const angle = ((i * 2.399963) % (2 * PI)) - PI
    const s = 0.15 + 0.821 * Math.sqrt((i + 0.5) / count)
    const breadth = 0.73 + 0.55 * random(i, 183)
    const phase = 2 * PI * random(i, 71)
    const path = Array.from({ length: 12 }, (_, j) => {
      const t = j / 11
      const spiral = phase + t * 4.87
      return scalp(
        s + breadth * (0.077 * cos(spiral) + 0.083 * (t - 0.5)),
        angle + (0.092 * breadth * sin(spiral)) / (0.37 + s),
        -0.033 + 0.071 * sin(PI * t)
      )
    })
    const dye = hair.clone().lerp(strand, 0.21 + 0.28 * random(i, 164))
    m.curl(path, [0.001, 0.016 * breadth, 0.021 * breadth, 0.013 * breadth, 0.001], dye, 13, 6)
  }
  for (const g of m.shapes) {
    bind(g, slot, 2, (_, y) => 0.043 * smoothstep(-y, 0.21, 0.59))
    g.applyMatrix4(a.b[28])
    const art = new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3)
    for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
    g.setAttribute('art', art)
  }
  const mesh = mount(m, a.o, [0, 0, 0])
  mesh.material = w.flesh
  mesh.onBeforeRender = a.o.onBeforeRender
}

export function finish(w, a) {
  if (w.flesh) {
    repaint(w, a)
    locks(w, a)
  }

  a.restYaw = 0.11
  a.restPitch = 0.047
  a.restTilt = 0.112
  a.yaw = 0.197
  a.pitch = 0.042
  const watch = a.study
  const [period, at] = a.character.cue
  a.study = (t) => {
    const cue = watch(t)
    const since = t - at
    const d = since - period * Math.round(since / period)
    const peer = pulse(d, -1.12, -0.58, -0.23, 0.31)
    const inhale = pulse(d, -0.69, -0.36, -0.12, 0.031)
    const huff = pulse(d, -0.037, 0.077, 0.237, 0.82)
    const recover = pulse(d, 0.29, 0.53, 0.74, 1.31)
    cue.fix = max(cue.fix, 0.66 * peer + 0.43 * huff)
    cue.yaw += 0.061 * peer - 0.03 * recover
    cue.pitch = 0.68 * cue.pitch + 0.058 * peer + 0.021 * huff
    cue.tilt += 0.013 * inhale - 0.022 * huff
    cue.incline = 0.63 * cue.incline + 0.017 * peer - 0.009 * recover
    cue.brow += 0.16 * peer - 0.08 * recover
    cue.squint += 0.12 * recover - 0.032 * peer
    cue.breath = 0.65 * cue.breath + 0.245 * inhale - 0.31 * huff
    cue.part = max(cue.part, 0.028 + 0.125 * inhale + 0.19 * huff)
    cue.blink = max(cue.blink, 0.84 * pulse(d, 0.24, 0.379, 0.421, 0.569))
    return cue
  }
}
