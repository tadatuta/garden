import { BufferAttribute, BufferGeometry, Color, MathUtils, Vector3 } from 'three'
import { color } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { ribbon } from '../eyes.js'
import { bind, pulse, random } from '../rig.js'
import { rings, surfaceSampler } from '../sculpt.js'

export default {
  name: 'Зевака у края стола',
  build: [0.51, 0.19, 0.48, 0.46],
  relief: [0.29, 0.11, 0.28, 0.12],
  face: [0.19, 0.35, 0.32, 0.25, -0.12, 0.43, -0.21, 0.43],
  tones: [-0.45, 0.27, 0.66, -0.34, 0.07],
  cue: 9.3,
  clutch: 0.69,
  look: -0.28,
  pitch: 0.08,
  brace: 0.46,
  answer: [3, 0.31, 1.62, 0.66],
  restArms: [
    [0.42, -0.68, 0.18],
    [0.38, -0.77, -0.12, 0.17],
  ],
  gesture: [1, 0.028, 0.071, 0.054, 0.018],
  expression: [0.48, 0.23, 0.17, 0.38],
  voice: 'huff',
  rate: 0.86,
  breath: 4.35,
  gain: 0.064,
}

const { abs, cos, PI, sin } = Math
const { lerp, smoothstep } = MathUtils
const bell = (x) => Math.exp(-x * x)
const ochre = color(0xb57b4e)
const light = color(0xe3a97c)
const shade = color(0x694323)
const rose = color(0xb56d51)
const hairDye = color(0x2d2317)
const hairLight = color(0x634931)
const lipWidth = 0.209
const mouthX = -0.013

function lipsAt(t) {
  const taper = (1 - t * t) ** 0.73
  const line = -0.555 + 0.021 * t - 0.017 * t * t
  return [line + 0.043 * taper, line - 0.078 * taper, taper]
}

function skin(tint, x, y, z) {
  const u = abs(x)
  const front = smoothstep(z, 0.18, 0.62)
  const brow = bell((u - 0.26) / 0.23) * bell((y - 0.149) / 0.091)
  const socket = bell((u - 0.245) / 0.22) * bell((y - 0.014) / 0.13)
  const cheek = bell((u - 0.36) / 0.18) * bell((y + 0.205) / 0.158)
  const hollow = bell((u - 0.42) / 0.14) * bell((y + 0.425) / 0.16)
  const forehead = bell((x + 0.065) / 0.38) * bell((y - 0.386) / 0.29)
  const nasal = bell(x / 0.052) * bell((y + 0.177) / 0.22)
  const ear = smoothstep(u, 0.665, 0.756) * bell((y + 0.06) / 0.2) * bell((z + 0.033) / 0.13)
  const brush = 0.031 * sin(67 * x + 43 * y + 9 * sin(5 * z)) + 0.016 * cos(103 * z - 49 * y)
  return tint
    .lerp(ochre, 0.42)
    .lerp(rose, 0.31 * front * cheek + 0.24 * ear)
    .lerp(shade, front * (0.27 * socket + 0.21 * brow + 0.13 * hollow) + 0.11 * smoothstep(-y, 0.48, 0.9))
    .lerp(light, front * (0.31 * forehead + 0.18 * cheek + 0.23 * nasal) + 0.13 * ear)
    .multiplyScalar(0.97 + brush)
}

