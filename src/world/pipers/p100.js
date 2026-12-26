import { MathUtils } from 'three'
import { TAU, color, clamp } from '../../paint.js'
import { rings, sweep, surfaceSampler } from '../sculpt.js'
import { ribbon } from '../eyes.js'
import { assign, bind, blink, drift, pivot } from '../rig.js'

const { sin, cos, exp, abs } = Math,
  { smoothstep } = MathUtils
const bell = (x) => exp(-x * x)
const pearl = 0xf1e8d0,
  thread = 0xc5aa71
const tilt = (g) => bind(g, 2, 3, (_, y) => smoothstep(y, 1.17, 1.39))

// The long face is set deep inside a black coif. Concentrate the meridians
// on the ridge of the nose, and draw both eyelids on the resulting surface.
function singer(m) {
  const first = m.shapes.length
  const profile = [
    // height, half breadth, depth of facial plane, bridge relief
    [1.398, 0, 0.225, 0],
    [1.409, 0.034, 0.257, 0],
    [1.423, 0.055, 0.272, 0],
    [1.437, 0.064, 0.269, 0],
    [1.452, 0.073, 0.265, 0],
    [1.466, 0.077, 0.27, 0],
    [1.48, 0.081, 0.27, 0],
    [1.493, 0.085, 0.268, 0.002],
    [1.5, 0.086, 0.267, 0.023],
    [1.508, 0.088, 0.268, 0.036],
    [1.518, 0.09, 0.27, 0.032],
    [1.537, 0.094, 0.27, 0.021],
    [1.55, 0.095, 0.27, 0.016],
    [1.561, 0.096, 0.272, 0.011],
    [1.576, 0.096, 0.274, 0.006],
    [1.592, 0.098, 0.274, 0.001],
    [1.619, 0.098, 0.27, 0],
    [1.654, 0.084, 0.254, 0],
    [1.686, 0, 0.16, 0],
  ]
  const face = rings(
    m,
    profile.length,
    52,
    (j, t) => {
      const [y, r, z, b] = profile[j]
      t -= 0.59 * sin(t)
      const x = r * sin(t),
        d = abs(x),
        eye = bell((d - 0.038) / 0.024)
      const depth =
        b * bell(x / 0.013) +
        0.011 * bell((d - 0.014) / 0.008) * bell((y - 1.505) / 0.007) +
        0.009 * bell((d - 0.052) / 0.025) * bell((y - 1.525) / 0.026) +
        eye * (0.004 * bell((y - 1.575) / 0.009) - 0.008 * bell((y - 1.553) / 0.012)) -
        0.004 * bell((d - 0.023 + 0.47 * (y - 1.49)) / 0.005) * bell((y - 1.48) / 0.018)
      return [x, y, 0.161 + (z - 0.161) * cos(t) + depth]
    },
    (x, y, z) =>
      color(0xc1865c)
        .lerp(color(0xb14c39), 0.49 * bell((y - 1.514) / 0.016) * bell((abs(x) - 0.049) / 0.02))
        .lerp(color(0x643324), 0.64 * bell((y - 1.555) / 0.014) * bell((abs(x) - 0.04) / 0.026))
        .lerp(color(0x34241b), smoothstep(y + 0.006 * cos(x * 84), 1.599, 1.619))
        .multiplyScalar(
          (0.72 + 0.28 * smoothstep(z, 0.212, 0.275)) * (1 - 0.26 * smoothstep(y, 1.594, 1.627))
        )
  )
  const front = surfaceSampler(face, 1.409, 1.66)
  const line = (nodes, radii, dye) =>
    m.curl(
      nodes.map(([x, y, h]) => [x, y, front(x, y, 0.22) + h]),
      radii,
      dye,
      9,
      5
    )
  m.oval([0, 1.543, 0.124], [0.143, 0.18, 0.114], 0x2b2020, [], 18)
  for (const d of [-1, 1]) {
    const curve = (t, v) => {
      const x = d * (0.039 + 0.022 * t),
        y = 1.55 - 0.002 * t + (0.014 * v - 0.005) * (1 - t * t)
      return [x, y, front(x, y, 0.24) + 0.001 + 0.004 * (1 - t * t)]
    }
    const lid = ribbon(
      m,
      20,
      7,
      (t, v) => curve(-d * t, v),
      (x, y) => {
        const r = Math.hypot(x - d * 0.039 + 0.002, y - 1.552)
        return color(r < 0.0036 ? 0x201513 : r < 0.0076 ? 0x563825 : 0xe4cfab).lerp(
          color(pearl),
          0.92 * bell((x - d * 0.039 + 0.004) / 0.0016) * bell((y - 1.555) / 0.0017)
        )
      }
    )
    const arch = (x) => clamp(1 - ((abs(x) - 0.039) / 0.022) ** 2)
    bind(lid, 3, 5, (x, y, z, i) => (arch(x) * Math.floor(i / 21)) / 7)
    for (const upper of [0, 1]) {
      const rim = m.curl(
        Array.from({ length: 9 }, (_, i) => curve(i / 4 - 1, upper)),
        [0.0004, 0.0016, 0.0019, 0.0013, 0.0002],
        upper ? 0x311b13 : 0x844837,
        12,
        5
      )
      bind(rim, 3, 5, (x) => upper * arch(x))
    }
    const pen = (p, r, c) =>
      line(
        p.map(([x, y]) => [x * d, y, 0.001]),
        r,
        c
      )
    pen(
      [
        [0.012, 1.575],
        [0.023, 1.581],
        [0.046, 1.58],
        [0.069, 1.567],
      ],
      [0.001, 0.004, 0.003, 0.0005],
      0x41251c
    )
    pen(
      [
        [0.02, 1.538],
        [0.043, 1.535],
        [0.065, 1.542],
      ],
      [0.0001, 0.0011, 0.0002],
      0x985139
    )
    pen(
      [
        [0.005, 1.497],
        [0.012, 1.5],
        [0.019, 1.502],
        [0.021, 1.507],
      ],
      [0.0005, 0.0025, 0.0013, 0.0002],
      0x552b1d
    )
    pen(
      [
        [0.019, 1.495],
        [0.027, 1.481],
        [0.034, 1.461],
      ],
      [0.0001, 0.0011, 0.0001],
      0x925035
    )
    for (let i = 0; i < 4; i++) {
      const x = d * (0.012 + 0.022 * i)
      line(
        [
          [x * 0.42, 1.658, -0.009],
          [x - 0.005, 1.625, 0.002],
          [x + 0.009, 1.604 + 0.008 * sin(2 * i + d), 0.001],
        ],
        [0.005, 0.014, 0.0006],
        i % 2 ? 0x33221b : 0x412e23
      )
    }
  }
  for (const side of [-1, 0, 1]) {
    const lip = ribbon(
      m,
      18,
      4,
      (u, v) => {
        const t = -u,
          x = 0.028 * t,
          k = 1 - t * t
        const y =
          1.466 +
          k *
            (side === 0
              ? 0.003 * (2 * v - 1)
              : side * (0.003 + v * (0.005 + 0.003 * bell((abs(t) - 0.39) / 0.25))))
        return [
          x,
          y,
          front(x, y, 0.266) + k * (side ? 0.005 * (1 - v) + 0.002 * sin(Math.PI * v) : 0.003),
        ]
      },
      side === 1 ? 0x893b2d : side === 0 ? 0x3c1c19 : 0xb85a42
    )
    bind(
      lip,
      3,
      4,
      (x, y, z, i) =>
        (1 - (x / 0.028) ** 2) *
        (side === 0 ? 1 - Math.floor(i / 19) / 4 : side < 0 ? 1 - Math.floor(i / 19) / 5 : 0)
    )
  }
  assign(m, first, 3)
}

