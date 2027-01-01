import { Color, MathUtils } from 'three'

const { smoothstep } = MathUtils
const bell = (x, w) => Math.exp(-((x / w) ** 2))

// Iris offset from the midline of each socket (cm), brow rise at the
// inner and outer corners, and native mandible travel at each breath.
const studies = {
  // The two profiles nearly touch in the glass. She lowers her eyes,
  // while his pupils rise towards her and his mouth remains ajar.
  dew: {
    closed: true,
    brow: [0.74, 0.3],
    ink: 0xc19a62,
    nose: 0.16,
    jawline: 0.115,
    lip: 0.11,
    rouge: 0.71,
  },
  lover: {
    gaze: [-0.39, 165.01],
    lid: 0.74,
    brow: [0.22, -0.13],
    ink: 0x82633f,
    nose: 0.73,
    jawline: 0.02,
    lip: 0.05,
    jaw: [3.4, 4.7],
    rouge: 0.52,
  },
  witness: {
    gaze: [-0.6, 164.91],
    lid: 0.92,
    brow: [0.48, -0.38],
    ink: 0x4a311f,
    nose: 0.77,
    jawline: 0.14,
    lip: 0.18,
    rouge: 0.13,
  },
  cave: {
    gaze: [-0.42, 165.11],
    lid: 0.72,
    brow: [0.47, 0.21],
    ink: 0xb49769,
    nose: 0.27,
    jawline: 0.11,
    lip: 0.19,
    rouge: 0.45,
  },
  meadow: {
    gaze: [0.41, 165.08],
    lid: 0.62,
    brow: [0.69, 0.14],
    ink: 0xa8824c,
    nose: 0.18,
    jawline: 0.12,
    lip: -0.07,
    jaw: [2.2, 3.1],
    rouge: 0.72,
  },
  berry: {
    gaze: [-0.34, 164.61],
    lid: 0.64,
    brow: [0.01, 0.36],
    ink: 0x865032,
    nose: 0.51,
    jawline: 0.09,
    lip: 0.16,
    rouge: 0.36,
  },
  heron: {
    closed: true,
    brow: [0.69, 0.26],
    ink: 0xb0915a,
    nose: 0.31,
    jawline: 0.1,
    lip: 0.05,
    rouge: 0.82,
  },
  profile: {
    gaze: [0.48, 164.85],
    lid: 0.44,
    brow: [0.28, 0.37],
    ink: 0xad8a4a,
    nose: 0.47,
    jawline: 0.12,
    lip: 0.04,
    rouge: 0.48,
  },
  peacock: {
    gaze: [0.33, 165.17],
    lid: 0.65,
    brow: [0.19, 0.09],
    ink: 0x241718,
    nose: 0.12,
    jawline: 0.04,
    lip: 0.13,
    rouge: 0.22,
  },

  sun: {
    gaze: [0.18, 164.85],
    lid: 0.74,
    brow: [0.2, 0.07],
    ink: 0x9e7541,
    nose: 0.28,
    jawline: 0.09,
    lip: 0.16,
  },
  rest: { closed: true, brow: [0.36, 0.23], ink: 0xb48851, nose: 0.12, jawline: 0.06, lip: 0.08 },
  glance: {
    gaze: [-0.48, 164.94],
    lid: 0.77,
    brow: [-0.24, 0.02],
    ink: 0x765033,
    nose: 0.45,
    jawline: 0.04,
    lip: 0.1,
  },
  turn: {
    gaze: [0.55, 164.97],
    lid: 0.84,
    brow: [0.11, 0.02],
    ink: 0x5b4028,
    nose: 0.34,
    jawline: 0.06,
    lip: 0.03,
    jaw: [1, 2],
  },
  follow: {
    gaze: [-0.12, 165.16],
    lid: 0.85,
    brow: [0.49, 0.18],
    ink: 0x815736,
    nose: 0.5,
    jawline: 0.1,
    lip: 0.06,
    jaw: [2.4, 4.8],
  },
  tree: {
    gaze: [-0.58, 164.8],
    lid: 0.45,
    brow: [-0.72, -0.56],
    ink: 0x62523e,
    nose: 0.71,
    jawline: 0.08,
    lip: 0.24,
  },
  debtor: {
    gaze: [0.56, 165.02],
    lid: 0.82,
    brow: [0.53, -0.34],
    ink: 0x493325,
    nose: 0.67,
    jawline: 0.17,
    lip: -0.055,
    jaw: [1.6, 2.6],
  },
  vanity: {
    closed: true,
    brow: [0.38, 0.48],
    ink: 0x91603b,
    nose: 0.25,
    jawline: 0.08,
    lip: -0.12,
    jaw: [1, 2],
  },
  blind: {
    blind: true,
    brow: [0.36, -0.51],
    ink: 0x231a15,
    nose: 0.82,
    jawline: 0.11,
    lip: -0.31,
    jaw: [6, 10],
  },
  chorus: {
    closed: true,
    brow: [0.06, -0.58],
    ink: 0x664528,
    nose: 0.36,
    jawline: 0.11,
    lip: -0.18,
    jaw: [9, 17],
  },
  cry: {
    gaze: [-0.13, 165.32],
    brow: [0.79, -0.5],
    ink: 0x543622,
    nose: 0.29,
    jawline: 0.04,
    lip: -0.32,
    jaw: [13, 20],
  },
  bent: {
    closed: true,
    brow: [-0.6, 0.22],
    ink: 0x5e492e,
    nose: 0.44,
    jawline: 0.05,
    lip: -0.25,
    jaw: [3, 4],
  },
  letter: {
    gaze: [-0.62, 164.62],
    lid: 0.7,
    brow: [-0.41, 0.14],
    ink: 0x392a1d,
    nose: 0.51,
    jawline: 0.1,
    lip: -0.09,
  },
  watch: {
    gaze: [0.37, 164.93],
    lid: 0.78,
    brow: [-0.36, 0.13],
    ink: 0x4e301e,
    nose: 0.28,
    jawline: 0.03,
    lip: -0.11,
  },
  dread: {
    gaze: [-0.26, 165.21],
    lid: 0.94,
    brow: [0.57, -0.35],
    ink: 0x725335,
    nose: 0.38,
    jawline: 0.11,
    lip: -0.22,
    jaw: [2, 6],
  },
}

