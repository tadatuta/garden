import * as T from 'three'
import { clamp, color, mix, TAU } from '../paint.js'
import { bind, blink, pivot, pulse } from './rig.js'
import { expression } from './acting.js'
import { digit } from './extremities.js'
import { rings, sweep, surfaceSampler } from './sculpt.js'

const { sin, cos, exp, PI, abs } = Math
const smooth = T.MathUtils.smoothstep
const bell = (x) => exp(-x * x)
const skin = 0xd5ac80
const rose = color(0xaf6751)
const flax = color(0xffdec0)
const madder = color(0x903531)
const wool = color(0xf5bfa6)

// Restrict barycentric projection to a narrow band for each row of
// folds or hairs, especially on the densely tessellated gown.
function stripSampler(g, step) {
  const strips = new Map()
  return (x, y, fallback) => {
    const lo = Math.floor(y / step) * step
    if (!strips.has(lo)) strips.set(lo, surfaceSampler(g, lo, lo + step))
    return strips.get(lo)(x, y, fallback)
  }
}
const curve = (nodes) => new T.CatmullRomCurve3(nodes.map((p) => new T.Vector3(...p)))

function complexion(x, y, z) {
  const shade = clamp((30 - z) * 0.03)
  return color(skin)
    .lerp(rose, 0.13 * shade)
    .multiplyScalar(0.96 + 0.04 * sin(x * 0.4 + y * 0.8))
}

// The neck goes through a real opening. The first course of the gown
// follows the clavicles and dips in front where the clasp pulls it down.
function neckline(f, gown) {
  const profile = [
    [661, 229, 5, 5.8, 5.6],
    [669, 229, 5, 6.4, 6.8],
    [673, 230, 5, 6.46, 6.85],
    [677, 230, 5, 6.71, 7.09],
    [680, 230.3, 5, 8.6, 8],
    [683, 231, 5, 11, 10.5],
    [687, 232, 4, 13, 12],
  ]
  rings(
    f,
    profile.length,
    48,
    (j, a) => {
      const [y, x, z, w, r] = profile[j]
      const tendon = 0.38 * bell((j - 3) / 1.49) * bell((abs(sin(a)) - 0.66) / 0.16)
      return f.p(x - w * sin(a), y, z + (r + tendon) * cos(a))
    },
    (x, y, z) =>
      color(skin)
        .lerp(rose, 0.39 * bell((f.oy - y - 673) / 5))
        .multiplyScalar(0.78 + 0.19 * smooth(z, 4, 11))
  )
  const { position: p, color: c } = gown.attributes
  const rim = []
  for (let i = 0; i < p.count; i++) {
    const a = (TAU * (i % 132)) / 132,
      x = p.getX(i) + f.ox,
      y = f.oy - p.getY(i),
      z = p.getZ(i)
    const v = sin(a),
      u = cos(a),
      front = clamp(u)
    const neck = 1 - smooth(y, 669, 695)
    const line = 5 + 6 * front + 2.85 * front ** 6
    const fall = front * smooth(y, 680, 689) * (1 - smooth(y, 710, 725))
    const gather =
      fall * (1.55 * cos(((x - 234) / (1 + (y - 687) * 0.063)) * 1.28) + 0.41 * sin(x * 1.8 - y * 0.43))
    const py = y + line * neck
    const pt = f.p(x + neck * (1.41 * front - 0.41 * v), py, z + neck * (4.1 + 2.32 * u) + gather)
    p.setXYZ(i, ...pt)
    if (i < 132) rim.push(pt)
    const hem = smooth(y, 735, 823)
    const shadow =
      0.28 +
      0.24 * v +
      0.23 * bell((py - 721 + 0.39 * (x - 231)) / 4) * front +
      0.25 * bell((py - 687) / 6) * front
    const tint = wool.clone().lerp(madder, clamp(shadow + 0.13 * hem))
    const gain =
      0.986 + 0.097 * gather + 0.073 * sin(a * 12 + 2.1 * cos(y * 0.02)) + 0.047 * sin(a * 19 - y * 0.039)
    tint.multiplyScalar(gain)
    c.setXYZ(i, tint.r, tint.g, tint.b)
  }
  // Stations run down, while the section advances clockwise from the front.
  const index = gown.index.array
  for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]
  gown.computeVertexNormals()
  f.surface(gown, 0.35)
  f.curl([...rim, rim[0]], [0.27, 0.25], 0xeeb998, 140, 6)
}

