import { sitterPigment } from './people.js'
import * as T from 'three'
import { color, TAU, clamp } from '../paint.js'
import { cream, ink } from './art.js'

// A cut through the wall, with separate faces on the jambs. The plate
// shows the bright outside and the dark return just inside each opening.
function chamber(m, sections, centre, upper) {
  const n = m.world.cpu ? 60 : 112
  const rows = sections.length - 1
  const ends = [[], []]
  const wall = (count, inside, point, paint) => {
    const g = new T.PlaneGeometry(1, 1, count, rows)
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= count; i++) {
        g.attributes.position.setXYZ(j * (count + 1) + i, ...point(i, j))
      }
    if (!inside) g.index.array.reverse()
    g.computeVertexNormals()
    m.ink(g, paint)
  }
  for (const inside of [false, true]) {
    const ochre = color(upper ? 0xb56535 : 0xb57336),
      light = color(0xe5a15c)
    const umber = color(0x0d0a07),
      honey = color(0x2a180e)
    wall(
      n,
      inside,
      (i, j) => {
        const [y, r, width, shift = 0] = sections[j]
        const angle = centre + shift + width + ((TAU - 2 * width) * i) / n
        const radius = r - (inside ? 0.128 : 0)
        const x = Math.sin(angle) * radius
        const lift = upper ? tilt(x) * clamp((y - 7.74) / 0.95) : 0
        const p = [x, y + lift, Math.cos(angle) * radius]
        if (i === 0 || i === n) ends[+(i === n)].push(p)
        return p
      },
      (x, y, z) => {
        const a = Math.atan2(x, z)
        const streak = 0.5 + 0.5 * Math.sin(24 * a + 0.5 * y + Math.sin(17 * a))
        if (inside) return umber.clone().lerp(honey, 0.17 + 0.32 * streak + (0.19 * z) / 3)
        const gleam = (0.5 + 0.5 * Math.cos(3 * a - 0.66 * y + 0.09)) ** 48
        const jamb = Math.hypot((a - centre) * 3, Math.max(0, y - 3.74))
        const shade = upper ? clamp((6.88 - y) * 1.31) : clamp((2.07 - jamb) * 1.63)
        return ochre
          .clone()
          .lerp(light, 0.14 * streak)
          .lerp(color(0xffe7bc), 0.76 * gleam)
          .lerp(color(0x3c2916), shade * 0.83)
          .multiplyScalar(0.89 + 0.13 * Math.cos(4 * a + y))
      }
    )
  }
  for (const [k, edge] of ends.entries()) {
    const [first, last] = [
      sections.findIndex((row) => row[2] > 0),
      sections.findLastIndex((row) => row[2] > 0),
    ]
    // Only cap the exposed cut, leaving no partitions across the cavity.
    const jamb = new T.PlaneGeometry(1, 1, 1, last - first + 2)
    for (let j = first - 1; j <= last + 1; j++)
      for (let side = 0; side < 2; side++) {
        jamb.attributes.position.setXYZ(
          2 * (j - first + 1) + side,
          ...edge[j + (side === k ? 0 : rows + 1)]
        )
      }
    jamb.computeVertexNormals()
    m.ink(jamb, (x, y, z, i) => color(i % 2 === k ? 0xe6a464 : 0x582913))
  }
}

// Tile 153. Relative to the centre of the shell the right edge drops
// about a quarter of the span. Continue the visible rows round the back.
const tilt = (x) => -0.236 * x
const roof = (r) => 10.36 - 0.17 * r * r
const eave = (a, r, y) => {
  const x = r * Math.sin(a)
  return [x, y + tilt(x), r * Math.cos(a)]
}

