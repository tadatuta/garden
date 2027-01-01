import { nativePalm } from '../nativeHand.js'
import { nativeSpan, tubeDigit } from '../nativeSpan.js'
import { supporting } from '../cast.js'
import { CatmullRomCurve3, Object3D, Vector3 } from 'three'
import { clamp, color, fb, mix } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse, random } from '../rig.js'
import { join, placeParts, rings, sweep } from '../sculpt.js'

const marks = [0.961, 6.041, 12.691, 15.891]
const bell = (d) => Math.exp(-d * d)

function coat(x, y, z) {
  const strokes = fb(25 * x + 8 * y, 76 * z - 28 * y) + 0.27 * Math.sin(121 * z + 24 * y)
  const throat = bell((x + 0.26) / 0.21) * bell((y - 0.13) / 0.09) * bell((z - 0.23) / 0.26)
  const umber = clamp(0.16 + 0.32 * strokes + 0.15 * y + 0.42 * throat)
  return color(0x342016).lerp(color(0xac6947), umber)
}

function skin(x, y, z) {
  const grain = fb(55 * y - 42 * x, 23 * z - 3 * x)
  const tempera = 0.058 * Math.sin(132 * y - 36 * x + 9 * z) + 0.115 * grain
  const shoulder = bell((x + 0.11) / 0.17) * bell((y - 0.4) / 0.13)
  const sinew = bell((y - 0.102 - 0.16 * (x + 0.13) ** 2) / 0.019)
  const light = clamp(0.27 + 0.25 * z + 0.31 * shoulder + 0.23 * sinew + tempera)
  return color(0x885046).lerp(color(0xe8c5b1), light)
}

function anatomy(m, stations, dye, sides, axis) {
  const center = new CatmullRomCurve3(stations.map(([x, y, z]) => new Vector3(x, y, z)))
  const width = new CatmullRomCurve3(stations.map(([, , , r, d = r]) => new Vector3(r, d, 0)))
  const steps = (stations.length - 1) * (m.world.cpu ? 3 : 5)
  const profile = Array.from({ length: steps + 1 }, (_, j) => {
    const t = j / steps,
      { x: r, y: d } = width.getPoint(t)
    return [...center.getPoint(t).toArray(), Math.max(0.002, r), Math.max(0.002, d)]
  })
  return sweep(m, profile, dye, sides, axis)
}

