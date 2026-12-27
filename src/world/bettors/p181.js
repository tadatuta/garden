import { BufferAttribute, Color, MathUtils, Vector3 } from 'three'
import { color } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { bind, pulse, random } from '../rig.js'
import { rings } from '../sculpt.js'

export default {
  name: 'Мужчина у поднятой ладони',
  build: [0.61, 0.13, 0.39, -0.34],
  relief: [0.62, -0.38, 0.27, 0.56],
  face: [0.28, -0.53, 0.65, -0.13, 0.3, 0.47, -0.72, -0.51],
  tones: [-0.55, -0.18, 0.57, 0.18, 0.12],
  cue: 7.14,
  clutch: 0.74,
  look: -0.69,
  pitch: 0.31,
  brace: 0.21,
  answer: [2, 0.32, 1.67, 0.57],
  restArms: [
    [0.45, -0.72, 0.12, -0.074],
    [0.39, -0.65, -0.11, 0.122],
  ],
  gesture: [-1, 0.042, 0.086, -0.061, 0.014],
  expression: [0.35, 0.24, 0.22, -0.38],
  voice: 'sigh',
  rate: 0.918,
  breath: 4.73,
  gain: 0.063,
}

const { abs, acos, cos, exp, sin, PI } = Math
const { clamp, smoothstep } = MathUtils
const bell = (x) => exp(-x * x)
const ochre = color(0xa9754b)
const amber = color(0xc08a61)
const umber = color(0x593b26)
const red = color(0xa76142)
const lip = color(0x834e33)
const hairRoot = color(0x2a2016)
const hairLight = color(0x615038)

function complexion(pigment, x, y, z) {
  const u = abs(x)
  const front = smoothstep(z, 0.12, 0.65)
  const socket = bell((u - 0.27) / 0.184) * bell((y - 0.039) / 0.151)
  const brow = bell((u - 0.284) / 0.213) * bell((y - 0.163) / 0.069)
  const cheek = bell((u - 0.392) / 0.194) * bell((y + 0.164) / 0.163)
  const fold = bell((u - 0.154 + 0.43 * (y + 0.301)) / 0.048) * bell((y + 0.41) / 0.132)
  const jaw = bell((u - 0.418) / 0.197) * bell((y + 0.546) / 0.228)
  const forehead = bell((x - 0.115) / 0.34) * bell((y - 0.403) / 0.234)
  const bridge = bell((x + 0.018) / 0.063) * bell((y + 0.142) / 0.226)
  const wing = bell((u - 0.118) / 0.059) * bell((y + 0.293) / 0.076)
  const chin = bell((x - 0.024) / 0.211) * bell((y + 0.73) / 0.1)
  const marks = 0.032 * sin(48 * x - 68 * y + 8 * sin(6 * z)) + 0.015 * cos(71 * y + 89 * z)
  return pigment
    .lerp(ochre, 0.67)
    .lerp(red, front * (0.22 * cheek + 0.26 * wing))
    .lerp(
      umber,
      0.1 * smoothstep(-y, 0.42, 0.93) + front * (0.43 * socket + 0.2 * brow + 0.31 * fold + 0.23 * jaw)
    )
    .lerp(amber, front * (0.51 * forehead + 0.34 * bridge + 0.24 * cheek + 0.16 * chin))
    .multiplyScalar(0.984 + marks)
}