// A bell sleeve. Lift the outside of its opening against the wrist. The
// long inside edge falls free, exposing a darker return of the same cloth.
function sleeve(f, raised) {
  const rows = raised
    ? [
        [227, 683, 3, 5],
        [219, 685, 3, 9.9],
        [211, 695, 5, 11.6],
        [205, 710, 8, 10.5],
        [205, 721, 11, 10.2],
        [208, 727, 16, 11.1],
        [213, 726, 22, 10.8],
        [217, 717, 27, 9.5],
        [220, 707, 29, 7.35],
      ]
    : [
        [236, 682, 3, 6],
        [248, 686, 3, 9.9],
        [257, 694, 4, 10.6],
        [263, 705, 5, 9.3],
        [268, 716, 7, 9.7],
        [270, 723, 10, 9.8],
        [268, 727, 14, 9.2],
        [266, 731, 18, 7.25],
      ]
  const axis = curve(rows),
    n = 48,
    count = 40,
    sections = []
  for (let j = 0; j <= count; j++) {
    const t = j / count,
      { x, y, z } = axis.getPoint(t)
    const k = t * (rows.length - 1),
      h = Math.min(Math.floor(k), rows.length - 2)
    sections.push([...f.p(x, y, z), mix(rows[h][3], rows[h + 1][3], smooth(k - h, 0, 1))])
  }
  const cloth = sweep(f, sections, 0xffffff, n)
  const { position: p, color: c } = cloth.attributes
  const rim = []
  for (let i = 0; i < p.count; i++) {
    const j = Math.floor(i / n),
      t = j / count,
      a = (i * TAU) / n
    const [x, y, z] = sections[j]
    const dx = p.getX(i) - x,
      dy = p.getY(i) - y,
      dz = p.getZ(i) - z
    const drape = raised ? smooth(-dx + 0.16 * dz, -4, 7) : smooth(-dx - 0.45 * dz, -2, 8)
    const turn = smooth(t, 0.74, 1)
    const crease = cos(6 * a + sin(9 * t)) + 0.42 * sin(11 * a - 7 * t) + 0.18 * cos(16 * a + 5 * t)
    const gather = sin(48 * t + 2 * cos(a + 1) + sin(4 * a)) * bell((t - (raised ? 0.65 : 0.78)) / 0.16)
    const fold = 0.084 * crease + 0.118 * gather
    const pt = [
      x + dx * (1 + fold) - 2.3 * drape * turn,
      y + dy * (1 + fold) - (raised ? 11 : 5) * turn * drape,
      z + dz * (1 + fold),
    ]
    p.setXYZ(i, ...pt)
    if (j === count) rim.push(pt)
    const depth = (raised ? 0.22 : 0.62) + 0.12 * sin(a) - 0.18 * turn - 0.123 * crease - 0.21 * gather
    const tint = wool
      .clone()
      .lerp(madder, clamp(depth))
      .lerp(flax, 0.24 * turn)
    c.setXYZ(i, tint.r, tint.g, tint.b)
  }
  // Fair the outside of the elbow where the sweep turns sharply.
  for (let k = 0; k < 3; k++)
    for (let i = n; i < p.count - n; i++) {
      const row = i - (i % n),
        l = row + ((i + n - 1) % n),
        r = row + ((i + 1) % n)
      const fade = 0.16 * bell((i / (n * count) - 0.64) / 0.18)
      for (let c = 0; c < 3; c++) {
        const adjacent =
          p.getComponent(i - n, c) +
          p.getComponent(i + n, c) +
          p.getComponent(l, c) +
          p.getComponent(r, c)
        p.setComponent(i, c, p.getComponent(i, c) * (1 - 4 * fade) + fade * adjacent)
      }
    }
  cloth.computeVertexNormals()
  f.surface(cloth, 0.32)
  const inset = raised ? f.p(217, 718, 27) : f.p(268, 724, 11)
  rings(
    f,
    4,
    n,
    (j, a) => {
      const edge = rim[Math.round((a * n) / TAU) % n]
      return edge.map((value, k) => mix(value, inset[k], [0, 0.077, 0.4, 0.99][j]))
    },
    (_, y, z, i) => madder.clone().lerp(flax, [0.46, 0.22, 0.05, 0][Math.floor(i / n)])
  )
  f.curl([...rim, rim[0]], [0.24, 0.32, 0.25], 0xf1be87, 78, 7)
  return cloth
}