function body(m) {
  const sides = m.world.cpu ? 18 : 30
  const torso = anatomy(
    m,
    [
      [0.316, 0.093, -0.05, 0.004, 0.004],
      [0.259, 0.126, -0.014, 0.111, 0.098],
      [0.164, 0.177, -0.004, 0.152, 0.141],
      [0.062, 0.201, 0.013, 0.177, 0.157],
      [-0.031, 0.224, 0.034, 0.192, 0.171],
      [-0.131, 0.232, 0.055, 0.169, 0.161],
      [-0.233, 0.237, 0.081, 0.121, 0.133],
      [-0.323, 0.27, 0.117, 0.093, 0.117],
      [-0.364, 0.323, 0.134, 0.073, 0.084],
      [-0.377, 0.36, 0.144, 0.037, 0.05],
    ],
    coat,
    sides
  )
  const arm = anatomy(
    m,
    [
      [-0.222, 0.313, 0.091, 0.017, 0.018],
      [-0.196, 0.352, 0.121, 0.061, 0.043],
      [-0.162, 0.385, 0.136, 0.077, 0.062],
      [-0.106, 0.385, 0.172, 0.084, 0.069],
      [-0.046, 0.338, 0.198, 0.08, 0.064],
      [0.006, 0.275, 0.22, 0.071, 0.061],
      [0.046, 0.215, 0.246, 0.062, 0.055],
      [0.094, 0.15, 0.268, 0.049, 0.047],
      [0.104, 0.104, 0.267, 0.04, 0.043],
      [0.067, 0.089, 0.278, 0.041, 0.04],
      [0.018, 0.092, 0.29, 0.042, 0.034],
      [-0.051, 0.081, 0.307, 0.036, 0.028],
      [-0.13, 0.063, 0.322, 0.03, 0.022],
      [-0.204, 0.05, 0.329, 0.026, 0.019],
      [-0.268, 0.051, 0.332, 0.02, 0.017],
      [-0.326, 0.047, 0.318, 0.019, 0.015],
    ],
    skin,
    sides
  )
  join(arm, [-0.144, 0.377, 0.148], [0.118, 0.116, 0.094], 0.44)
  const step = m.world.cpu ? 3 : 5
  nativeSpan(arm, supporting(), 0, sides, 0, 15 * step, 8 * step)
  join(torso, [-0.16, 0.327, 0.133], [0.12, 0.106, 0.11], 0.33)
  anatomy(
    m,
    [
      [-0.222, 0.274, 0.012, 0.064],
      [-0.281, 0.197, -0.018, 0.054, 0.044],
      [-0.244, 0.097, -0.053, 0.042, 0.034],
      [-0.254, 0.038, -0.04, 0.029, 0.026],
      [-0.317, 0.041, 0.008, 0.017, 0.024],
      [-0.342, 0.034, 0.024, 0.005, 0.01],
    ],
    (x, y, z) => coat(x, y, z).lerp(skin(x, y, z), 0.48),
    sides
  )
  nativeSpan(m.shapes.at(-1), supporting(), 0, sides, 0, 3 * step, 2 * step)
  for (const d of [-1, 1]) {
    const z = 0.105 * d - 0.024
    anatomy(
      m,
      [
        [0.12, 0.233, z * 0.5, 0.069, 0.055],
        [0.177, 0.162, z, 0.092, 0.062],
        [0.132, 0.075, z * 1.4, 0.048, 0.044],
        [0.201, 0.035, z * 1.12, 0.029, 0.033],
        [0.164, 0.019, z * 1.02, 0.019, 0.028],
        [0.101, 0.014, z * 1.1, 0.008, 0.015],
      ],
      coat,
      sides
    )
  }
  m.curl(
    [
      [0.225, 0.132, -0.081],
      [0.32, 0.099, -0.133],
      [0.347, 0.061, -0.201],
      [0.279, 0.029, -0.232],
      [0.157, 0.01, -0.221],
      [0.091, 0.016, -0.187],
    ],
    [0.053, 0.046, 0.031, 0.025, 0.014, 0.002],
    (x, y, z) => coat(x, y, z).lerp(color(0x251a16), bell((x - 0.087) / 0.12) * 0.77),
    23,
    12
  )
  anatomy(
    m,
    [
      [-0.305, 0.051, 0.324, 0.018, 0.014],
      [-0.351, 0.044, 0.313, 0.025, 0.018],
      [-0.391, 0.039, 0.294, 0.033, 0.018],
      [-0.425, 0.035, 0.272, 0.03, 0.013],
      [-0.443, 0.028, 0.261, 0.023, 0.009],
    ],
    skin,
    sides,
    [0.23, 0.81, -0.55]
  )
  nativePalm(m.shapes.at(-1), supporting(), sides)
  const fingers = [
    [
      [-0.423, 0.048, 0.243],
      [-0.47, 0.006, 0.223],
      [-0.502, -0.045, 0.21],
      [-0.52, -0.0496, 0.196],
    ],
    [
      [-0.434, 0.045, 0.256],
      [-0.478, 0.01, 0.245],
      [-0.519, -0.035, 0.23],
      [-0.534, -0.0382, 0.221],
    ],
    [
      [-0.441, 0.035, 0.273],
      [-0.483, 0.003, 0.276],
      [-0.533, -0.027, 0.271],
      [-0.55, -0.0331, 0.265],
    ],
    [
      [-0.432, 0.023, 0.295],
      [-0.47, -0.002, 0.311],
      [-0.522, -0.046, 0.319],
      [-0.56, -0.04, 0.3],
    ],
    [
      [-0.401, 0.027, 0.31],
      [-0.43, 0.003, 0.333],
      [-0.467, -0.029, 0.34],
      [-0.483, -0.052, 0.325],
    ],
  ]
  for (const [i, points] of fingers.entries()) {
    m.curl(points, [0.014, 0.012, 0.009, 0.0023], skin, 15, 10)
    tubeDigit(m.shapes.at(-1), supporting(), 4 - i)
    const p = new Vector3(...points[2]),
      tip = new Vector3(...points[3]),
      base = p
        .clone()
        .lerp(tip, 0.43)
        .add(new Vector3(0, 0.004, 0.007))
    m.curl(
      [base.toArray(), base.clone().lerp(tip, 0.54).toArray(), tip.toArray()],
      [0.0055 - 0.0004 * i, 0.0045, 0.0012],
      0xdac19f,
      9,
      7
    )
  }
}

