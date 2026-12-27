import { BufferAttribute, Color, MathUtils, Vector3 } from 'three'
import { cuts } from '../../foley.js'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { bind, pulse, random } from '../rig.js'
import { rings } from '../sculpt.js'

export default {
  name: 'Человек, протянувший руку',
  build: [0.64, -0.63, -0.61, -0.42],
  relief: [0.68, -0.43, 0.51, 0.31],
  face: [-0.35, -0.63, 0.73, 0.58, 0.28, 0.56, -0.42, 0.17],
  tones: [-0.23, 0.32, 0.46, 0.48, 0.18],
  cue: 17.8,
  clutch: 0.21,
  look: 0.09,
  pitch: 0.62,
  brace: 0.24,
  answer: [1, 0.24, 1.46, 0.58],
  restArms: [[0.21, -0.31, 0.16, -0.12]],
  gesture: [1, 0.049, 0.067, -0.137, 0.042],
  expression: [0.29, -0.37, 0.16, 0.22],
  voice: 'sigh',
  rate: 0.761,
  breath: 4.93,
  gain: 0.066,
}

const { abs, cos, sin, PI } = Math
const { clamp, smoothstep } = MathUtils
const bell = (x) => Math.exp(-x * x)
const ochre = color(0xa67848)
const gold = color(0xd8a46e)
const warm = color(0xb77b51)
const umber = color(0x503721)
const olive = color(0x796745)
const hair = color(0x33271a)
const hairLight = color(0x705234)

// The brow and long ridge of the nose catch the light in the narrow gap
// between the other bodies. The lower cheek and socket fall into umber.
function complexion(tint, x, y, z) {
  const side = abs(x)
  const front = smoothstep(z, 0.09, 0.62)
  const socket = bell((side - 0.255) / 0.173) * bell((y - 0.039) / 0.132)
  const malar = bell((side - 0.36) / 0.156) * bell((y + 0.19) / 0.135)
  const temple = bell((side - 0.494) / 0.15) * bell((y - 0.231) / 0.35)
  const fold = bell((side - 0.128 - 0.47 * (-y - 0.29)) / 0.036) * bell((y + 0.39) / 0.113)
  const forehead = bell((x + 0.138) / 0.31) * bell((y - 0.38) / 0.255)
  const ridge = bell((x - 0.014) / 0.049) * bell((y + 0.161) / 0.24)
  const jaw = bell((y + 0.62) / 0.19) * bell(x / 0.43)
  const light = 0.27 * forehead + 0.32 * ridge + 0.16 * malar * (1 - 0.48 * x)
  const grain = 0.023 * sin(76 * x + 28 * y + 6 * sin(9 * z)) + 0.018 * cos(95 * z - 43 * y + 24 * x)
  return tint
    .lerp(ochre, 0.46)
    .lerp(warm, front * 0.23 * malar)
    .lerp(olive, 0.21 * jaw + 0.22 * temple)
    .lerp(umber, front * (0.44 * socket + 0.19 * fold) + 0.14 * smoothstep(-y, 0.5, 0.93))
    .lerp(gold, front * light)
    .multiplyScalar(0.97 + grain)
}

