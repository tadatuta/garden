import { DynamicDrawUsage } from 'three'
import { mount, resonator } from './chorus.js'
import { Model, gold, cream, brown, ink, ivory } from './art.js'
import { sweep } from './sculpt.js'
import { color, TAU } from '../paint.js'
import { radial } from '../forms.js'

// Honey-coloured wood, split along the length of the sounding box.
const maple = (x, y, z) =>
  color(0xd6993e).multiplyScalar(
    0.92 +
      0.069 * Math.sin(64 * x - 11 * y + 5 * z + Math.sin(3 * y)) +
      0.057 * Math.cos(103 * z + 3 * y) +
      0.055 * Math.sin(3 * x + y)
  )
const edge = 0xfad176,
  patina = 0x704123
// The upper hand bears on two strings, the lower on a single short one.
// Coordinates in the frame, measured on the flexed fingers and sacrum.
// Flat bearing zones leave the knuckles room to close without clipping.
const bears = {
  7: [
    [4.9, 5.27, 0.038],
    [7.39, 7.68, 0.055],
  ],
  8: [
    [4.9, 5.27, 0.047],
    [7.39, 7.68, 0.044],
  ],
  20: [[6.51, 6.84, 0.092]],
}

function courseProfile(g, contacts) {
  const { tubularSegments: n, radialSegments: k } = g.parameters
  const p = g.attributes.position
  const pins = [[p.getY(0), p.getY(0), 0], ...contacts, [p.getY(n * (k + 1)), p.getY(n * (k + 1)), 0]]
  const mode = new Float32Array(n + 1)
  const weight = new Float32Array(n + 1)
  let segment = 0
  for (let j = 1; j < n; j++) {
    const first = j * (k + 1)
    const y = p.getY(first)
    while (segment + 2 < pins.length && y > pins[segment + 1][1]) segment++
    const [, a, r] = pins[segment],
      [b, , s] = pins[segment + 1]
    const f = Math.min(1, (y - a) / (b - a))
    const z = r + (s - r) * f
    for (let i = first; i < first + k + 1; i++) p.setZ(i, p.getZ(i) + z)
    weight[j] = segment === contacts.length ? 1 - f : segment === contacts.length - 1 ? f : 0
    mode[j] = Math.sin(Math.PI * f) * Math.min(1, (b - a) * 0.41)
  }
  return { mode, weight }
}

// Each course bends between two fixed pins. Keep the small dynamic buffer
// separate from the carved body, and restore its rest pose when the note dies.
export function strings(w, name, parent, point, courses, amplitude) {
  const source = resonator(w, name, parent, point)
  const m = new Model(w, 1459, 729, 'Струны · ' + parent.name)
  const spans = courses.map(([start, end, r, c], i) => {
    const contact = name === 'harp' && bears[i]
    const g = m.curl([start, end], [r, r], c, contact ? 64 : 10, 6)
    const { tubularSegments: n, radialSegments: k } = g.parameters
    return {
      n,
      stride: 3 * (k + 1),
      ...(contact
        ? courseProfile(g, contact)
        : { mode: Float32Array.from({ length: n + 1 }, (_, j) => Math.sin((Math.PI * j) / n)) }),
    }
  })
  const strings = mount(m, parent, [0, 0, 0])
  const positions = strings.geometry.attributes.position.setUsage(DynamicDrawUsage)
  const rest = positions.array.slice()
  // Fingertip displacement in the depth direction is independent of the
  // sound-driven lateral vibration. Do not move either bridge or the hip.
  if (name === 'harp') {
    let from = 0
    const bends = []
    for (const [i, span] of spans.entries()) {
      if (span.weight) bends.push({ ...span, from, i })
      from += span.stride * (span.n + 1)
    }
    source.press = (upper, lower) => {
      for (const { i, from, n, stride, weight } of bends) {
        const delta = i === 20 ? 0.16 * (lower - 0.85) : 0.164 * (upper - 0.45)
        for (let j = 1; j < n; j++) {
          if (!weight[j]) continue
          for (let k = from + j * stride + 2; k < from + (j + 1) * stride; k += 3)
            positions.array[k] = rest[k] + weight[j] * delta
        }
      }
      positions.needsUpdate = true
    }
  }
  let still = true
  w.animate.push((t) => {
    const power = source.vibration
    if (still && !power) return
    still = !power
    let a = 0
    for (let i = 0; i < spans.length; i++) {
      const { n, stride, mode } = spans[i]
      const wave = amplitude * power * Math.sin(t * (24 + i * 0.62) + i * 1.76)
      for (let j = 1; j < n; j++) {
        const offset = wave * mode[j]
        for (let k = a + j * stride; k < a + (j + 1) * stride; k += 3)
          positions.array[k] = rest[k] + offset
      }
      a += stride * (n + 1)
    }
    positions.needsUpdate = true
  })
  return strings
}