function canopy(m) {
  const w = m.world
  // Same stations for the film, the pale ribs and the string of beads.
  const bottom = (a) => eave(a, 3.18, 7.98)
  const top = (a) => eave(a, 2.67, 8.82)
  m.onPlace = (house) =>
    w.after.push(() => {
      const g = new T.CylinderGeometry(2.67, 3.18, 0.84, 96, 1, true)
      const p = g.attributes.position
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 8.4 + tilt(p.getX(i)))
      g.computeVertexNormals()
      // In the isolated workshop the glass spheres that mix the film are absent.
      const material =
        w.film ??
        new T.MeshBasicMaterial({
          color: 0xd4dfcb,
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
          side: T.DoubleSide,
        })
      const skirt = new T.Mesh(g, material)
      skirt.name = 'Прозрачный козырёк янтарного дома'
      house.add(skirt)
    })
  const cord = m.ring([0, 7.98, 0], 3.18, 0.021, 0x82724a, undefined, 184)
  const p = cord.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + tilt(p.getX(i)))
  cord.computeVertexNormals()
  for (let j = 0; j < 96; j++) {
    const a = (TAU * j) / 96
    const [x, y, z] = bottom(a)
    if (j % 8 === 2) m.rod(top(a), [x, y, z], 0.008, 0.012, 0xf2deb3, 5)
    m.oval(
      [x, y - 0.045, z],
      [0.076, 0.074, 0.073],
      (px, py, pz) => {
        const front = (px - x) * Math.sin(a) + (pz - z) * Math.cos(a)
        return color(0x11272a).lerp(color(0xb6ad74), clamp(front * 12 + (py - y) * 5))
      },
      [0, a, 0],
      6
    )
    m.oval(
      [x + 0.058 * Math.sin(a), y - 0.023, z + 0.058 * Math.cos(a)],
      [0.024, 0.024, 0.018],
      cream,
      [0, a, 0],
      4
    )
  }
}

function crown(m) {
  const lite = m.world.cpu
  const n = lite ? 64 : 96
  const radius = 2.94
  const rows = lite ? 13 : 16
  const step = radius / rows
  const profile = [
    [0, 8.72],
    [2.56, 8.72],
    [2.82, 8.8],
    [radius, 8.85],
  ]
  for (let k = rows; k >= 0; k--) profile.push([k * step, roof(k * step)])
  const g = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    n
  )
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + tilt(p.getX(i)))
  g.computeVertexNormals()
  m.ink(g, (x, y, z, i) => {
    if (i % profile.length < 4) return color(0x88451d)
    const shine = Math.exp(-((x + 0.47) ** 2 + 5 * (z - 1.75) ** 2))
    return color(0xb25b26)
      .lerp(color(0xe9a15f), clamp(0.45 - 0.15 * x + 0.11 * Math.sin(11 * x - 3 * z)))
      .lerp(color(0xffebbb), 0.87 * shine)
  })
  // Relief is seated on the actual facets (including the polygonal
  // silhouette on mobile), not on a sphere tangent to the apex.
  function height(x, z) {
    const angle = (Math.atan2(x, z) * n) / TAU
    const r =
      (Math.hypot(x, z) * Math.cos(((angle - Math.floor(angle) - 0.5) * TAU) / n)) / Math.cos(Math.PI / n)
    const k = Math.floor(r / step)
    return T.MathUtils.lerp(roof(k * step), roof((k + 1) * step), r / step - k) + tilt(x)
  }
  // White outlines on the domed centre. On the lower band the blue
  // quatrefoils share this surface but have a raised, dark centre.
  function inlay(a, r, width, flower) {
    const sides = flower ? (lite ? 12 : 20) : lite ? 7 : 11
    const cuts = flower ? [0.28, 0.43, 0.86, 1] : [0.84, 0.92, 1]
    const depth = flower ? [0.048, 0.036, 0.012, -0.014] : [-0.008, 0.013, -0.008]
    const ring = new T.RingGeometry(0, 1, sides, cuts.length - 1)
    const points = ring.attributes.position
    for (let i = 0; i < points.count; i++) {
      const row = Math.floor(i / (sides + 1)),
        b = (TAU * (i % (sides + 1))) / sides
      const lobe = flower
        ? 1 - 0.23 * Math.cos(4 * b + 2 * a) + 0.06 * Math.sin(3 * b - a)
        : 1 + 0.032 * Math.sin(3 * b + 5 * a)
      const d = width * cuts[row] * lobe
      const along = d * Math.cos(b),
        across = r - d * Math.sin(b) * 0.88
      const x = across * Math.sin(a) + along * Math.cos(a),
        z = across * Math.cos(a) - along * Math.sin(a)
      points.setXYZ(i, x, height(x, z) + depth[row], z)
    }
    ring.computeVertexNormals()
    const left = clamp(0.45 - 0.47 * Math.sin(a))
    m.ink(ring, (x, y, z, i) => {
      if (!flower) return color(0xedcf96).lerp(color(0xfff3cf), left)
      const row = Math.floor(i / (sides + 1))
      const edge = Math.cos((TAU * (i % (sides + 1))) / sides + a)
      return color(row === 0 ? 0x0b2630 : 0x124462)
        .lerp(color(0x90b6b4), left * (row === 0 ? 0.23 : 0.75))
        .lerp(color(0xffebbd), left * clamp(-edge) * 0.66)
    })
    if (flower) {
      const x = Math.sin(a) * r,
        z = Math.cos(a) * r
      m.oval([x, height(x, z) + 0.025, z], [0.068, 0.064, 0.068], 0x102835, [], 8)
    }
  }
  for (let j = 0; j < 9; j++) {
    const r = 0.13 + 0.226 * j,
      n = Math.round((TAU * r) / 0.246)
    for (let k = 0; k < n; k++) inlay((TAU * (k + 0.5 * (j % 2))) / n, r, 0.128, false)
  }
  for (const [r, count] of [
    [2.31, 20],
    [2.698, 25],
  ])
    for (let k = 0; k < count; k++)
      inlay((TAU * (k + (count === 25 ? 0.17 : 0.57))) / count, r, 0.176 + Math.sin(9 * k) * 0.012, true)
  canopy(m)
}