function portrait(w, a) {
  const { o, body } = a
  const { slot, inverse, frame, h } = body.face
  const source = o.geometry
  for (const [key, cached] of w.poses ?? []) if (cached === o) w.poses.set(key, o.clone(false))
  const g = source.clone()
  g.sitter = source.sitter
  const { position, normal, color: pigment, joints } = g.attributes
  const hairJoint = (i) => joints.getX(i) === slot && joints.getY(i) === 2
  // The short contiguous strips using this joint pair are blends at the neck.
  // Only the longest strip belongs to the old scalp and its strands.
  let hairStart = 0,
    hairEnd = 0
  for (let i = 0; i < position.count; i++) {
    if (!hairJoint(i)) continue
    const start = i
    while (i < position.count && hairJoint(i)) i++
    if (i - start > hairEnd - hairStart) [hairStart, hairEnd] = [start, i]
  }
  const detached = (i) => i >= hairStart && i < hairEnd
  const indices = []
  for (let i = 0; i < source.index.count; i += 3) {
    const p = source.index.getX(i)
    if (!detached(p)) indices.push(p, source.index.getX(i + 1), source.index.getX(i + 2))
  }
  g.setIndex(indices)

  const altered = new Uint8Array(position.count)
  const v = new Vector3()
  const tint = new Color()
  const eyeWhite = color(0xb69c75)
  const iris = color(0x4b3524)
  for (let i = 0; i < position.count; i++) {
    if (detached(i)) continue
    const first = joints.getX(i),
      other = joints.getY(i)
    v.fromBufferAttribute(position, i)
    tint.fromBufferAttribute(pigment, i)
    if (first < slot || first > slot + 9 || hairJoint(i)) {
      const y = v.y - body.pelvis
      const collar = bell((y - 0.514) / 0.115) * bell((abs(v.x) - 0.126) / 0.105)
      const throat = bell((y - 0.679) / 0.09) * bell(v.x / 0.1)
      const wash = 0.018 * sin(177 * v.y + 68 * v.x + 21 * sin(7 * v.z))
      tint
        .lerp(ochre, 0.39)
        .lerp(olive, 0.24 * throat)
        .lerp(gold, 0.2 * collar)
        .multiplyScalar(0.9 + wash)
    } else {
      v.applyMatrix4(inverse).multiplyScalar(1 / h)
      const { x, y, z } = v
      const side = abs(x)
      const front = smoothstep(z, 0.13, 0.62)
      const bridge = bell((x - 0.019) / 0.084) * bell((y + 0.17) / 0.21)
      const point = bell((x - 0.026) / 0.079) * bell((y + 0.267) / 0.088)
      const cheek = bell((side - 0.345) / 0.19) * bell((y + 0.18) / 0.138)
      const hollow = bell((side - 0.395) / 0.165) * bell((y + 0.42) / 0.141)
      const muzzle = bell(x / 0.27) * bell((y + 0.515) / 0.13)
      const chin = bell((y + 0.75) / 0.139) * bell(x / 0.25)
      const orbit = bell((side - 0.267) / 0.173) * bell((y - 0.04) / 0.125)
      const lip = other === slot + 7
      v.x = x * (1 - 0.153 * smoothstep(-y, 0.23, 0.84)) + front * (0.026 * point - 0.016 * muzzle)
      v.y = y - front * (0.045 * bridge + 0.029 * point + 0.036 * chin + 0.117 * x * muzzle)
      v.y += 0.088 * front * (0.04 - y) * orbit - 0.021 * smoothstep(x, 0.034, 0.32) * orbit
      v.z = z + front * (0.046 * bridge + 0.03 * point + 0.052 * cheek - 0.052 * hollow - 0.033 * chin)
      v.z -= 0.031 * front * orbit
      if (first === slot && other === slot) {
        complexion(tint, v.x, v.y, v.z)
        const opening = muzzle * bell((y + 0.507 + 0.117 * x) / 0.034)
        v.z -= 0.027 * front * opening
        tint.lerp(umber, 0.31 * front * opening)
        const jaw = front * smoothstep(-y, 0.552, 0.803) * (1 - smoothstep(side, 0.11, 0.43))
        if (jaw > 0) joints.setXYZ(i, slot, slot + 8, Math.round(218 * jaw))
      } else if (first === slot + 1) {
        tint.lerp(eyeWhite, 0.63).multiplyScalar(0.74 + 0.14 * smoothstep(-x, 0.09, 0.39))
      } else if (first === slot + 2 || first === slot + 3) {
        const glint = smoothstep(tint.r, 0.38, 0.68)
        tint.lerp(iris, 0.38 * (1 - glint)).multiplyScalar(0.72 + 0.23 * glint)
        v.x -= 0.013
      } else if (other === slot + 6) {
        tint.lerp(hair, 0.62)
        v.y += 0.021 * bell((side - 0.17) / 0.096) * (x < 0 ? 1 : 0.2)
      } else if (lip) {
        tint.lerp(first === slot + 9 ? umber : warm, 0.23)
      } else {
        complexion(tint, v.x, v.y, v.z)
      }
      v.multiplyScalar(h).applyMatrix4(frame)
      position.setXYZ(i, v.x, v.y, v.z)
      altered[i] = 1
    }
    pigment.setXYZ(i, tint.r, tint.g, tint.b)
  }
  g.computeVertexNormals()
  const rest = source.attributes.normal
  for (let i = 0; i < normal.count; i++) {
    if (!altered[i]) normal.setXYZ(i, rest.getX(i), rest.getY(i), rest.getZ(i))
  }
  g.computeBoundingSphere()
  o.geometry = g
}

