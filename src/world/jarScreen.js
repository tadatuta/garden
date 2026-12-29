import { BoxGeometry } from 'three'
import { clamp, color, randomSeed } from '../paint.js'
import { Model } from './art.js'
import { X, Z, base } from './map.js'
import { rings } from './sculpt.js'

const u = 1194,
  v = 750
const x0 = X(u),
  z0 = Z(v),
  level = base(u, v)
const bell = (t) => Math.exp(-t * t)

// The dark lip below the two faces is the right tip of the blue dish.
// Pull the dish forward from the red wall so there is room behind it.
function dish(m) {
  const outline = [
    [0, 0],
    [0.68, 0],
    [1.33, 0.13],
    [1.73, 0.29],
    [1.934, 0.46],
    [1.91, 0.52],
    [1.76, 0.623],
    [1.55, 0.62],
    [1.13, 0.52],
    [0.51, 0.43],
    [0, 0.403],
  ]
  rings(
    m,
    outline.length,
    m.world.cpu ? 40 : 77,
    (i, a) => {
      const [r, h] = outline[i]
      return [r * Math.sin(a), h, 1.43 + 0.66 * r * Math.cos(a)]
    },
    (x, y, z) => {
      const pool = bell((x + 0.75) / 0.98) * bell((z - 2.32) / 0.65)
      const lip = bell((y - 0.62) / 0.028)
      return color(0x172530)
        .lerp(color(0x5183a3), 0.35 + 0.25 * Math.cos(5 * x + 2 * z))
        .lerp(color(0xcee4ca), clamp(pool + 0.38 * lip))
    }
  )
  const edge = m.ring([0, 0.577, 0], 1.814, 0.041, 0x1a2522, undefined, 72)
  edge.scale(1, 1, 0.66).translate(0, 0, 1.43)
}

// Two lobes, with a single black point at the left end of the smaller one.
// The far side repeats the rose wash with narrow vertical lights.
function vessel(m) {
  const layers = m.world.cpu ? 29 : 53
  const wash = (x, y, z) => {
    const stroke = Math.sin(35 * x + 2.2 * y + 1.9 * Math.cos(3 * y)) + 0.52 * Math.sin(77 * x + 7 * z)
    const shine = bell((x + 0.48 - 0.095 * (y - 2)) / 0.21) * bell((y - 2.61) / 1.34)
    return color(0xb55738)
      .lerp(color(0xedb28b), clamp(0.37 + 0.076 * stroke - 0.26 * x + 0.22 * Math.cos(3 * x + y)))
      .lerp(color(0xffead0), shine * 0.78)
  }
  const shell = rings(
    m,
    layers,
    m.world.cpu ? 48 : 86,
    (i, a) => {
      const t = (Math.PI * i) / (layers - 1),
        h = -Math.cos(t),
        r = 1.285 * Math.sin(t) * (1 - 0.16 * h)
      return [0.193 * h + r * Math.sin(a), 2.452 + 2.062 * h, 1.43 + 0.917 * r * Math.cos(a)]
    },
    wash
  )
  m.wash(shell, [1177, 715, 35, 52], 0.64)
  m.oval([0.072, 4.824, 1.43], [1.03, 0.378, 0.765], wash, [0, 0, -0.022], 38)
  m.rod(
    [-0.82, 4.84, 1.43],
    [-1.203, 4.79, 1.43],
    0.194,
    0.004,
    (x, y, z) => color(0x161a18).lerp(color(0xb8cabf), 0.78 * bell((y - 4.867) / 0.027)),
    7
  )
}

// The reverse of the thin red partition is hidden on the panel.
function panel(m, left, right, low, high) {
  const shell = new BoxGeometry(
    right - left,
    high - low,
    0.13,
    Math.ceil((right - left) * 9),
    Math.ceil((high - low) * 6),
    1
  )
  shell.translate((left + right) / 2 - x0, (low + high) / 2 - level, 19.245 - z0)
  const p = shell.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + x0,
      y = p.getY(i) + level
    const side = clamp((x - 24) / 1.46)
    const lip = bell((y - 2.38) / 0.53)
    const top = clamp((y - 3.43) * 0.82)
    p.setX(i, x - x0 - side * (0.087 * lip + 0.18 * top + 0.019 * Math.sin(3 * y)))
    p.setY(i, y - level + top * (0.14 * Math.cos(x * 1.9) + 0.067 * Math.sin(4 * x)))
  }
  shell.computeVertexNormals()
  m.ink(shell, (x, y, z) => {
    const brush =
      0.095 * Math.sin(15 * x + 3 * y + 0.61 * Math.cos(8 * x)) + 0.052 * Math.cos(49 * x - 17 * y)
    return color(0x712819)
      .lerp(color(0xd16b3b), clamp(0.57 + brush - 0.26 * Math.cos(1.35 * x + 1.41 * y)))
      .multiplyScalar(z < 0 ? 0.63 : 1)
  })
}