function finial(m) {
  // The ochre loop enters the cap twice. Two dark blades separate at
  // their tips. A shorter hook turns out to the left underneath them.
  m.curl(
    [
      [-0.48, 10.3, 0.15],
      [-0.74, 10.72, 0.2],
      [-0.53, 11.11, 0.21],
      [-0.06, 11.14, 0.18],
      [0.35, 10.84, 0.16],
      [0.46, 10.08, 0.15],
    ],
    [0.081, 0.092, 0.074, 0.115, 0.144, 0.096],
    (x, y, z) => color(0x874218).lerp(color(0xe8b265), clamp((z - 0.23) * 8)),
    48,
    10
  )
  const black = (x, y, z) => color(0x090d0e).multiplyScalar(1 + 0.43 * Math.sin(18 * z - y * 3))
  const near = m.curl(
    [
      [0.21, 10.06, -0.03],
      [0.58, 10.59, -0.04],
      [1.42, 11.27, -0.04],
      [1.95, 12.12, -0.08],
      [1.99, 12.72, -0.1],
      [1.76, 13.02, -0.14],
      [1.48, 13.03, -0.16],
    ],
    [0.22, 0.306, 0.302, 0.186, 0.076, 0.043, 0.005],
    black,
    56,
    12
  )
  const far = m.curl(
    [
      [0.45, 10.05, -0.23],
      [1.16, 10.65, -0.22],
      [1.95, 11.53, -0.24],
      [2.25, 12.39, -0.26],
      [2.14, 13.01, -0.31],
      [1.89, 13.14, -0.32],
      [1.78, 13.1, -0.3],
    ],
    [0.158, 0.235, 0.196, 0.121, 0.056, 0.027, 0.002],
    black,
    54,
    10
  )
  m.curl(
    [
      [0.67, 10.58, 0.01],
      [0.85, 11.08, 0.014],
      [1.16, 11.39, 0.032],
      [1.27, 11.48, 0.042],
    ],
    [0.064, 0.048, 0.03, 0.002],
    black,
    20,
    7
  )
  for (const blade of [near, far]) {
    const { tubularSegments, radialSegments } = blade.parameters
    const p = blade.attributes.position
    // Interpolate along a real longitudinal edge so the dots touch
    // even on the sparse frames of the mobile sweep.
    const ridge = (row) => {
      let best = row * (radialSegments + 1)
      for (let k = best + 1; k < (row + 1) * (radialSegments + 1); k++)
        if (p.getZ(k) > p.getZ(best)) best = k
      return new T.Vector3().fromBufferAttribute(p, best)
    }
    for (let j = 0; j < 13; j++) {
      const t = (0.13 + 0.029 * j) * tubularSegments
      const k = Math.floor(t)
      const at = ridge(k).lerp(ridge(k + 1), t - k)
      m.oval(at.toArray(), [0.033, 0.039, 0.042], j % 3 ? cream : 0xc5a961, [], 6)
    }
  }
  m.rod([1.94, 11.57, -0.22], [1.94, 10.75, -0.22], 0.017, 0.013, ink, 6)
  m.oval([1.94, 10.57, -0.22], [0.224, 0.282, 0.211], black, [], 15)
  m.oval([1.94, 10.286, -0.22], [0.052, 0.069, 0.052], black, [], 8)
  m.oval([1.85, 10.69, -0.057], [0.026, 0.047, 0.027], 0x9cafa4, [], 8)
}