function face(m) {
  const n = m.world.cpu ? 30 : 56
  const rows = m.world.cpu ? 23 : 41
  rings(
    m,
    rows,
    n,
    (j, a) => {
      const t = (j / (rows - 1)) * Math.PI
      const y = 0.033 - 0.172 * Math.cos(t)
      const x = 0.145 * Math.sin(t) * Math.sin(a) * (1 + 0.14 * Math.cos(t))
      const front = Math.max(0, Math.cos(a))
      const cheek = bell((Math.abs(x) - 0.088) / 0.049) * bell((y + 0.031) / 0.047)
      const well = bell((Math.abs(x) - 0.069) / 0.043) * bell((y - 0.044) / 0.039)
      const muzzle = bell((x - 0.005) / 0.05) * bell((y + 0.056) / 0.052)
      const gape = bell(x / 0.049) * bell((y + 0.125) / 0.038)
      return [
        x + 0.011 * Math.cos(t),
        y + 0.012 * x,
        -0.005 +
          Math.cos(a) * Math.sin(t) * 0.122 +
          front ** 2 * (0.031 * cheek - 0.024 * well + 0.061 * muzzle - 0.037 * gape),
      ]
    },
    (x, y, z) => {
      const tear = bell((Math.abs(x) - 0.068) / 0.05) * bell((y - 0.047) / 0.046)
      const muzzle = bell((x - 0.005) / 0.068) * bell((y + 0.058) / 0.052)
      const cheek = bell((Math.abs(x) - 0.098) / 0.046) * bell((y + 0.01) / 0.078)
      const flecks = 0.13 * fb(31 * x, 49 * y + 19 * z) + 0.039 * Math.sin(195 * y + 28 * z)
      return color(0x5d3a28)
        .lerp(color(0xb89070), clamp(0.24 + 0.31 * cheek + 0.52 * muzzle + 1.28 * z + flecks))
        .lerp(color(0x995447), 0.56 * tear)
    }
  )
  eye(m, -1)
  eye(m, 1)
  m.oval(
    [0.008, -0.05, 0.157],
    [0.022, 0.011, 0.009],
    (x, y, z) => color(0x2d2018).lerp(color(0x8a6351), clamp(0.13 + 12 * (y + 0.05) + 28 * (z - 0.154))),
    [0, -0.08, -0.11],
    19
  )
  for (const d of [-1, 1]) {
    m.oval([0.008 + 0.009 * d, -0.052, 0.165], [0.0047, 0.0028, 0.0016], 0x241710, [0, 0, d * 0.2])
  }
}

