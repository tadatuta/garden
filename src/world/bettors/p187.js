import { supporting } from '../cast.js'
import { nativePalm } from '../nativeHand.js'
import { BufferAttribute, BufferGeometry, Color, Matrix4, Vector3 } from 'three'
import { clamp, color, TAU } from '../../paint.js'
import { plant } from '../acting.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { ribbon } from '../eyes.js'
import { digit } from '../extremities.js'
import { bind, pivot, pulse, random } from '../rig.js'
import { rings, sweep, surfaceSampler } from '../sculpt.js'

export default {
  name: 'Человек со вскинутыми ладонями',
  build: [0.32, 0.16, 0.51, 0.46],
  relief: [0.58, 0.24, 0.45, 0.57],
  face: [0.12, 0.32, 0.48, -0.15, -0.48, 0.27, 0.08, -0.32],
  tones: [-0.21, 0.54, 0.56, -0.29, -0.12],
  cue: 8.56,
  clutch: 0,
  look: 0.37,
  pitch: -0.58,
  brace: 0.63,
  answer: [2, 0.34, 1.57, 0.64],
  gesture: [-1, 0.026, -0.055, -0.093, 0.086],
  expression: [0.52, 0.31, 0.24, -0.37],
  voice: 'groan',
  rate: 1.07,
  breath: 3.64,
  gain: 0.067,
}

const { abs, cos, exp, PI, sin } = Math
const bell = (x) => exp(-x * x)
const width = 0.237
const center = -0.022
const pearl = color(0xd9ccab)
const dye = {
  ground: color(0xb77e52),
  light: color(0xe1b284),
  half: color(0x876346),
  lake: color(0xad5d40),
  umber: color(0x34261a),
  curl: color(0x745131),
}

function throat(t) {
  const bow = (1 - t * t) ** 0.85
  const corner = -0.485 + 0.028 * t
  return [corner + bow * 0.057, corner - bow * 0.151]
}

function facePigment(tint, x, y, z) {
  const u = abs(x)
  const front = clamp((z - 0.26) * 2.3)
  const ridge = bell((x - 0.07) / 0.117) * bell((y + 0.195) / 0.247)
  const socket = bell((u - 0.279) / 0.189) * bell((y - 0.067 + 0.17 * x) / 0.115)
  const cheek = bell((x + 0.326) / 0.169) * bell((y + 0.16) / 0.159)
  const forehead = bell((x + 0.039) / 0.325) * bell((y - 0.423) / 0.251)
  const chin = bell((x - 0.09) / 0.245) * bell((y + 0.751) / 0.14)
  const flush = bell((u - 0.366) / 0.195) * bell((y + 0.247) / 0.113)
  return tint
    .lerp(dye.ground, 0.38)
    .lerp(dye.light, front * (0.27 * ridge + 0.4 * forehead + 0.28 * cheek + 0.17 * chin))
    .lerp(dye.lake, front * (0.19 * flush + 0.22 * bell((y + 0.275) / 0.068) * bell(u / 0.159)))
    .lerp(dye.half, front * 0.41 * socket + 0.15 * bell((y + 0.65) / 0.27) * (1 - front))
    .multiplyScalar(1 + 0.019 * sin(57 * x + 19 * y + 5 * sin(5 * z)))
}

function bodyPigment(tint, x, y, z, body, limb) {
  const h = y - body.pelvis
  const front = clamp((z + x * sin(body.yaw) - 0.021) * 11)
  const chest = bell((x + 0.087) / 0.094) * bell((h - 0.369) / 0.129)
  const hollow = bell((abs(x) - 0.13) / 0.048) * bell((h - 0.473) / 0.076)
  const neck = bell(x / 0.092) * bell((h - 0.629) / 0.102)
  const tendon = bell((x + 0.029 - h * 0.043) / 0.022)
  const nape = (1 - front) * neck
  const pass = 0.024 * sin(71 * h + 4.2 * sin(17 * x - 5.8 * z))
  return tint
    .lerp(dye.ground, limb ? 0.34 : 0.46)
    .lerp(dye.light, front * (0.18 * chest + 0.23 * neck * tendon + (limb ? 0.08 : 0)))
    .lerp(dye.half, 0.18 * front * hollow + 0.24 * nape)
    .multiplyScalar(1 + pass)
}