// Keep the eyelids, ears and neck weights of the standing rig. The nose,
// cheek and jaw carry the same change of profile through all their poses.
function sculpt(a) {
  const { o, body } = a
  const source = o.geometry
  const g = source.clone()
  g.sitter = source.sitter
  const { position, joints, color: pigment, normal } = g.attributes
  const { slot, frame, inverse, h } = body.face
  const local = new Float32Array(3 * position.count)
  const skull = []
  const keep = []
  const bone = (i) => joints.getX(i)
  const partner = (i) => joints.getY(i)
  const faceSkin = (i) => bone(i) === slot && partner(i) === slot
  const hairJoint = (i) => bone(i) === slot && partner(i) === 2
  // The neck uses a few of the same joints. Only the contiguous band
  // occupied by the original hair is replaced.
  let hairStart = 0
  let hairEnd = 0
  for (let i = 0; i < position.count; i++) {
    if (!hairJoint(i)) continue
    const start = i
    while (i < position.count && hairJoint(i)) i++
    if (i - start > hairEnd - hairStart) [hairStart, hairEnd] = [start, i]
  }
  const replaced = (i) => (i >= hairStart && i < hairEnd) || partner(i) === slot + 7
  const indices = source.index.array
  for (let i = 0; i < indices.length; i += 3) {
    const p = indices[i],
      q = indices[i + 1],
      r = indices[i + 2]
    if (replaced(p)) continue
    keep.push(p, q, r)
    if (faceSkin(p) && faceSkin(q) && faceSkin(r)) skull.push(p, q, r)
  }
  g.setIndex(keep)
  const v = new Vector3()
  const tint = new Color()
  for (let i = 0; i < position.count; i++) {
    const j = bone(i)
    if (replaced(i)) continue
    v.fromBufferAttribute(position, i)
    tint.fromBufferAttribute(pigment, i)
    if (j < slot || j > slot + 9 || hairJoint(i)) {
      const y = v.y - body.pelvis
      const shoulder = bell((y - 0.49) / 0.129) * bell((abs(v.x) - 0.183) / 0.13)
      const throat = bell((y - 0.634) / 0.12) * bell(v.x / 0.11)
      tint
        .lerp(ochre, 0.36 + 0.12 * shoulder)
        .lerp(shade, 0.16 * throat)
        .lerp(light, 0.11 * shoulder)
      pigment.setXYZ(i, tint.r, tint.g, tint.b)
      continue
    }
    v.applyMatrix4(inverse).multiplyScalar(1 / h)
    const { x, y, z } = v
    const side = abs(x)
    const front = smoothstep(z, 0.15, 0.61)
    const cheek = bell((side - 0.352) / 0.137) * bell((y + 0.178 + 0.18 * (side - 0.37)) / 0.17)
    const hollow = bell((side - 0.36) / 0.18) * bell((y + 0.413) / 0.143)
    const nose = bell((x + 0.014) / 0.089) * bell((y + 0.216) / 0.234)
    const tip = bell((x + 0.016) / 0.075) * bell((y + 0.286) / 0.079)
    const chin = bell((y + 0.759) / 0.144) * bell(x / 0.196)
    v.x *= 1 - 0.135 * smoothstep(-y, 0.19, 0.85)
    v.y = y * 1.071 - front * (0.039 * tip + 0.016 * nose + 0.013 * chin)
    v.z = z * 1.023 + front * (0.077 * nose + 0.047 * tip + 0.026 * cheek - 0.03 * hollow)
    v.z -= 0.056 * front * chin
    const lid = bell((side - 0.258) / 0.176) * bell((y - 0.039) / 0.104)
    v.y += 0.18 * (y - 0.039) * lid * front
    v.z += 0.019 * lid * front * (faceSkin(i) ? -1 : 1)
    if (faceSkin(i)) {
      skin(tint, v.x, v.y, v.z)
      // Sample the unbroken muzzle first. Its deeper surface is concealed
      // between the two lip rims, which are set into the same muzzle.
      v.toArray(local, i * 3)
      const t = (v.x - mouthX) / lipWidth
      if (abs(t) < 1.2 && v.z > 0.43) {
        const [upper, lower] = lipsAt(MathUtils.clamp(t, -1, 1))
        const height = Math.max(0.033, (upper - lower) * 0.5)
        const opening = Math.hypot(t, (v.y - 0.5 * (upper + lower)) / (height + 0.019))
        const recess = 1 - smoothstep(opening, 0.35, 1.22)
        v.z -= recess * 0.163
        tint.lerp(shade, recess * 0.75)
      }
      const jaw = front * smoothstep(-v.y, 0.59, 0.819) * (1 - smoothstep(abs(v.x), 0.2, 0.48))
      if (jaw > 0) joints.setXYZ(i, slot, slot + 8, Math.round(239 * jaw))
    } else if (j === slot + 2 || j === slot + 3) {
      const glint = smoothstep(Math.max(tint.r, tint.g), 0.34, 0.79)
      tint.multiplyScalar(lerp(0.45, 1, glint))
    } else if (partner(i) === slot + 6) tint.lerp(hairDye, 0.52)
    else if (partner(i) === slot + 4 || partner(i) === slot + 5) skin(tint, v.x, v.y, v.z)
    v.multiplyScalar(h).applyMatrix4(frame)
    position.setXYZ(i, v.x, v.y, v.z)
    pigment.setXYZ(i, tint.r, tint.g, tint.b)
  }
  g.computeVertexNormals()
  const prevNormal = source.attributes.normal
  for (let i = 0; i < normal.count; i++) {
    if (bone(i) !== slot || replaced(i) || (partner(i) !== slot && partner(i) !== slot + 8)) {
      normal.setXYZ(i, prevNormal.getX(i), prevNormal.getY(i), prevNormal.getZ(i))
    }
  }
  g.computeBoundingSphere()
  o.geometry = g
  const muzzle = new BufferGeometry().setIndex(skull)
  muzzle.setAttribute('position', new BufferAttribute(local, 3))
  return surfaceSampler(muzzle, -0.762, -0.42)
}