export function harp(w) {
  const m = new Model(w, 1459, 729, 'Арфа · золочёная рама')
  // The flared resonator and the long raking forepillar meet in a shoe.
  const box = [
    [-2.37, -0.26, 0, 0.041, 0.078],
    [-2.26, -0.09, 0, 0.43, 0.66],
    [-2.17, 0.35, 0, 0.53, 0.69],
    [-2.12, 1.37, 0, 0.52, 0.618],
    [-2.07, 2.97, 0, 0.424, 0.553],
    [-1.93, 4.5, 0, 0.349, 0.485],
    [-1.64, 6.78, 0, 0.281, 0.391],
    [-1.28, 8.11, 0, 0.316, 0.344],
    [-1.06, 8.68, 0, 0.252, 0.241],
    [-0.77, 9.03, 0, 0.16, 0.181],
    [-0.49, 9.28, 0, 0.002, 0.002],
  ]
  sweep(m, box, maple, 28)
  const foot = (x) =>
    0.24 + 1.19 * (x + 2.18) + 0.059 * (x + 2.18) ** 2 - 0.195 * Math.exp(-(((x - 2.03) / 0.7) ** 2))
  const arch = (x) =>
    7.81 + 0.135 * (x - 0.71) ** 2 - 0.14 * Math.cos(x * 1.79) + 0.16 * Math.exp(-((x / 0.7) ** 2))
  const post = Array.from({ length: 26 }, (_, j) => {
    const t = j / 25,
      x = -2.21 + t * 4.8
    return [x, foot(x), 0, 0.37 - 0.163 * t, 0.415 - 0.168 * t]
  })
  post.push(
    [2.72, 7.8, 0, 0.216, 0.244],
    [2.67, 8.12, 0, 0.191, 0.241],
    [2.48, 8.45, 0, 0.158, 0.192],
    [2.31, 8.69, 0, 0.004, 0.005]
  )
  sweep(m, post, maple, 22)
  const neck = Array.from({ length: 39 }, (_, j) => {
    const x = -1.42 + (4.02 * j) / 38
    return [x, arch(x), 0, 0.225 + 0.122 * Math.exp(-((x + 1.19) ** 2) * 6), 0.216]
  })
  sweep(m, neck, maple, 22)
  for (const sign of [-1, 1]) {
    for (const [i, rail] of [post, neck, box].entries()) {
      for (const q of [-0.68, 0.67]) {
        const points = rail.map(([x, y, z, r, d]) => [
          x + (i !== 1 ? q * r : 0),
          y + (i === 1 ? q * r : i === 0 ? -q * r * 0.62 : 0),
          sign * d * 0.74,
        ])
        m.curl(
          points,
          points.map((_, k) => (k === 0 || k === points.length - 1 ? 0.004 : 0.026)),
          q > 0 ? edge : patina,
          64,
          7
        )
      }
    }
    for (let j = 0; j < 14; j++) {
      const x = -1.88 + 0.31 * j
      const z = sign * (0.392 - 0.032 * (x + 1.88))
      m.oval([x, foot(x), z], [0.098, 0.052, 0.037], patina, [0, 0, 0.97], 11)
      m.oval([x, foot(x), z + sign * 0.028], [0.073, 0.031, 0.022], edge, [0, 0, 0.97], 10)
    }
    for (const j of [2, 4, 6]) {
      const [x, y, , r, d] = box[j]
      m.oval([x, y, sign * d], [r * 0.476, r * 0.782, 0.024], ink, [0, 0, -0.11], 17)
      for (let i = -2; i <= 2; i++)
        m.rod(
          [x + i * 0.056 - 0.029, y - r * 0.58, sign * (d + 0.026)],
          [x + i * 0.056 + 0.029, y + r * 0.58, sign * (d + 0.026)],
          0.012,
          0.012,
          gold,
          6
        )
    }
  }
  const courses = []
  // Every string terminates at a tuning pin and a ferrule on the pillar.
  for (let i = 0; i < 23; i++) {
    const x = -1.127 + i * 0.154,
      y = arch(x),
      bottom = foot(x)
    const c = i % 7 === 2 ? 0xba6443 : i % 7 === 5 ? 0x698583 : cream
    courses.push([[x, bottom + 0.38, 0], [x, y, 0], 0.024 - i * 0.00017, c])
    m.rod([x, y, -0.313], [x, y, 0.295], 0.034, 0.041, patina, 8)
    for (const side of [-1, 1]) {
      m.oval([x, y, 0.295 * side], [0.057, 0.058, 0.049], edge, [], 11)
      m.box([x, y + 0.035, side * 0.351], [0.054, 0.145, 0.057], brown, [0, 0, 0.7 * Math.sin(i)])
    }
    m.rod([x, bottom + 0.12, 0], [x, bottom + 0.42, 0], 0.036, 0.029, 0x97592a, 7)
  }
  strings(w, 'harp', m.place(1.1, 0.35, 1.84), [0, 4.5, 0], courses, 0.047)
}