function repaint(a) {
  const shared = a.o.geometry
  const g = shared.clone()
  g.sitter = shared.sitter
  const { face, arms } = a.body
  const { slot, frame, inverse, h } = face
  const { position, joints, normal, color: pigment, art } = g.attributes
  const p = new Vector3()
  const tint = new Color()
  const from = shared.index.array
  const old = shared.attributes.joints
  const is = (i, first, second) => old.getX(i) === first && old.getY(i) === second
  const discarded = (i) =>
    is(i, slot, 2) ||
    is(i, slot, slot + 7) ||
    [slot + 8, slot + 9].includes(old.getX(i)) ||
    arms.some(({ id, finger }) => is(i, id + 2, finger))
  let first = 0
  let last = 0
  for (let i = 0; i < old.count; i++) {
    if (!is(i, slot, slot)) continue
    const start = i
    while (i < old.count && is(i, slot, slot)) i++
    if (i - start > last - first) [first, last] = [start, i]
  }
  const samplePositions = new BufferAttribute(new Float32Array((last - first) * 3), 3)
  const sampleIndices = []
  for (let i = first; i < last; i++) {
    p.fromBufferAttribute(position, i).applyMatrix4(inverse).divideScalar(h)
    samplePositions.setXYZ(i - first, p.x, p.y, p.z)
  }
  const indices = []
  for (let i = 0; i < from.length; i += 3) {
    const tri = [from[i], from[i + 1], from[i + 2]]
    if (tri.every(discarded)) continue
    indices.push(...tri)
    if (tri.every((v) => v >= first && v < last)) sampleIndices.push(...tri.map((v) => v - first))
  }
  const skin = new BufferGeometry().setAttribute('position', samplePositions).setIndex(sampleIndices)
  const muzzle = surfaceSampler(skin, -0.83, -0.36)
  g.setIndex(indices)
  for (let i = 0; i < position.count; i++) {
    const bone = old.getX(i)
    const second = old.getY(i)
    p.fromBufferAttribute(position, i)
    tint.fromBufferAttribute(pigment, i)
    if (i >= first && i < last) {
      p.fromBufferAttribute(samplePositions, i - first)
      const { x, y, z } = p
      const t = (x - center) / width
      const [top, bottom] = throat(clamp(t, -1, 1))
      const front = clamp((z - 0.28) * 3.4)
      const recess =
        front *
        clamp((1.04 - abs(t)) * 4) *
        clamp((top + 0.036 - y) * 28) *
        clamp((y - bottom + 0.033) * 31)
      const hinge = bell((abs(x) - 0.35) / 0.184) * bell((y + 0.541) / 0.168)
      facePigment(tint, x, y, z).lerp(dye.half, 0.31 * recess)
      p.z -= 0.145 * recess + 0.017 * front * hinge
      p.z += 0.04 * front * bell((x - 0.017) / 0.086) * bell((y + 0.183) / 0.131)
      const jaw = front * clamp((-y - 0.45) * 4.1) * bell((x - center) / 0.32)
      joints.setXYZ(i, slot, slot + 8, Math.round(255 * jaw))
      p.multiplyScalar(h).applyMatrix4(frame)
      position.setXYZ(i, p.x, p.y, p.z)
      if (art) art.setZ(i, -0.25)
    } else if (bone >= slot && bone <= slot + 9 && second !== 2) {
      p.applyMatrix4(inverse).divideScalar(h)
      if (bone === slot || bone === slot + 4 || bone === slot + 5) facePigment(tint, p.x, p.y, p.z)
      else if (bone === slot + 1) tint.lerp(pearl, 0.2)
    } else if (bone === 1 || bone === 2 || (bone >= 13 && bone <= 18)) {
      bodyPigment(tint, p.x, p.y, p.z, a.body, bone >= 13)
    }
    pigment.setXYZ(i, tint.r, tint.g, tint.b)
  }
  g.computeVertexNormals()
  for (let i = 0; i < normal.count; i++) {
    if (i >= first && i < last) continue
    const before = shared.attributes.normal
    normal.setXYZ(i, before.getX(i), before.getY(i), before.getZ(i))
  }
  g.computeBoundingSphere()
  a.o.geometry = g
  return muzzle
}