function eye(m, d) {
  const from = m.shapes.length
  const left = d < 0
  const outer = left ? 0.041 : 0.042
  const tall = left ? 0.05 : 0.053
  const center = [d * (left ? 0.07 : 0.068), left ? 0.049 : 0.054, left ? 0.088 : 0.092]
  const rim = [
    [1.15, -0.009, 0x684331],
    [0.98, 0.006, 0xb88774],
    [0.87, 0.011, 0x855647],
    [0.79, 0.013, 0x542f26],
    [0.74, 0.011, 0x31201a],
  ]
  const n = m.world.cpu ? 22 : 36
  rings(
    m,
    rim.length,
    n,
    (j, a) => {
      const [s, z] = rim[j]
      const x = -Math.sin(a) * outer * s
      const y = Math.cos(a) * tall * s * (1 - 3 * x * d)
      return [x, y, z - 5.9 * y * y - 3.7 * x * x]
    },
    (x, y, z, i) =>
      color(rim[Math.floor(i / n)][2]).lerp(
        color(y > 0 ? 0x5e372d : 0xebc9a4),
        clamp(0.07 + Math.abs(y) * (y > 0 ? 4 : 9) + fb(82 * x, 85 * y) * 0.3)
      )
  )
  m.oval(
    [0, 0, 0.005],
    [outer * 0.81, tall * 0.81, 0.019],
    (x, y, z) => {
      const filament = fb(121 * x, 99 * y)
      const band = bell((y + 0.024) / 0.012) * (0.56 + 0.44 * Math.cos(57 * x))
      return color(0x17120d).lerp(color(0x61432c), clamp(0.023 + 0.27 * band + 0.13 * filament))
    },
    [0, 0, 0],
    n
  )
  m.oval([-0.009, 0.012, 0.023], [0.0075, 0.0101, 0.0016], 0xcab698, [0, -0.11, -0.28], 12)
  m.oval([-0.01, 0.0141, 0.024], [0.0046, 0.0064, 0.0015], 0xffedd5, [0, 0, -0.28], 10)
  m.oval([0.003, 0.025, 0.021], [0.0029, 0.0022, 0.0014], 0xd0baa0, [0, 0, 0], 8)
  placeParts(m, from, center, [0.07, 0.4 * d, -0.12 * d])
}

function openMouth(m) {
  const outline = [
    [0.061, 0.078, 0.061, 0x64402d],
    [0.054, 0.07, 0.128, 0x91694e],
    [0.047, 0.066, 0.157, 0xf0d1a1],
    [0.04, 0.059, 0.161, 0x997056],
    [0.036, 0.055, 0.151, 0x4d3125],
    [0.029, 0.044, 0.138, 0x281c17],
    [0.015, 0.022, 0.124, 0x201511],
    [0.001, 0.001, 0.122, 0x19100e],
  ]
  const n = m.world.cpu ? 24 : 43
  rings(
    m,
    outline.length,
    n,
    (j, a) => {
      const [w, h, z] = outline[j],
        c = Math.cos(a),
        x = -w * Math.sin(a) * (1 + 0.09 * c - 0.064 * Math.cos(3 * a))
      return [0.01 + x, h * c - 0.19 * x, z + 0.073 * c * h - 4.2 * x * x]
    },
    (x, y, z, i) =>
      color(outline[Math.floor(i / n)][3]).multiplyScalar(
        0.9 + 0.18 * bell((y + 0.047) / 0.023) + 0.083 * Math.sin(67 * x - 39 * y)
      )
  )
  m.oval(
    [0.016, -0.036, 0.148],
    [0.023, 0.015, 0.0055],
    (x, y, z) => color(0x462722).lerp(color(0x976350), 0.4 + 8 * (y + 0.036)),
    [0, 0, 0.19],
    16
  )
  const teeth = [
    [
      [-0.009, 0.053, 0.159],
      [-0.01, 0.044, 0.166],
      [-0.003, 0.021, 0.16],
    ],
    [
      [0.032, 0.05, 0.155],
      [0.035, 0.041, 0.158],
      [0.032, 0.028, 0.153],
    ],
    [
      [0.026, -0.056, 0.157],
      [0.021, -0.045, 0.161],
      [0.017, -0.035, 0.154],
    ],
  ]
  for (const points of teeth) {
    m.curl(
      points,
      [0.007, 0.0058, 0.0008],
      (x, y, z) => color(0x8e7355).lerp(color(0xe4ceb0), clamp(0.41 + 67 * (z - 0.155))),
      12,
      9
    )
  }
}

