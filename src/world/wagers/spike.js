import { BufferAttribute, BufferGeometry, CatmullRomCurve3, MathUtils, Object3D, Vector3 } from 'three'
import { color, mix, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const name = 'Пёс с шипом'
const bell = (x) => Math.exp(-x * x)
const ease = MathUtils.smoothstep
const soot = color(0x211b19)
const ash = color(0x51463d)
const bone = color(0xd6c3a0)
const umber = color(0x524037)
const brush = (x, y, z) => Math.sin(67 * x + 22 * y + 43 * z) * Math.sin(17 * x - 71 * y + 29 * z)
const dark = (x, y, z) =>
  soot.clone().lerp(ash, 0.17 + 0.1 * brush(x, y, z) + 0.1 * Math.sin(14 * x + 6 * y + 9 * z))

// A short spline between the anatomical stations softens tendon
// and muscle contours while keeping the joint centres in bind space.
function contour(m, stations, dye, sides, axis) {
  const spine = new CatmullRomCurve3(
    stations.map(([x, y, z]) => new Vector3(x, y, z)),
    false,
    'catmullrom',
    0.43
  )
  const girth = new CatmullRomCurve3(
    stations.map(([, , , r, d]) => new Vector3(r, d, 0)),
    false,
    'catmullrom',
    0.36
  )
  const n = (stations.length - 1) * (m.world.cpu ? 2 : 4)
  const rows = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    const { x, y } = girth.getPoint(t)
    return [...spine.getPoint(t), Math.max(0.001, x), Math.max(0.001, y)]
  })
  return sweep(m, rows, dye, sides, axis)
}

// The loins rise to the pale tail root. The breast drops forward
// and the neck twists inward between the collar and planted forepaws.
const profile = [
  [-1.51, 1.26, -1.07, 0.008, 0.008],
  [-1.42, 1.28, -1.06, 0.137, 0.184],
  [-1.24, 1.29, -1.055, 0.244, 0.255],
  [-1.03, 1.29, -1.06, 0.282, 0.27],
  [-0.83, 1.26, -1.066, 0.263, 0.275],
  [-0.61, 1.212, -1.073, 0.276, 0.319],
  [-0.35, 1.169, -1.077, 0.299, 0.366],
  [-0.08, 1.116, -1.066, 0.299, 0.383],
  [0.13, 1.082, -1.039, 0.275, 0.315],
  [0.31, 1.06, -0.976, 0.247, 0.269],
  [0.46, 1.013, -0.886, 0.199, 0.2],
  [0.59, 0.974, -0.783, 0.145, 0.147],
  [0.66, 0.943, -0.738, 0.038, 0.043],
]

function trunk(m, ground) {
  function surface(x, a, extra = 0) {
    const i = Math.min(profile.length - 2, Math.max(0, profile.findIndex((q) => q[0] >= x) - 1))
    const left = profile[i],
      right = profile[i + 1]
    const t = MathUtils.clamp((x - left[0]) / (right[0] - left[0]), 0, 1)
    const z = mix(left[2], right[2], t)
    const c = Math.cos(a),
      s = Math.sin(a)
    const blade = 0.022 * bell((x - 0.13 - 0.08 * c) / 0.19) * Math.sin(2 * a) ** 2
    const ribs = 0.009 * bell((x + 0.35) / 0.39) * Math.sin(27 * x + 2 * c) * s * s
    return [
      x,
      ground(x, z) + mix(left[1], right[1], t) + c * (mix(left[4], right[4], t) + extra),
      z + s * (mix(left[3], right[3], t) + blade + ribs + extra),
    ]
  }
  const rows = m.world.cpu ? 32 : 64
  rings(
    m,
    rows,
    m.world.cpu ? 20 : 40,
    (i, a) => surface(mix(profile[0][0], profile.at(-1)[0], i / (rows - 1)), a),
    (x, y, z) => {
      const nearHip = bell((x + 1.17) / 0.3) * ease(z, -1.07, -0.84)
      const croup = bell((x + 1.2) / 0.25) * ease(y - ground(x, z), 1.36, 1.55)
      const chest = bell((x - 0.25) / 0.24) * bell((y - ground(x, z) - 0.83) / 0.13)
      return dark(x, y, z)
        .lerp(umber, 0.35 * chest)
        .lerp(bone, Math.min(1, 0.83 * nearHip + 0.55 * croup))
    }
  )
  return surface
}