function mouth(m, slot, surface) {
  const steps = m.world.cpu ? 20 : 36
  const upperLip = color(0x87513a)
  const lowerLip = color(0xb87355)
  const dark = color(0x392018)
  const inner = color(0x764231)
  const xAt = (t) => center + width * t
  const fit = (t, y) => surface(xAt(t), y, 0.64)
  const depth = (t, y) => fit(t, y) + 0.027 * (1 - t * t) + 0.003
  for (const top of [true, false]) {
    const g = ribbon(
      m,
      steps,
      6,
      (s, v) => {
        const t = top ? -s : s
        const reach = (1 - t * t) ** 0.78
        const y = throat(t)[top ? 0 : 1]
        const edge = y + reach * v * (top ? 0.044 + 0.014 * bell((abs(t) - 0.33) / 0.19) : -0.061)
        const z = depth(t, y) * (1 - v) + (fit(t, edge) - 0.004) * v + 0.019 * reach * sin(PI * v)
        return [xAt(t), edge, z]
      },
      (x, y, z, i) => {
        const v = Math.floor(i / (steps + 1)) / 6
        const glaze = top ? upperLip.clone() : lowerLip.clone().lerp(dye.light, 0.29 * sin(PI * v))
        return glaze.lerp(facePigment(dye.ground.clone(), x, y, z), v ** 2)
      }
    )
    bind(g, top ? slot : slot + 8, slot + 7, (x) => clamp((abs(x - center) / width - 0.6) * 2.5))
  }
  const cavity = ribbon(
    m,
    steps,
    8,
    (t, v) => {
      const [top, bottom] = throat(t)
      const y = top + (bottom - top) * v
      const z = depth(t, top) * (1 - v) + depth(t, bottom) * v - 0.084 * sin(PI * v) * (1 - t * t)
      return [xAt(t), y, z - 0.003]
    },
    (x, y) => dark.clone().lerp(inner, 0.65 * bell((y + 0.592) / 0.033) * bell((x - center) / 0.146))
  )
  bind(
    cavity,
    slot,
    slot + 8,
    (x, y, z, i) => (Math.floor(i / (steps + 1)) / 8) * clamp((1 - abs(x - center) / width) * 2.5)
  )
}

function locks(m, slot) {
  const first = m.shapes.length
  const rows = m.world.cpu ? 17 : 27
  const cols = m.world.cpu ? 47 : 78
  const hairline = (a) =>
    -0.31 +
    0.88 * clamp((cos(a) + 0.14) * 0.98) +
    0.037 * sin(8 * a) +
    0.032 * sin(15 * a - 1.5) -
    0.225 * bell((abs(a) - 1.29) / 0.238) -
    0.087 * bell((a + 0.45) / 0.192)
  const scalp = (s, a, lift = 0) => {
    const p = Math.acos((hairline(a) - 0.126) / 0.911) * s
    const wave = sin(p) * (0.016 * sin(22 * a + 12 * s) + 0.019 * cos(11 * a - 6 * s))
    const r = 0.022 + lift + wave
    return [
      (0.706 + r) * sin(p) * sin(a),
      0.126 + (0.911 + r) * cos(p),
      -0.048 + (0.798 + r) * sin(p) * cos(a),
    ]
  }
  rings(
    m,
    rows,
    cols,
    (j, angle) =>
      scalp(
        1 - Math.max(0, j - 1) / (rows - 2) + 0.001,
        angle > PI ? angle - TAU : angle,
        j ? 0 : -0.064
      ),
    (x, y, z) => dye.umber.clone().lerp(dye.curl, 0.15 + 0.06 * sin(52 * x - 19 * y + 4 * z))
  )
  const count = m.world.cpu ? 103 : 181
  const edge = m.world.cpu ? 21 : 31
  for (let j = 0; j < count + edge; j++) {
    const fringe = j >= count
    const a = fringe ? TAU * ((j - count + 0.21 * sin(j)) / edge) - PI : ((j * 2.399963) % TAU) - PI
    const s = fringe ? 0.99 : 0.085 + 0.88 * Math.sqrt((j + 0.35) / count)
    const phase = 2.83 * sin(j * 3.47)
    const size = 0.62 + 0.57 * random(j, 816)
    const track = Array.from({ length: 10 }, (_, i) => {
      const t = i / 9
      const turn = phase + (fringe ? 5.36 : 5.72) * t
      const r = size * (0.036 + 0.032 * sin(PI * t))
      return scalp(
        s + r * cos(turn),
        a + (r * sin(turn)) / (0.29 + s),
        -0.04 + (0.051 + 0.026 * size) * sin(PI * t)
      )
    })
    const tone = dye.umber.clone().lerp(dye.curl, 0.17 + 0.31 * random(j, 827))
    m.curl(
      track,
      [0.001, 0.017 * size, 0.021 * size, 0.013 * size, 0.001],
      (x, y, z, i) =>
        tone.clone().lerp(dye.curl, 0.23 * sin(PI * clamp(i / 99)) * (0.67 + 0.32 * cos((i * TAU) / 6))),
      m.world.cpu ? 10 : 15,
      6
    )
  }
  for (const g of m.shapes.slice(first)) bind(g, slot, 2)
}