// Folds radiate from the little concentric gilt fastening. Follow the
// arm underneath so the diagonal does not disappear through the sleeve.
function mantle(f, gown, cloth, d) {
  const from = curve([
    [232, 682, 14],
    [234, 686, 21],
    [234, 689, 22],
  ])
  const to = curve(
    d < 0
      ? [
          [211, 686, 6],
          [202, 700, 12],
          [201, 719, 16],
        ]
      : [
          [254, 685, 5],
          [269, 701, 9],
          [277, 719, 9],
        ]
  )
  const sample = [gown, cloth].map((g) => stripSampler(g, 4))
  const n = 44,
    m = 23
  const g = new T.PlaneGeometry(1, 1, n, m),
    p = g.attributes.position
  const edge = []
  for (let i = 0; i <= n; i++) {
    const u = i / n
    for (let j = 0; j <= m; j++) {
      const t = j / m,
        q = from.getPoint(t).lerp(to.getPoint(t), u)
      const ripple = sin(PI * u) * sin(PI * t)
      q.y -= sin(u * PI) * (7 * (1 - t) + (d < 0 ? -5 : 1.2) * t + 1.13 * sin(4.66 * u + 2 * t))
      const [x, y] = f.p(q.x, q.y)
      const contact = Math.max(...sample.map((at) => at(x, y, 0)))
      const lift =
        0.54 +
        0.95 * bell((u - 0.18) / 0.14) * sin(PI * t) +
        2.41 * ripple * (1 + 0.75 * cos(4 * PI * t + 2 * u))
      const pt = [
        x,
        y,
        Math.max(q.z, contact) + lift - 1.64 * smooth(u, 0.82, 1) - 1.24 * (1 - smooth(t, 0, 0.13)),
      ]
      p.setXYZ(j * (n + 1) + i, ...pt)
      if (j === m) edge.push(pt)
    }
  }
  // Smooth over the valley where the arm and body meet, retaining a rolled lower edge.
  for (let k = 0; k < 4; k++)
    for (let j = 1; j < m; j++)
      for (let i = 1; i < n; i++) {
        const c = j * (n + 1) + i
        p.setZ(
          c,
          0.28 * p.getZ(c) +
            0.18 * (p.getZ(c - 1) + p.getZ(c + 1) + p.getZ(c - n - 1) + p.getZ(c + n + 1))
        )
      }
  g.computeVertexNormals()
  f.ink(g, (x, y, z, i) => {
    const t = Math.floor(i / (n + 1)) / m,
      u = (i % (n + 1)) / n
    const value =
      (d < 0 ? 0.09 : 0.46) +
      0.18 * u +
      0.21 * bell((t - 0.76) / 0.08) +
      0.32 * bell(u / 0.22) -
      0.162 * cos(4 * PI * t + 2 * u)
    return wool.clone().lerp(madder, clamp(value))
  })
  f.surface(g, 0.23)
  f.curl(edge, [0.15, 0.19, 0.12, 0.04], 0xffd69a, 62, 6)
}

