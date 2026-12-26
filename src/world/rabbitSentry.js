import * as T from 'three'
import { color, clamp } from '../paint.js'
import { assign, bind, pivot, pulse, random } from './rig.js'
import { rings, sweep } from './sculpt.js'
import { alert } from './wildlife.js'

const sides = [-1, 1]
const smooth = T.MathUtils.smoothstep
const umber = color(0x211f1c)
const silver = color(0x837b66)

function coat(x, y, z, i) {
  // The warm, silvered saddle stops at the nape and the outer edges of the haunches.
  const saddle = pulse(y, 0.03, 0.32, 0.42, 0.636) * (1 - smooth(x, -0.18, 0.07))
  const bib = smooth(x, 0.109, 0.229) * pulse(y, 0.135, 0.34, 0.42, 0.51)
  const tone = 0.1 + 0.5 * saddle + 0.46 * bib - 0.14 * smooth(Math.abs(z), 0.151, 0.25)
  return umber
    .clone()
    .lerp(silver, clamp(tone + 0.169 * random(i, 13) + 0.052 * Math.sin(52 * z - y * 17)))
}

// Short tapered locks rooted in triangles of the pelt. Reuse the skin weights
// of the corresponding body region, so the tips follow each breath.
function nap(m, g, count, direction) {
  const { position, normal, color: dye } = g.attributes
  const p = [],
    c = [],
    index = []
  const point = new T.Vector3(),
    n = point.clone(),
    side = point.clone(),
    tip = point.clone()
  const shade = new T.Color()
  for (let k = 0; k < count; k++) {
    const i = Math.floor((random(k, 25) * g.index.count) / 3) * 3
    const a = g.index.getX(i),
      b = g.index.getX(i + 1),
      d = g.index.getX(i + 2)
    const u = random(k, 27),
      v = (1 - u) * random(k, 26)
    point
      .fromBufferAttribute(position, a)
      .multiplyScalar(u)
      .addScaledVector(tip.fromBufferAttribute(position, b), v)
      .addScaledVector(tip.fromBufferAttribute(position, d), 1 - u - v)
    if (point.y < 0.092) continue
    n.fromBufferAttribute(normal, a)
    tip.set(direction, -0.78, 0.46 * random(k, 28) - 0.23)
    side
      .crossVectors(n, tip)
      .normalize()
      .multiplyScalar(0.0017 + 0.0021 * random(k, 29))
    tip
      .addScaledVector(n, -n.dot(tip))
      .normalize()
      .multiplyScalar(0.012 + 0.019 * random(k, 30))
      .addScaledVector(n, 0.004)
      .add(point)
    shade.fromBufferAttribute(dye, a).multiplyScalar(0.78 + 0.47 * random(k, 31))
    const j = p.length / 3
    point.addScaledVector(n, -0.002)
    for (const sign of [-1, 1]) {
      p.push(...point.clone().addScaledVector(side, sign).toArray())
      c.push(...shade.toArray())
    }
    p.push(...tip.toArray(), ...point.addScaledVector(n, 0.005).toArray())
    c.push(...shade.multiplyScalar(1.15).toArray(), ...shade.toArray())
    index.push(j, j + 1, j + 2, j, j + 2, j + 3, j + 1, j + 3, j + 2, j, j + 3, j + 1)
  }
  const fur = new T.BufferGeometry()
  fur.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  fur.setIndex(index)
  fur.computeVertexNormals()
  return m.ink(fur, (_x, _y, _z, i) => shade.fromArray(c, 3 * i))
}