function sculpt(w, a) {
  const source = a.o.geometry
  const g = source.clone()
  g.sitter = source.sitter
  const { position, joints, color: pigment, normal } = g.attributes
  const { slot, frame, inverse, h } = a.body.face
  const skull = (i) => joints.getX(i) === slot && joints.getY(i) === slot
  const hair = (i) => joints.getX(i) === slot && joints.getY(i) === 2

  // Find the original cap without discarding the skin weighted to the neck.
  let first = 0,
    last = 0
  for (let i = 0; i < position.count; i++) {
    if (!hair(i)) continue
    const start = i
    while (i < position.count && hair(i)) i++
    if (i - start > last - first) [first, last] = [start, i]
  }
  const removed = (i) => i >= first && i < last
  const indices = source.index.array
  const keep = []
  for (let i = 0; i < indices.length; i += 3) {
    if (!removed(indices[i])) keep.push(indices[i], indices[i + 1], indices[i + 2])
  }
  g.setIndex(keep)

  const p = new Vector3(),
    tint = new Color()
  for (let i = 0; i < position.count; i++) {
    const j = joints.getX(i),
      other = joints.getY(i)
    if (removed(i) || j < slot || j > slot + 9 || hair(i)) continue
    p.fromBufferAttribute(position, i)
      .applyMatrix4(inverse)
      .multiplyScalar(1 / h)
    const { x, y, z } = p
    const side = abs(x)
    const front = smoothstep(z, 0.09, 0.61)
    const malar = bell((side - 0.38) / 0.152) * bell((y + 0.166) / 0.16)
    const hollow = bell((side - 0.45) / 0.14) * bell((y + 0.359) / 0.16)
    const tip = bell((x + 0.021) / 0.087) * bell((y + 0.254) / 0.097)
    const dorsum = bell((x + 0.012) / 0.069) * bell((y + 0.127) / 0.177)
    const alar = bell((side - 0.092) / 0.063) * bell((y + 0.281) / 0.068)
    const muzzle = bell((x + 0.008) / 0.245) * bell((y + 0.492) / 0.095)
    const chin = bell((x - 0.031) / 0.239) * bell((y + 0.749) / 0.137)
    const eye = bell((side - 0.259) / 0.169) * bell((y - 0.035) / 0.119)
    const ear = smoothstep(side, 0.664, 0.741) * (1 - front) * bell((y + 0.075) / 0.24)
    p.x =
      x * (1 + 0.035 * malar - 0.185 * smoothstep(-y, 0.2, 0.91)) -
      front * (0.025 * tip + 0.016 * muzzle) -
      0.029 * Math.sign(x) * ear
    p.y =
      y +
      front * (0.024 * malar + 0.025 * chin - 0.026 * tip + (0.086 * x - 0.104 * (y - 0.039)) * eye) +
      0.018 * ear
    p.z =
      z +
      front *
        (0.043 * malar -
          0.031 * hollow +
          0.058 * tip +
          0.041 * dorsum +
          0.029 * alar +
          0.021 * muzzle -
          0.019 * chin -
          0.023 * eye)
    p.z -= 0.035 * (1 - front) * bell((y - 0.39) / 0.44)
    tint.fromBufferAttribute(pigment, i)
    if (j === slot + 1) tint.lerp(amber, 0.29).multiplyScalar(0.69)
    else if (j === slot + 2 || j === slot + 3) {
      const gleam = smoothstep(Math.max(tint.r, tint.g), 0.38, 0.79)
      tint.lerp(umber, 0.18 * (1 - gleam)).multiplyScalar(0.69 + 0.31 * gleam)
    } else if (other === slot + 6) tint.lerp(hairRoot, 0.79)
    else if (other === slot + 7) tint.lerp(lip, 0.43).multiplyScalar(j === slot + 9 ? 0.64 : 0.96)
    else complexion(tint, p.x, p.y, p.z)
    if (skull(i) && z > 0.46 && y < -0.61) {
      const weight = smoothstep(-y, 0.61, 0.81) * (1 - smoothstep(side, 0.13, 0.41))
      joints.setXYZ(i, slot, slot + 8, Math.round(153 * weight))
    }
    p.multiplyScalar(h).applyMatrix4(frame)
    position.setXYZ(i, p.x, p.y, p.z)
    pigment.setXYZ(i, tint.r, tint.g, tint.b)
  }

  g.computeVertexNormals()
  const previous = source.attributes.normal
  for (let i = 0; i < normal.count; i++) {
    const j = joints.getX(i),
      other = joints.getY(i)
    if (j === slot && (other === slot || other === slot + 8) && !removed(i)) continue
    normal.setXYZ(i, previous.getX(i), previous.getY(i), previous.getZ(i))
  }
  g.computeBoundingSphere()
  // If this was the first instance, subsequent actors still need its bind mesh.
  for (const [key, cached] of w.poses ?? []) if (cached === a.o) w.poses.set(key, a.o.clone(false))
  a.o.geometry = g
}

