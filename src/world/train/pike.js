import * as T from 'three'
import { Forms } from '../../forms.js'
import { clamp, color, mix, randomSeed, TAU } from '../../paint.js'
import { blend, placeParts, rings } from '../sculpt.js'

// X, underside, back, half breadth. The five sections over the cushion
// share the tench's dimensions so the rider's hands meet the belly.
const body = [
  [-1.19, 0.239, 0.239, 0],
  [-1.155, 0.185, 0.303, 0.042],
  [-1.08, 0.165, 0.323, 0.068],
  [-0.977, 0.148, 0.345, 0.081],
  [-0.824, 0.11, 0.416, 0.121],
  [-0.643, 0.073, 0.47, 0.154],
  [-0.38, 0.029, 0.521, 0.196],
  [-0.19, 0, 0.566, 0.229],
  [0, 0, 0.601, 0.248],
  [0.19, 0, 0.617, 0.255],
  [0.36, 0.013, 0.62, 0.248],
  [0.493, 0.043, 0.597, 0.233],
  [0.625, 0.092, 0.538, 0.204],
  [0.706, 0.164, 0.494, 0.183],
  [0.786, 0.201, 0.429, 0.149],
  [0.877, 0.211, 0.364, 0.125],
  [0.986, 0.228, 0.333, 0.112],
  [1.066, 0.248, 0.33, 0.102],
  [1.1, 0.266, 0.313, 0.071],
  [1.115, 0.284, 0.284, 0],
]

function section(x) {
  const i = body.findIndex(([at]) => at >= x)
  if (i <= 0) return i === 0 ? body[0] : body.at(-1)
  const a = body[i - 1],
    b = body[i]
  return blend(a, b, (x - a[0]) / (b[0] - a[0]))
}

function surface(x, angle, side = 1, lift = 0) {
  const [, low, high, width] = section(x)
  // Drop the widest point to the lip as the snout flattens.
  const mid = mix(low, high, mix(0.5, 0.097, T.MathUtils.smoothstep(x, 0.7, 0.856)))
  const h = Math.sin(angle)
  return [x, mid + h * (lift + (h < 0 ? mid - low : high - mid)), side * (width + lift) * Math.cos(angle)]
}

const ink = color(0x1b3342),
  blue = color(0x638798),
  silver = color(0xc1d6d6),
  ivory = color(0xffefc7)
function skin(x, y) {
  const [, low, high] = section(x)
  const h = (y - low) / Math.max(0.001, high - low)
  const shine = clamp(0.44 + 0.42 * x + 0.55 * (h - 0.5))
  const ripple = 0.049 * Math.sin(31 * x + 2 * Math.cos(y * 15)) + 0.024 * Math.cos(104 * y - 11 * x)
  return ink
    .clone()
    .lerp(blue, clamp(0.87 + 0.48 * x + ripple))
    .lerp(silver, shine ** 2)
    .lerp(ivory, clamp(1 - h * 3.71) * clamp(x + 1.14) * 0.89)
    .multiplyScalar(1 + ripple)
}

function sheet(m, cols, rows, point, paint) {
  const g = new T.PlaneGeometry(1, 1, cols, rows)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = (i % (cols + 1)) / cols,
      v = Math.floor(i / (cols + 1)) / rows
    p.setXYZ(i, ...point(u, v))
  }
  g.computeVertexNormals()
  m.ink(g, paint)
}

function markings(m, side, lite) {
  const rand = randomSeed(211 + side)
  // Stagger the pike's oblong flecks, with the narrowest row picking out
  // the lateral line. Each fleck follows the curvature of the flank.
  const n = lite ? 4 : 6
  for (let row = -3; row <= 5; row++) {
    for (let i = 0; i < 14; i++) {
      const x = 0.414 - (i + 0.46 * (row & 1)) * 0.105 + rand(-0.009, 0.009)
      const a = row * 0.221 + (row ? rand(-0.044, 0.044) : 0)
      if (row && rand() < 0.22) continue
      const width = rand(0.024, 0.046),
        height = row ? rand(0.052, 0.104) : 0.025
      const glint = rand(0.36, 0.77)
      sheet(
        m,
        n,
        2,
        (u, v) => {
          const t = -Math.cos(Math.PI * u),
            arc = Math.sin(Math.PI * u)
          return surface(
            x + width * t,
            a + height * ((v * 2 - 1) * arc - 0.42 * t),
            side,
            0.003 + 0.002 * arc
          )
        },
        (x, y, z, k) => {
          const band = Math.floor(k / (n + 1))
          const gleam = Math.sin((Math.PI * (k % (n + 1))) / n)
          return skin(x, y).lerp(
            band === 0 ? ink : band === 1 ? ivory : silver,
            band === 1 ? glint * gleam : 0.18 * gleam
          )
        }
      )
    }
  }
}