function clasp(f) {
  const metal = (x, y, z) => {
    const u = (x + f.ox - 234) / 2.61,
      v = (y - f.oy + 686) / 2.9
    const shine = bell((u + 0.73 + v * 0.14) / 0.14) + 0.64 * bell((u - 0.71 + v * 0.19) / 0.07)
    return color(0x492510)
      .lerp(color(0xb77b29), clamp(0.6 - 0.26 * v + 0.19 * u))
      .lerp(flax, clamp(shine))
  }
  f.oval(f.p(234, 686, 21), [2.88, 3.24, 1.5], 0x932f20, [], 24)
  f.oval(f.p(234, 686, 22.3), [2.85, 3.14, 0.83], metal, [], 32)
  f.oval(f.p(234, 686, 23), [1.46, 1.88, 0.57], metal, [], 24)
  for (const r of [1.58, 2.62]) {
    const rim = Array.from({ length: 45 }, (_, i) =>
      f.p(234 + r * sin((TAU * i) / 44), 686 + r * 1.12 * cos((TAU * i) / 44), r < 2 ? 23.17 : 22.7)
    )
    f.curl(rim, [0.18, 0.2], metal, 48, 7)
  }
}

// Palm to fingertip is a little over half the face height in the panel.
// The tips of the last two fingers turn back against the heel of the palm.
function blessing(f) {
  const rows = [
    [217, 716, 27, 4.4, 4.3],
    [219, 710, 28, 3.6, 3.8],
    [221, 706, 29, 2.81, 2.6],
    [222, 704, 30, 2.53, 2.12],
    [222.2, 702.4, 30.5, 3.1, 1.97],
    [222.4, 700.3, 30.6, 3.72, 1.94],
    [222.7, 698, 30.51, 3.69, 1.67],
    [222.9, 696.8, 30.42, 3.17, 1.16],
    [223, 696.15, 30.43, 1.7, 0.27],
  ]
  const palm = sweep(
    f,
    rows.map(([x, y, z, w, r]) => [...f.p(x, y, z), w, r]),
    complexion,
    36
  )
  const { position: p, color: c } = palm.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + f.ox - 222.5,
      y = f.oy - p.getY(i)
    const pad =
      bell((x - 1.8) / 1.42) * bell((y - 701) / 2.2) +
      0.53 * bell((x + 2) / 1.36) * bell((y - 700) / 2.63)
    p.setZ(i, p.getZ(i) + 0.65 * pad * smooth(p.getZ(i), 30, 31.4))
    c.setY(i, c.getY(i) * (0.98 - 0.058 * pad))
  }
  palm.computeVertexNormals()
  const sample = surfaceSampler(palm, f.oy - 704, f.oy - 697)
  for (const nodes of [
    [
      [219.9, 699],
      [221, 698.86],
      [222.4, 699.05],
      [223.7, 699.62],
    ],
    [
      [225.26, 698.8],
      [223.9, 699.66],
      [223.2, 701.1],
      [223.64, 702.6],
    ],
    [
      [220.6, 703.65],
      [221.8, 703.86],
      [223, 703.92],
      [224, 703.7],
    ],
  ]) {
    const path = nodes.map(([u, v]) => {
      const [x, y] = f.p(u, v)
      return [x, y, sample(x, y, 31.9)]
    })
    f.curl(path, [0.012, 0.057, 0.038, 0.01], 0xa16a4f, 12, 5)
  }
  const fingers = [
    [
      [225.05, 698.2, 30.4],
      [225.43, 694.92, 30.7],
      [226.22, 692.25, 31.36],
      [226.47, 690.3, 31.86],
    ],
    [
      [223.33, 697.9, 30.5],
      [223.86, 694.24, 30.76],
      [224.19, 691.7, 31.22],
      [224.66, 689.64, 31.79],
    ],
    [
      [221.58, 697.95, 30.6],
      [221.74, 695.64, 31.36],
      [221.78, 696.23, 33.08],
      [221.66, 698.4, 33.02],
    ],
    [
      [219.98, 698.69, 30.7],
      [219.91, 696.74, 31.59],
      [220.07, 697.18, 33.06],
      [220.14, 699.07, 32.72],
    ],
    [
      [224.05, 701.92, 31.16],
      [226.23, 700.26, 31.89],
      [227.39, 698.32, 32.3],
      [228.14, 695.93, 32.63],
    ],
  ]
  for (let j = 0; j < fingers.length; j++) {
    const path = curve(fingers[j].map((pt) => f.p(...pt)))
    const back = j === 4 ? [0.94, 0, 0.28] : [0, 0, -1]
    const finger = digit(
      f,
      (t) => path.getPointAt(t).toArray(),
      [0.97, 0.96, 0.89, 0.82, 1.23][j],
      skin,
      back,
      0.93
    )
    if (j < 2) bind(finger, 31, 34, (_, y) => smooth(y, f.oy - 697.6, f.oy - (j ? 692.1 : 693)))
  }
}

