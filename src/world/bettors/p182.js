import { fitSkull } from '../cast.js'
import { BufferAttribute, BufferGeometry, MathUtils } from 'three'
import { color } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { assign, bind, pulse } from '../rig.js'
import { rings, surfaceSampler } from '../sculpt.js'
import { ribbon } from '../eyes.js'

export default {
  name: 'Человек с закрытыми глазами у короткого ножа',
  build: [0.46, -0.56, -0.29, 0.09],
  relief: [0.73, -0.49, 0.29, 0.42],
  face: [-0.44, -0.55, 0.46, 0.32, 0.16, 0.36, 0.03, -0.24],
  tones: [-0.44, 0.39, -0.55, 0.31, 0.09],
  cue: 4.16,
  clutch: 0.16,
  look: -0.41,
  pitch: 0.1,
  brace: 0.53,
  answer: [1, 0.19, 1.48, 0.76],
  restArms: [
    [0.07, -0.71, 0.26],
    [0.08, -0.18, -0.19],
  ],
  gesture: [-1, 0.029, -0.036, 0.062, -0.026],
  expression: [0.9, -0.46, 0.11, -0.22],
  voice: 'sigh',
  rate: 0.94,
  breath: 3.72,
  gain: 0.062,
}

const { abs, cos, exp, sin, PI } = Math
const { clamp, smoothstep } = MathUtils
const bell = (x) => exp(-x * x)

function skin(x, y, z) {
  const u = abs(x)
  const front = smoothstep(z, 0.1, 0.62)
  const light = bell((x + 0.13) / 0.38) * bell((y - 0.06) / 0.93)
  const socket = bell((u - 0.27) / 0.18) * bell((y - 0.025) / 0.15)
  const cheek = bell((u - 0.36) / 0.19) * bell((y + 0.25) / 0.15)
  const beard = bell((y + 0.59) / 0.23) * bell(x / 0.52)
  return color(0xa66d47)
    .lerp(color(0xd1a06b), front * (0.13 + 0.51 * light))
    .lerp(color(0x775a3c), 0.55 * front * socket + 0.32 * beard)
    .lerp(color(0xac4e33), 0.23 * front * cheek + 0.48 * bell((y + 0.285) / 0.072) * bell(x / 0.115))
    .lerp(color(0xd3a87c), 0.32 * front * bell((y + 0.13) / 0.25) * bell((x + 0.017) / 0.042))
    .lerp(color(0xdbb68d), 0.94 * smoothstep(-y, 0.02, 0.62) * (1 - smoothstep(z, -0.17, 0.45)))
    .multiplyScalar(0.91 + 0.072 * front + 0.028 * cos(53 * x + 23 * y + 9 * sin(4.1 * z)))
}

const stations = [
  // Height, width, front and rear depth, centre depth, relief of the bridge.
  [-0.935, 0.008, 0.014, 0.014, 0.26, 0],
  [-0.89, 0.162, 0.224, 0.178, 0.221, 0],
  [-0.815, 0.293, 0.363, 0.383, 0.156, 0],
  [-0.704, 0.385, 0.512, 0.547, 0.07, 0],
  [-0.609, 0.439, 0.56, 0.589, 0.042, 0],
  [-0.548, 0.474, 0.595, 0.62, 0.024, 0],
  [-0.472, 0.503, 0.607, 0.657, 0.015, 0],
  [-0.395, 0.528, 0.61, 0.69, 0.01, 0.024],
  [-0.332, 0.554, 0.617, 0.72, 0.003, 0.112],
  [-0.297, 0.568, 0.624, 0.733, -0.004, 0.232],
  [-0.261, 0.578, 0.634, 0.742, -0.01, 0.254],
  [-0.211, 0.594, 0.649, 0.751, -0.02, 0.228],
  [-0.147, 0.615, 0.659, 0.765, -0.03, 0.184],
  [-0.072, 0.633, 0.668, 0.784, -0.042, 0.155],
  [0.001, 0.635, 0.677, 0.793, -0.046, 0.128],
  [0.074, 0.625, 0.693, 0.792, -0.043, 0.095],
  [0.148, 0.625, 0.718, 0.785, -0.036, 0.061],
  [0.231, 0.64, 0.745, 0.776, -0.031, 0.032],
  [0.337, 0.639, 0.74, 0.757, -0.035, 0.008],
  [0.47, 0.612, 0.702, 0.701, -0.044, 0],
  [0.61, 0.551, 0.622, 0.624, -0.052, 0],
  [0.757, 0.466, 0.52, 0.515, -0.072, 0],
  [0.886, 0.313, 0.354, 0.354, -0.097, 0],
  [0.964, 0.155, 0.182, 0.182, -0.106, 0],
  [0.989, 0.005, 0.007, 0.007, -0.11, 0],
]