function mouth(m, slot, surface) {
  const cols = m.world.cpu ? 18 : 28
  const rim = (t, upper) => {
    const x = lipWidth * t + mouthX
    const [top, bottom, taper] = lipsAt(t)
    const y = upper ? top : bottom
    const z = surface(x, y, 0.68) + (upper ? 0.024 : 0.017) * taper
    return [x, y, z, taper]
  }
  const dark = color(0x251510)
  const flesh = color(0x713525)
  const lining = ribbon(
    m,
    cols,
    8,
    (s, v) => {
      const t = s
      const [x, upper, fore, taper] = rim(t, true)
      const [, lower, aft] = rim(t, false)
      return [x, lerp(upper, lower, v), lerp(fore, aft, v) - 0.082 * taper * sin(PI * v)]
    },
    (x, y, z) => dark.clone().lerp(flesh, 0.33 * bell((y + 0.612) / 0.043) * bell(x / 0.148))
  )
  bind(lining, slot, slot + 8, (x, y, z, i) => {
    const corners = 1 - smoothstep(abs(x - mouthX), 0.136, lipWidth)
    return (corners * Math.floor(i / (cols + 1))) / 8
  })
  for (const upper of [true, false]) {
    const glaze = color(upper ? 0x884832 : 0xcb886d)
    const lip = ribbon(
      m,
      cols,
      6,
      (s, v) => {
        const t = upper ? -s : s
        const [x, y, z, taper] = rim(t, upper)
        const bow = bell((abs(t) - 0.31) / 0.21)
        const nextY = y + v * taper * (upper ? 0.039 + 0.015 * bow : -0.065)
        const nextZ = surface(x, nextY, z) - 0.004
        return [x, nextY, lerp(z, nextZ, v) + taper * (upper ? 0.017 : 0.029) * sin(PI * v)]
      },
      (x, y, z, i) => {
        const v = Math.floor(i / (cols + 1)) / 6
        return glaze.clone().lerp(skin(ochre.clone(), x, y, z), v ** 2)
      }
    )
    if (upper) bind(lip, slot)
    else bind(lip, slot, slot + 8, (x) => 1 - smoothstep(abs(x - mouthX), 0.136, lipWidth))
  }
}