function limbs(m, ground) {
  for (const rear of [true, false]) {
    for (const z of [-0.75, -1.33]) {
      const start = m.shapes.length
      const near = z > -1
      const x = rear ? -1.5 : 0.12
      const zTop = near ? -0.876 : -1.225
      const profile = rear
        ? [
            [-1.235, 1.4, zTop, 0.079, 0.094],
            [-1.228, 1.28, zTop, 0.203, 0.159],
            [-1.194, 1.13, mix(z, zTop, 0.53), 0.205, 0.154],
            [-1.17, 0.945, mix(z, zTop, 0.36), 0.165, 0.121],
            [-1.19, 0.8, mix(z, zTop, 0.24), 0.134, 0.1],
            [-1.37, 0.623, z, 0.092, 0.08],
            [-1.54, 0.49, z, 0.062, 0.065],
            [-1.551, 0.415, z, 0.069, 0.066],
            [-1.531, 0.328, z, 0.054, 0.06],
            [-1.524, 0.212, z, 0.047, 0.05],
            [-1.522, 0.115, z, 0.047, 0.052],
            [-1.533, 0.06, z, 0.039, 0.047],
          ]
        : [
            [0.235, 1.21, zTop, 0.105, 0.093],
            [0.219, 1.113, zTop, 0.147, 0.142],
            [0.22, 0.973, mix(z, zTop, 0.57), 0.145, 0.127],
            [0.178, 0.836, mix(z, zTop, 0.44), 0.117, 0.109],
            [0.091, 0.704, mix(z, zTop, 0.32), 0.083, 0.082],
            [0.054, 0.6, mix(z, zTop, 0.23), 0.071, 0.073],
            [0.09, 0.503, mix(z, zTop, 0.18), 0.063, 0.066],
            [0.102, 0.405, z, 0.054, 0.054],
            [0.112, 0.295, z, 0.049, 0.052],
            [0.103, 0.174, z, 0.041, 0.047],
            [0.095, 0.09, z, 0.044, 0.045],
            [0.111, 0.05, z, 0.044, 0.049],
          ]
      const pigment = (px, y, pz) => {
        const height = y - ground(px, pz)
        const hair = 0.074 * Math.sin(150 * pz - 42 * px + height * 5)
        if (rear && near) {
          const light = 0.37 + 0.4 * ease(height, 0.07, 0.97) + 0.17 * ease(pz, z - 0.12, z + 0.13)
          return umber.clone().lerp(bone, light + hair + 0.045 * brush(px, y, pz))
        }
        return dark(px, y, pz).lerp(ash, 0.25 * bell((height - 0.37) / 0.2) + hair)
      }
      contour(
        m,
        profile.map(([px, y, pz, r, d]) => [px, ground(px, pz) + y, pz, r, d]),
        pigment,
        m.world.cpu ? 12 : 24
      )
      m.oval([x, ground(x, z) + 0.062, z], [0.096, 0.06, 0.073], pigment, [0, 0, -0.12], 20)
      for (let toe = -1.5; toe <= 1.5; toe++) {
        const px = x + 0.07 - 0.014 * Math.abs(toe),
          pz = z + 0.035 * toe
        const y = ground(px, pz)
        m.oval([px, y + 0.034, pz], [0.055, 0.034, 0.024], pigment, [0, -0.12 * toe, 0], 12)
        m.oval(
          [px + 0.044, ground(px + 0.044, pz) + 0.021, pz],
          [0.023, 0.013, 0.01],
          rear && near ? 0x9c8569 : 0x3f352d,
          [0, -0.12 * toe, -0.24],
          9
        )
      }
      // The sole follows the actual slope even under the spread toes.
      for (let j = start; j < m.shapes.length; j++) {
        const g = m.shapes[j]
        const p = g.attributes.position
        let adjusted = false
        for (let i = 0; i < p.count; i++) {
          const sole = ground(p.getX(i), p.getZ(i)) + 0.00021
          if (p.getY(i) >= sole) continue
          p.setY(i, sole)
          adjusted = true
        }
        if (adjusted) g.computeVertexNormals()
      }
    }
  }
}