const profile = stations.flatMap((row, i) => {
  const next = stations[i + 1]
  if (!next) return [row]
  const prev = stations[i - 1] ?? row
  const after = stations[i + 2] ?? next
  const step = next[0] - row[0]
  return [
    row,
    row.map(
      (value, k) =>
        (value + next[k]) * 0.5 +
        0.125 *
          step *
          ((next[k] - prev[k]) / (next[0] - prev[0]) - (after[k] - value) / (after[0] - row[0]))
    ),
  ]
})

function head(m) {
  // A narrow lower jaw and a long, slightly asymmetric nose. The malar
  // plane turns into the lower lid and the hollow below the cheekbone.
  const face = rings(
    m,
    profile.length,
    m.world.cpu ? 52 : 88,
    (i, theta) => {
      const [y, r, f, b, c, bridge] = profile[i]
      const angle = theta - 0.66 * sin(theta)
      const depth = cos(angle)
      const x = r * sin(angle)
      const front = smoothstep(depth, 0.12, 0.7)
      const u = abs(x)
      const eye = bell((u - 0.27) / 0.17)
      const arch = bell((u - 0.364) / 0.18)
      const nose = x + 0.02 * bell((y + 0.19) / 0.24)
      const relief =
        (0.095 * bell((y - 0.151) / 0.093) - 0.119 * bell((y - 0.043) / 0.118)) * eye +
        0.072 * arch * bell((y + 0.159) / 0.158) -
        0.064 * arch * bell((y + 0.404) / 0.135) +
        bridge * bell(nose / (0.082 + 0.027 * bell((y + 0.27) / 0.13))) +
        0.077 * bell((u - 0.1) / 0.058) * bell((y + 0.286) / 0.058) -
        0.036 * bell((u - 0.08) / 0.038) * bell((y + 0.332) / 0.031) +
        0.047 * bell(x / 0.234) * bell((y + 0.468) / 0.105) +
        0.086 * bell(x / 0.225) * bell((y + 0.72) / 0.101)
      return [
        x - 0.024 * front * bell((y + 0.65) / 0.3),
        y + 0.026 * x,
        c + (depth > 0 ? f : b) * depth + front * relief,
      ]
    },
    skin
  )
  fitSkull(face, 1)
  const surface = surfaceSampler(face, -0.82, 0.66)
  const onFace = (x, y, lift) => [x, y, surface(x, y, 0.58) + lift]
  const line = (points, radii, pigment, segments = 14) =>
    m.curl(
      points.map(([x, y, lift]) => onFace(x, y, lift)),
      radii,
      pigment,
      segments,
      6
    )
  for (const side of [-1, 1]) {
    const lid = (t) => -0.028 - (side > 0 ? 0.008 : 0) - 0.027 * (1 - t * t) - 0.006 * side * t
    const half = 0.144
    const xAt = (t) => side * (0.263 + half * t)
    // The lid covers the globe. Its edge bows down towards the inner
    // corner and turns up over the high plane of the cheekbone.
    for (const upper of [false, true]) {
      const columns = m.world.cpu ? 14 : 24
      ribbon(
        m,
        columns,
        5,
        (s, v) => {
          const t = s * side * (upper ? -1 : 1)
          const bow = 1 - t * t
          const y = lid(t) + (upper ? 0.097 : -0.04) * v * bow
          return onFace(
            xAt(t),
            y,
            bow * ((upper ? 0.027 : 0.016) * (1 - v) + 0.017 * sin(PI * v) - 0.004 * v)
          )
        },
        (x, y, z, i) => {
          const v = Math.floor(i / (columns + 1)) / 5
          return skin(x, y, z).lerp(color(upper ? 0xb2875f : 0x785437), (upper ? 0.24 : 0.32) * (1 - v))
        }
      )
    }
    const seam = Array.from({ length: 11 }, (_, i) => {
      const t = i / 5 - 1
      return [xAt(t), lid(t), 0.028 * (1 - t * t) + 0.0015]
    })
    line(seam, [0.0005, 0.0035, 0.006, 0.005, 0.0005], 0x492d20, 18)
    line(
      [
        [side * 0.123, 0.158, 0.003],
        [side * 0.18, 0.208, 0.008],
        [side * 0.257, 0.218 - 0.007 * side, 0.012],
        [side * 0.363, 0.192 - 0.017 * side, 0.007],
        [side * 0.444, 0.15, 0.002],
      ],
      [0.001, 0.01, 0.013, 0.008, 0.001],
      (x, y) => color(0x593720).lerp(color(0x39291e), 0.4 + 0.24 * sin(41 * x + 20 * y))
    )
    line(
      [
        [side * 0.033 - 0.014, -0.332, 0.003],
        [side * 0.073 - 0.014, -0.319, 0.006],
        [side * 0.113 - 0.014, -0.312, 0.004],
        [side * 0.135 - 0.014, -0.295, 0.001],
      ],
      [0.001, 0.01, 0.012, 0.001],
      0x4d2d1e
    )
    // Auricle, concha and helix tuck under the side curls.
    m.oval([side * 0.613, -0.087, -0.047], [0.116, 0.214, 0.096], skin, [0.2, 0, side * 0.11], 20)
    m.oval([side * 0.694, -0.093, -0.064], [0.03, 0.126, 0.07], 0x78472d, [0.16, 0, 0], 16)
    m.curl(
      [
        [side * 0.675, 0.037, 0.004],
        [side * 0.716, 0.072, -0.052],
        [side * 0.723, -0.005, -0.113],
        [side * 0.72, -0.121, -0.128],
        [side * 0.68, -0.253, -0.058],
      ],
      [0.013, 0.02, 0.018, 0.015, 0.006],
      skin,
      18,
      7
    )
    m.curl(
      [
        [side * 0.716, 0.012, -0.069],
        [side * 0.721, -0.054, -0.089],
        [side * 0.72, -0.087, -0.043],
        [side * 0.705, -0.15, -0.045],
      ],
      [0.004, 0.013, 0.014, 0.003],
      0xb17d53,
      12,
      6
    )
  }
  return onFace
}