function curls(m, slot) {
  const edge = (a) => {
    const front = Math.max(0, cos(a))
    const back = Math.max(0, -cos(a))
    const temple = bell((abs(a) - 0.83) / 0.31)
    const sideburn = bell((abs(a) - 1.28) / 0.17)
    return (
      0.145 + 0.425 * front - 0.647 * back + 0.128 * temple - 0.175 * sideburn + 0.039 * sin(8 * a + 0.8)
    )
  }
  const scalp = (s, a, lift) => {
    const q = acos(edge(a)) * clamp(s, 0.002, 1.04)
    const tuft = sin(q) * (0.022 * cos(15 * a - 12 * s) + 0.017 * sin(26 * a + 21 * s))
    const r = sin(q)
    return [
      (0.762 + tuft + lift) * r * sin(a),
      0.106 + (1.008 + lift + 0.015 * sin(3 * a + 0.7) * r) * cos(q),
      -0.065 + (0.884 + tuft + lift) * r * cos(a),
    ]
  }
  const rows = m.world.cpu ? 18 : 26
  rings(
    m,
    rows,
    m.world.cpu ? 46 : 72,
    (i, a) => scalp(1 - Math.max(0, i - 1) / (rows - 2), a > PI ? a - 2 * PI : a, i ? 0 : -0.058),
    (x, y, z) =>
      hairRoot
        .clone()
        .lerp(
          hairLight,
          0.15 + 0.09 * cos(63 * x + 21 * y) + 0.17 * smoothstep(y - 0.16 * x + 0.13 * z, 0.42, 1.05)
        )
  )
  // Small dark locks draw back from the forehead and widen at the crown.
  const count = m.world.cpu ? 92 : 172
  for (let i = 0; i < count; i++) {
    const a = ((i * 2.399963) % (2 * PI)) - PI
    const s = 0.14 + 0.83 * Math.sqrt((i + 0.5) / count)
    const phase = 2 * PI * random(i, 159)
    const broad = 0.7 + 0.56 * random(i, 49)
    const path = Array.from({ length: 11 }, (_, j) => {
      const t = j / 10
      const angle = phase + 5.04 * t
      return scalp(
        s + broad * (0.105 * (t - 0.5) + 0.042 * cos(angle)),
        a + (0.069 * broad * sin(angle)) / (0.37 + s),
        -0.025 + 0.064 * sin(PI * t)
      )
    })
    const glaze = hairRoot
      .clone()
      .lerp(hairLight, 0.12 + 0.24 * random(i, 52) + 0.11 * Math.max(0, cos(a + 0.7)))
    m.curl(path, [0.001, 0.011 * broad, 0.016 * broad, 0.01 * broad, 0.001], glaze, 12, 6)
  }
  for (const g of m.shapes) bind(g, slot, 2, (_, y) => 0.055 * smoothstep(-y, 0.23, 0.53))
}

export function finish(w, a) {
  if (w.flesh) {
    sculpt(w, a)
    const m = new Model(w, a.u, a.v, 'Бурые завитки у левой рамы')
    curls(m, a.body.face.slot)
    for (const g of m.shapes) {
      g.applyMatrix4(a.b[28])
      const art = new BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3)
      for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
      g.setAttribute('art', art)
    }
    const hair = mount(m, a.o, [0, 0, 0])
    hair.material = w.flesh
    hair.onBeforeRender = a.o.onBeforeRender
  }

  a.restTilt = -0.185
  a.restPitch = -0.074
  a.restYaw = -0.21
  a.pitch = 0.023
  a.yaw = -0.27
  const watch = a.study
  const [period, at] = a.character.cue
  a.study = (t) => {
    const cue = watch(t)
    const since = t - at
    const d = since - period * Math.round(since / period)
    const glance = pulse(d, -0.92, -0.41, 0.12, 0.7)
    const intake = pulse(d, -0.66, -0.29, -0.08, 0.13)
    const sigh = pulse(d, 0.018, 0.215, 0.445, 1.14)
    const answer = pulse(d, 0.59, 0.86, 1.08, 1.59)
    cue.fix = Math.max(cue.fix, 0.55 * glance + 0.42 * answer)
    cue.yaw += 0.055 * glance - 0.032 * answer
    cue.pitch += 0.052 * glance - 0.037 * intake + 0.027 * sigh
    cue.tilt += 0.025 * answer - 0.034 * sigh
    cue.incline = 0.63 * cue.incline + 0.009 * intake - 0.014 * sigh
    cue.breath += 0.31 * intake - 0.27 * sigh
    cue.brow += 0.13 * glance - 0.091 * sigh
    cue.squint += 0.041 + 0.087 * sigh
    cue.blink = Math.max(cue.blink, 0.68 * pulse(d, 0.49, 0.565, 0.59, 0.728))
    cue.smile += 0.071 * answer - 0.024 * sigh
    cue.part = Math.max(cue.part, 0.038 + 0.17 * sigh)
    return cue
  }
}