const steel = color(0x393533)
const silver = color(0xc3b9a8)
const blueIron = color(0x54595e)

function iron(x, y, z, light) {
  const strokes = 0.043 * Math.sin(118 * x - 38 * y + 64 * z) + 0.035 * brush(x, y, z)
  return steel
    .clone()
    .lerp(blueIron, 0.28 + 0.19 * Math.sin(9 * x - 8 * z))
    .lerp(silver, MathUtils.clamp(light + strokes, 0, 0.86))
}

function plate(w, parent, surface, i) {
  const m = new Model(w, 1619, 891, name + ' · пластина ' + (i + 1))
  const start = [-1.13, -0.76, -0.41, -0.052][i]
  const width = [0.46, 0.43, 0.431, 0.458][i]
  const span = [1.43, 1.55, 1.59, 1.51][i]
  const at = surface(start + 0.07, 0, 0.04)
  const point = (u, v) => {
    const a = span * (2 * v - 1)
    const x = start + width * u - (0.106 + 0.084 * u) * Math.abs(Math.sin(a)) ** 2
    const arch = Math.sin(Math.PI * u) * (0.018 + 0.013 * Math.cos(a))
    const p = surface(x, a, 0.042 + arch + 0.025 * (1 - u))
    return p.map((e, k) => e - at[k])
  }
  const n = w.cpu ? 14 : 31,
    h = w.cpu ? 8 : 15
  const g = new BufferGeometry(),
    vertices = [],
    triangles = []
  for (let j = 0; j <= h; j++) {
    for (let k = 0; k <= n; k++) {
      vertices.push(...point(j / h, k / n))
      const v = j * (n + 1) + k
      if (j < h && k < n) triangles.push(v, v + 1, v + n + 1, v + 1, v + n + 2, v + n + 1)
    }
  }
  g.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3))
  g.setIndex(triangles)
  g.computeVertexNormals()
  m.ink(g, (x, y, z, v) => {
    const u = Math.floor(v / (n + 1)) / h,
      a = (2 * ((v % (n + 1)) / n) - 1) * span
    const beam = bell((a - (0.7 + 0.39 * u)) / 0.67)
    return iron(x, y, z, (0.77 - 0.226 * i) * beam + 0.13 * bell((u - 0.9) / 0.06) - 0.09)
  })
  // Rolled edges seat each plate into the next. The edge curls and rivet
  // catches are separate relief, including the dark side of the animal.
  for (const u of [0, 1]) {
    const points = Array.from({ length: 11 }, (_, j) => point(u, j / 10))
    m.curl(
      points,
      points.map(() => 0.012),
      0x251f1b,
      25,
      6
    )
    const lip = points.map(([x, y, z]) => [x + 0.007, y + 0.011, z + 0.003])
    m.curl(
      lip,
      lip.map(() => 0.006),
      (x, y, z) => iron(x, y, z, 0.64 - 0.12 * i + 1.1 * z),
      25,
      6
    )
  }
  for (const v of [0, 1]) {
    const hem = Array.from({ length: 8 }, (_, j) => point(j / 7, v))
    m.curl(
      hem,
      hem.map(() => 0.009),
      (x, y, z) => iron(x, y, z, 0.05 + 0.09 * (3 - i)),
      20,
      6
    )
  }
  for (const v of [0.052, 0.948]) {
    const [x, y, z] = point(0.62, v)
    const side = v < 0.5 ? -1 : 1
    m.oval([x, y + 0.004, z + 0.009 * side], [0.031, 0.027, 0.017], 0x211c19, [], 12)
    m.oval([x + 0.005, y + 0.008, z + 0.02 * side], [0.02, 0.017, 0.014], 0x9d998a, [], 12)
    m.oval([x + 0.002, y + 0.018, z + 0.027 * side], [0.007, 0.005, 0.004], 0xe1d8bb, [], 8)
  }
  return mount(m, parent, at)
}