function shortCurls(w, a) {
  const { slot, frame, h } = a.body.face
  const m = new Model(w, a.u, a.v, 'Тёмные завитки у виска')
  const rows = w.cpu ? 17 : 26
  const cols = w.cpu ? 48 : 74
  function scalp(f, a, lift = 0) {
    const c = cos(a)
    const hairline =
      0.145 +
      0.43 * Math.max(0, c) -
      0.63 * Math.max(0, -c) -
      0.105 * bell((a - 0.86) / 0.24) -
      0.087 * bell((a - 1.32) / 0.19) +
      0.034 * sin(13 * a + 0.14) +
      0.014 * sin(31 * a)
    const arc = Math.acos(clamp((hairline - 0.123) / 0.929, -1, 1)) * f
    const r = sin(arc)
    const ripple = r * (0.015 * cos(19 * a + 13 * f) + 0.017 * sin(8 * a - 10 * f))
    return [
      (0.754 + lift + ripple) * r * sin(a),
      0.123 + (0.978 + lift + ripple) * cos(arc),
      -0.069 + (0.836 + lift + ripple) * r * c,
    ]
  }
  rings(
    m,
    rows,
    cols,
    (i, angle) =>
      scalp(
        1 - (0.999 * Math.max(0, i - 1)) / (rows - 2),
        angle > PI ? angle - TAU : angle,
        i ? 0 : -0.067
      ),
    (x, y, z) => hair.clone().lerp(hairLight, 0.19 + 0.054 * sin(34 * x + 18 * y - 6 * z))
  )
  const count = w.cpu ? 63 : 126
  const fringe = w.cpu ? 11 : 19
  for (let i = 0; i < count + fringe; i++) {
    const edge = i >= count
    const angle = edge ? -0.43 + (1.94 * (i - count)) / fringe : ((2.399963 * i) % TAU) - PI
    const f = edge ? 0.943 : 0.13 + 0.82 * Math.sqrt((i + 0.53) / count)
    const phase = TAU * random(i, 171)
    const size = (edge ? 1.08 : 0.9) * (0.73 + 0.54 * random(i, 114))
    const strand = Array.from({ length: 11 }, (_, j) => {
      const t = j / 10
      const turn = phase + 5.63 * t
      return scalp(
        f + size * (0.061 * sin(turn) + 0.032 * (t - 0.5)),
        angle + (size * 0.093 * cos(turn)) / (0.31 + f),
        -0.025 + 0.046 * size * sin(PI * t)
      )
    })
    m.curl(
      strand,
      [0.002, 0.017 * size, 0.023 * size, 0.016 * size, 0.002],
      hair.clone().lerp(hairLight, 0.14 + 0.24 * random(i, 39)),
      13,
      6
    )
  }
  for (const g of m.shapes) {
    bind(g, slot, 2, (_, y) => 0.11 * smoothstep(-y, 0.23, 0.55))
    g.scale(h, h, h).applyMatrix4(frame)
    const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
    g.setAttribute('art', art)
  }
  const mesh = mount(m, a.o, [0, 0, 0])
  mesh.material = w.flesh
  mesh.onBeforeRender = a.o.onBeforeRender
}

export function finish(w, a) {
  if (w.flesh) {
    portrait(w, a)
    shortCurls(w, a)
  }
  a.restTilt = -0.4
  a.restPitch = -0.137
  a.restYaw = -0.101
  a.pitch = 0.056
  a.yaw = -0.125

  // Keep the quiet jaw motion on the same peaks as the recorded breath.
  a.character.envelope = cuts.sigh[2].map((peak) => 0.37 * peak)
  const watch = a.study
  const [period, at] = a.character.cue
  a.study = (t) => {
    const cue = watch(t)
    const since = t - at
    const beat = since - period * Math.round(since / period)
    const notice = pulse(beat, -1.32, -0.76, -0.37, 0.62)
    const draw = pulse(beat, -0.64, -0.26, -0.1, 0.09)
    const release = pulse(beat, -0.012, 0.15, 0.36, 0.92)
    const settle = pulse(beat, 0.34, 0.63, 0.77, 1.34)
    cue.fix = Math.max(0.41 * cue.fix, 0.16 + 0.34 * notice)
    cue.yaw -= 0.073 * notice - 0.024 * settle
    cue.pitch += -0.054 * notice + 0.032 * release
    cue.tilt += -0.023 * notice + 0.031 * settle
    cue.brow += -0.11 + 0.21 * notice - 0.07 * release
    cue.smile -= 0.13 + 0.053 * release
    cue.squint += 0.075 + 0.068 * notice
    cue.blink = Math.max(cue.blink, 0.83 * pulse(beat, 0.463, 0.579, 0.612, 0.76))
    cue.breath += 0.21 * draw - 0.28 * release
    cue.part = Math.max(cue.part, 0.025 + 0.2 * release)
    cue.incline += 0.012 * draw - 0.018 * settle
    return cue
  }
}