function lips(m, onFace, slot) {
  const width = 0.219
  const split = (t) => -0.489 - 0.027 * t * t + 0.02 * t + 0.011 * bell((t + 0.27) / 0.3)
  for (const upper of [false, true]) {
    const g = ribbon(
      m,
      22,
      5,
      (s, v) => {
        const t = upper ? -s : s
        const shape = (1 - t * t) ** 0.8
        const bow = 0.044 + 0.018 * bell((abs(t) - 0.35) / 0.26)
        return onFace(
          width * t - 0.024,
          split(t) + shape * (upper ? v * bow : -0.069 * v - 0.009),
          shape * (0.018 * (1 - v) + 0.017 * sin(PI * v) - 0.003 * v)
        )
      },
      (x, y, z, i) => {
        const v = Math.floor(i / 23) / 5
        return color(upper ? 0x794028 : 0xa56343).lerp(skin(x, y, z), v ** 2)
      }
    )
    bind(g, upper ? slot : slot + 8, slot, (x) => smoothstep(abs(x + 0.024), 0.13, width))
  }
  const slit = ribbon(
    m,
    22,
    2,
    (t, v) => onFace(width * t - 0.024, split(t) - v * 0.015 * (1 - t * t), 0.012 * (1 - t * t)),
    0x44261c
  )
  bind(
    slit,
    slot,
    slot + 8,
    (x, y, z, i) => (Math.floor(i / 23) / 2) * clamp(1 - ((x + 0.024) / width) ** 2, 0, 1)
  )
}