function curledTail(w, parent, anchor) {
  const m = new Model(w, 1619, 891, name + ' · хвост')
  const skin = color(0x8b6556)
  const pearl = color(0xe5d8ba)
  const dye = (x, y, z) =>
    skin
      .clone()
      .lerp(pearl, 0.25 + 0.53 * ease(-x + y * 0.43, 0, 0.31) + 0.16 * ease(z, -0.04, 0.09))
      .multiplyScalar(1 + 0.048 * brush(x, y, z))
  m.curl(
    [
      [0.095, -0.122, -0.024],
      [-0.02, -0.026, -0.004],
      [-0.183, 0.008, 0.015],
      [-0.352, 0.033, 0.015],
      [-0.467, 0.134, 0.019],
      [-0.5, 0.268, 0.029],
      [-0.465, 0.4, 0.044],
      [-0.365, 0.509, 0.065],
      [-0.223, 0.545, 0.083],
      [-0.107, 0.505, 0.099],
      [-0.062, 0.464, 0.103],
    ],
    [0.116, 0.093, 0.054, 0.043, 0.033, 0.028, 0.024, 0.021, 0.018, 0.015, 0.008],
    dye,
    69,
    18
  )
  m.oval([-0.03, 0.423, 0.104], [0.103, 0.116, 0.094], dye, [0.06, 0, 0.12], 30)
  return mount(m, parent, anchor)
}

function disc(w, head) {
  const m = new Model(w, 1619, 891, name + ' · диск')
  const shape = [
    [0.001, -0.034],
    [0.16, -0.038],
    [0.78, -0.029],
    [0.985, -0.009],
    [1, 0.001],
    [0.989, 0.012],
    [0.927, 0.017],
    [0.77, 0.014],
    [0.39, -0.002],
    [0.11, -0.019],
    [0.001, -0.022],
  ]
  const sides = w.cpu ? 28 : 54
  rings(
    m,
    shape.length,
    sides,
    (i, a) => {
      const [r, y] = shape[i]
      return [
        0.33 * r * Math.cos(a),
        y + 0.007 * r ** 2 * (2 * Math.cos(a) + Math.sin(3 * a)),
        -0.264 * r * Math.sin(a),
      ]
    },
    (x, y, z, v) => {
      const row = Math.floor(v / sides)
      const lip = row === 4 || row === 5
      const glint = bell((z + 0.38 * x - 0.19) / 0.089)
      const arcs = Math.sin(205 * Math.hypot(x, 1.25 * z) + 9 * x) * 0.045
      return iron(x, y, z, 0.055 + arcs + (lip ? 0.51 : 0.17) * glint)
    }
  )
  m.oval([0.006, -0.008, 0.008], [0.047, 0.023, 0.045], 0x342b23, [], 22)
  sweep(
    m,
    [
      [0.006, -0.009, 0.008, 0.033, 0.029],
      [0.009, 0.037, 0.001, 0.023, 0.018],
      [0.022, 0.153, -0.019, 0.017, 0.012],
      [0.037, 0.314, -0.056, 0.011, 0.009],
      [0.051, 0.479, -0.104, 0.006, 0.005],
      [0.07, 0.64, -0.154, 0.0005, 0.0005],
    ],
    (x, y, z) => iron(x, y, z, 0.056 + 0.33 * ease(z + 0.25 * y, -0.009, 0.017)),
    9
  )
  const o = mount(m, head, [0.063, 0.332, 0.067])
  o.rotation.set(0.52, 0.06, -0.27)
  return o
}

const muzzleColor = color(0xb59d7c)
const quiff = color(0x574b3e)