// The pale stipple runs in a fan above the arch. Follow the cut on
// both sides, retreating from the jamb as each course becomes finer.
function stipple(m, centre, radius) {
  for (let row = 0; row < 7; row++) {
    const dot = (a, y, j) => {
      const r = radius(y)
      const s = (0.046 - 0.0043 * row) * (0.94 + 0.12 * Math.sin(3 * j + row))
      const gleam = (j + row) % 4 === 0 ? 0xfff3cb : row === 0 ? 0xe8cb80 : cream
      const g = new T.CircleGeometry(s * 1.22, m.world.cpu ? 6 : 10)
      const p = g.attributes.position
      const x = r * Math.sin(a),
        z = r * Math.cos(a)
      for (let k = 0; k < p.count; k++) {
        const theta = a + p.getX(k) / r
        const h = y + p.getY(k)
        const d = radius(h) + (k === 0 ? s * 0.92 : -0.007)
        p.setXYZ(k, d * Math.sin(theta), h, d * Math.cos(theta))
      }
      g.computeVertexNormals()
      m.ink(g, (px, py, pz) =>
        color(0x977349).lerp(
          color(gleam),
          clamp(0.61 + (0.62 * (py - y) - 0.47 * (px - x) + 0.6 * (pz - z)) / s)
        )
      )
    }
    const width = 0.519 + 0.052 * row
    for (const side of [-1, 1])
      for (let j = 0; j < 15; j++) dot(centre + side * width, 1.18 + 0.172 * j + 0.061 * (row % 2), j)
    const count = 28 + row * 3
    for (let j = 0; j < count; j++) {
      const angle = (Math.PI * (j + 0.5)) / count
      dot(centre + width * Math.cos(angle), 3.74 + (1.412 + 0.152 * row) * Math.sin(angle), j)
    }
  }
}