function seatedBody(m) {
  const low = m.world.cpu
  // Horizontal sections give a single continuous arc from the rump to the neck.
  const rows = [
    [0.022, -0.202, -0.145, 0.025],
    [0.044, -0.289, -0.042, 0.117],
    [0.104, -0.359, 0.063, 0.161],
    [0.179, -0.393, 0.143, 0.187],
    [0.264, -0.404, 0.202, 0.207],
    [0.345, -0.374, 0.236, 0.202],
    [0.414, -0.318, 0.244, 0.187],
    [0.478, -0.244, 0.222, 0.164],
    [0.531, -0.167, 0.208, 0.14],
    [0.566, -0.096, 0.198, 0.115],
    [0.593, -0.013, 0.162, 0.088],
    [0.612, 0.068, 0.072, 0.002],
  ]
  const body = rings(
    m,
    rows.length,
    low ? 18 : 30,
    (i, t) => {
      const [y, back, front, width] = rows[i]
      return [(front + back + (front - back) * Math.sin(t)) / 2, y, width * Math.cos(t)]
    },
    coat
  )
  for (const g of [body, nap(m, body, low ? 155 : 760, -0.55)])
    bind(g, 0, 7, (_, h) => smooth(h, 0.116, 0.306))
  for (const d of sides) {
    const thigh = m.oval([-0.167, 0.195, 0.151 * d], [0.18, 0.173, 0.103], coat, [0, 0, 0.48], 19)
    nap(m, thigh, low ? 36 : 146, -0.44)
    sweep(
      m,
      [
        [0.059, 0.39, 0.09 * d, 0.06],
        [0.072, 0.285, 0.104 * d, 0.076, 0.061],
        [0.094, 0.18, 0.105 * d, 0.055, 0.044],
        [0.119, 0.093, 0.092 * d, 0.038],
        [0.132, 0.044, 0.092 * d, 0.032],
        [0.135, 0.023, 0.092 * d, 0.001],
      ],
      coat,
      low ? 9 : 15
    )
    for (const hind of [true, false]) {
      const z = d * (hind ? 0.181 : 0.092)
      const x = hind ? 0.014 : 0.19
      const pad = hind ? -0.121 : 0.159
      m.oval([pad, 0.045, z], [x - pad + 0.024, 0.045, hind ? 0.056 : 0.044], coat, [], 13)
      for (let k = -1; k <= 1; k++)
        m.oval([x + 0.016 - 0.008 * k * k, 0.024, z + k * 0.024], [0.038, 0.024, 0.018], 0x413c31, [], 9)
    }
  }
  const tail = m.shapes.length
  const bob = m.oval([-0.36, 0.104, 0], [0.054, 0.081, 0.043], coat, [0, 0, -0.38], 14)
  nap(m, bob, low ? 31 : 97, -0.31)
  assign(m, tail, 9)
}

function pinna(m, x, y, d) {
  // A cupped inner surface and its dark rim share the same cross-section.
  const rows = [
    [0.09, 0.022],
    [0.139, 0.026],
    [0.208, 0.035],
    [0.29, 0.041],
    [0.36, 0.037],
    [0.415, 0.029],
    [0.463, 0.014],
    [0.487, 0.001],
  ]
  const N = m.world.cpu ? 12 : 20
  const g = rings(
    m,
    rows.length,
    N,
    (i, t) => {
      const [h, r] = rows[i]
      const s = Math.sin(t),
        c = Math.cos(t)
      const depth = r * (s > 0 ? s * (0.974 - 0.805 * s * s) : 0.48 * s)
      return [
        x - 0.053 - (h - 0.09) * (0.133 + 0.079 * d) + depth,
        y + h - ((d > 0 ? 0.047 : 0) * i) / (rows.length - 1),
        d * (0.044 + (h - 0.09) * (d > 0 ? 0.319 : 0.093)) + r * c,
      ]
    },
    (u, v, w, i) => {
      const f = Math.sin((2 * Math.PI * i) / N)
      const pink = smooth(f, 0.36, 0.8) * pulse(v - y, 0.132, 0.218, 0.332, 0.446)
      return coat(u, v, w, i)
        .multiplyScalar(0.76)
        .lerp(color(0x895448), 0.84 * pink)
    }
  )
  bind(g, d < 0 ? 2 : 3, d < 0 ? 10 : 11, (_, h) => smooth(h - y, 0.25, 0.46))
}