export function study(spec, id, daylight = false) {
  if (spec.demon || spec.customHead) return
  const expression = {
    sing: 'chorus',
    despair: 'bent',
    guard: 'watch',
    plead: 'dread',
    hang: 'bent',
    prone: 'bent',
  }
  spec.portrait ??=
    expression[spec.pose] ??
    (spec.female ? 'vanity' : ['watch', 'dread', undefined, 'bent', 'letter'][id % 5])
  const portrait = studies[spec.portrait]
  if (portrait?.jaw) spec.jaw = portrait.jaw
  return portrait && { ...portrait, name: spec.portrait, reshape, daylight, female: spec.female }
}

// Sculpt the continuous SOMA surface before binding the lids to the
// triangle surface. Work in the undeformed head's anatomical coordinates.
function reshape(p, points, colors) {
  const wash = new Color(),
    tint = new Color()
  const tree = p.name === 'tree',
    singer = p.name === 'chorus'
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i],
      a = Math.abs(x),
      y = points[i + 1],
      z = points[i + 2]
    if (y < 151 || a > 12) continue
    // The ivory platter takes the place of the crown.
    if (tree && y > 167) points[i + 1] = 167 + 2.4 * Math.tanh((y - 167) / 2.4)
    const front = smoothstep(z, 1, 6) * smoothstep(y, 151, 154)
    if (!front) continue
    const eyes = bell(a - 3.12, 1.98) * front
    const lid = eyes * bell(Math.max(0, Math.abs(y - 164.84) - 0.76), 1.18)
    const nose = bell(a, 1.58) * bell(y - 162, 2.13) * front
    const crease = bell(a - 4.44, 1.95) * bell(y - 159.65, 2.51) * front
    const chin = bell(y - 155.36, 3.61) * front
    const mouth = bell(a, 2.98) * bell(y - 158.28, 1.39) * front
    points[i] *= 1 - p.jawline * chin - 0.16 * nose - (singer ? 0.21 : tree ? -0.14 : 0.05) * mouth
    points[i + 1] +=
      ((p.lid ?? 1) - 1) * (y - 164.84) * lid -
      0.72 * p.nose * nose -
      0.56 * chin +
      p.lip * mouth * a * a * 0.39
    points[i + 2] +=
      p.nose * (nose + 0.55 * bell(a, 1.1) * bell(y - 164.2, 2.16) * front) - 0.25 * crease + 0.12 * chin
    wash.fromArray(colors, i)
    const glaze = (c, f) => wash.lerp(tint.setHex(c), f)
    if (tree) glaze(0xe4dbbc, 0.49 * front)
    glaze(0x643d2c, 0.31 * crease + 0.52 * eyes * bell(y - 165.99, 0.71))
    glaze(0x855c42, 0.42 * eyes * bell(y - 163.53 + 0.095 * (a - 3.4) ** 2, 0.27))
    glaze(0x563326, 0.64 * bell(a - 1, 0.48) * bell(y - 160.65, 0.31) * front)
    glaze(0x51281d, 0.71 * bell(a - 2.17, 0.6) * bell(y - 158.12, 0.38) * front)
    if (p.daylight) {
      // A high temple and a small mouth in the oval faces by the pool.
      // Keep the native lid loops together, including at the inner corner.
      const rounded = p.female && !p.closed
      const cheek = bell(a - 4.45, 2.15) * bell(y - 161.1, 2.42) * front
      const forehead = front * bell(y - 168.45, 3.18)
      const temple = smoothstep(a, 5.7, 8.4) * front
      if (rounded) {
        points[i] *= 1 - 0.145 * mouth - 0.04 * chin - 0.053 * nose
        points[i + 1] += 0.58 * chin - 0.16 * nose
        points[i + 2] += 0.38 * cheek + 0.34 * forehead - 0.56 * chin - 0.32 * mouth - 0.45 * nose
      }
      if (p.name === 'witness') {
        points[i + 2] += 0.37 * bell(a, 1.21) * bell(y - 163.67, 2.26) * front - 0.38 * chin
        points[i + 1] += 0.048 * x * mouth
      }
      const vermilion = p.rouge ?? (p.female ? 0.43 : 0.22)
      const rim = y - 157.91 + 0.13 * (a / 2) ** 2
      const lip = smoothstep(z, 7.27, 8.13) * (1 - smoothstep(a, 1.28, 2.19)) * bell(rim, 0.74)
      glaze(0xc97757, cheek * (p.female ? 0.21 : 0.14))
      glaze(0x987344, 0.16 * temple)
      glaze(0xffedc6, 0.18 * forehead + 0.21 * eyes * bell(y - 165.44, 0.35))
      glaze(rim > 0 ? 0x9e3e2d : 0xe38766, lip * vermilion)
      glaze(0xffdfb7, lip * bell(rim + 0.46, 0.17) * 0.52)
      glaze(0x613423, lip * bell(rim, 0.12) * 0.64)
    }
    if (p.blind)
      glaze(
        0x110f0b,
        front * (1 - smoothstep(Math.hypot((a - 3.14) / 1.76, (y - 164.77) / 1.4), 0.69, 1.45))
      )
    if (p.jaw && z < 8.35 && y < 159.7)
      glaze(0x220f0c, front * bell(a, 3.8) * bell(y - 158, 1.2) * (1 - smoothstep(z, 7.75, 8.35)))
    wash.toArray(colors, i)
  }
}