// Eve's wrist is fixed at (272,736,22). The thumb passes behind it
// and the four fingers are seen from the back, as in the plate.
function support(f) {
  const rows = [
    [266, 725, 11, 4.6, 4.1],
    [264, 728, 17, 3.7, 3.58],
    [263.81, 730.51, 21.61, 2.86, 2.69],
    [264.9, 732.43, 23.68, 2.71, 2.31],
    [266.54, 733.65, 24.31, 3.26, 2.02],
    [268.64, 734.69, 24.89, 3.78, 1.79],
    [270.71, 735.77, 24.99, 3.92, 1.54],
    [271.77, 736.34, 24.96, 3.21, 1.26],
    [272.25, 736.55, 24.94, 2.2, 0.33],
  ]
  // Transport the cross-section from the knuckles back up the bent wrist.
  const hand = sweep(
    f,
    rows.reverse().map(([x, y, z, w, r]) => [...f.p(x, y, z), w, r]),
    complexion,
    26
  )
  const { position: p, color: c } = hand.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + f.ox - 268,
      y = f.oy - p.getY(i) - 734
    const tendon = cos(3.59 * (y - 0.53 * x)) * bell(x / 3) * smooth(p.getZ(i), 24.4, 26.5)
    p.setZ(i, p.getZ(i) + 0.171 * tendon)
    c.setY(i, c.getY(i) * (0.96 + 0.048 * tendon))
  }
  hand.computeVertexNormals()
  const thumb = curve(
    [
      [264.26, 732, 23.45],
      [265.57, 733.36, 21.45],
      [267.68, 734.89, 19.74],
      [270.92, 736.46, 19.19],
    ].map((pt) => f.p(...pt))
  )
  digit(f, (t) => thumb.getPointAt(t).toArray(), 1.43, skin, [0, 0, -1])
  for (let j = 0; j < 4; j++) {
    const x = 268.7 + 0.78 * j,
      y = 737.4 - 1.53 * j,
      tip = [7.6, 8.06, 7.5, 6.36][j]
    const bend = curve(
      [
        [x, y, 24.93],
        [x + tip * 0.46, y + 1.29, 25.16 - 0.26 * j],
        [x + tip * 0.82, y + 3, 23.95 - 0.36 * j],
        [x + tip, y + 4.51, 21.55 - 0.66 * j],
      ].map((pt) => f.p(...pt))
    )
    digit(f, (t) => bend.getPointAt(t).toArray(), 1.02 - 0.057 * j, skin, [0, 0, 1])
  }
}