function whiskers(m) {
  for (const d of [-1, 1]) {
    for (let i = 0; i < (m.world.cpu ? 4 : 6); i++) {
      const s = random(i + 8 * d, 31)
      const x = d * (0.02 + 0.005 * i)
      const y = -0.046 - 0.005 * i
      const bend = (i - 2) * 0.021
      const length = (d > 0 ? 0.262 : 0.205) - 0.032 * s - (i > 3 ? 0.026 * (i - 3) : 0)
      const points = [
        [x, y, 0.153],
        [x + d * 0.043, y - bend * 0.27, 0.168 + 0.011 * s],
        [x + d * length * 0.48, y - bend * 0.57 + 0.006 * s, 0.173 + 0.016 * s],
        [x + d * length, y - bend, 0.145 + 0.035 * s],
      ]
      m.curl(
        points,
        [0.0011, 0.00128, 0.00095, 0.00025],
        (u, v, w) =>
          color(i % 3 === 2 ? 0xc8b59e : 0xede2c9).multiplyScalar(
            0.88 + 0.16 * Math.sin(47 * u + 31 * w)
          ),
        21,
        6
      )
    }
  }
}

function linen(x, y, z) {
  const grain = fb(28 * x + 25 * y, 38 * z - 21 * y)
  const weave = 0.041 * Math.sin(243 * x + 28 * y) + 0.026 * Math.sin(218 * y - 89 * z)
  const fold = bell((x + 0.3 - 0.23 * (y - 0.6)) / 0.1) * bell((y - 0.57) / 0.081)
  return color(0x8b8069).lerp(
    color(0xf6ecd7),
    clamp(0.48 + 0.66 * z - 0.26 * fold + 0.28 * grain + weave)
  )
}

function pearl(m, p, i, radius = 0.0075) {
  const size = radius * mix(0.79, 1.2, random(i, 7))
  m.oval(
    p,
    [size * 0.92, size, size * 0.82],
    (x, y, z) =>
      color(0xb8a883).lerp(color(0xfff0d0), clamp(0.39 + ((y - p[1] + 0.6 * (z - p[2])) / size) * 0.43)),
    [0, 0, 0.68 * random(i, 6)],
    9
  )
}

function clothLoft(m, profile, drape) {
  const center = new CatmullRomCurve3(profile.map(([x, y, z]) => new Vector3(x, y, z)))
  const shape = new CatmullRomCurve3(profile.map(([, , , w, r, fold]) => new Vector3(w, r, fold)))
  const at = (t, a) => {
    const p = center.getPoint(clamp(t)),
      { x: w, y: r, z: fold } = shape.getPoint(clamp(t))
    const c = Math.cos(a),
      s = Math.sin(a)
    const warp = fold * Math.sin(2 * a + t * 4) * (0.21 + 0.79 * t)
    return [p.x + (drape ? c * w : 0), p.y + (drape ? 0 : c * w), p.z + s * r + warp - 0.012 * c * t]
  }
  const rows = m.world.cpu ? 30 : 54
  rings(m, rows, m.world.cpu ? 21 : 34, (j, a) => at(j / (rows - 1), a), linen)
  return at
}

function dot(m, at, t, a, i, radius) {
  const origin = new Vector3(...at(t, a))
  const du = new Vector3(...at(t + 0.006, a)).sub(origin)
  const dv = new Vector3(...at(t, a + 0.02)).sub(origin)
  const normal = dv.clone().cross(du).normalize()
  const ru = (0.006 * radius) / du.length(),
    rv = (0.02 * radius * mix(0.52, 0.92, random(i, 12))) / dv.length()
  const n = 11
  rings(
    m,
    3,
    n,
    (j, b) => {
      const r = [0.003, 0.72, 1.06][j] * (1 + 0.11 * Math.sin(3 * b + i) + 0.09 * Math.cos(4 * b - 2 * i))
      return new Vector3(...at(t + r * ru * Math.cos(b), a + r * rv * Math.sin(b)))
        .addScaledVector(normal, 0.0013)
        .toArray()
    },
    (x, y, z, k) => color(k < 2 * n ? 0x2d2720 : 0x665a4b).multiplyScalar(0.85 + 0.16 * random(i, 17))
  )
}

