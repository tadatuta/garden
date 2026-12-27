import { bareHead } from './portrait.js'
import { BufferAttribute, Color, MathUtils, Vector3 } from 'three'
import { color } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { bind, pulse, random } from '../rig.js'
import { rings } from '../sculpt.js'

export default {
  name: 'Человек со склонённой головой под вертелом',
  build: [0.38, -0.38, 0.29, 0.47],
  relief: [0.54, 0.36, 0.28, 0.43],
  face: [0.21, 0.6, -0.42, -0.16, 0.56, -0.39, -0.52, 0.47],
  tones: [-0.32, 0.37, 0.46, -0.23, -0.37],
  cue: 14.6,
  clutch: 0.23,
  look: -0.36,
  pitch: 0.34,
  brace: 0.26,
  answer: [3, 0.42, 1.76, 0.57],
  restArms: [
    [0.19, -0.29, 0.081, 0.1],
    [0.28, -0.38, -0.105, 0.112],
  ],
  gesture: [-1, 0.023, -0.048, 0.067, 0.019],
  expression: [0.47, -0.24, 0.2, -0.31],
  voice: 'sigh',
  rate: 0.793,
  breath: 5.46,
  gain: 0.048,
}

const { abs, acos, cos, exp, max, PI, sin } = Math
const { clamp, smoothstep } = MathUtils
const bell = (x) => exp(-x * x)
const ochre = color(0xad8155)
const gold = color(0xc9a579)
const umber = color(0x574132)
const russet = color(0x934e3d)
const roots = color(0x483323)
const strands = color(0x9e7949)

function faceUnderFringe(w, a) {
  const { geometry, isCap, install } = bareHead(w, a)
  const { position, joints, color: pigment } = geometry.attributes
  const { slot, inverse, frame, h } = a.body.face
  const point = new Vector3()
  const tint = new Color()
  for (let i = 0; i < position.count; i++) {
    if (isCap(i)) continue
    const joint = joints.getX(i) - slot
    const secondary = joints.getY(i) - slot
    point.fromBufferAttribute(position, i)
    tint.fromBufferAttribute(pigment, i)
    if (joint >= 0 && joint <= 9 && secondary !== 2 - slot) {
      point.applyMatrix4(inverse).divideScalar(h)
      const { x, y, z } = point
      const front = smoothstep(z, 0.19, 0.67)
      const orbit = bell((abs(x) - 0.286) / 0.172) * bell((y - 0.041) / 0.145)
      const temple = bell((abs(x) - 0.59) / 0.211) * bell((y - 0.18) / 0.31)
      const cheek = bell((abs(x) - 0.412) / 0.181) * bell((y + 0.178) / 0.169)
      const nose = bell((x + 0.024) / 0.109) * bell((y + 0.171) / 0.195)
      const chin = bell((x + 0.012) / 0.232) * bell((y + 0.682) / 0.114)
      const jaw = smoothstep(-y, 0.29, 0.8)
      const light = bell((x + 0.167) / 0.346) * bell((y - 0.385) / 0.217)
      // A flat temple and a tapered jaw frame the orbit. Lower one brow
      // beyond the dip in the fringe while the near eye remains visible.
      point.x = x * (1 - 0.089 * jaw - 0.036 * temple + 0.045 * cheek) - 0.011 * nose
      point.y = y + front * (0.032 * cheek + 0.019 * chin + 0.042 * x * orbit)
      point.z = z + front * (0.041 * nose + 0.037 * cheek - 0.026 * orbit + 0.034 * chin)
      if (joint === 2 || joint === 3) {
        tint.lerp(umber, 0.19).multiplyScalar(0.86 + 0.1 * smoothstep(tint.r, 0.22, 0.7))
      } else if (joint === 1) {
        tint.lerp(umber, 0.35)
      } else if (secondary === 6) {
        tint.lerp(roots, 0.66).lerp(strands, 0.13)
      } else {
        const glaze = 0.982 + 0.036 * sin(54 * y + 31 * x + 6 * cos(9 * z)) + 0.017 * cos(76 * x + 32 * z)
        tint
          .lerp(ochre, 0.81)
          .lerp(russet, 0.26 * cheek * front)
          .lerp(umber, front * (0.44 * orbit + 0.14 * jaw) + 0.14 * temple)
          .lerp(gold, front * (0.42 * light + 0.16 * nose + 0.11 * chin))
          .multiplyScalar(glaze)
        if (secondary === 7) tint.lerp(russet, 0.41).multiplyScalar(joint === 9 ? 0.67 : 0.91)
      }
      point.multiplyScalar(h).applyMatrix4(frame)
      position.setXYZ(i, point.x, point.y, point.z)
    } else {
      const rise = point.y - a.body.pelvis
      const throat = bell(point.x / 0.09) * bell((rise - 0.628) / 0.141)
      const collar = bell((rise - 0.487 - 0.26 * abs(point.x)) / 0.047)
      const lit = smoothstep(point.z, -0.034, 0.16)
      tint
        .lerp(ochre, 0.55)
        .lerp(umber, throat * lit * 0.23)
        .lerp(gold, collar * lit * 0.19)
    }
    pigment.setXYZ(i, tint.r, tint.g, tint.b)
  }
  install(true)
}