export default function sculpt(m) {
  // Slippers with a low welt, pointed toes and turned-down stockings.
  for (const d of [-1, 1]) {
    const foot = d < 0 ? 19 : 22,
      x = d * 0.132
    const leg = [
      [0.067, 0.071],
      [0.12, 0.064],
      [0.14, 0.052],
      [0.16, 0.06],
      [0.174, 0.056],
      [0.19, 0.066],
      [0.22, 0.065],
      [0.32, 0.076],
      [0.48, 0.085],
    ]
    bind(
      sweep(
        m,
        leg.map(([y, r]) => [x, y, -0.02, r, r * 0.88]),
        (x, y) => color(y > 0.174 && y < 0.195 ? 0x493836 : 0x252326),
        12
      ),
      foot,
      2,
      (_, y) => smoothstep(y, 0.13, 0.46)
    )
    const last = [
      [-0.112, 0, 0.045, 0.04],
      [-0.09, 0.064, 0.135, 0.0],
      [-0.04, 0.075, 0.16, 0],
      [0.04, 0.073, 0.143, 0],
      [0.103, 0.083, 0.115, 0],
      [0.17, 0.082, 0.092, 0.001],
      [0.237, 0.068, 0.078, 0.006],
      [0.302, 0.032, 0.084, 0.027],
      [0.339, 0, 0.099, 0.096],
    ]
    bind(
      rings(
        m,
        last.length,
        20,
        (j, t) => {
          const [z, r, h, b] = last[j]
          return [x + d * 0.47 * z + r * sin(t), b + (h - b) * Math.max(0, 0.36 - 0.64 * cos(t)), z]
        },
        (x, y, z) =>
          color(y < 0.013 ? 0x39271f : 0x211e20).multiplyScalar(
            1 + 0.21 * sin(39 * z) + 0.28 * bell((y - 0.074) / 0.024)
          )
      ),
      foot
    )
    const strap = [
      [-0.078, 0.04, 0.077],
      [-0.059, 0.096, 0.069],
      [0, 0.13, 0.074],
      [0.055, 0.107, 0.063],
      [0.079, 0.048, 0.042],
    ]
    bind(
      m.curl(
        strap.map(([u, y, z]) => [x + d * (u + 0.47 * z), y, z]),
        [0.003, 0.009, 0.011, 0.009, 0.004],
        0x46362e,
        14,
        7
      ),
      foot
    )
    bind(m.oval([x + d * 0.083, 0.109, 0.068], [0.012, 0.011, 0.011], 0xa78651, [], 8), foot)
  }
  const shift = [
    [0.236, 0.304],
    [0.249, 0.305],
    [0.259, 0.299],
    [0.26, 0.303],
    [0.283, 0.302],
    [0.356, 0.264],
    [0.439, 0.229],
    [0.446, 0],
  ]
  bind(
    rings(
      m,
      shift.length,
      72,
      (j, t) => {
        const [y, r] = shift[j],
          k = 1 - j / 9,
          a = t + (0.17 * j) / 8
        const f = 1 + k * (0.064 * cos(13 * a) + 0.029 * sin(21 * t))
        return [r * f * sin(t), y + 0.016 * k * sin(9 * t), 0.91 * r * f * cos(t)]
      },
      (_, y, z, i) =>
        color([1, 3].includes(Math.floor(i / 72)) ? thread : pearl).multiplyScalar(
          1 - 0.36 * smoothstep(y, 0.29, 0.44)
        )
    ),
    2,
    6,
    (_, y) => 1 - smoothstep(y, 0.25, 0.455)
  )

  // Both leaves of the mantle meet over the forehead and below the belly.
  // The opening angle changes independently from the contour of the egg.
  const mantle = [
    [0.397, 0.174, 0.19, 0],
    [0.437, 0.246, 0.263, 0],
    [0.475, 0.299, 0.31, 0.29],
    [0.53, 0.359, 0.359, 0.443],
    [0.646, 0.422, 0.42, 0.527],
    [0.79, 0.459, 0.463, 0.567],
    [0.956, 0.466, 0.476, 0.555],
    [1.08, 0.445, 0.46, 0.526],
    [1.202, 0.402, 0.421, 0.486],
    [1.304, 0.354, 0.385, 0.466],
    [1.388, 0.31, 0.353, 0.474],
    [1.472, 0.269, 0.327, 0.514],
    [1.55, 0.222, 0.297, 0.594],
    [1.622, 0.19, 0.275, 0.64],
    [1.66, 0.166, 0.268, 0.555],
    [1.687, 0.15, 0.261, 0.364],
    [1.702, 0.138, 0.254, 0],
    [1.749, 0.108, 0.217, 0],
    [1.788, 0.071, 0.153, 0],
    [1.811, 0.037, 0.084, 0],
    [1.82, 0, 0, 0],
  ]
  const seam = (u, j) => {
    const [y, r, z, a] = mantle[j],
      t = Math.PI - u * (Math.PI - a)
    const pleat =
      (0.035 * cos(9 * t + y * 1.9) + 0.019 * sin(16 * t - 3 * y)) *
      (0.26 + 0.74 * smoothstep(y, 1, 1.65))
    return [
      r * sin(t) * (1 + pleat),
      y,
      z * cos(t) * (1 + pleat) + 0.048 * smoothstep(y, 1.36, 1.71) * (1 - cos(t)) * 0.5,
    ]
  }
  const N = 80,
    rows = mantle.length - 1
  tilt(
    ribbon(
      m,
      N,
      rows,
      (u, v) => seam(u, Math.round(v * rows)),
      (x, y, z, i) => {
        const dist = abs((i % (N + 1)) - N / 2),
          j = Math.floor(i / (N + 1))
        const bone = color(0xd4c2a1)
          .lerp(color(0xf2ead3), smoothstep(y, 0.45, 1.56))
          .lerp(color(0xa3b0ac), (0.18 + 0.125 * cos(26 * z + 4 * y)) * bell((y - 1.22) / 0.44))
        if (dist === 0 || (dist === N / 2 - 1 && j < 17)) bone.lerp(color(0x878879), 0.37)
        return bone.multiplyScalar(
          0.82 + 0.18 * smoothstep(y, 0.43, 0.81) + 0.036 * cos(x * 33 + z * 24 + 4 * y)
        )
      }
    )
  )
  for (const d of [-1, 1]) {
    const hem = mantle.slice(1, 17).map((_, j) => seam(d, j + 1))
    tilt(m.curl(hem, [0.008, 0.012, 0.014, 0.019, 0.011], pearl, 40, 8))
    tilt(
      m.curl(
        hem.map(([x, y, z], i) => [x + d * 0.005, y, z + 0.008 + 0.01 * sin((Math.PI * i) / 18)]),
        [0.001, 0.003, 0.002, 0.004, 0.001],
        thread,
        32,
        5
      )
    )
  }
  const rear = mantle.slice(1, -1).map((_, i) => seam(0, i + 1))
  tilt(m.curl(rear, [0.003, 0.006, 0.007, 0.003], 0xb4a384, 32, 6))
  for (const j of [4, 6, 8, 10, 12, 14, 16]) {
    const [x, y, z] = seam(0, j)
    tilt(m.oval([x, y, z - 0.004], [0.011, 0.02, 0.01], thread, [], 8))
  }
  const blue = [
    0.19, 0.256, 0.304, 0.349, 0.413, 0.456, 0.47, 0.451, 0.408, 0.338, 0.259, 0.172, 0.158, 0.151, 0.14,
    0.108, 0,
  ]
  tilt(
    rings(
      m,
      blue.length,
      44,
      (j, t) => {
        const [y, r] = mantle[j],
          k = 1 + 0.017 * cos(13 * t + 1.8 * y)
        return [r * 0.89 * sin(t), y, blue[j] * k * cos(t)]
      },
      (x, y, z) =>
        color(0x0b2034)
          .lerp(color(0x286480), smoothstep(y, 0.62, 1.33))
          .multiplyScalar(
            (0.87 + 0.09 * cos(x * 37 + 1.4 * y) + 0.16 * cos(x * 7)) *
              (1 - 0.52 * smoothstep(y, 1.34, 1.45))
          )
    )
  )

  const folds = [
    [1.276, 0.371, 0.183],
    [1.302, 0.366, 0.18],
    [1.321, 0.343, 0.174],
    [1.333, 0.349, 0.164],
    [1.354, 0.328, 0.161],
    [1.361, 0.304, 0.154],
    [1.385, 0.307, 0.15],
    [1.41, 0.271, 0.141],
    [1.426, 0.248, 0.14],
  ]
  tilt(
    ribbon(
      m,
      28,
      8,
      (t, v) => {
        const [y, z, r] = folds[Math.round(8 * v)]
        return [-t * r, y + 0.12 * t * t, z - 0.077 * t * t - 0.056 * t ** 4]
      },
      (x, y, z, i) =>
        color(pearl).multiplyScalar(
          (0.91 - 0.24 * sin(x * 13) ** 2) * (0.92 + 0.09 * cos(2 * Math.floor(i / 29)))
        )
    )
  )
  singer(m)
  return {
    name: 'Певчая в скорлупе',
    voice: 'owl',
    rate: 1.14,
    origin: [0, 1.466, 0.273],
    joint: 3,
    animate(a, t, step, signal) {
      const b = a.b,
        beat = sin(step),
        gaze = drift(t, 100, 2, 3.8)
      pivot(
        b[3],
        b[2],
        [0, 1.36, 0.058],
        0.036 * cos(2 * step) - 0.151 * signal,
        0.211 * gaze + 0.043 * beat,
        0.049 * beat
      )
      pivot(b[4], b[3], [0, 1.466, 0.27], 0, 0, 0, 0, -0.012 * signal, 0.004 * signal)
      pivot(b[5], b[3], [0, 1.545, 0.26], 0, 0, 0, 0, -0.014 * blink(t, 100))
      pivot(b[6], b[2], [0, 0.435, 0], 0.045 * cos(step * 2), 0.114 * beat, 0.082 * cos(step))
    },
  }
}