// Use face-local coordinates to keep the cheeks, hairline and animated
// eyelids together through the turn from the viewer towards Eve.
function likeness(f, portrait, face) {
  const { h, frame, inverse, slot } = face
  const point = new T.Vector3(),
    ink = new T.Color(),
    graphite = color(0x65574a)
  const skull = portrait[0],
    gold = color(0xb38858),
    pupilInk = color(0x30271e),
    brow = color(0xb18a66)
  for (const g of portrait) {
    const { position: p, color: c, joints: j } = g.attributes
    const hair = j.getY(0) === 0
    const pupil = j.getX(0) === slot + 2 || j.getX(0) === slot + 3
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i).applyMatrix4(inverse).divideScalar(h)
      const { x, y, z } = point,
        u = abs(x)
      ink.fromBufferAttribute(c, i)
      if (hair) {
        const crown = smooth(y, -0.5, 0.93),
          line = smooth(z, 0.18, 0.64)
        point.y += 0.171 * line * bell((y - 0.55) / 0.29)
        point.z -= 0.063 * line * bell((y - 0.53) / 0.28)
        point.x *= 1 - 0.056 * crown
        ink.lerp(gold, 0.65 * crown + 0.14 * line).lerp(graphite, 0.18)
      } else if (pupil) {
        if (ink.g < 0.63) ink.lerp(pupilInk, 0.65)
      } else if (g === skull) {
        const front = smooth(z, -0.08, 0.37)
        const beard = smooth(-y, 0.54 - 0.88 * u * u, 0.74 - 0.92 * u * u) * front
        const cheek = bell((u - 0.43) / 0.21) * bell((y + 0.32) / 0.21) * front
        const side = bell((x - 0.47) / 0.27) * front
        const grain = sin(215 * x + 4 * sin(13 * y + 5 * x))
        ink
          .lerp(rose, 0.24 * cheek + 0.16 * side)
          .lerp(graphite, beard * (0.77 + 0.1 * grain))
          .multiplyScalar(1 - 0.092 * side - 0.063 * cheek)
        point.z -= 0.027 * cheek
        point.z += 0.034 * front * bell(x / 0.064) * bell((y + 0.128) / 0.25)
        point.x *= 1 - 0.028 * bell((y + 0.49) / 0.24)
      } else if (j.getY(0) === slot + 6) ink.lerp(brow, 0.52)
      c.setXYZ(i, ink.r, ink.g, ink.b)
      p.setXYZ(i, ...point)
    }
  }
  skull.computeVertexNormals()
  const cheek = stripSampler(skull, 0.074)
  const world = frame.clone().scale(new T.Vector3(h, h, h))
  const curl = (path, thickness, tint) => {
    const g = f.curl(path, thickness, tint, 16, 5)
    g.applyMatrix4(world)
    return bind(g, slot)
  }
  for (const d of [-1, 1]) {
    for (let j = 0; j < 20; j++) {
      const u = (j + 0.33) / 20,
        x = d * (0.008 + 0.448 * u),
        y = -0.651 + 0.193 * u * u - 0.04 * sin(4 * j)
      const root = cheek(x, y, 0.42)
      const lock = [
        [x, y, root - 0.011],
        [x * 0.91, y - 0.103, cheek(x * 0.91, y - 0.103, root) + 0.002],
        [x * 0.72, -0.801 + 0.156 * u, cheek(x * 0.72, -0.801 + 0.156 * u, 0.47) + 0.01],
        [x * 0.51, -0.924 + 0.121 * u, 0.501 - 0.14 * u * u],
        [x * 0.34 + 0.031 * sin(j), -1.02 + 0.21 * u * u + 0.044 * cos(2 * j), 0.391 - 0.089 * u * u],
      ]
      curl(lock, [0.001, 0.009, 0.022, 0.022, 0.001], j % 3 === 0 ? 0x9e886b : 0x897762)
      curl(
        lock.map(([x, y, z]) => [x + 0.008, y, z + 0.018]),
        [0.0004, 0.003, 0.005, 0.003, 0.0003],
        0xb6986a
      )
    }
    for (let j = 0; j < 7; j++) {
      const path = Array.from({ length: 11 }, (_, i) => {
        const t = i / 10,
          x = d * (0.018 + 0.25 * t + 0.004 * j),
          y = -0.375 - 0.005 * j - 0.123 * t * t
        return [x, y, cheek(x, y, 0.7) + 0.003]
      })
      curl(path, [0.001, 0.006, 0.008, 0.001], j % 3 ? 0xa28560 : 0xb3946e)
    }
    // A narrow lock over each shoulder, curling away from the collar.
    for (let j = 0; j < 7; j++) {
      const path = Array.from({ length: 19 }, (_, i) => {
        const t = i / 18,
          a = 12 * t + 0.3 * j
        return [
          d * (0.692 + 0.237 * t * t + 0.067 * sin(a)),
          0.02 - 1.82 * t + 0.034 * sin(j),
          0.196 + 0.127 * t + 0.083 * cos(a) + 0.018 * j,
        ]
      })
      const strand = curl(path, [0.015, 0.057, 0.048, 0.063, 0.003], j % 2 ? 0x86562f : 0x684425)
      bind(strand, slot, 0, (_, y) => 0.83 * smooth(face.origin[1] - y, 0.48 * h, 1.85 * h))
    }
  }
  for (const g of portrait) {
    // Only positions went into the local frame. Preserve the soft normals
    // on the existing lids and lips; the skull was resculpted above.
    if (g === skull) g.applyMatrix4(world)
    else g.attributes.position.applyMatrix4(world)
  }
}