// The dark bars cross the ridges of the fin rays. Scallop the membrane
// between adjacent rays and roll the trailing edge out of the plane.
function fin(m, root, tips, rays, light, side = 1) {
  const rim = new T.CatmullRomCurve3(tips.map((p) => new T.Vector3(...p)))
  const tint = color(light)
  sheet(
    m,
    2 * rays,
    10,
    (u, v) => {
      const ridge = Math.cos(TAU * rays * u)
      const p = blend(blend(...root, u), rim.getPoint(u).toArray(), v * (0.982 + 0.018 * ridge))
      p[2] += side * (0.017 * Math.sin(v * Math.PI) + 0.004 * v * ridge)
      return p
    },
    (x, y, z, i) => {
      const column = i % (2 * rays + 1),
        row = Math.floor(i / (2 * rays + 1))
      const bar = Math.sin(1.58 * row + 0.64 * Math.cos(column * 0.46))
      return ink.clone().lerp(tint, (column % 2 ? 0.34 : 0.68) + 0.16 * bar + (row === 10 ? 0.15 : 0))
    }
  )
}

function cheek(m, side) {
  const cover = new Forms()
  const edge = (a) => 0.483 + 0.14 * (a - 0.08) ** 2
  const seam = Array.from({ length: 15 }, (_, i) => {
    const a = -1.1 + (2.2 * i) / 14
    return surface(edge(a), a, side, 0.003)
  })
  m.curl(seam, [0.002, 0.009, 0.013, 0.009, 0.002], 0x602f2c, 18, 6)
  sheet(
    cover,
    16,
    8,
    (u, v) => {
      const a = 2.2 * (u - 0.5)
      return surface(
        mix(0.705, edge(a), v),
        a,
        side,
        0.004 + 0.022 * Math.sin(2.56 * v) * Math.sin(Math.PI * u)
      )
    },
    (x, y, z, i) => {
      const row = Math.floor(i / 17)
      return skin(x, y).lerp(row === 7 ? ink : ivory, row === 8 ? 0.75 : row === 7 ? 0.38 : 0.11)
    }
  )
  const eye = m.shapes.length
  m.oval([0, 0, 0], [0.079, 0.07, 0.029], 0x213741, undefined, 18)
  m.oval([0, 0, side * 0.022], [0.061, 0.056, 0.018], 0xc98937, undefined, 18)
  m.ring([0, 0, side * 0.034], 0.044, 0.006, 0xffdf83, [0, 0, 0], 20)
  m.oval([0.006, 0, side * 0.036], [0.04, 0.039, 0.014], 0x101e22, undefined, 16)
  m.oval([0.02, 0.018, side * 0.049], [0.012, 0.01, 0.004], 0xffffed, undefined, 10)
  placeParts(m, eye, surface(0.743, 0.405, side, 0.003), [-0.32 * side, 0.66 * side, 0])
  m.oval(
    surface(0.96, 0.58, side),
    [0.022, 0.007, 0.007],
    0x314553,
    [-0.51 * side, 0.23 * side, -0.27],
    10
  )
  return cover
}

function mandible(m, sides) {
  const jaw = new Forms()
  const lower = [
    [0.552, 0.196, 0.196, 0],
    [0.638, 0.099, 0.231, 0.147],
    [0.715, 0.11, 0.218, 0.172],
    [0.81, 0.127, 0.206, 0.146],
    [0.946, 0.15, 0.213, 0.118],
    [1.061, 0.18, 0.239, 0.105],
    [1.122, 0.216, 0.265, 0.074],
    [1.14, 0.249, 0.249, 0],
  ]
  rings(
    jaw,
    lower.length,
    sides,
    (i, a) => {
      const [x, low, high, width] = lower[i]
      const lip = high - 0.08 * (high - low),
        h = Math.cos(a)
      return [x, lip + h * (h < 0 ? lip - low : high - lip), width * Math.sin(a)]
    },
    (x, y, z, i) => {
      const h = Math.cos((TAU * i) / sides)
      return h > 0.01 ? color(0x592f2b) : silver.clone().lerp(ivory, 0.34 - 0.6 * h)
    }
  )
  for (const side of [-1, 1]) {
    m.curl(
      [
        surface(0.666, -0.71, side, 0.003),
        surface(0.706, -0.622, side, 0.003),
        surface(0.786, -0.593, side, 0.003),
        ...[0.852, 0.94, 1.066, 1.1, 1.115].map((x) => surface(x, 0, side, 0.002)),
      ],
      [0.002, 0.013, 0.01, 0.007],
      0x374445,
      22,
      6
    )
    // Fine, backward curving teeth between the longer canines.
    for (let i = 0; i < 7; i++) {
      const j = 3 + Math.floor(i / 3)
      const [x, , y, z] = blend(lower[j], lower[j + 1], (i % 3) / 3)
      const length = i === 3 ? 0.026 : i % 3 ? 0.011 : 0.019
      jaw.rod(
        [x, y - 0.011, side * z * 0.83],
        [x - 0.009, y + length, side * z * 0.79],
        0.004 + length * 0.21,
        0.001,
        0xf7e7be,
        7
      )
    }
  }
  return jaw
}

