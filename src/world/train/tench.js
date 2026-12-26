import * as T from 'three'
import { Forms } from '../../forms.js'
import { clamp, color, mix, TAU } from '../../paint.js'
import { blend, rings } from '../sculpt.js'

// Stations along the raised tail, broad silver belly and tapering snout.
// The underside bears on the pad between the two central stations.
const profile = [
  [-1.21, 0.382, 0.382, 0],
  [-1.17, 0.31, 0.45, 0.039],
  [-1.09, 0.291, 0.458, 0.062],
  [-0.96, 0.252, 0.457, 0.079],
  [-0.76, 0.174, 0.466, 0.115],
  [-0.57, 0.094, 0.483, 0.161],
  [-0.38, 0.029, 0.521, 0.196],
  [-0.19, 0, 0.566, 0.229],
  [0, 0, 0.601, 0.248],
  [0.19, 0, 0.617, 0.255],
  [0.36, 0.013, 0.62, 0.248],
  [0.51, 0.044, 0.606, 0.234],
  [0.64, 0.083, 0.58, 0.216],
  [0.76, 0.118, 0.536, 0.195],
  [0.89, 0.146, 0.471, 0.162],
  [1.004, 0.182, 0.389, 0.116],
  [1.08, 0.22, 0.323, 0.076],
  [1.11, 0.269, 0.269, 0],
]
function section(x) {
  const i = profile.findIndex((q) => q[0] >= x)
  if (i <= 0) return i === 0 ? profile[0] : profile.at(-1)
  const a = profile[i - 1],
    b = profile[i]
  return blend(a, b, (x - a[0]) / (b[0] - a[0]))
}
function flank(x, a, d = 1, lift = 0) {
  const [, bottom, top, width] = section(x)
  const y = mix(bottom, top, 0.5 + 0.5 * Math.sin(a))
  return [x, Math.max(bottom, y + lift * Math.sin(a)), d * (width + lift) * Math.cos(a)]
}
const charcoal = color(0x172526),
  slate = color(0x436477),
  pearl = color(0xe3dcc0)
function skin(x, y) {
  const [, lo, hi] = section(x)
  const h = clamp((y - lo) / Math.max(0.01, hi - lo))
  return slate
    .clone()
    .lerp(charcoal, clamp(1.88 * (h - 0.49)) + 0.42 * clamp(-x - 0.55))
    .lerp(pearl, clamp(1 - 2.1 * h) ** 1.2 * clamp((x + 1.18) * 2.2))
    .multiplyScalar(0.97 + 0.045 * Math.cos(x * 26 + Math.sin(y * 25)))
}

// The sheet runs across the rays first, then from the root out to the rim.
function sheet(m, n, rows, point, dye) {
  const g = new T.PlaneGeometry(1, 1, n, rows)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++)
    p.setXYZ(i, ...point((i % (n + 1)) / n, Math.floor(i / (n + 1)) / rows))
  g.computeVertexNormals()
  return m.ink(g, dye)
}
function fan(m, root, edge, rays, light = 0x788581) {
  const rim = new T.CatmullRomCurve3(edge.map((p) => new T.Vector3(...p)))
  const silver = color(light)
  sheet(
    m,
    2 * rays,
    6,
    (u, v) => {
      const t = v * (0.985 + 0.015 * Math.cos(TAU * rays * u))
      const q = blend(blend(...root, u), rim.getPoint(u).toArray(), t)
      q[2] += 0.011 * Math.sin(Math.PI * v) + 0.004 * Math.cos(TAU * rays * u) * v
      return q
    },
    (x, y, z, i) => {
      const t = Math.floor(i / (2 * rays + 1)) / 6
      return charcoal.clone().lerp(silver, ((i % (2 * rays + 1)) % 2 ? 0.24 : 0.62) * (0.56 + 0.44 * t))
    }
  )
}

function scales(m, d, lite) {
  // Offset alternate rows by half a scale. Only the overlapping crescent
  // catches light, so the silver wash continues down through the pattern.
  const rows = lite ? 7 : 11
  for (let j = 0; j < rows; j++) {
    const a = (j / (rows - 1) - 0.5) * 1.99
    for (let i = 0; i < (lite ? 13 : 17); i++) {
      const x = 0.46 - (i + 0.5 * (j % 2)) * (lite ? 0.096 : 0.077)
      const glint = Math.sin(i * 7.43 + j * 4.65) ** 6
      sheet(
        m,
        lite ? 4 : 6,
        2,
        (u, v) => {
          const t = 2 * u - 1,
            arc = 1 - t * t
          return flank(
            x - (0.047 - 0.028 * v) * arc + 0.022,
            a + (d * t * 1.22) / rows,
            d,
            0.002 + 0.005 * arc * Math.sin(v * Math.PI)
          )
        },
        (x, y, z, k) => {
          const row = Math.floor(k / (lite ? 5 : 7))
          return skin(x, y).lerp(
            row === 1 ? pearl : charcoal,
            row === 1 ? 0.082 + 0.17 * glint : row === 2 ? 0.23 : 0.028
          )
        }
      )
    }
  }
}