export function stringsAndKeys(m) {
  // The keyboard runs down the left of a closed key chest. The two
  // right-hand openings frame the arms and the upper left holds the coif.
  const pear = (x, y, z) =>
    color(0xe1aa69).multiplyScalar(
      0.95 +
        0.087 * Math.sin(x * 1.1 + y * 0.13 + Math.sin(0.26 * y)) +
        0.051 * Math.cos(x * 2.8 - z * 1.3)
    )
  const panel = (x, y, z, w, h, d, paint) => {
    m.box(m.p(x, y, z), [w, h, d], paint)
    m.rod(
      m.p(x - w * 0.5, y + h * 0.5, z + d * 0.5),
      m.p(x + w * 0.5, y + h * 0.5, z + d * 0.5),
      0.26,
      0.26,
      patina
    )
    m.rod(
      m.p(x - w * 0.5, y - h * 0.5, z + d * 0.5),
      m.p(x + w * 0.5, y - h * 0.5, z + d * 0.5),
      0.28,
      0.28,
      edge
    )
  }
  // A shallow curved wheel cover, with the channel and strings visible
  // above it. Keep the bottom edge above the hood and the upper arm.
  for (let j = -3; j <= 3; j++) {
    const x = 1541 + j * 1.02
    m.rod(m.p(x, 580, 16), m.p(x, 614, 22), 0.125, 0.125, ivory, 6)
    m.oval(m.p(x, 583 + Math.abs(j), 17), [0.36, 0.59, 0.62], brown)
  }
  panel(1541, 600, 19.4, 36, 16.2, 11, pear)
  for (const d of [-1, 1]) {
    m.rod(m.p(1541 + d * 17, 592, 25), m.p(1541 + d * 17, 608, 25), 0.65, 0.64, patina)
    m.rod(m.p(1541 + d * 16, 592, 25), m.p(1541 + d * 16, 608, 25), 0.25, 0.25, edge)
  }
  // Strips of changing width catch the firelight on the bowed lid.
  for (let i = -8; i <= 8; i++) {
    const a = i * 0.081
    m.box(m.p(1541 + 25 * Math.sin(a), 600, 5 + 22 * Math.cos(a)), [2.22, 16.2, 2], pear, [0, a, 0])
  }
  // Carve both arm openings into the right stile. The moving elbows
  // clear even the front lip, where the key box is deepest.
  m.box(m.p(1538, 666.5, 19.5), [11.4, 117, 10.1], pear)
  for (const [top, base] of [
    [608, 620],
    [628.2, 640.6],
    [649.4, 725],
  ]) {
    panel(1546.7, (top + base) / 2, 19.5, 6, base - top, 10.1, pear)
    m.rod(m.p(1549.4, top, 24.5), m.p(1549.4, base, 24.5), 0.35, 0.31, patina)
    m.rod(m.p(1548.84, top, 24.5), m.p(1548.84, base, 24.5), 0.19, 0.18, edge)
  }
  m.rod(m.p(1532.61, 608, 24.5), m.p(1532.61, 725, 24.5), 0.35, 0.31, patina)
  m.rod(m.p(1533.17, 608, 24.5), m.p(1533.17, 725, 24.5), 0.19, 0.18, edge)
  for (const d of [-1, 1]) {
    for (const y of [612, 637, 690, 721])
      m.oval(m.p(1541 + d * 6.75, y, 24.56), [0.43, 0.43, 0.14], brown)
  }
  for (const [x, y, rx, ry] of [
    [1524, 626.4, 7.2, 6.6],
    [1549, 624.2, 6, 4.1],
    [1549, 645, 6, 4.25],
  ])
    m.oval(m.p(x, y, 17.8), [rx, ry, 1.39], 0x301d13, [], 28)
  for (let j = 0; j < 11; j++) {
    const y = 636 + 6.71 * j
    m.rod(m.p(1524, y, 21), m.p(1533, y, 21), 1.03, 1.04, patina, 8)
    panel(1527.9, y, 21.5, 8.46, 5.61, 5.4, j % 3 === 0 ? 0xce9659 : 0xd6a365)
    m.rod(m.p(1524, y - 2.46, 24.12), m.p(1524, y + 2.46, 24.12), 0.36, 0.34, edge)
  }
  for (const r of [9, 13.4, 16.4])
    m.ring(m.p(1543, 747, 10), r, 1.08, r === 13.4 ? patina : edge, [0, 0, 0])
  m.rod(m.p(1543, 747, 10), m.p(1543, 747, 18), 2.71, 2, ink)
}
export function crank(w, body) {
  const source = resonator(w, 'wheel', body, [3, 16, 18])
  const handle = new Model(w, 1540, 758, 'Рукоятка лиры')
  handle.rod([0, 0, 0], [11, -10, 1], 1.43, 1.34, gold)
  handle.rod([11, -10, 1], [11, -10, 13], 2.19, 2.51, brown)
  for (const z of [2, 11]) handle.ring([11, -10, z], 2.31, 0.32, cream, [0, 0, 0], 15)
  const arm = mount(handle, source, [0, 0, 0])
  w.animate.push((t) => {
    arm.rotation.z = -1.37 * t + 0.14 * Math.sin(t * 2.3) - 0.17 * source.vibration
  })
}