function palmFrame(out, at, along, front) {
  const x = new Vector3().crossVectors(along, front).normalize()
  const z = new Vector3().crossVectors(x, along)
  return out.makeBasis(x, along, z).setPosition(at)
}

function makePalm(m, arm, frame, high) {
  const start = m.shapes.length
  const { d, id, finger } = arm
  const skin = high ? 0xcc9970 : 0xd4a37b
  const pale = color(skin)
  const wristTone = color(0xcb9c78)
  const shadow = color(0x9a674d)
  const pads = color(0xc08661)
  const count = m.world.cpu ? 18 : 28
  const stations = [
    [0, -0.025, 0, 0.02, 0.019],
    [0, -0.006, 0, 0.025, 0.022],
    [d * 0.001, 0.014, 0.001, 0.028, 0.021],
    [d * 0.002, 0.032, 0.003, 0.035, 0.021],
    [0, 0.052, 0.003, 0.041, 0.019],
    [0, 0.071, 0.002, 0.041, 0.017],
    [d * -0.002, 0.086, 0, 0.038, 0.014],
    [d * -0.004, 0.097, 0.001, 0.029, 0.01],
    [d * -0.004, 0.101, 0.002, 0.014, 0.004],
  ]
  const rows = stations.flatMap((row, i) => {
    const next = stations[i + 1]
    return next ? [row, row.map((v, j) => (v + next[j]) * 0.5)] : [row]
  })
  const fleshy = sweep(
    m,
    rows,
    (x, y, z) => {
      const web = bell((y - 0.081) / 0.036) * bell((x + d * 0.027) / 0.019)
      const centre = bell(x / 0.023) * bell((y - 0.055) / 0.036)
      const life = bell((d * x + 0.009 + 12 * (y - 0.044) ** 2) / 0.004) * bell((y - 0.045) / 0.028)
      const heart = bell((y - 0.071 - 0.16 * d * x + 8.2 * x ** 2) / 0.004) * bell(x / 0.025)
      return pale
        .clone()
        .lerp(wristTone, 0.38 * bell(y / 0.023))
        .lerp(pads, 0.47 * clamp(z * 60) * web)
        .lerp(shadow, clamp(z * 60) * (0.13 * centre + 0.22 * life + 0.34 * heart))
    },
    count
  )
  const { position } = fleshy.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const z = position.getZ(i)
    const pad = bell((d * x + 0.019) / 0.013) * bell((y - 0.038) / 0.022)
    const inner = bell((d * x - 0.022) / 0.013) * bell((y - 0.046) / 0.029)
    position.setZ(
      i,
      z +
        clamp(z * 67) *
          (0.007 * pad + 0.0045 * inner - 0.0034 * bell(x / 0.017) * bell((y - 0.05) / 0.039))
    )
  }
  fleshy.computeVertexNormals()
  const firstFingers = m.shapes.length
  const length = high ? [0.096, 0.112, 0.103, 0.074] : [0.09, 0.103, 0.094, 0.066]
  for (let j = 0; j < length.length; j++) {
    const spread = (j - 1.51) * (high ? 0.007 : 0.015)
    const x = d * (j - 1.51) * 0.0202
    const y = [0.085, 0.093, 0.092, 0.083][j]
    const z = [0.004, 0.001, 0.002, 0.006][j]
    const hook = high ? [0.006, 0.009, 0.014, 0.019][j] : [0.009, 0.011, 0.018, 0.027][j]
    digit(
      m,
      (t) => [
        x + d * (spread * t + 0.0028 * bell((t - 0.69) / 0.275) * sin(j * 2.3)),
        y + length[j] * t - 0.003 * t ** 4,
        z - 0.004 * sin(PI * t) + hook * t ** 2,
      ],
      0.0116 - 0.00094 * j,
      skin,
      [0, 0, -1],
      0.89,1,j+1
    )
  }
  for (const g of m.shapes.slice(firstFingers))
    bind(g, id + 2, finger, (x, y) => clamp((y - 0.082) / 0.049))
  const thumb = high ? 0.078 : 0.069
  sweep(
    m,
    [
      [-d * 0.014, 0.014, 0.004, 0.014, 0.013],
      [-d * 0.023, 0.032, 0.01, 0.02, 0.016],
      [-d * 0.035, 0.052, 0.012, 0.017, 0.014],
      [-d * 0.045, 0.064, 0.009, 0.012, 0.01],
    ],
    pads,
    14
  )
  digit(
    m,
    (t) => [
      -d * (0.034 + (thumb - 0.034) * t - 0.005 * sin(PI * t)),
      0.048 + (high ? 0.023 : 0.056) * t,
      0.012 + (high ? 0.009 : -0.003) * t + 0.003 * sin(PI * t),
    ],
    0.0134,
    skin,
    [0, 0, -1],0.86,1,0
  )
  nativePalm(fleshy,supporting(),count,d)
  for (const g of m.shapes.slice(start)) {
    if (!g.hasAttribute('joints')) bind(g, id + 2, id + 1, (x, y) => clamp(0.64 - y * 37))
    g.applyMatrix4(frame)
  }
}