function sweptHair(w, a) {
  const hair = new Model(w, a.u, a.v, 'Светло-бурые пряди над глазом')
  const { slot } = a.body.face
  const rows = w.cpu ? 22 : 30
  function scalp(fraction, angle, lift = 0) {
    const sweep = angle + 0.57 * (1 - fraction) ** 2
    const forehead = max(0, cos(sweep))
    const rear = max(0, -cos(sweep))
    const hairline =
      0.114 +
      0.283 * forehead -
      0.81 * rear -
      0.203 * forehead * sin(sweep + 0.2) -
      0.106 * sin(sweep * 4) * forehead +
      0.06 * cos(sweep * 6.0)
    const arc =
      acos(hairline + 0.032 * sin(sweep * 11) + 0.034 * sin(sweep * 17)) * clamp(fraction, 0.001, 1.04)
    const span = sin(arc)
    const ridge = 0.013 * cos(21 * angle + 5 * fraction) + 0.006 * sin(35 * angle - 7 * fraction)
    return [
      (0.804 + lift + ridge * span) * span * sin(sweep),
      0.081 + (1.024 + lift + ridge * span) * cos(arc),
      -0.093 + (0.882 + lift + ridge * span) * span * cos(sweep),
    ]
  }
  rings(
    hair,
    rows,
    w.cpu ? 56 : 88,
    (i, angle) => scalp(1 - max(0, i - 1) / (rows - 2), angle, i ? 0 : -0.096),
    (x, y, z) => {
      const rake = sin(67 * x + 36 * z + 13 * sin(1.68 * y))
      const grain = sin(117 * x + 52 * z + 23 * sin(1.61 * y))
      const crown = smoothstep(y, -0.43, 0.92)
      return roots.clone().lerp(strands, 0.28 + 0.23 * crown + 0.11 * rake + 0.046 * grain)
    }
  )
  const count = w.cpu ? 72 : 148
  for (let i = 0; i < count; i++) {
    const angle = (i * 2.399963) % (2 * PI)
    const start = 0.09 + 0.78 * random(i, 180)
    const length = 0.21 + 0.41 * random(i, 317)
    const width = 0.65 + 0.63 * random(i, 83)
    const path = Array.from({ length: 10 }, (_, j) => {
      const t = j / 9
      const fraction = start + length * t
      const drift = (-0.12 + 0.22 * start) * t + 0.042 * sin(PI * t)
      return scalp(fraction, angle + drift, -0.011 + 0.026 * sin(PI * t))
    })
    const dye = roots.clone().lerp(strands, 0.32 + 0.26 * random(i, 13))
    hair.curl(path, [0.001, 0.025 * width, 0.038 * width, 0.026 * width, 0.001], dye, 10, 5)
  }
  for (const g of hair.shapes) {
    bind(g, slot, 2, (_, y) => 0.067 * smoothstep(-y, 0.25, 0.58))
    g.applyMatrix4(a.b[28])
    const art = new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3)
    for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
    g.setAttribute('art', art)
  }
  const mesh = mount(hair, a.o, [0, 0, 0])
  mesh.material = w.flesh
  mesh.onBeforeRender = a.o.onBeforeRender
}

export function finish(w, a) {
  if (w.flesh) {
    faceUnderFringe(w, a)
    sweptHair(w, a)
  }
  a.restTilt = -0.22
  a.restYaw = -0.13
  a.restPitch = 0.283
  a.pitch = 0.334
  a.yaw = -0.27
  const study = a.study
  const [period, at] = a.character.cue
  a.study = (t) => {
    const cue = study(t)
    const elapsed = t - at
    const beat = elapsed - period * Math.round(elapsed / period)
    const peer = pulse(beat, -1.23, -0.76, -0.36, 0.16)
    const inhale = pulse(beat, -0.74, -0.34, -0.13, 0.012)
    const sigh = pulse(beat, -0.07, 0.16, 0.43, 1.17)
    const settle = pulse(beat, 0.52, 0.84, 1.15, 1.64)
    // A brief look below the other man's shoulder, then a blink as
    // the exhale lets the chin sink back into the painted silhouette.
    cue.fix = max(cue.fix, 0.69 * peer)
    cue.yaw += -0.055 * peer + 0.027 * settle
    cue.pitch = 0.66 * cue.pitch - 0.041 * peer + 0.048 * sigh
    cue.tilt += -0.024 * sigh + 0.019 * settle
    cue.breath = 0.59 * cue.breath + 0.246 * inhale - 0.33 * sigh
    cue.incline = 0.57 * cue.incline + 0.012 * sigh - 0.011 * inhale
    cue.brow += 0.129 * peer - 0.103 * sigh
    cue.squint += 0.06 + 0.087 * sigh - 0.042 * peer
    cue.part = max(cue.part, 0.018 + 0.115 * inhale + 0.195 * sigh)
    cue.blink = max(cue.blink, 0.82 * pulse(beat, 0.21, 0.367, 0.411, 0.573))
    return cue
  }
}