export function rose(b) {
  // Pierced rosette on both courses of the lute soundboard.
  for (const r of [0.533, 0.431, 0.368, 0.092]) b.ring([0.23, 2.76, 1.428], r, 0.016, edge, [0, 0, 0])
  radial(12, (x, y, a) => {
    const p = (r, t) => [
      0.23 + r * Math.sin(a + t),
      2.76 + r * Math.cos(a + t),
      1.443 + 0.007 * Math.cos(a * 6),
    ]
    b.curl(
      [p(0.08, 0), p(0.23, 0.196), p(0.44, 0.01), p(0.23, -0.196), p(0.08, 0)],
      [0.013, 0.023, 0.015, 0.019, 0.013],
      gold,
      15,
      5
    )
  })
  for (let i = 0; i < 12; i++) {
    const y = 4.72 + 3.1 * (1 - Math.exp(-i * 0.12)),
      x = 1.42 + 0.305 * (y - 6.39)
    b.rod([x - 0.26, y + 0.08, 1.372], [x + 0.26, y - 0.08, 1.372], 0.018, 0.02, ivory, 6)
  }
  b.box([-0.28, 0.91, 1.428], [1.08, 0.18, 0.136], ink, [0, 0, -0.23])
  for (let i = 0; i < 8; i++) {
    const p = (a) => [
      1.54 * Math.sin(a) + 0.48 * Math.cos(a),
      2.16 + 2.31 * Math.cos(a) - 0.353 * Math.sin(a),
      1.2,
    ]
    const pts = Array.from({ length: 9 }, (_, j) => p(((i + j / 8) * TAU) / 8))
    b.curl(
      pts,
      pts.map(() => 0.021),
      edge,
      16,
      6
    )
  }
}