function hands(a, m) {
  const at = new Vector3(),
    along = new Vector3(),
    front = new Vector3()
  const target = new Matrix4(),
    curl = new Matrix4()
  return a.body.arms.map((arm, n) => {
    const { shoulder, elbow, wrist, id, finger, d } = arm
    // Reuse the bind axes of the existing wrist. The near thumb points
    // toward the face, the higher thumb toward the painting's edge.
    const axis = new Vector3().fromArray(wrist).sub(new Vector3().fromArray(elbow)).normalize()
    const palm = new Vector3(-d, 0, 0.18)
      .addScaledVector(axis, -axis.dot(new Vector3(-d, 0, 0.18)))
      .normalize()
      .applyAxisAngle(axis, -0.07 * d)
    const bindFrame = palmFrame(new Matrix4(), new Vector3().fromArray(wrist), axis, palm)
    const inverse = bindFrame.clone().invert()
    if (m) makePalm(m, arm, bindFrame, n === 1)
    const pole = n ? [0.81, 0.17, 0.85] : [-0.87, -0.61, 0.11]
    const phalanx = new Matrix4().makeTranslation(0, -0.079, 0)
    return (t, ask, release) => {
      const move = Math.sin(t * 1.69 + n * 1.96 + a.phase)
      const follow = ask * (n ? 0.71 : 1)
      at.set(
        n ? 0.006 - 0.012 * follow : -0.356 - 0.018 * follow,
        n ? 1.909 + 0.025 * follow - 0.009 * release : 1.557 + 0.012 * follow - 0.012 * release,
        n ? 0.268 + 0.013 * release : 0.18 + 0.023 * release
      ).applyMatrix4(a.b[2])
      along.set(n ? 0.202 : -0.119, 1, (n ? 0.07 : 0.19) + 0.064 * move).normalize()
      front.set(n ? -0.094 : 0.191, n ? 0.065 : 0.014, 1).normalize()
      palmFrame(target, at, along, front).multiply(inverse)
      a.b[id + 2].copy(target)
      plant(a.b, id, shoulder, elbow, wrist, a.b[2], target, pole)
      // Small flexion following the intake, then the tips uncoil.
      const flex = 0.15 + 0.037 * move + 0.15 * release - 0.12 * follow
      curl.makeRotationX(flex)
      a.b[finger]
        .makeTranslation(0, 0.079, 0)
        .multiply(curl)
        .multiply(phalanx)
        .premultiply(bindFrame)
        .multiply(inverse)
        .premultiply(target)
    }
  })
}