// Fringes of the grassy lip continue over the ochre partition.
// The near tuft is in front of the low hand; leave the finger pads clear.
function fringe(m) {
  const q = randomSeed(186202)
  const point = (x, y, z) => [x - x0, y - level, z - z0]
  const olive = color(0x596020),
    earth = color(0x393117),
    sun = color(0x919536)
  const moss = (x, y, z) =>
    earth
      .clone()
      .lerp(olive, clamp(0.51 + 0.21 * Math.cos(x * 23 + z * 19) + 0.14 * Math.sin(37 * y + 12 * x)))
  const count = m.world.cpu ? 6 : 12
  function tuft(x, y, z, r) {
    const centre = point(x, y, z)
    m.oval(centre, [r, r * 0.69, r * 0.81], moss, [], 10)
    for (let j = 0; j < count; j++) {
      const a = 2.4 * j
      const h = q(-0.16, 0.9)
      const u = r * Math.sqrt(1 - h * h)
      const c = olive.clone().lerp(sun, q(0, 0.77)).multiplyScalar(q(0.49, 1.04))
      m.oval(
        point(x + u * Math.cos(a), y + 0.68 * r * h, z + 0.78 * u * Math.sin(a)),
        [0.018, 0.063, 0.027],
        () => c,
        [q(-1, 1), a, q(-1, 1)],
        6
      )
    }
  }
  // Curved turf under the dish, with a compressed hollow for the palm.
  rings(
    m,
    6,
    46,
    (i, a) => {
      const [radius, h] = [
        [0, -0.37],
        [1.14, -0.38],
        [1.05, 0.14],
        [1, 0.49],
        [0.79, 0.67],
        [0, 0.68],
      ][i]
      const r = radius * (1 + 0.044 * Math.cos(a * 6) + 0.033 * Math.sin(a * 13))
      return [0.736 + 1.13 * r * Math.sin(a), h, 1.013 + 0.892 * r * Math.cos(a)]
    },
    moss
  )
  for (let i = 0; i < 35; i++) {
    const a = i * 0.155 - 2.52
    tuft(24.25 + 1.11 * Math.sin(a), 1.13 + q(-0.1, 0.1), 20.21 + 0.86 * Math.cos(a), q(0.081, 0.158))
  }
  for (let i = 0; i < 14; i++) {
    const x = 24.96 + i * 0.079
    const h = 1.34 - 0.59 * bell((x - 25.64) / 0.194) - 0.42 * bell((x - 26) / 0.17)
    const at = point(x, 0.64, 19.95)
    m.oval(at, [0.174, h - 0.64, 0.229], moss, [0, 0, 0], 14)
    tuft(x, h, 19.96, 0.13)
  }
  for (const [start, reach, drop] of [
    [25.21, 0.147, 1.67],
    [22.58, -0.38, 1.27],
    [23.02, 0.25, 0.6],
  ]) {
    m.curl(
      [
        point(start, 4.67, 19.31),
        point(start + 0.41 * reach, 4.29, 19.44),
        point(start + reach, 4.64 - drop, 19.35),
      ],
      [0.028, 0.018, 0.005],
      0x332816,
      13,
      6
    )
    const n = Math.ceil(drop * 9)
    for (let i = 0; i <= n; i++) {
      const t = i / n
      tuft(
        start + reach * t + q(-0.044, 0.044),
        4.64 - drop * t,
        19.38,
        (0.14 - 0.072 * t) * q(0.85, 1.16)
      )
    }
  }
  for (let i = 0; i <= 24; i++) {
    const x = 20.92 + i * 0.18
    const h = 4.713 + 0.14 * Math.cos(x * 1.9) + 0.067 * Math.sin(4 * x)
    tuft(x, h, 19.32, 0.15)
  }
}

export function jarScreen(w) {
  const m = new Model(w, u, v, 'Хрустальный сосуд')
  dish(m)
  vessel(m)
  const scale = 0.634,
    offset = [0.733, 0.664, 0.112]
  for (const g of m.shapes) {
    g.scale(scale, scale, scale).translate(...offset)
    if (g.interior?.centre) {
      const { centre } = g.interior
      for (let i = 0; i < 3; i++) centre[i] = centre[i] * scale + offset[i]
      g.interior.radius *= scale
    }
  }
  panel(m, 20.91, 25.46, 0.26, 4.71)
  const end = [-2.39, 2.74, 0.29]
  m.oval([-1.78, 2.49, 0.15], [0.7, 1.34, 0.39], 0xac4629, [0, 0, -0.033], 33)
  m.rod(
    end,
    [-2.89, 2.86, 0.44],
    0.258,
    0.002,
    (x, y, z) => color(0x111815).lerp(color(0xc6cdbe), 0.71 * bell((y - 2.868) / 0.041)),
    6
  )
  fringe(m)
  m.place()
  w.block(x0 + 0.733, z0 + 1.02, 1.077)
  w.block(25.51, 19.95, 0.47)
  for (let i = 0; i <= 9; i++) w.block(21.08 + i * 0.462, 19.245, 0.17)
}