export function amberHouse(m) {
  const centre = -0.31
  const lower = [
    [-0.48, 2.74, 0],
    [0.41, 3.1, 0],
    [0.64, 3.04, 0],
  ]
  // A long narrow doorway turns into a rounded arch under the crescent.
  const radius = (y) =>
    y < 1.33
      ? 3.1 - (0.23 * (y - 0.41)) / 0.92
      : y < 4.69
        ? 2.87 + (0.24 * (y - 1.33)) / 3.36
        : 3.11 - (0.23 * (y - 4.69)) / 1.62
  for (let i = 1; i <= 12; i++) {
    const a = (i * Math.PI) / 24,
      y = 1.33 - 0.69 * Math.cos(a)
    lower.push([y, radius(y), 0.49 * Math.sin(a)])
  }
  lower.push([3.74, radius(3.74), 0.49])
  for (let i = 1; i <= 16; i++) {
    const a = (i * Math.PI) / 32,
      y = 3.74 + 1.33 * Math.sin(a)
    lower.push([y, radius(y), i === 16 ? 0 : 0.49 * Math.cos(a)])
  }
  lower.push([5.6, 2.98, 0], [6.12, 2.86, 0], [6.32, 2.48, 0])
  chamber(m, lower, centre, false)
  const upper = [
    [6.32, 2.48, 0],
    [6.38, 2.52, 0],
    [6.42, 2.53, 0.32],
    [6.63, 2.63, 0.49],
    [7.15, 2.75, 0.525],
    // The right cheek rises higher than the left below the clear brim.
    [7.56, 2.74, 0.475, 0.014],
    [7.78, 2.724, 0.418, 0.038],
    [7.94, 2.7, 0.33, 0.077],
    [8.03, 2.684, 0.249, 0.11],
    [8.12, 2.663, 0.18, 0.13],
    [8.18, 2.65, 0.118, 0.14],
    [8.21, 2.64, 0, 0.14],
    [8.43, 2.57, 0, 0.14],
    [8.8, 2.49, 0, 0.14],
  ]
  chamber(m, upper, 0, true)
  // The hidden floor continues the dark, upturned lip below the faces.
  m.lathe(
    [0, 0, 0],
    [
      [0, 6.19],
      [2.55, 6.19],
      [2.62, 6.27],
      [2.6, 6.32],
      [0, 6.32],
    ],
    0x28150d,
    80
  )
  m.lathe(
    [0, 0, 0],
    [
      [0, 0.51],
      [2.96, 0.51],
      [2.96, 0.64],
      [0, 0.64],
    ],
    0x28170e,
    64
  )
  for (const side of [-1, 1]) {
    m.curl(
      [
        [0, 6.21, 2.64],
        [side * 0.8, 6.33, 2.54],
        [side * 1.51, 6.55, 2.17],
        [side * 1.95, 7.17, 1.93],
      ],
      [0.08, 0.12, 0.096, 0.018],
      ink,
      30,
      8
    )
    for (let row = 0; row < 3; row++) {
      const y = 6.79 + row * 0.412,
        r = row === 0 ? 2.664 : row === 1 ? 2.746 : 2.73
      for (let j = 0; j < 15; j++) {
        const a = side * (0.646 + 0.167 * j + 0.066 * (row % 2))
        const mark = m.oval(
          [Math.sin(a) * r, y, Math.cos(a) * r],
          [0.089, 0.181, 0.044],
          j % 3 ? 0x652717 : 0x421719,
          [0, a, 0.21 * side],
          8
        )
        const p = mark.attributes.position
        for (let i = 0; i < p.count; i++) {
          const narrow = clamp((y - p.getY(i)) * 3.8)
          const d = (p.getX(i) * Math.cos(a) - p.getZ(i) * Math.sin(a)) * narrow
          p.setX(i, p.getX(i) - d * Math.cos(a))
          p.setZ(i, p.getZ(i) + d * Math.sin(a))
        }
        mark.computeVertexNormals()
      }
    }
  }
  stipple(m, centre, (y) => {
    const i = lower.findIndex((section) => section[0] >= y)
    const [floor, inner] = lower[i - 1]
    const [ceiling, outer] = lower[i]
    return T.MathUtils.lerp(inner, outer, (y - floor) / (ceiling - floor))
  })
  crown(m)
  finial(m)
}

// The dark rooms are lit through the two openings. Paint the falloff on
// the bind pose so the edge of the light moves with the head and hands.
export function chamberLight(w, o, exposure) {
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const { face, pelvis } = o.actor.body
  for (let i = 0; i < tint.count; i++) {
    const bone = joints.getX(i)
    const hand = bone === 15 || bone === 18 || bone === 25 || bone === 26
    const leg = bone >= 19 && bone <= 24
    const h = clamp((position.getY(i) - pelvis) / (face.origin[1] - pelvis))
    const litHand = o.actor.pose === 'point' ? bone === 15 || bone === 25 : o.actor.pose === 'sit'
    const arm = bone >= 13 && bone <= 18
    const light = hand ? (litHand ? 0.74 : 0.26) : leg ? 0 : arm ? 0.36 + h * 0.34 : h * h * (3 - 2 * h)
    const warm = 1 - light
    const value = exposure * (0.126 + 0.87 * light)
    tint.setXYZ(
      i,
      tint.getX(i) * value,
      tint.getY(i) * value * (0.97 - 0.17 * warm),
      tint.getZ(i) * value * (0.88 - 0.25 * warm)
    )
  }
}