function part(w, forms, name, origin = [0, 0, 0]) {
  const mesh = forms.mesh(w.paints[1])
  mesh.name = name
  mesh.position.set(...origin)
  const g = mesh.geometry
  g.translate(-origin[0], -origin[1], -origin[2])
  g.setAttribute('art', new T.BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3))
  return mesh
}

export function pike(w) {
  const m = new Forms(),
    rudder = new Forms(),
    covers = []
  const sides = w.cpu ? 24 : 40
  rings(m, body.length, sides, (i, a) => surface(body[i][0], Math.PI / 2 - a), skin)
  // Opposing dorsal and anal fins lie well aft, close to the fork.
  fin(
    m,
    [
      [-0.924, 0.335, 0],
      [-0.556, 0.46, 0],
    ],
    [
      [-1.05, 0.436, 0],
      [-0.94, 0.503, 0],
      [-0.838, 0.614, 0],
      [-0.738, 0.624, 0],
      [-0.548, 0.473, 0],
    ],
    13,
    0xa7b7a5
  )
  fin(
    m,
    [
      [-0.923, 0.162, 0],
      [-0.63, 0.098, 0],
    ],
    [
      [-0.995, 0.077, 0],
      [-0.861, 0.026, 0],
      [-0.777, 0.012, 0],
      [-0.623, 0.078, 0],
    ],
    9,
    0xb59a64
  )
  fin(
    rudder,
    [
      [-1.086, 0.172, 0],
      [-1.086, 0.312, 0],
    ],
    [
      [-1.552, 0.018, 0],
      [-1.531, 0.133, 0.014],
      [-1.386, 0.265, 0.029],
      [-1.556, 0.43, 0.018],
      [-1.594, 0.584, 0],
    ],
    20,
    0x7d9b9d
  )
  for (const d of [-1, 1]) {
    markings(m, d, w.cpu)
    covers.push(part(w, cheek(m, d), 'Жаберная крышка щуки', [0.705, 0.304, d * 0.18]))
    fin(
      m,
      [surface(0.518, -0.55, d), surface(0.491, -0.25, d)],
      [
        [0.31, 0.099, d * 0.263],
        [0.329, 0.178, d * 0.287],
        [0.416, 0.23, d * 0.271],
        [0.488, 0.244, d * 0.227],
      ],
      10,
      0xd9cd9d,
      d
    )
    fin(
      m,
      [surface(-0.392, -0.86, d), surface(-0.306, -1.04, d)],
      [
        [-0.559, 0.066, d * 0.203],
        [-0.521, 0.033, d * 0.207],
        [-0.433, 0.018, d * 0.169],
        [-0.32, 0.049, d * 0.116],
      ],
      7,
      0xc9a168,
      d
    )
  }
  const jaw = part(w, mandible(m, sides), 'Челюсть щуки', [0.668, 0.197, 0])
  const tail = part(w, rudder, 'Хвост щуки', [-1.086, 0.244, 0])
  const fish = part(w, m, 'Серебряная щука')
  fish.add(tail, jaw, ...covers)
  w.animate.push((t) => {
    const dt = (t % 17.6) - 8.8
    const phase = (TAU * dt) / 17.6
    const slap = Math.exp(-23 * dt * dt)
    const gasp = Math.exp(-7 * (dt + 0.13) ** 2)
    const breath = 0.5 + 0.5 * Math.cos(10 * phase)
    tail.rotation.y = 0.067 * Math.sin(phase * 6) + 0.55 * slap * Math.cos(16 * dt)
    tail.rotation.z = -0.032 * Math.sin(phase * 3) - 0.196 * slap
    jaw.rotation.z = -0.046 * breath - 0.123 * gasp
    for (const cover of covers)
      cover.rotation.y = Math.sign(cover.position.z) * (0.012 + 0.069 * breath + 0.128 * slap)
  })
  return fish
}
