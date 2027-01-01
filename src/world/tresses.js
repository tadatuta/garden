import { TAU, color, clamp } from '../paint.js'
import { rings, sweep, tone } from './sculpt.js'

const { sin, cos, exp, PI } = Math
const bell = (t) => exp(-t * t)

// A continuous layer of hair with the ridges in the direction of growth.
// The sides turn back above the ear. Each style has its own forehead,
// temple, nape and parting, also visible in views from above.
export function hair(m, h, k, length, hero, eden) {
  const long = length > 1.05,
    close = k === 3 && !hero
  const [part, high, temple, fringe, wave] = [
    [-0.02, 0.61, 0.08, 0.03, 0.11],
    [0.47, 0.47, 0.12, 0.14, 0.28],
    [-0.26, 0.66, 0.06, 0.03, 0.09],
    [0, 0.54, 0.08, 0.02, 0.04],
    [-0.42, 0.75, 0.15, 0.04, 0.14],
    [0.24, 0.69, 0.22, 0.02, 0.06],
  ][k]
  const hairline = eden
    ? [m.classic ? 0.921 : 0.984, m.classic ? 0.743 : 1.003, m.classic ? 0.916 : 1.014][k]
    : m.berry
      ? 1.011
      : high
  const rows = hero ? 45 : m.world?.cpu ? 25 : 34,
    n = hero ? 196 : m.world?.cpu ? 112 : 164
  const scalp = (f, a, thread = 0) => {
    const front = Math.max(0, cos(a)),
      back = Math.max(0, -cos(a))
    const templeLine = bell((Math.abs(a) - 1.12) / 0.24)
    const recede = temple * bell((Math.abs(a) - 0.76) / 0.38)
    const line =
      0.16 +
      front * (hairline - 0.16) -
      0.66 * back ** 0.95 -
      0.202 * templeLine +
      recede -
      (eden ? 0.016 : 0.042) * bell((a - part) / 0.16) -
      (eden ? fringe * 0.29 : fringe) * sin(4 * a + 0.66) * front +
      (eden ? 0.005 : 0.018) * sin(11 * a + 0.3)
    const rise = eden && !m.classic ? [0.132, 0.211, 0.083][k] * front * (1 - front) * 4 : 0
    const arc = Math.acos(clamp((line + rise - 0.14) / 0.94, -1, 1)) * f
    const b =
      a + wave * (sin(f * 4.4 + 2 * a) + 0.32 * sin(7 * f - a)) * (1 - f) * 1.58 + (1 - f) * part * 0.47
    const crest = sin(PI * f)
    const flow = close
      ? sin(25 * a + 4 * sin(15 * f)) * cos(32 * f + sin(21 * a))
      : cos(29 * a + sin(f * 5 + a * 7) * 0.71)
    const ridge = (0.018 * flow + 0.009 * sin(13 * a + f * 4)) * sin(arc)
    const split = close ? 0 : bell((a - part) / 0.042) * front
    const plume = 0.031 * crest * front * (1 + sin(3 * a + 0.82))
    // Taper the roots into the scalp. Facing the light the fair hair
    // of the central figure almost disappears over his brow.
    const feather = eden || m.berry ? front * clamp((f - 0.54) / 0.46) ** 2 : 0
    const thickness =
      0.07 + plume + ridge + thread - 0.016 * split * sin(arc) - feather * (0.104 + 0.005 * sin(31 * a))
    const r = sin(arc)
    const x = (0.684 + thickness) * r * sin(b)
    const z = -0.057 + (0.789 + thickness) * r * cos(b)
    return [x, 0.14 + (0.893 + thickness * sin(arc) + 0.052 * (1 - sin(arc))) * cos(arc), z]
  }
  const pigment = color(h)
  rings(
    m,
    rows,
    n,
    (j, t) => {
      const a = t > PI ? t - TAU : t
      const p = scalp(1 - Math.max(0, j - 1) / (rows - 2), a)
      if (!j) {
        p[0] *= 0.84
        p[2] *= 0.85
        p[1] *= 0.98
      }
      return p
    },
    (x, y, z, i) => {
      const a = ((i % n) * TAU) / n,
        f = 1 - Math.max(0, Math.floor(i / n) - 1) / (rows - 2)
      const warm = eden ? [0xdeb77d, 0x966839, 0xe0b454][k] : h
      const root = eden ? (k === 0 ? 0.91 : 0.61) * clamp(cos(a)) * f ** 2 : 0
      return pigment
        .clone()
        .lerp(color(warm), root)
        .lerp(
          color(eden && k === 0 ? 0xd89e7a : 0xefe0bc),
          eden && !m.classic ? [0.83, 0.14, 0.58][k] * clamp(cos(a)) * f ** 3 : 0
        )
        .multiplyScalar(
          0.92 +
            0.13 * y +
            0.13 * sin(29 * a + sin(f * 5 + a * 7) * 0.71) +
            0.08 * cos(11 * a + f * 2) +
            0.09 * cos(37 * a + 3 * f)
        )
    }
  )
  const filaments = hero ? 117 : m.world?.cpu ? 54 : 84
  for (let j = 0; j < filaments; j++) {
    const a = -PI + (TAU * (j + 0.36 + 0.28 * sin(1.37 * j))) / filaments
    const path = Array.from({ length: 17 }, (_, i) => {
      const f = 0.12 + ((0.87 + 0.027 * sin(j * 8.7)) * i) / 16
      return scalp(f, a + 0.014 * cos(j + f * 9), 0.006)
    })
    m.curl(path, [0.001, 0.004, 0.006, 0.005, 0.002, 0.0002], tone(h, 1.13 + 0.32 * sin(j * 2.17)), 26, 4)
  }
  if (eden) {
    // A loose loop breaks the contour over Adam's temple. Its tip
    // returns into the swept lock above the visible eyebrow.
    if (k === 1)
      for (let i = 0; i < 11; i++) {
        const path = Array.from({ length: 32 }, (_, j) => {
          const t = j / 31,
            a = t * 7.58 + i * 0.28
          const lift = sin(PI * t)
          return [
            -0.245 - 0.19 * t + 0.059 * cos(a),
            0.882 + 0.141 * lift + 0.118 * sin(a) + 0.006 * i,
            0.223 + 0.169 * t + 0.112 * cos(a) + 0.008 * i,
          ]
        })
        m.curl(path, [0.002, 0.008, 0.005, 0.003, 0.0004], tone(h, 0.89 + 0.32 * cos(i * 2)), 32, 5)
      }
    // Uneven fine tips on the parting, then short arcs at both temples.
    for (let j = 0; j < 86; j++) {
      const a = (j - 42.5) * 0.031
      const curl = k === 1 ? 0.089 : 0.039
      const path = Array.from({ length: 12 }, (_, i) => {
        const t = i / 11
        const f = 0.76 + t * (0.246 + 0.041 * sin(j * 6.74))
        const bend = curl * sin(5 * t - j * 0.31) * t
        return scalp(f, a + bend, 0.011 + 0.014 * sin(PI * t) - (m.classic ? 0 : 0.067 * t ** 3))
      })
      const dye = pigment
        .clone()
        .lerp(color(k === 0 ? 0xdec38c : 0xe3bb61), (k === 0 ? 0.43 : 0.22) + 0.19 * cos(2.4 * j))
      m.curl(path, [0.001, 0.006, 0.005, 0.0004], () => dye, 13, 4)
    }
  }
  if (m.berry) {
    for (const side of [-1, 1]) {
      for (let j = 0; j < 9; j++) {
        const root = scalp(0.94, side * (1.17 + 0.057 * j))
        const path = Array.from({ length: 46 }, (_, i) => {
          const t = i / 45
          const curl = t * (12.2 + 0.33 * j) + 0.68 * j
          const r = t * (0.128 + 0.022 * cos(3.8 * j))
          return [
            root[0] + side * (0.127 * sin(t * PI) + r * cos(curl) - 0.074 * t ** 3),
            root[1] - t * (0.91 + 0.041 * j) + r * sin(curl),
            root[2] - t * 0.134 + 0.68 * r * sin(curl + 0.64),
          ]
        })
        m.curl(
          path,
          [0.004, 0.012, 0.014, 0.008, 0.0004],
          tone(j % 3 ? h : 0x987037, 1.12 + 0.51 * cos(2.4 * j)),
          48,
          5
        )
      }
    }
  }
  if (close) {
    // Overlapping arcs, each sunk into the cap at both ends.
    for (let j = 0; j < 332; j++) {
      const a = ((j * 2.39996) % TAU) - PI,
        f = Math.sqrt((j + 1) / 332)
      const arc = Array.from({ length: 8 }, (_, i) => {
        const t = i / 7
        return scalp(
          f + 0.048 * sin(t * 5.5 + j),
          a + (0.076 * cos(t * 5.5 + j)) / (0.25 + f),
          0.034 * sin(t * PI)
        )
      })
      m.curl(arc, [0.007, 0.031, 0.036, 0.028, 0.006], tone(h, 0.94 + 0.28 * sin(j * 3.87)), 10, 6)
    }
    return
  }
  // On the temples stray fine hairs break up the silhouette where the
  // swept hairline meets the longer locks.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 12; j++) {
      const a = side * (0.51 + 0.071 * j)
      const strand = Array.from({ length: 11 }, (_, i) => {
        const t = i / 10
        const [x, y, z] = scalp(0.64 + 0.352 * t, a - 0.093 * side * Math.sin(PI * t), 0.003)
        const drop = t ** 4 * (0.074 + (j / 11) ** 3 * 0.154 + 0.033 * sin(8 * j + side))
        return [x + side * drop * 0.119, y - drop, z - 0.061 * drop]
      })
      m.curl(
        strand,
        [0.0003, 0.008, 0.012, 0.008, 0.001],
        tone(h, 0.89 + 0.27 * cos(4 * j + side)),
        19,
        5
      )
    }
  }
  // Locks start inside the cap. Their cross-sections flatten towards the
  // tips and follow a common wave with a different phase on each side.
  const count = hero ? 54 : m.world?.cpu ? 32 : 42
  const start = m.berry ? 1.28 : long ? 1.04 : k === 5 ? 1.78 : k === 4 ? 1.68 : 1.44
  for (let i = 0; i < count; i++) {
    const a = start + ((TAU - 2 * start) * i) / (count - 1),
      d = a < PI ? 1 : -1
    const s = sin(a),
      c = cos(a),
      phase = i * 2.17 + 1.2 * d
    const len = length * (0.91 + 0.09 * cos(phase)) + (long ? 0.23 : 0.105) * sin(phase * 2)
    const wave = m.berry ? 0.092 : long ? 0.058 : 0.049
    const root = scalp(0.77, a > PI ? a - TAU : a)
    const path = Array.from({ length: hero ? 39 : 24 }, (_, j) => {
      const t = j / (hero ? 38 : 23),
        bend = sin(t * PI)
      const curl = t * (k === 2 ? 14 : 10) + 0.75 * sin(i) + d * 2.5
      // Round the temple over the ear and taper individual locks over
      // several rings, so the ends read as strokes in silhouette.
      const crown = long ? 0.019 * bell((t - 0.16) / 0.11) * bell(c / 0.31) : 0
      const taper = long ? clamp((1 - t) / (0.146 + 0.03 * cos(phase))) : 1
      const r = (0.016 + 0.062 * sin(PI * t ** 0.74) ** 0.53 + 0.022 * bend + crown) * taper
      // The strawberry sitter has fine pale curls tucked behind the
      // jaw. Turn the tips back into the nape instead of flaring out.
      const radius =
        (m.berry ? 0.667 - 0.162 * t : 0.746) +
        0.049 * bend -
        0.092 * t +
        wave * sin(curl) +
        0.049 * cos(phase + t * 7)
      const x = s * radius + 0.054 * t * sin(curl + phase)
      const z = -0.073 + c * (radius + 0.098) + 0.047 * t * cos(curl + phase) - (long ? 0.38 : 0.08) * t
      const bottom = long ? -0.52 - len : -0.27 - len + 0.28 * Math.abs(s)
      const v = clamp(0.08 + t * 3.8)
      return [
        root[0] + v * (x - root[0]),
        root[1] + (bottom - root[1]) * t + 0.026 * sin(phase + 7 * t),
        root[2] + v * (z - root[2]),
        r,
        r * 0.82,
      ]
    })
    path.at(-1)[3] = path.at(-1)[4] = 0.001
    const shade = tone(h, 0.96 + 0.14 * sin(phase))()
    sweep(
      m,
      path,
      (x, y, z, q) =>
        shade.clone().multiplyScalar(0.94 + 0.11 * cos((q * TAU) / 9) + 0.07 * sin(7 * y + phase)),
      9,
      [s, 0, c]
    )
    for (const side of [-1, 1]) {
      const tips = path.map(([x, y, z, r], j) => {
        const turn = a + side * 0.54 + 0.46 * sin(j * 0.44 + i)
        return [x + r * sin(turn), y - 0.031 * (j / path.length) ** 4, z + r * cos(turn)]
      })
      m.curl(
        tips,
        [0.001, 0.007, 0.009, 0.008, 0.004, 0.0004],
        tone(h, 1.22 + 0.21 * cos(i + side)),
        long ? 42 : 26,
        5
      )
    }
  }
}