export function finish(w, a) {
  const { b, body } = a
  const play = a.update
  const watch = a.study
  const [period, at] = a.character.cue
  const since = (t) => t - at - period * Math.round((t - at) / period)
  const intake = (beat) => pulse(beat, -0.58, -0.3, -0.04, 0.23)
  const groan = (beat) => pulse(beat, 0.08, 0.34, 0.67, 1.28)
  a.restBend = (a.restBend ?? 0) - 0.095
  a.restTilt = 0.43
  a.restPitch = -0.62
  a.restYaw = 0.18
  a.pitch = -0.689
  a.yaw = 0.84
  a.study = (t) => {
    const cue = watch(t)
    const beat = since(t)
    const draw = intake(beat)
    const cry = groan(beat)
    cue.pitch -= 0.031 * draw
    cue.tilt += 0.028 * cry
    cue.brow += 0.158 * draw + 0.08 * cry
    cue.breath += 0.23 * draw - 0.31 * cry
    cue.squint += 0.075 * cry
    cue.part += 0.25 + 0.15 * cry
    cue.smile -= 0.12 * cry
    cue.incline -= 0.026 * draw
    return cue
  }

  let sculpture
  if (w.flesh) {
    const surface = repaint(a)
    const { slot } = body.face
    sculpture = new Model(w, a.u, a.v, 'Раскрытый рот, завитки и ладони')
    mouth(sculpture, slot, surface)
    locks(sculpture, slot)
    for (const g of sculpture.shapes) g.applyMatrix4(b[28])
  }
  const poseHands = hands(a, sculpture)
  if (sculpture) {
    for (const g of sculpture.shapes) {
      const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
      for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
      g.setAttribute('art', art)
    }
    const figure = mount(sculpture, a.o, [0, 0, 0])
    figure.material = w.flesh
    figure.onBeforeRender = a.o.onBeforeRender
  }
  const roll = new Matrix4(),
    pivotPoint = new Matrix4(),
    upturn = new Matrix4()
  const pelvis = [body.hips, body.pelvis, 0]
  const [x, y, z] = body.face.origin
  const neck = new Vector3(...(body.neck ?? [x, y - 0.108, z - 0.018]))
  const hinge = new Vector3()
  a.update = (actor, t, eye, distance) => {
    play(actor, t, eye, distance)
    const beat = since(t)
    const draw = intake(beat)
    const cry = groan(beat)
    const startle = a.character.braced
    // Beyond the ordinary glance, the chin lifts and turns towards his
    // higher hand. Carry the eyelids and throat through the same turn.
    hinge.copy(neck).applyMatrix4(b[2])
    pivot(upturn, pivotPoint, hinge.toArray(), -0.37 - 0.047 * draw, 0.28 + 0.031 * cry, -0.031)
    for (let i = body.face.slot; i <= body.face.slot + 9; i++) b[i].premultiply(upturn)
    // The body leans below the thrown-back head. Both shoulders and the
    // larynx follow the ribs; the pelvis and feet carry the weight.
    pivot(roll, pivotPoint, pelvis, 0, 0, 0.245 + 0.032 * draw)
    for (let i = 2; i <= body.face.slot + 9; i++) b[i].premultiply(roll)
    poseHands[0](t, 0.78 * draw + 0.22 * startle, cry)
    poseHands[1](t, 0.59 * draw + 0.41 * startle, cry)
  }
}