// Low whorls run down the temple, with the ear and brow left clear.
function hair(m, slot) {
  const start = m.shapes.length
  const rows = m.world.cpu ? 20 : 30
  const cols = m.world.cpu ? 48 : 76
  function scalp(f, a, lift = 0) {
    const front = Math.max(0, cos(a))
    const back = Math.max(0, -cos(a))
    const temple = bell((abs(a) - 0.94) / 0.26)
    const sideburn = bell((abs(a) - 1.39) / 0.15)
    const edge = 0.198 + 0.306 * front - 0.654 * back + 0.097 * temple - 0.109 * sideburn
    const uneven = 0.029 * sin(12 * a + 0.47) + 0.012 * sin(23 * a + 1.79)
    const arc = Math.acos(edge + uneven) * f
    const turn = a + 0.19 * (1 - f) * sin(4.5 * f + a)
    const wave = sin(arc) * (0.012 * sin(17 * a - 9 * f) + 0.016 * sin(8 * a + 6 * f))
    return [
      (0.748 + wave + lift) * sin(arc) * sin(turn),
      0.117 + (1.029 + lift) * cos(arc),
      -0.076 + (0.879 + wave + lift) * sin(arc) * cos(turn),
    ]
  }
  rings(
    m,
    rows,
    cols,
    (i, a) =>
      scalp(1 - (0.999 * Math.max(0, i - 1)) / (rows - 2), a > PI ? a - 2 * PI : a, i ? 0 : -0.057),
    (x, y, z) =>
      hairDye.clone().lerp(hairLight, 0.13 + 0.07 * sin(43 * x + 15 * y) + 0.1 * smoothstep(y, 0.12, 1))
  )
  const locks = m.world.cpu ? 103 : 191
  for (let i = 0; i < locks; i++) {
    const a = ((2.399963 * i) % (2 * PI)) - PI
    const f = 0.17 + 0.8 * Math.sqrt((i + 0.55) / locks)
    const phase = random(i, 35) * 2 * PI
    const width = 0.74 + 0.42 * random(i, 153)
    const path = Array.from({ length: 12 }, (_, j) => {
      const t = j / 11
      const curl = phase + 5.3 * t
      const next = f + 0.159 * (t - 0.5) + 0.032 * cos(curl)
      return scalp(next, a + (0.072 * width * sin(curl)) / (0.43 + f), 0.025 * sin(PI * t) - 0.016)
    })
    const pigment = hairDye.clone().lerp(hairLight, 0.1 + 0.17 * random(i, 52))
    m.curl(path, [0.001, 0.008 * width, 0.011 * width, 0.009 * width, 0.001], pigment, 14, 6)
  }
  for (const g of m.shapes.slice(start)) bind(g, slot, 2, (_, y) => 0.09 * smoothstep(-y, 0.2, 0.5))
}

export function finish(w, a) {
  const muzzle = sculpt(a)
  const { slot } = a.body.face
  const m = new Model(w, a.u, a.v, 'Тёмные пряди и приоткрытый рот')
  mouth(m, slot, muzzle)
  hair(m, slot)
  for (const g of m.shapes) {
    g.applyMatrix4(a.b[28])
    const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
    g.setAttribute('art', art)
  }
  const mesh = mount(m, a.o, [0, 0, 0])
  mesh.material = a.o.material
  mesh.onBeforeRender = a.o.onBeforeRender

  a.restTilt = 0.042
  a.restPitch = -0.146
  a.restYaw = -0.24
  a.pitch = 0.102
  a.yaw = -0.39
  const watch = a.study
  const [period, at] = a.character.cue
  a.study = (t) => {
    const cue = watch(t)
    const since = t - at
    const d = since - period * Math.round(since / period)
    const listen = pulse(d, -1.06, -0.59, -0.22, 0.16)
    const breathe = pulse(d, -0.68, -0.33, -0.12, 0.08)
    const reply = pulse(d, -0.09, 0.12, 0.25, 0.86)
    const settle = pulse(d, 0.22, 0.49, 0.71, 1.38)
    cue.fix = Math.max(0.69 * cue.fix, 0.21 + 0.25 * listen + 0.18 * reply)
    cue.yaw -= 0.044 * listen
    cue.pitch += 0.039 * reply - 0.037 * breathe
    cue.tilt -= 0.024 * listen
    cue.incline += 0.027 * reply - 0.013 * settle
    cue.brow += 0.148 * listen - 0.13 * reply
    cue.smile -= 0.032 + 0.11 * reply
    cue.squint += 0.023 * settle
    cue.breath += 0.23 * breathe - 0.24 * reply
    cue.part = Math.max(cue.part, 0.11 + 0.28 * reply - 0.077 * breathe)
    return cue
  }
}