function headDye(x, y, z) {
  const mask = ease(x + 0.82 * z, 0.56, 1.02)
  const streak = Math.sin(101 * y + 23 * (x - z)) * 0.072
  const face = dark(x, y, z).lerp(quiff, mask * (0.24 + streak))
  return face.lerp(muzzleColor, mask * (0.27 + 0.57 * ease(x + z, 0.81, 1.16)))
}

function snout(m) {
  const sides = m.world.cpu ? 18 : 33
  contour(
    m,
    [
      [-0.175, 0.051, -0.069, 0.009, 0.013],
      [-0.113, 0.036, -0.045, 0.133, 0.141],
      [-0.019, 0.024, 0.006, 0.167, 0.181],
      [0.092, 0.039, 0.079, 0.198, 0.205],
      [0.189, 0.011, 0.164, 0.187, 0.177],
      [0.278, -0.025, 0.246, 0.164, 0.144],
      [0.345, -0.069, 0.308, 0.137, 0.108],
      [0.408, -0.125, 0.365, 0.108, 0.077],
      [0.474, -0.153, 0.422, 0.087, 0.065],
      [0.538, -0.181, 0.483, 0.077, 0.054],
      [0.576, -0.204, 0.515, 0.067, 0.041],
      [0.598, -0.213, 0.535, 0.014, 0.017],
    ],
    headDye,
    sides,
    [0, 1, 0]
  )
  m.oval(
    [0.595, -0.216, 0.541],
    [0.046, 0.036, 0.071],
    (x, y, z) =>
      color(0x4e3e34).lerp(muzzleColor, 0.27 + 0.3 * ease(y, -0.239, -0.187) + 0.07 * brush(x, y, z)),
    [0, -0.71, -0.21],
    23
  )
  for (const s of [-1, 1]) {
    m.oval(
      [0.613 - 0.036 * s, -0.215, 0.555 + 0.035 * s],
      [0.018, 0.01, 0.014],
      0x30231e,
      [0, -0.71, 0.192],
      12
    )
  }
}

function lowerJaw(w, head) {
  const m = new Model(w, 1619, 891, name + ' · челюсть')
  sweep(
    m,
    [
      [0.021, 0.009, -0.005, 0.035, 0.042],
      [0.069, -0.035, 0.046, 0.118, 0.06],
      [0.137, -0.067, 0.112, 0.097, 0.045],
      [0.202, -0.079, 0.172, 0.069, 0.036],
      [0.268, -0.105, 0.231, 0.057, 0.028],
      [0.321, -0.123, 0.279, 0.05, 0.024],
      [0.357, -0.122, 0.304, 0.012, 0.013],
      [0.367, -0.111, 0.312, 0.001, 0.002],
    ],
    (x, y, z) => dark(x, y, z).lerp(muzzleColor, 0.22 + 0.26 * ease(x, 0.18, 0.36)),
    w.cpu ? 13 : 22,
    [0, 1, 0]
  )
  for (const s of [-1, 1]) {
    m.curl(
      [
        [0.092 - 0.072 * s, -0.035, 0.078 + 0.072 * s],
        [0.164 - 0.061 * s, -0.049, 0.139 + 0.061 * s],
        [0.237 - 0.042 * s, -0.068, 0.2 + 0.045 * s],
        [0.31 - 0.03 * s, -0.093, 0.264 + 0.03 * s],
        [0.364, -0.11, 0.306],
      ],
      [0.001, 0.0059, 0.0065, 0.007, 0.002],
      0x251813,
      21,
      6
    )
  }
  return mount(m, head, [0.241, -0.145, 0.224])
}