function hair(m, slot) {
  const start = m.shapes.length
  const umber = color(0x241810)
  const strands = color(0x51351e)
  const under = (a) => {
    const front = smoothstep(cos(a), 0, 1)
    return (
      -0.35 +
      0.95 * front +
      0.064 * cos(6 * a + 0.7) +
      0.041 * sin(11 * a - 0.4) -
      0.147 * bell((a - 1.38) / 0.22) -
      0.16 * bell((a + 1.35) / 0.24)
    )
  }
  const scalp = (length, angle, lift = 0) => {
    const s = clamp(length, 0.001, 1)
    const q = Math.acos(clamp((under(angle) - 0.14) / 0.89, -1, 1)) * s
    const wave = sin(q) * (0.021 * cos(32 * angle + sin(23 * s)) + 0.013 * cos(17 * angle - 14 * s))
    const r = sin(q)
    const reach = 0.025 + lift + wave
    return [
      (0.707 + reach) * r * sin(angle),
      0.14 + (0.9 + reach) * cos(q),
      -0.066 + (0.818 + reach) * r * cos(angle),
    ]
  }
  const n = m.world.cpu ? 48 : 84
  const rows = m.world.cpu ? 18 : 28
  rings(
    m,
    rows,
    n,
    (i, t) => scalp(1 - Math.max(0, i - 1) / (rows - 2), t > PI ? t - 2 * PI : t, i ? 0 : -0.065),
    (x, y, z) =>
      umber
        .clone()
        .lerp(strands, 0.18 + 0.09 * cos(47 * x + 28 * y) + 0.1 * smoothstep(y + 0.2 * z, 0.2, 1))
  )
  // Brown crescents catch the light on the crown. The tapered tips are
  // buried in the cap, including the short fringe over the near temple.
  const count = m.world.cpu ? 84 : 172
  for (let j = 0; j < count; j++) {
    const a = ((j * 2.399963) % (2 * PI)) - PI
    const s = 0.14 + 0.824 * Math.sqrt((j + 0.5) / count)
    const phase = 2.4 * sin(9.9 * j)
    const scale = 0.82 + 0.2 * cos(j * 1.87)
    const path = Array.from({ length: 10 }, (_, i) => {
      const u = i / 9
      const t = phase + 0.35 + 5.12 * u
      return scalp(
        s + sin(t) * 0.077 * scale,
        a + (cos(t) * scale * 0.077) / (0.36 + s),
        -0.039 + (0.036 + 0.016 * scale) * sin(PI * u)
      )
    })
    m.curl(
      path,
      [0.002, 0.015 * scale, 0.017 * scale, 0.012 * scale, 0.002],
      umber.clone().lerp(strands, 0.24 + 0.19 * cos(13 * j)),
      12,
      6
    )
  }
  for (const g of m.shapes.slice(start)) bind(g, slot, 2)
}

function detachHead(w, a, slot) {
  const source = a.o.geometry
  const { index, attributes } = source
  const old = index.array
  const keep = new old.constructor(old.length)
  const isHead = (i) => {
    const bone = attributes.joints.getX(i)
    return bone >= slot && bone <= slot + 9
  }
  let n = 0
  for (let i = 0; i < old.length; i += 3) {
    if (isHead(old[i]) && isHead(old[i + 1]) && isHead(old[i + 2])) continue
    keep[n++] = old[i]
    keep[n++] = old[i + 1]
    keep[n++] = old[i + 2]
  }
  // The pose cache may still contain this exact object. Future clones
  // must inherit the original head and neither of the other actors' meshes changes.
  for (const [key, cached] of w.poses ?? []) if (cached === a.o) w.poses.set(key, a.o.clone(false))
  const body = new BufferGeometry()
  for (const [name, attribute] of Object.entries(attributes)) body.setAttribute(name, attribute)
  body.setIndex(new BufferAttribute(keep.subarray(0, n), 1))
  body.sitter = source.sitter
  a.o.geometry = body
}

export function finish(w, a) {
  if (w.flesh) {
    const { slot } = a.body.face
    const m = new Model(w, a.u, a.v, 'Закрытые веки и тёмные завитки')
    const onFace = head(m)
    lips(m, onFace, slot)
    hair(m, slot)
    assign(m, 0, slot)
    for (const g of m.shapes) {
      g.applyMatrix4(a.b[28])
      const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
      for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
      g.setAttribute('art', art)
    }
    detachHead(w, a, slot)
    const portrait = mount(m, a.o, [0, 0, 0])
    portrait.material = w.flesh
    portrait.onBeforeRender = a.o.onBeforeRender
  }

  const [pitch, yaw] = a.body.face.angles
  a.restPitch = 0.238
  a.restTilt = -0.126
  a.restBend += 0.052
  a.pitch = pitch + 0.235
  a.yaw = yaw - 0.054
  const watch = a.study
  const [period, breath] = a.character.cue
  a.study = (t) => {
    const cue = watch(t)
    const elapsed = t - breath
    const beat = elapsed - period * Math.round(elapsed / period)
    const draw = pulse(beat, -0.72, -0.29, -0.11, 0.12)
    const sigh = pulse(beat, -0.05, 0.22, 0.56, 1.37)
    cue.fix *= 0.51
    cue.pitch += -0.032 * draw + 0.048 * sigh
    cue.tilt += 0.016 * draw - 0.026 * sigh
    cue.incline += -0.016 * draw + 0.023 * sigh
    cue.breath += 0.34 * draw - 0.31 * sigh
    cue.blink = 1
    cue.smile -= 0.035 * sigh
    cue.part += 0.12 * sigh
    return cue
  }
}