export function creator(f, start, face) {
  face.voice = ['sigh', 11, 0.14, 17, 0.82, 'silk']
  face.breathAt = 2.24
  const s = face.slot
  // Seven pieces precede head(): gown, two hem seams and the waist sash.
  const portrait = f.shapes.splice(start + 7)
  const gown = f.shapes[start]
  neckline(f, gown)
  const right = sleeve(f, false)
  mantle(f, gown, right, 1)
  const armStart = f.shapes.length
  const left = sleeve(f, true)
  const armEnd = f.shapes.length
  mantle(f, gown, left, -1)
  clasp(f)
  const handStart = f.shapes.length
  blessing(f)

  // Let the cuff follow the wrist. The shoulders take a small fraction
  // of the head turn, fading to zero before the stationary forearm.
  for (let i = start; i < f.shapes.length; i++) {
    const g = f.shapes[i]
    if (g.hasAttribute('joints')) continue
    if (i >= handStart) bind(g, 0, 31, (_, y) => smooth(y, f.oy - 718, f.oy - 705))
    else if (i >= armStart && i < armEnd)
      bind(g, 0, 31, (x, y, z) => smooth(z, 17, 27) * smooth(y, f.oy - 731, f.oy - 708))
    else
      bind(g, 0, s, (x, y, z) => 0.18 * smooth(y, f.oy - 711, f.oy - 678) * (1 - smooth(abs(x), 15, 30)))
  }
  support(f)
  likeness(f, portrait, face)
  f.shapes.push(...portrait)
  const knuckle = f.p(224, 697, 30.6)
  const neck = f.p(230, 673, 5)
  const turn = new T.Matrix4()
  return ({ b }, time) => {
    const t = time % 13
    const inhale = pulse(t, 0.35, face.breathAt, 2.46, 4.95)
    const lift = pulse(t, 0.61, 2.37, 3.78, 5.97)
    const open = pulse(t, 1.05, 2.58, 4.36, 5.86)
    const bow = pulse(t, 2.62, 3.49, 3.87, 5.68)
    const rest = sin(time * 1.62)
    const move = b[31].elements
    move[12] -= 1.77 * lift
    move[13] += 2.74 * lift + 0.23 * rest
    move[14] += 1.98 * lift
    pivot(b[34], b[31], knuckle, 0.103 - 0.29 * open + 0.052 * bow, 0, 0.057 * open)
    pivot(
      turn,
      b[0],
      neck,
      0.064 * bow - 0.028 * inhale,
      0.208 - 0.18 * bow,
      -0.029 * lift,
      0,
      0.79 * inhale + 0.13 * rest,
      0.46 * bow
    )
    b[s].premultiply(turn)
    // Lead the turn with the eyes. Between gestures the face is in
    // three-quarter view while the gaze returns to the observer.
    const eve = pulse(t, 0.86, 1.34, 2.88, 3.41)
    const adam = pulse(t, 4.23, 4.78, 7.24, 8.94)
    const close = Math.max(blink(time, 93.3), 0.68 * pulse(t, 3.06, 3.26, 3.34, 3.77))
    expression(
      b,
      face,
      close,
      -0.36 + 1.22 * eve - 0.53 * adam,
      -0.1 - 0.28 * eve - 0.53 * adam,
      0.28 * inhale - 0.15 * bow,
      0.07 * adam,
      0.21 * inhale
    )
  }
}