function eyes(w, m, head, s) {
  const axis = [0.187 - 0.116 * s, 0.005, 0.17 + 0.122 * s]
  const rot = [0, -0.79 * s, -0.22 * s]
  const local = (x, y, z) => [axis[0] + x, axis[1] + y, axis[2] + z]
  m.oval(local(0, 0, 0), [0.079, 0.047, 0.043], 0x2d221a, rot, 23)
  m.curl(
    [
      local(-0.043, -0.008, -0.018),
      local(-0.021, 0.032, 0.011 * s),
      local(0.022, 0.043, 0.024 * s),
      local(0.061, 0.019, 0.031 * s),
      local(0.079, -0.015, 0.025 * s),
    ],
    [0.001, 0.022, 0.026, 0.017, 0.001],
    dark,
    20,
    8
  )
  const e = new Model(w, 1619, 891, name + ' · глаз')
  e.oval([0, 0, 0], [0.052, 0.027, 0.031], 0x2c241c, [], 21)
  e.oval([0.014, -0.001, 0.023 * s], [0.028, 0.022, 0.011], 0x806339, [], 18)
  e.oval([0.021, -0.002, 0.029 * s], [0.017, 0.017, 0.008], 0x211711, [], 16)
  e.oval([0.021, 0.009, 0.035 * s], [0.007, 0.005, 0.0037], 0xe4d3a6, [], 9)
  const o = mount(e, head, local(-0.014 * s, 0, 0.025 * s))
  o.rotation.set(...rot)
  return o
}

function ear(w, parent, s) {
  const m = new Model(w, 1619, 891, name + ' · ухо')
  sweep(
    m,
    [
      [0.038, 0.021, -0.024 * s, 0.061, 0.052],
      [-0.005, 0.013, 0.008 * s, 0.069, 0.046],
      [-0.046, -0.059, 0.041 * s, 0.062, 0.031],
      [-0.069, -0.122, 0.065 * s, 0.044, 0.022],
      [-0.098, -0.166, 0.081 * s, 0.019, 0.013],
      [-0.115, -0.175, 0.077 * s, 0.001, 0.001],
    ],
    dark,
    17
  )
  m.curl(
    [
      [0.021, 0.016, 0.022 * s],
      [-0.024, -0.028, 0.052 * s],
      [-0.064, -0.1, 0.081 * s],
      [-0.105, -0.171, 0.084 * s],
    ],
    [0.006, 0.018, 0.014, 0.002],
    (x, y, z) => dark(x, y, z).lerp(umber, 0.3),
    21,
    7
  )
  return mount(m, parent, [0.025 - 0.124 * s, 0.09, 0.049 + 0.138 * s])
}

function whiskers(w, parent, s) {
  const m = new Model(w, 1619, 891, name + ' · усы')
  const count = w.cpu ? 4 : 7
  const at = [0.516 - 0.034 * s, -0.201, 0.452 + 0.046 * s]
  for (let i = 0; i < count; i++) {
    const q = (i + 0.4) / count
    const span = 0.77 + 0.23 * Math.sin(i * 2.4) ** 2
    const root = [q * 0.056, (q - 0.5) * 0.072, s * q * 0.013]
    const points = [
      root,
      [root[0] + 0.065, root[1] + 0.018, root[2] + s * 0.043],
      [root[0] + 0.154 * span, root[1] + 0.062 + 0.054 * q, root[2] + s * 0.064],
      [root[0] + 0.268 * span, root[1] + 0.052 + 0.135 * q, root[2] + s * 0.071],
    ]
    m.oval(root, [0.0064, 0.0055, 0.0046], 0x6a5541, [], 8)
    m.curl(
      points,
      [0.0034, 0.0021, 0.0014, 0.00028],
      (x, y, z) => color(0xb5a389).lerp(color(0xebdab5), 0.3 + 0.22 * Math.sin(83 * x + 21 * y)),
      16,
      5
    )
  }
  return mount(m, parent, at)
}