function hood(m) {
  // The rounded spotted peak turns back over the forehead. The other
  // lappet falls almost to the back of the man's skull.
  const peak = clothLoft(
    m,
    [
      [-0.432, 0.559, 0.183, 0.001, 0.002, 0.001],
      [-0.378, 0.592, 0.174, 0.025, 0.023, 0.012],
      [-0.295, 0.619, 0.119, 0.069, 0.036, 0.02],
      [-0.214, 0.658, 0.083, 0.105, 0.051, 0.021],
      [-0.111, 0.679, 0.077, 0.125, 0.057, 0.016],
      [-0.005, 0.702, 0.069, 0.122, 0.054, 0.013],
      [0.088, 0.727, 0.057, 0.093, 0.041, 0.012],
      [0.144, 0.733, 0.045, 0.056, 0.026, 0.008],
      [0.165, 0.732, 0.042, 0.001, 0.003, 0.001],
    ],
    false
  )
  const flap = clothLoft(
    m,
    [
      [-0.343, 0.595, 0.182, 0.004, 0.007, 0.002],
      [-0.4, 0.574, 0.211, 0.076, 0.021, 0.014],
      [-0.468, 0.525, 0.244, 0.075, 0.026, 0.016],
      [-0.504, 0.431, 0.249, 0.062, 0.028, 0.012],
      [-0.533, 0.33, 0.242, 0.055, 0.024, 0.012],
      [-0.566, 0.229, 0.247, 0.056, 0.026, 0.009],
      [-0.597, 0.133, 0.257, 0.046, 0.021, 0.008],
      [-0.611, 0.061, 0.265, 0.032, 0.014, 0.006],
      [-0.626, 0.033, 0.27, 0.003, 0.005, 0.001],
    ],
    true
  )
  const flecks = [
    [0.24, 1.06],
    [0.36, 1.5],
    [0.37, 2.38],
    [0.48, 0.83],
    [0.5, 1.79],
    [0.51, 2.67],
    [0.59, 1.3],
    [0.62, 2.07],
    [0.65, 2.64],
    [0.69, 0.7],
    [0.71, 1.55],
    [0.75, 2.25],
    [0.83, 0.77],
    [0.85, 1.71],
    [0.86, 2.31],
  ]
  for (const [i, [t, a]] of flecks.entries()) {
    const r = mix(0.005, 0.012, random(i, 11))
    dot(m, peak, t, a, i, r)
    if (i % 2 === 0) dot(m, peak, t, -a + 0.11, i + 18, r * 0.91)
  }
  for (const [i, [t, a]] of [
    [0.34, 1.75],
    [0.51, 1.63],
    [0.64, 1.0],
    [0.73, 1.7],
    [0.82, 1.23],
    [0.88, 1.65],
  ].entries()) {
    dot(m, flap, t, a, i + 29, 0.006 + 0.004 * random(i, 33))
    if (i % 2 === 0) dot(m, flap, t, -a, i + 36, 0.007)
  }
  for (const [j, at] of [peak, flap].entries()) {
    for (const a of [0, Math.PI]) {
      const line = []
      for (let k = 0; k <= 18; k++) line.push(at(k / 18, a))
      m.curl(
        line,
        [0.0026, 0.0034, 0.0041, 0.0027],
        (x, y, z) => linen(x, y, z).lerp(color(0xe3d3b7), 0.49),
        40,
        7
      )
      const count = j === 0 ? 15 : 14
      for (let i = 0; i < count; i++) {
        const t = (i + 1.03 + 0.29 * (random(i, 23) - 0.5)) / (count + 1)
        if (j === 0 && a > 2 && i < 5) continue
        if (j === 1 && a > 2 && i < 3) continue
        const p = at(t, a)
        p[2] += 0.003
        pearl(m, p, i + 7 * j, j === 0 ? 0.0077 : 0.0065)
      }
    }
  }
  m.curl(
    [
      [-0.474, 0.483, 0.249],
      [-0.428, 0.49, 0.259],
      [-0.381, 0.514, 0.252],
      [-0.332, 0.545, 0.219],
      [-0.305, 0.575, 0.178],
    ],
    [0.013, 0.018, 0.017, 0.014, 0.003],
    linen,
    25,
    12
  )
  const brow = new CatmullRomCurve3([
    new Vector3(-0.471, 0.469, 0.258),
    new Vector3(-0.428, 0.473, 0.271),
    new Vector3(-0.38, 0.497, 0.265),
    new Vector3(-0.343, 0.522, 0.246),
    new Vector3(-0.318, 0.55, 0.211),
  ])
  for (let i = 0; i < 14; i++) pearl(m, brow.getPoint(i / 13).toArray(), i + 71, 0.0061)

  m.oval(
    [0.173, 0.729, 0.051],
    [0.024, 0.034, 0.024],
    (x, y, z) => color(0x44382a).lerp(color(0xc2af87), clamp(0.19 + 17 * (y - 0.714) + 12 * (z - 0.057))),
    [0, -0.12, -0.19],
    19
  )
  m.oval([0.168, 0.74, 0.071], [0.009, 0.012, 0.004], 0xe4d4b5, [0, 0, -0.19], 14)
  for (let i = 0; i < (m.world.cpu ? 3 : 7); i++) {
    const s = i * 0.004
    m.curl(
      [
        [0.175 + s * 0.23, 0.706, 0.056],
        [0.177 + s * 0.43, 0.628, 0.054 - s * 0.2],
        [0.188 + s * 0.56, 0.519, 0.035 - s],
        [0.18 + s, 0.39 + s * 0.3, 0.008 - s],
      ],
      [0.0015, 0.0034, 0.0024, 0.0005],
      i % 2 ? 0x9b8c73 : 0xc9b99b,
      24,
      6
    )
  }
}