function face(m, x, y) {
  const start = m.shapes.length
  const skull = sweep(
    m,
    [
      [x - 0.164, y - 0.009, 0, 0.003],
      [x - 0.129, y - 0.002, 0, 0.095, 0.078],
      [x - 0.081, y, 0, 0.128, 0.114],
      [x - 0.017, y, 0, 0.139, 0.134],
      [x + 0.04, y - 0.005, 0, 0.135, 0.138],
      [x + 0.092, y - 0.01, 0, 0.122, 0.122],
      [x + 0.147, y - 0.024, 0, 0.092, 0.1],
      [x + 0.201, y - 0.051, 0, 0.057, 0.068],
      [x + 0.234, y - 0.062, 0, 0.029, 0.032],
      [x + 0.239, y - 0.063, 0, 0.002],
    ],
    coat,
    m.world.cpu ? 16 : 28
  )
  nap(m, skull, m.world.cpu ? 40 : 177, -1)
  m.oval([x + 0.156, y - 0.113, 0], [0.074, 0.034, 0.063], 0x776952, [], 15)
  for (const d of sides) {
    pinna(m, x, y, d)
    m.curl(
      [
        [x + 0.049, y + 0.037, 0.128 * d],
        [x + 0.079, y + 0.056, 0.12 * d],
        [x + 0.122, y + 0.042, 0.099 * d],
        [x + 0.142, y + 0.023, 0.089 * d],
      ],
      [0.002, 0.009, 0.008, 0.001],
      0x5b503f,
      9,
      6
    )
    bind(
      m.oval([x + 0.09, y + 0.025, d * 0.114], [0.033, 0.029, 0.016], 0x654a30, [0, 0.39 * d, 0], 13),
      6
    )
    const cheek = m.shapes.length
    m.oval([x + 0.183, y - 0.083, 0.034 * d], [0.063, 0.044, 0.053], 0x615644, [], 16)
    for (let k = -2; k <= 2; k++) {
      const h = y - 0.085 + 0.007 * k
      m.curl(
        [
          [x + 0.207, h, 0.066 * d],
          [x + 0.224, h + 0.01 + 0.011 * k, 0.134 * d],
          [x + 0.188 + 0.021 * k, h - 0.012 + 0.02 * k, (0.215 + 0.038 * random(k, 4)) * d],
        ],
        [0.00135, 0.00086, 0.00016],
        k % 2 ? 0x89765d : 0xb1a285,
        7,
        4
      )
    }
    assign(m, cheek, d < 0 ? 12 : 13)
  }
  const nose = m.shapes.length
  m.oval([x + 0.238, y - 0.054, 0], [0.018, 0.016, 0.031], 0x53332a, [], 12)
  for (const d of sides)
    m.oval([x + 0.252, y - 0.054, d * 0.014], [0.004, 0.004, 0.008], 0x201917, [0.32 * d], 9)
  assign(m, nose, 8)
  assign(m, start, 1)
}

export function rabbitSentry(m, x, y) {
  // Keep both corneas and their highlights on the shared blinking joint.
  m.shapes = m.shapes.filter((g) => g.attributes.joints?.getX(0) === 6)
  seatedBody(m)
  face(m, x, y)
  const period = 12,
    at = 0.45,
    pitch = 1.54
  const turn = new T.Matrix4()
  return {
    voice: ['silk', 6.6, 0.167, period, pitch, 'brush'],
    voiceCue: [period, at],
    update(a, t, eye) {
      const { b, id } = a
      const cycle = Math.floor(t / period)
      const s = ((t % period) - at) * pitch * (0.975 + 0.05 * random(id, cycle))
      const rustle =
        cycle % 3 === 1
          ? 0.55 * pulse(s, 0.08, 0.21, 0.48, 0.69) + pulse(s, 0.8, 1.14, 1.23, 1.47)
          : pulse(s, 0.02, 0.24, 0.29, 0.393) + 0.46 * pulse(s, 0.405, 0.563, 0.598, 0.704)
      const still = pulse(s, 0.65, 1.33, 3.77, 5.45)
      const scent = pulse(t % period, 5.32, 5.98, 7.33, 8.61)
      const breath = Math.sin(t * 4.74 + 0.49 * Math.sin(1.72 * t)) * (1 - 0.78 * still)
      const sniff =
        (0.27 + 0.39 * scent + 0.57 * rustle) *
        (1 - still) *
        (0.5 + 0.5 * Math.sin(t * 23 + 2.4 * Math.sin(2.28 * t)))
      const gaze = eye ? alert(a, t, eye) : 0
      pivot(
        turn,
        b[0],
        [x - 0.123, y - 0.052, 0],
        0,
        gaze * 0.68,
        0.067 * rustle - 0.165 * scent,
        0,
        0.007 * breath + 0.019 * still
      )
      for (const j of [1, 2, 3, 6]) b[j].premultiply(turn)
      b[7]
        .makeScale(1 + 0.01 * breath, 1 + 0.014 * breath, 1 + 0.022 * breath)
        .setPosition(0, -0.002 * breath, 0)
      b[8].makeTranslation(0.003 * sniff, 0.009 * sniff, 0).premultiply(b[1])
      pivot(b[9], b[0], [-0.346, 0.137, 0], 0, 0.211 * rustle, -0.205 * rustle)
      for (const d of sides) {
        pivot(
          b[d < 0 ? 10 : 11],
          b[d < 0 ? 2 : 3],
          [x - 0.09, y + 0.25, d * 0.084],
          d * 0.072 * rustle,
          0,
          0.052 * breath - 0.157 * rustle
        )
        pivot(
          b[d < 0 ? 12 : 13],
          b[1],
          [x + 0.197, y - 0.089, d * 0.042],
          -d * 0.086 * sniff,
          d * 0.162 * sniff,
          0,
          0,
          0.003 * sniff
        )
      }
    },
  }
}