export function spike(w, root, floor, throat) {
  const resting = throat.y
  const m = new Model(w, 1619, 891, name)
  const surface = trunk(m, floor)
  limbs(m, floor)
  const body = mount(m, root, [0, 0, 0])
  const plates = Array.from({ length: 4 }, (_, i) => plate(w, body, surface, i))
  const tailX = -1.165,
    tailZ = -1.042
  const tail = curledTail(w, body, [tailX, floor(tailX, tailZ) + 1.52, tailZ])

  const contact = [1.11, floor(1.11, -0.16) + 0.596, -0.16]
  const pivot = [0.525, contact[1] + 0.29, -0.715]
  const face = new Model(w, 1619, 891, name + ' · голова')
  const head = new Object3D()
  body.add(head)
  snout(face)
  face.oval([0.077, 0.239, 0.074], [0.141, 0.086, 0.109], 0x302620, [0.32, -0.5, -0.2], 22)
  const gaze = [-1, 1].map((s) => eyes(w, face, head, s))
  mount(face, head, [0, 0, 0])
  const pinnae = [-1, 1].map((s) => ear(w, head, s))
  const bristles = [-1, 1].map((s) => whiskers(w, head, s))
  const jaw = lowerJaw(w, head)
  const helm = disc(w, head)

  const mouth = new Object3D()
  mouth.name = name + ' · дыхание'
  mouth.position.set(0.6, -0.29, 0.57)
  head.add(mouth)
  const clang = new Object3D()
  clang.name = name + ' · лязг'
  clang.position.subVectors(new Vector3(...surface(-0.33, 0.92, 0.07)), plates[1].position)
  plates[1].add(clang)
  body.userData.mouth = mouth
  body.userData.plates = clang
  body.userData.contact = contact

  function move(time) {
    const t = ((time % 18) + 18) % 18
    const awake = pulse(t, 2, 2.66, 14.5, 16)
    const answer = pulse(t, 2.82, 3.42, 4.49, 5.44)
    const sniff = pulse(t, 4.38, 4.54, 4.7, 5.17)
    const hear = pulse(t, 9.6, 10.16, 11.01, 12.08)
    const throwOff = pulse(t, 12.18, 12.6, 12.77, 13.48)
    const breath = awake * Math.sin((t - 2.25) * 2.08)
    head.position.set(
      pivot[0] + 0.013 * sniff,
      pivot[1] + (throat.y - resting) - 0.019 + 0.02 * answer + 0.02 * throwOff,
      pivot[2]
    )
    head.rotation.set(
      0.05 + 0.011 * breath + 0.018 * throwOff,
      0.061 * hear + 0.027 * answer + 0.022 * throwOff * Math.sin(37 * (t - 12.62)),
      -0.05 + 0.008 * breath + 0.031 * answer + 0.021 * hear + 0.02 * throwOff
    )
    jaw.rotation.set(-0.013 * sniff, 0, -0.012 * sniff)
    helm.rotation.set(0.52 + 0.019 * throwOff * Math.sin(36 * (t - 12.62)), 0.06, -0.27)
    for (let i = 0; i < plates.length; i++) {
      const jolt = Math.max(0, t - (12.62 + i * 0.031))
      const rattle = throwOff * Math.sin(39 * jolt) * Math.exp(-8 * jolt)
      plates[i].rotation.set(0.018 * rattle, 0.012 * rattle, (0.021 + 0.003 * i) * rattle)
    }
    const shut = pulse(t, 5.74, 5.82, 5.87, 6.01) + pulse(t, 10.56, 10.64, 10.69, 10.8) + 0.73 * throwOff
    for (const [i, s] of [-1, 1].entries()) {
      const flick = pulse(t, 9.8 + 0.18 * i, 10.02 + 0.18 * i, 10.13 + 0.18 * i, 10.49 + 0.18 * i)
      gaze[i].scale.y = 1 - 0.94 * shut
      gaze[i].rotation.y = s * (-0.79 + 0.19 * hear - 0.11 * sniff)
      gaze[i].rotation.z = s * (-0.22 + 0.14 * answer)
      pinnae[i].rotation.set(s * (0.105 * flick + 0.041 * throwOff), -s * 0.089 * hear, -0.09 * flick)
      bristles[i].rotation.set(s * 0.05 * sniff, s * 0.024 * sniff, 0.052 * sniff + 0.012 * breath)
    }
    tail.rotation.set(0.024 * hear + 0.061 * throwOff, 0.008 * breath - 0.041 * answer, 0.016 * breath)
  }
  move(0)
  w.animate.push(move)
  return body
}