function head(m, gill, d) {
  const line = (a) => 0.557 + 0.17 * (a + 0.04) ** 2
  // Hinge the gill cover beneath the eye. A narrow red seam remains
  // visible through the opening when the fish gasps.
  const lip = Array.from({ length: 10 }, (_, i) => {
    const a = -1.14 + (2.26 * i) / 9
    return flank(line(a), a, d, 0.004)
  })
  m.curl(lip, [0.003, 0.016, 0.02, 0.016, 0.002], 0x432625, 14, 6)
  sheet(
    gill,
    12,
    6,
    (u, v) => {
      const a = (0.5 - u) * 2.26 * d
      return flank(
        mix(0.848, line(a), v),
        a,
        d,
        0.003 + 0.019 * Math.sin(2.59 * v) * Math.sin(Math.PI * u)
      )
    },
    (x, y, z, i) => skin(x, y).lerp(pearl, i >= 78 ? 0.39 : 0.09)
  )
  const pivot = [0.882, 0.346, d * 0.16]
  const start = m.shapes.length
  m.oval([0, 0, 0], [0.083, 0.077, 0.031], 0x253539, undefined, 16)
  m.ring([0, 0, d * 0.025], 0.053, 0.009, 0xbfa368, [0, 0, 0], 18)
  m.oval([0.003, 0, d * 0.027], [0.049, 0.051, 0.016], 0x121b1b, undefined, 14)
  m.oval([0.02, 0.016, d * 0.042], [0.011, 0.014, 0.005], 0xfffbe3, undefined, 9)
  for (const g of m.shapes.slice(start))
    g.rotateX(-d * 0.21)
      .rotateY(d * 0.32)
      .translate(...pivot)
  m.oval([1, 0.338, d * 0.106], [0.019, 0.008, 0.007], 0x152429, [0, d * 0.43, -0.37], 8)
  m.curl(
    [
      [0.906, 0.232, d * 0.143],
      [1.022, 0.232, d * 0.098],
      [1.091, 0.256, d * 0.067],
      [1.124, 0.272, 0],
    ],
    [0.002, 0.008, 0.01, 0.007],
    0x2e2620,
    10,
    5
  )
}

// Merge each moving part independently with the central panel's pigments.
function part(w, m, name, origin = [0, 0, 0]) {
  const mesh = m.mesh(w.paints[1])
  mesh.name = name
  mesh.position.set(...origin)
  const g = mesh.geometry
  g.translate(-origin[0], -origin[1], -origin[2])
  g.setAttribute('art', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3))
  return mesh
}
export function tench(w) {
  const m = new Forms(),
    rudder = new Forms()
  const covers = []
  rings(m, profile.length, w.cpu ? 24 : 40, (i, a) => flank(profile[i][0], Math.PI / 2 - a), skin)
  fan(
    m,
    [
      [0.16, 0.577, 0],
      [0.524, 0.562, 0],
    ],
    [
      [0.106, 0.782, 0],
      [0.194, 0.724, 0],
      [0.35, 0.665, 0],
      [0.528, 0.592, 0],
    ],
    12
  )
  fan(
    m,
    [
      [-0.48, 0.426, 0],
      [-0.235, 0.485, 0],
    ],
    [
      [-0.576, 0.555, 0],
      [-0.45, 0.54, 0],
      [-0.257, 0.524, 0],
    ],
    6
  )
  fan(
    rudder,
    [
      [-1.085, 0.303, 0],
      [-1.085, 0.447, 0],
    ],
    [
      [-1.59, 0.115, 0],
      [-1.56, 0.253, 0.011],
      [-1.448, 0.397, 0.018],
      [-1.49, 0.527, 0.015],
      [-1.555, 0.734, 0],
    ],
    18
  )
  for (const d of [-1, 1]) {
    scales(m, d, w.cpu)
    const gill = new Forms()
    head(m, gill, d)
    covers.push(part(w, gill, 'Жабры', [0.848, 0.3, d * 0.15]))
    fan(
      m,
      [
        [0.611, 0.219, 0.187 * d],
        [0.568, 0.273, 0.203 * d],
      ],
      [
        [0.293, 0.047, 0.249 * d],
        [0.322, 0.143, 0.261 * d],
        [0.421, 0.22, 0.257 * d],
        [0.557, 0.274, 0.234 * d],
      ],
      9,
      0xd1bb89
    )
  }
  m.oval([1.076, 0.283, 0], [0.053, 0.026, 0.084], 0x687670, [0, 0, 0.15], 13)
  m.oval([1.065, 0.227, 0], [0.063, 0.025, 0.085], 0xcebb93, [0, 0, 0.29], 13)
  const fish = part(w, m, 'Тёмный линь')
  const tail = part(w, rudder, 'Хвост линя', [-1.09, 0.376, 0])
  fish.add(tail, ...covers)
  w.animate.push((t) => {
    const dt = (t % 14.2) - 3.8
    const beat = (TAU * dt) / 14.2
    const jerk = Math.exp(-24 * dt * dt)
    tail.rotation.y = 0.075 * Math.sin(beat * 5) + 0.39 * jerk * Math.cos(dt * 18)
    tail.rotation.z = -0.028 * Math.sin(beat * 3) - 0.145 * jerk
    for (const gill of covers)
      gill.rotation.y = Math.sign(gill.position.z) * (0.024 + 0.023 * Math.cos(beat * 9) + 0.106 * jerk)
  })
  return fish
}