export function stoat(w, shoulders) {
  const main = new Model(w, 1490, 840, 'Горностай на спине игрока')
  body(main)
  // The hind pads follow the spine's raised ridge. Ease the palm
  // over the hair instead of lifting the whole arm off the shoulder.
  for (const g of main.shapes) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i)
      if (y > 0.113) continue
      const inset = x > 0 ? 0.031 : x < -0.39 ? 0.016 : 0
      p.setY(i, y + inset * clamp((0.113 - y) * 10))
    }
    g.computeVertexNormals()
  }
  const root = mount(main, shoulders, [0, 0, 0])

  const head = new Object3D()
  head.position.set(-0.33, 0.41, 0.17)
  root.add(head)
  const faceModel = new Model(w, 1490, 840, 'Морда горностая')
  face(faceModel)
  whiskers(faceModel)
  const mask = mount(faceModel, head, [0, 0, 0])
  mask.rotation.set(-0.04, -0.11, 0.56, 'YXZ')

  const mouthModel = new Model(w, 1490, 840, 'Пасть горностая')
  openMouth(mouthModel)
  const jaw = mount(mouthModel, mask, [0, -0.112, 0])
  const mouth = new Object3D()
  mouth.position.set(0.008, 0, 0.159)
  jaw.add(mouth)

  const hoodModel = new Model(w, 1490, 840, 'Пятнистый колпак с жемчугом')
  hood(hoodModel)
  const cloth = mount(hoodModel, head, [0.33, -0.41, -0.17])
  const hoodSource = new Object3D()
  hoodSource.position.set(-0.115, 0.704, 0.125)
  cloth.add(hoodSource)
  root.userData.mouth = mouth
  root.userData.hood = hoodSource

  function move(time) {
    const t = ((time % 21) + 21) % 21
    const still = pulse(t, 0.15, 0.65, 19.9, 20.8)
    const breath = still * Math.sin(t * 3.4 - 0.8)
    const catchBreath = marks.reduce((sum, at) => sum + pulse(t, at - 0.21, at, at + 0.1, at + 0.52), 0)
    const glance = pulse(t, 7.91, 9.3, 9.83, 11.14)
    const flinch = pulse(t, 15.64, 15.89, 16.02, 16.49)
    head.position.y = 0.41 + 0.003 * breath + 0.009 * catchBreath
    head.rotation.set(
      -0.013 * breath - 0.023 * catchBreath,
      0.08 * glance,
      -0.047 * flinch + 0.009 * breath
    )
    jaw.position.y = -0.112 - 0.0045 * catchBreath
    jaw.scale.y = 1 + 0.095 * catchBreath + 0.018 * breath
    cloth.rotation.x = 0.021 * pulse(t, 16.01, 16.22, 16.32, 16.92)
  }
  w.animate.push(move)
  move(0)
  return root
}
