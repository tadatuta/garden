import * as T from 'three'
import { softenLid } from './portrait.js'
import { nativeJoined } from './nativeHand.js'
import { clamp, color, mix, TAU } from '../paint.js'
import { bind, blink, pivot, pulse } from './rig.js'
import { expression } from './acting.js'
import { rings, sweep, surfaceSampler } from './sculpt.js'

const { sin, cos, exp, PI, abs } = Math
const smooth = T.MathUtils.smoothstep
const bell = (x) => exp(-x * x)
const skin = 0xd5ac80
const rose = color(0xaf6751)
const flax = color(0xffdec0)
const madder = color(0x913e3c)
const wool = color(0xf1cbbb)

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
function shapeGown(f, gown) {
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
    // The broad outer fold bends back from (257, 776) towards the
    // feet. Its crease is deeper than the fine pleats in the lining.
    const skirt = front * smooth(y, 741, 764) * (1 - smooth(y, 820, 827))
    const diagonal = x - (259 - 0.54 * (y - 774))
    const rolledEdge = bell((diagonal + 1.9) / 2.6)
    const underfold = bell((diagonal - 1.1) / 1.6)
    const fallLine = bell((x - (219 + 0.16 * (y - 753))) / 4.9)
    const sideCrease = bell((x - (214 + 0.1 * (y - 756))) / 1.48)
    const relief = skirt * (2.85 * rolledEdge - 1.37 * underfold + 1.64 * fallLine - 0.69 * sideCrease)
    const py = y + line * neck + skirt * (0.46 * underfold - 0.72 * rolledEdge)
    const pt = f.p(
      x + neck * (1.41 * front - 0.41 * v),
      py,
      z + neck * (4.1 + 2.32 * u) + gather + relief
    )
    p.setXYZ(i, ...pt)
    if (i < 132) rim.push(pt)
    const hem = smooth(y, 735, 823)
    const shadow =
      0.28 +
      0.24 * v +
      0.23 * bell((py - 721 + 0.39 * (x - 231)) / 4) * front +
      0.25 * bell((py - 687) / 6) * front +
      skirt * (0.29 * underfold - 0.18 * rolledEdge - 0.18 * fallLine + 0.23 * sideCrease)
    const tint = wool.clone().lerp(madder, clamp(shadow + 0.13 * hem))
    const grain = sin(2.3 * x - 0.35 * py + 0.51 * sin(y * 0.91)) * sin(1.38 * py + 0.7 * z)
    const gain = 0.986 + 0.097 * gather + 0.053 * sin(a * 12 + 2.1 * cos(y * 0.02)) + 0.041 * grain
    tint.multiplyScalar(gain)
    c.setXYZ(i, tint.r, tint.g, tint.b)
  }
  // Stations run down, while the section advances clockwise from the front.
  const index = gown.index.array
  for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]
  gown.computeVertexNormals()
  f.surface(gown, 0.35)
  f.curl([...rim, rim[0]], [0.18, 0.17], 0xd1967e, 140, 6)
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
    n = f.world.cpu ? 36 : 64,
    count = f.world.cpu ? 34 : 58,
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
    const outer = (1 - drape) * (0.45 + 0.55 * smooth(dz, -5, 5))
    const drag = a + (raised ? 0.34 : -0.63) * t + 0.13 * sin(9 * t)
    const cuffSlant = 0.067 * cos(a - 0.82)
    const tuck = bell((t - 0.72 - 0.104 * cos(a + 0.47)) / 0.049)
    const bottom = bell((t - 0.86 - cuffSlant) / 0.045)
    const overlap = bell((t - 0.805 - cuffSlant) / 0.032)
    const length = cos(5 * drag + 0.7 * sin(4 * a)) + 0.34 * cos(9 * drag - t * 4)
    const ripple = 0.013 * sin(19 * a + 8 * t) * sin(55 * t + 3 * sin(a))
    const fold =
      (0.066 + 0.046 * drape * turn) * length +
      outer * (0.154 * tuck + 0.169 * bottom - 0.142 * overlap) +
      ripple
    const sweepBack = (raised ? 0.55 : 1.15) * turn * smooth(dz, -4, 4)
    const pt = [
      x + dx * (1 + fold) - (raised ? 1.72 : 2.3) * drape * turn,
      y + dy * (1 + fold) - (raised ? 10.2 : 5.8) * turn * drape,
      z + dz * (1 + fold) - sweepBack,
    ]
    p.setXYZ(i, ...pt)
    if (j === count) rim.push(pt)
    const depth =
      (raised ? 0.23 : 0.6) +
      0.12 * sin(a) -
      0.18 * turn -
      0.11 * length +
      outer * (0.37 * overlap - 0.16 * tuck - 0.15 * bottom)
    const grain = sin(27 * a + 16 * t + 0.4 * sin(9 * t)) * sin(77 * t + 2 * cos(a))
    const tint = wool
      .clone()
      .lerp(madder, clamp(depth))
      .lerp(flax, 0.21 * turn + 0.09 * tuck * outer)
      .multiplyScalar(1 + 0.032 * grain)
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
  const thread = color(0xbd876b),
    litThread = color(0xe7c8a5)
  const hem = (x, y, z) =>
    thread.clone().lerp(litThread, clamp(0.55 + 0.17 * sin(3 * x + y * 0.73) + 0.06 * (z - 16)))
  f.curl([...rim, rim[0]], [0.11, 0.15, 0.12], hem, 96, 7)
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
  const n = f.world.cpu ? 26 : 44,
    m = f.world.cpu ? 16 : 23
  const g = new T.PlaneGeometry(1, 1, n, m),
    p = g.attributes.position
  const edge = []
  for (let i = 0; i <= n; i++) {
    const u = i / n
    for (let j = 0; j <= m; j++) {
      const t = j / m,
        q = from.getPoint(t).lerp(to.getPoint(t), u)
      const ripple = sin(PI * u) * sin(PI * t)
      const ridge = t - 0.43 + 0.19 * u
      q.y -= sin(u * PI) * (7 * (1 - t) + (d < 0 ? -5 : 1.2) * t + 1.13 * sin(4.66 * u + 2 * t))
      const [x, y] = f.p(q.x, q.y)
      const contact = Math.max(...sample.map((at) => at(x, y, 0)))
      const lift =
        0.54 +
        // Keep the pale shoulder fold above the inner sleeve as it rises.
        (d < 0 ? 1.56 * bell((q.x - 221.9) / 3.6) * bell((q.y - 692) / 3.5) : 0) +
        0.95 * bell((u - 0.18) / 0.14) * sin(PI * t) +
        ripple * (1.18 + 3.1 * bell(ridge / 0.12) - 1.22 * bell((ridge - 0.19) / 0.075))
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
      (d < 0 ? 0.055 : 0.48) +
      0.14 * u +
      0.31 * bell((t - 0.62 + 0.19 * u) / 0.084) +
      0.32 * bell(u / 0.22) -
      0.23 * bell((t - 0.43 + 0.19 * u) / 0.13)
    const stroke = sin(1.29 * x + 0.5 * y + 2 * sin(8 * u + 4 * t))
    return wool
      .clone()
      .lerp(madder, clamp(value))
      .multiplyScalar(1 + 0.028 * stroke)
  })
  f.surface(g, 0.23)
  f.curl(edge, [0.08, 0.125, 0.08, 0.03], 0xd5aa91, 62, 6)
}

function gatheredSash(sash, hems) {
  const { position, color: tint } = sash.attributes
  const { widthSegments, heightSegments } = sash.parameters
  const stride = widthSegments + 1
  for (let i = 0; i < position.count; i++) {
    const u = (i % stride) / widthSegments
    const t = Math.floor(i / stride) / heightSegments
    const arc = t - 0.42 - 0.21 * u
    const face = bell(arc / 0.18) * sin(PI * u)
    const crease = bell((arc + 0.22) / 0.072) * sin(PI * u)
    const nap = sin(1.53 * position.getX(i) + 1.21 * position.getY(i))
    const ink = wool
      .clone()
      .lerp(madder, clamp(0.38 - 0.31 * face + 0.25 * crease + 0.13 * bell((u - 0.94) / 0.13)))
      .multiplyScalar(0.98 + 0.038 * nap)
    tint.setXYZ(i, ink.r, ink.g, ink.b)
  }
  // The painted fold has warm selvages; its gold is concentrated at the clasp.
  const colours = [0xe5ba9d, 0xddad93, 0xba816d]
  for (let j = 0; j < hems.length; j++) {
    const { color: tint } = hems[j].attributes
    const ink = color(colours[j])
    for (let i = 0; i < tint.count; i++) tint.setXYZ(i, ink.r, ink.g, ink.b)
  }
}

function clasp(f) {
  const bronze = color(0x423312),
    gilding = color(0x93752e),
    paleGold = color(0xffe8a0)
  const x = 234.3,
    y = 686,
    z = 22.36
  const n = f.world.cpu ? 40 : 72
  const courses = [
    [2.74, -0.64, 0.12],
    [2.87, -0.09, 0.24],
    [2.66, 0.43, 0.32],
    [2.42, 0.7, 0.71],
    [2.27, 0.74, 0.83],
    [2.09, 0.52, 0.48],
    [1.91, 0.37, 0.29],
    [1.73, 0.39, 0.42],
    [1.62, 0.55, 0.74],
    [1.47, 0.54, 0.67],
    [1.31, 0.41, 0.42],
    [1.12, 0.38, 0.36],
    [0.73, 0.41, 0.31],
    [0.02, 0.46, 0.25],
  ]
  rings(
    f,
    courses.length,
    n,
    (j, a) => {
      const [radius, relief] = courses[j]
      const r = radius * (1 + 0.013 * sin(5 * a + 0.61) + 0.009 * cos(9 * a - j * 0.25))
      const u = r * sin(a - 0.035),
        v = r * cos(a)
      return f.p(x + 0.92 * u + 0.11 * v, y + 1.11 * v, z + relief - 0.19 * u)
    },
    (x, y, _, i) => {
      const j = Math.floor(i / n)
      const u = ((i % n) * TAU) / n
      const gold = courses[j][2] * (0.76 - 0.24 * sin(u - 0.32))
      const shine =
        (0.92 * bell((u - 4.81) / 0.4) + 0.35 * bell((u - 1.44) / 0.29)) * bell((j - 4.1) / 1.12) +
        (0.77 * bell((u - 4.74) / 0.21) + 0.45 * bell((u - 1.66) / 0.39)) * bell((j - 8.5) / 0.9)
      const speck = 0.045 * sin(23 * u + 2.1 * j) * sin(31 * u - j)
      return bronze
        .clone()
        .lerp(gilding, clamp(gold + speck))
        .lerp(paleGold, clamp(shine))
    }
  )
}

// Each metacarpal ends in its own knuckle. Adjacent finger roots share
// the side of the same cross-section down to the web of the fingers.
function hand(f, rows, fingers, thumb, raised) {
  if (!f.classic && raised) {
    // In the panel the two folded fingers reach well below the web.
    // Bring their knuckles out towards us before curling into the palm.
    fingers[0][4] = [
      [219.68, 698.1, 33.01],
      [220.77, 699.66, 34.23],
      [220.72, 702.87, 34.23],
    ]
    fingers[1][4] = [
      [221.49, 697.49, 32.75],
      [222.58, 698.96, 34.67],
      [222.53, 702.2, 34.57],
    ]
    fingers[2][4] = [
      [223.34, 695.28, 31.47],
      [224.68, 692.68, 32.1],
      [224.89, 690.53, 32.31],
    ]
    fingers[3][4] = [
      [224.86, 695.65, 30.39],
      [225.69, 693.83, 30.54],
      [226.03, 691.87, 30.65],
    ]
  }
  const n = f.world.cpu ? 12 : 20
  const quarter = n / 4
  const front = new T.Vector3(0, 0, 1)
  const centres = rows.map(([x, y, z]) => new T.Vector3(...f.p(x, y, z)))
  const across = (direction) => new T.Vector3().crossVectors(direction, front).normalize()
  const direction = centres.at(-1).clone().sub(centres.at(-2)).normalize()
  const side = across(direction)
  const origin = centres.at(-1)
  const depth = new T.Vector3().crossVectors(side, direction)
  const vertices = [],
    pigment = [],
    index = [],
    flex = []
  const earth = color(0x935e43),
    plaster = color(0xf5cc9e),
    nail = color(0xdfb68d),
    cool = color(0x8d7c53)
  function vertex(point, dye, bend = 0) {
    if (!raised) {
      // Bring the soft underside down to the carpus while leaving the
      // dorsal ridges and the thumb on the far side of the wrist.
      const x = point.x + f.ox,
        y = f.oy - point.y
      const reach =
        (0.76 + 0.42 * bell((x - 272) / 1.08)) * bell((x - 270.9) / 4.3) * bell((y - 736.55) / 3.36)
      point.z -= reach * smooth(point.z, 21.75, 23.77) * (1 - smooth(point.z, 24.55, 26.08))
    }
    const i = flex.length
    vertices.push(...point.toArray())
    pigment.push(dye.r, dye.g, dye.b)
    flex.push(bend)
    return i
  }
  function bridge(a, b, skipFrom = 0, skipTo = 0) {
    for (let i = 0; i < a.length; i++) {
      if (i >= skipFrom && i < skipTo) continue
      const k = (i + 1) % a.length
      index.push(a[i], a[k], b[i], a[k], b[k], b[i])
    }
  }
  function handTint(point, warm, light, crease = 0) {
    const x = point.x,
      y = point.y,
      z = point.z
    const grain = sin(5.8 * x + 2.6 * z + 1.7 * sin(6.1 * y)) * cos(4.1 * y - 3.4 * z)
    const wash = sin(0.56 * y + 1.6 * sin(0.58 * x + z * 0.51))
    const edge = raised ? smooth(x + 0.25 * (y - 130), -9.4, -4.9) : 0
    return complexion(x, y, z)
      .lerp(earth, clamp(0.22 * warm + 0.34 * crease + 0.12 * edge))
      .lerp(plaster, clamp(0.36 * light))
      .lerp(cool, clamp(0.19 * (1 - light) * (1 - warm) + 0.16 * edge))
      .multiplyScalar(0.974 + 0.027 * grain + 0.028 * wash)
  }
  const boundaries = fingers
    .map(([from]) => from)
    .map((x, j, a) => (j === 0 ? x - 0.84 : (a[j - 1] + x) / 2))
  boundaries.push(fingers.at(-1)[0] + 0.92)
  const web = []
  const roots = fingers.map(([, rise, h], j) => {
    const low = boundaries[j],
      high = boundaries[j + 1]
    const ring = Array.from({ length: n }, (_, i) => {
      // The inner sides have an identical row of indices on both
      // phalanges. The outer sides round out into the palm perimeter.
      if (j > 0 && (i === 0 || i >= 3 * quarter)) return web[j - 1][(n / 2 + 3 * quarter - i) % n]
      const a = (TAU * i) / n - PI / 4
      const u = clamp(Math.SQRT2 * sin(a), -1, 1)
      const v = cos(a)
      const outer =
        (j === 0 && u < -0.99) || (j === fingers.length - 1 && u > 0.99) ? 0.23 * bell(v / 0.52) : 0
      const lateral = mix(low, high, 0.5 + 0.5 * u) - Math.sign(u) * outer
      const joint = 1 - abs(u)
      const point = origin
        .clone()
        .addScaledVector(side, lateral)
        .addScaledVector(direction, rise * joint)
        .addScaledVector(depth, h * v)
      return vertex(point, handTint(point, 0.43 + 0.27 * joint, 0.4 + 0.32 * v))
    })
    web[j] = ring
    return ring
  })
  const rim = []
  for (let j = 0; j < roots.length; j++) rim.push(...roots[j].slice(0, quarter))
  rim.push(...roots.at(-1).slice(quarter, 2 * quarter))
  for (let j = roots.length - 1; j >= 0; j--) rim.push(...roots[j].slice(2 * quarter, 3 * quarter))
  rim.push(...roots[0].slice(3 * quarter))
  const rimAngles = rim.map((i) => {
    const delta = new T.Vector3().fromArray(vertices, 3 * i).sub(origin)
    return Math.atan2(delta.dot(side) / 3.5, delta.dot(depth))
  })

  const palm = []
  const portWidth = (n - 6) / 2
  const portStart = Math.round(4.5 * quarter - portWidth / 2)
  const portEnd = portStart + portWidth
  for (let j = 0; j < rows.length - 1; j++) {
    const point = centres[j]
    const tangent = centres[j + 1]
      .clone()
      .sub(centres[Math.max(0, j - 1)])
      .normalize()
    const a = across(tangent)
    const b = new T.Vector3().crossVectors(a, tangent)
    const [, , , width, height] = rows[j]
    const t = j / (rows.length - 2)
    const section = rimAngles.map((angle, i) => {
      if (j > 3 && j < 6 && i > portStart && i < portEnd) return -1
      const u = sin(angle),
        v = cos(angle)
      const face = Math.max(0, v)
      const tendon = fingers.reduce((sum, [at]) => sum + bell((u - at / 3.47 - 0.1 * (1 - t)) / 0.115), 0)
      const pad = raised
        ? (0.61 * bell((u - 0.54) / 0.33) + 0.41 * bell((u + 0.65) / 0.28)) * bell((t - 0.69) / 0.24)
        : 0.2 * bell((u - 0.54) / 0.35) * bell((t - 0.61) / 0.29)
      // Pressed creases are depressions of the skin, with the heel of
      // the palm and the tendons remaining visible as the hand turns.
      const crease = raised
        ? face *
          (0.65 * bell((t - 0.83 + 0.048 * (u + 0.4) ** 2) / 0.072) * bell(u / 0.74) +
            0.72 * bell((u - 0.12 - 3.6 * (t - 0.64) ** 2) / 0.15) * bell((t - 0.65) / 0.18))
        : face * 0.19 * bell((t - 0.86 + 0.07 * u) / 0.12)
      const jaw = (raised ? 1 - face : face) * 0.28 * tendon * bell((t - 0.76) / 0.26)
      const profile = height * Math.sign(v) * abs(v) ** (raised ? 0.79 : 0.68)
      const p = point
        .clone()
        .addScaledVector(a, width * u)
        .addScaledVector(b, profile + face * pad + Math.sign(v) * jaw - 0.18 * crease)
      const stain = 0.42 * bell((t - 0.25 - u * 0.08) / 0.13) + 0.27 * face
      return vertex(p, handTint(p, stain, 0.23 + 0.35 * face + 1.14 * jaw, crease))
    })
    if (j > 0) {
      if (j >= 4 && j <= 6) bridge(palm[j - 1], section, portStart, portEnd)
      else bridge(palm[j - 1], section)
    }
    palm.push(section)
  }
  bridge(palm.at(-1), rim)
  const thumbJoint = [
    ...palm[3].slice(portStart, portEnd),
    ...[3, 4, 5].map((row) => palm[row][portEnd]),
    ...palm[6].slice(portStart + 1, portEnd + 1).reverse(),
    ...[6, 5, 4].map((row) => palm[row][portStart]),
  ]

  const guides = []
  function phalanges(nodes, base, size, back, move, isThumb = false) {
    const points = nodes.map(([x, y, z]) => new T.Vector3(...f.p(x, y, z)))
    const stations = isThumb ? [0, 0.27, 0.56, 1] : [0, 0.43, 0.73, 1]
    const path = (t) => {
      const k = t < stations[1] ? 0 : t < stations[2] ? 1 : 2
      const along = (j, u) =>
        points[j].clone().lerp(points[j + 1], (u - stations[j]) / (stations[j + 1] - stations[j]))
      for (const j of [1, 2]) {
        const u = (t - stations[j]) / 0.068
        if (abs(u) < 1) return along(j - 1, t).lerp(along(j, t), 0.5 + 0.5 * u)
      }
      return along(k, t)
    }
    const steps = f.world.cpu ? 17 : 30
    const guide = []
    guides.push(guide)
    let last = base
    let offset
    let surface = back.clone()
    const begin = isThumb ? Math.ceil(steps * 0.31) : 1
    for (let row = begin; row < steps; row++) {
      const t = row / steps
      // Round off the distal cap without shortening the finger.
      const padEnd = !f.classic && raised ? 0.53 * (1 - t) * smooth(t, 0.8, 0.95) : 0
      const p = path(t + padEnd)
      const tangent = path(Math.min(1, t + 0.01))
        .sub(path(Math.max(0, t - 0.01)))
        .normalize()
      const width = new T.Vector3().crossVectors(tangent, surface).normalize()
      surface.crossVectors(width, tangent).normalize()
      const joint = bell((t - stations[1]) / 0.08) + 0.73 * bell((t - stations[2]) / 0.068)
      const fold =
        bell((t - stations[1] - 0.027) / 0.022) + 0.82 * bell((t - stations[2] - 0.024) / 0.019)
      const pad = bell((t - 0.88) / 0.11)
      const tip = Math.sqrt(Math.max(0.012, 1 - smooth(t, 0.83, 1) ** 2))
      const taper = raised ? 0.34 : 0.23
      const radius =
        size *
        (f.classic ? 1 : isThumb ? 1.15 : raised && !move ? 1.1 : 1.05) *
        tip *
        (1.01 - taper * t + 0.068 * joint + 0.084 * pad)
      const ring = Array.from({ length: n }, (_, i) => {
        const a = (TAU * i) / n - PI / 4
        const v = cos(a)
        const u = sin(a)
        const dorsal = Math.max(0, v) ** 2
        const volar = Math.max(0, -v) ** 2
        const edge = t - 0.765 - 0.038 * u * u
        const nailField =
          smooth(edge, 0, 0.038) * (1 - smooth(t + 0.04 * u * u, 0.963, 0.99)) * smooth(v, 0.59, 0.78)
        const ridge = 0.07 * bell(edge / 0.031) * smooth(v, 0.52, 0.94)
        const crease = fold * (0.17 * dorsal + 0.67 * volar)
        const pt = p
          .clone()
          .addScaledVector(width, radius * u)
          .addScaledVector(
            surface,
            radius *
              (v * (0.82 + 0.075 * pad) +
                0.034 * joint * dorsal -
                0.1 * pad * volar +
                0.026 * nailField -
                ridge +
                0.037 * crease)
          )
        const dye = handTint(
          pt,
          0.63 * joint + 0.38 * volar + 0.25 * pad,
          0.44 * dorsal + 0.23 * pad,
          crease
        )
        dye.lerp(nail, 0.42 * nailField).lerp(plaster, 0.19 * nailField * bell((t - 0.958) / 0.056))
        return vertex(pt, dye, move * smooth(t, 0.16, 0.78))
      })
      if (offset === undefined) {
        let best = Infinity
        for (let shift = 0; shift < n; shift++) {
          let cost = 0
          for (let i = 0; i < n; i++) {
            const a = 3 * base[i],
              b = 3 * ring[(i + shift) % n]
            cost +=
              (vertices[a] - vertices[b]) ** 2 +
              (vertices[a + 1] - vertices[b + 1]) ** 2 +
              (vertices[a + 2] - vertices[b + 2]) ** 2
          }
          if (cost < best) {
            best = cost
            offset = shift
          }
        }
      }
      guide.push(ring)
      const arc = ring.slice(offset).concat(ring.slice(0, offset))
      bridge(last, arc)
      last = arc
    }
    const point = points.at(-1)
    const end = vertex(point, handTint(point, 0.29, 0.48), move)
    guide.push(Array(n).fill(end))
    for (let i = 0; i < n; i++) index.push(last[i], last[(i + 1) % n], end)
  }
  for (let j = 0; j < fingers.length; j++) {
    const [lateral, rise, , size, nodes] = fingers[j]
    const start = origin
      .clone()
      .addScaledVector(side, lateral)
      .addScaledVector(direction, rise * 0.61)
    phalanges(
      [[start.x + f.ox, f.oy - start.y, start.z], ...nodes],
      roots[j],
      size,
      raised ? front.clone().negate() : front,
      raised && j >= 2 ? 1 : 0
    )
  }
  phalanges(
    thumb,
    thumbJoint,
    raised ? 1.21 : 1.43,
    raised ? new T.Vector3(0.89, 0.22, -0.35) : new T.Vector3(0.1, -0.1, -1),
    0,
    true
  )

  const mesh = f.classic
    ? { vertices, pigment, flex, index }
    : nativeJoined(vertices, pigment, flex, [...palm, rim], rimAngles, guides, raised)
  if (!f.classic) shapeGesture(f, mesh, raised)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(mesh.vertices, 3))
  g.setIndex(mesh.index)
  g.computeVertexNormals()
  f.ink(g, (_, __, ___, i) => new T.Color().fromArray(mesh.pigment, i * 3))
  if (raised) {
    bind(g, 0, 31, (_, y) => smooth(y, f.oy - 718, f.oy - 705))
    for (let i = 0; i < mesh.flex.length; i++)
      if (mesh.flex[i]) g.attributes.joints.setXYZ(i, 31, 34, Math.round(255 * mesh.flex[i]))
  }
}

// Shape both gestures on the joined skin, retaining the native webs.
// The open palm bulges below the thumb. The other hand arches over
// Eve's wrist, its fingers drawing together as they wrap away.
function shapeGesture(f, { vertices: p, pigment: c, base, lengths, digitT }, raised) {
  const sienna = color(0x774323)
  const light = color(0xffdfae)
  const dye = new T.Color()
  let digit = -1,
    start = 0,
    end = base
  for (let i = 0; i < p.length; i += 3) {
    if (i === 3 * end) {
      start = end
      end += lengths[++digit]
    }
    const x = p[i] + f.ox,
      y = f.oy - p[i + 1],
      z = p[i + 2]
    const t = digit < 0 ? 0 : digitT(digit, i / 3 - start)
    let shade = 0,
      glint = 0
    if (raised) {
      const heel = bell((y - 702.7) / 4.62)
      const u = x - 222.38
      p[i] += heel * (0.39 * u - 0.47) - 0.79 * smooth(702 - y, 1, 4) * (1 - smooth(u, 0, 4))
      if (digit <= 0) p[i] += heel * 1.81 * smooth(u, 0, 3.4) * smooth(y, 699.1, 705)
      p[i + 2] += 0.41 * heel * bell((u - 1.88) / 1.29) * smooth(z, 29, 32)
      const shadow = bell((x - 221.57) / 1.88) * bell((y - 701.48) / 2.64)
      shade = smooth(x, 218, 226) * 0.28 + 0.21 * bell((z - 32) / 1.15) * heel
      if (digit < 0) shade += 0.45 * shadow
      glint = 0.57 * bell((x - 223.86 + 0.32 * (y - 703)) / 0.53) * heel
    } else {
      const arch = bell((x - 268) / 5.75) * smooth(z, 20.5, 24)
      p[i + 1] += arch * (1.15 + 0.94 * smooth(736 - y, 0, 5)) * smooth(x, 261.5, 267.8)
      const roll = 0.64 * smooth(x, 270.78, 276.7)
      const across = y - (734.34 + 0.45 * (x - 272))
      const height = z - 24.08
      p[i + 1] += across * (1 - cos(roll)) + height * sin(roll)
      p[i + 2] += across * sin(roll) - height * (1 - cos(roll)) + 1.28 * roll
      if (digit === 0) p[i + 2] += 0.052 * smooth(t, 0.17, 0.66)
      if (digit > 0) {
        const turn = 0.37 * smooth(t, 0.47, 0.95)
        p[i + 1] += [0, -0.81, -0.19, 0.59, 1.12][digit] * turn
        p[i] += [0, 0.17, 0.18, 0.61, 0.08][digit] * turn
        p[i + 2] += [0, -1.21, -0.13, 0.78, 1.91][digit] * turn
      }
      shade = 0.38 * smooth(737 - y, 1.3, 5) + 0.21 * smooth(x, 272, 277)
      glint = 0.85 * smooth(z, 26.09, 26.49) * bell((x - 272) / 4.9)
    }
    // The light breaks along the dorsal tendons and the two folds of
    // the bent fingers. Keep the touches of lead white off the palm.
    if (digit > 0) {
      const front = smooth(z, raised ? 31.4 : 25.4, raised ? 33 : 26)
      const fold = bell((t - 0.415) / 0.052) + 0.88 * bell((t - 0.71) / 0.056)
      const catchLight = bell((t - 0.36) / 0.051) + 0.87 * bell((t - 0.91) / 0.059)
      shade += 0.21 * fold + 0.14 * (1 - front)
      glint += (raised ? 0.29 : 0.58) * front * catchLight
      if (!raised) glint += 0.64 * bell((t - 0.87) / 0.061)
    }
    dye.fromArray(c, i).lerp(sienna, clamp(shade)).lerp(light, clamp(glint)).toArray(c, i)
  }
}

// Index and middle finger incline together. The other fingers fold in
// sequence into the palm, with the thumb standing clear of the index.
function blessing(f) {
  hand(
    f,
    [
      [217, 716, 27, 4.25, 4.05],
      [219, 710, 28, 3.52, 3.08],
      [221, 706, 29, 2.8, 2.29],
      [222, 704, 30, 2.49, 1.91],
      [222.37, 702.4, 30.5, 2.91, 1.74],
      [222.63, 701.05, 30.6, 3.22, 1.64],
      [222.76, 699.95, 30.59, 3.31, 1.46],
      [222.82, 699.11, 30.5, 3.37, 1.25],
      [222.73, 698.2, 30.48],
    ],
    [
      [
        -2.51,
        -0.25,
        0.92,
        0.79,
        [
          [220.24, 696.82, 31.36],
          [219.99, 697.73, 32.81],
          [220.33, 699.03, 32.7],
        ],
      ],
      [
        -0.94,
        0.38,
        1.12,
        0.95,
        [
          [221.62, 695.58, 31.58],
          [221.43, 696.54, 33.22],
          [221.57, 698.5, 33.36],
        ],
      ],
      [
        0.77,
        0.76,
        1.13,
        0.91,
        [
          [223.93, 694.3, 30.77],
          [224.93, 691.66, 31.26],
          [225.07, 689.77, 31.77],
        ],
      ],
      [
        2.42,
        0.36,
        1.02,
        0.87,
        [
          [225.61, 695.2, 30.29],
          [226.06, 692.97, 30.32],
          [226.04, 691.29, 30.43],
        ],
      ],
    ],
    [
      [223.62, 702.25, 30.87],
      [225.35, 701.1, 31.53],
      [226.47, 699.55, 31.8],
      [227.57, 696.72, 32.33],
    ],
    true
  )
}

// The dorsum lies over Eve's carpus. The thumb opposes the fingers on
// the far side and the distal phalanges turn down past the wrist.
function support(f) {
  hand(
    f,
    [
      [266, 725, 11, 4.45, 4.07],
      [264, 728, 17, 3.66, 3.31],
      [263.81, 730.51, 21.61, 2.78, 2.45],
      [264.9, 732.43, 23.68, 2.66, 1.95],
      [266.54, 733.65, 24.45, 3.09, 1.52],
      [268.12, 733.94, 24.96, 3.24, 1.41],
      [269.17, 734.3, 25.13, 3.39, 1.3],
      [270.03, 734.56, 25.3, 3.41, 1.13],
      [270.89, 734.83, 25.32],
    ],
    [
      [
        -2.51,
        -0.37,
        0.81,
        0.79,
        [
          [274.23, 732.39, 25.11],
          [276.03, 733.43, 24.39],
          [276.67, 734.29, 22.99],
        ],
      ],
      [
        -0.93,
        0.33,
        1.03,
        0.86,
        [
          [274.42, 734.36, 25.63],
          [277.09, 735.5, 24.76],
          [278.07, 736.7, 22.91],
        ],
      ],
      [
        0.75,
        0.57,
        1.09,
        0.9,
        [
          [274.36, 735.89, 25.63],
          [277.18, 737.37, 24.81],
          [278.16, 738.68, 22.72],
        ],
      ],
      [
        2.43,
        0.06,
        1.05,
        0.91,
        [
          [273.56, 737.0, 25.54],
          [276.06, 738.59, 24.63],
          [277.21, 740.04, 22.87],
        ],
      ],
    ],
    [
      [264.15, 732.36, 23.29],
      [265.64, 733.71, 21.01],
      [268.25, 735.03, 19.14],
      [271.19, 735.6, 19.3],
    ],
    false
  )
}

// Use face-local coordinates to keep the cheeks, hairline and animated
// eyelids together through the turn from the viewer towards Eve.
function likeness(f, portrait, face) {
  const { h, frame, inverse, slot } = face
  const point = new T.Vector3(),
    ink = new T.Color(),
    graphite = color(0x716956)
  const study = !f.classic
  const skinLip = color(0xb47b58)
  const cool = color(0x736b5b),
    shadow = color(0x836747),
    iris = color(0x1c201c)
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
        point.y += 0.077 * line * bell((y - 0.55) / 0.29)
        point.z -= 0.092 * line * bell((y - 0.53) / 0.28)
        point.x *= 1 - 0.056 * crown
        const wisp = line * smooth(y, 0.51, 0.82)
        ink
          .lerp(gold, 0.46 * crown + 0.14 * line)
          .lerp(graphite, 0.18)
          .lerp(color(0xc18f65), 0.76 * wisp)
        if (study) {
          // The parting is almost bare, with a thin ochre veil between
          // the temple and the first brighter lock.
          point.y -= 0.071 * smooth(y, 0.52, 1.09) * (1 - line)
          ink.lerp(shadow, 0.36 * crown).multiplyScalar(0.69 + 0.19 * wisp)
        }
      } else if (pupil) {
        if (ink.g < 0.63) ink.lerp(pupilInk, 0.65)
        if (study) {
          // The dark iris disappears a little beneath each lid. Keep the
          // corneal reflection and the pupil moving as a single unit.
          const d = x < 0 ? -1 : 1
          const shift = 0.007 - 0.073 * (x - d * 0.259)
          point.x += shift
          point.y = 0.05 + 0.717 * (y - 0.056)
          point.z -= d * 0.44 * shift
          ink.lerp(iris, ink.g < 0.36 ? 0.49 : 0.62)
        }
      } else if (g === skull) {
        const front = smooth(z, -0.08, 0.37)
        // With the face turned past Adam the near zygoma stands out
        // above the half-tone beside the lip. Keep the narrow reflected
        // stroke under the orbit clear of the moving lids.
        const arch = front * bell((u - 0.42) / 0.158) * bell((y + 0.173 - 0.24 * (u - 0.33)) / 0.104)
        const rim = front * bell((u - 0.26) / 0.133) * bell((y + 0.079 - 0.106 * (u - 0.26)) / 0.045)
        const plane = front * bell((u - 0.25 + 0.3 * (y + 0.357)) / 0.11) * bell((y + 0.364) / 0.134)
        const hinge = bell((z - 0.12) / 0.276) * bell((y + 0.513) / 0.169)
        const browRidge = front * bell((u - 0.231) / 0.259) * bell((y - 0.174 + 0.049 * x) / 0.108)
        const wing = front * bell((u - 0.107) / 0.048) * bell((y + 0.284) / 0.064)
        const beard = smooth(-y, 0.49 - 0.68 * u * u, 0.73 - 0.91 * u * u) * front
        const cheek = bell((u - 0.43) / 0.21) * bell((y + 0.32) / 0.21) * front
        const side = bell((x - 0.47) / 0.27) * front
        // The moustache in the original is a soft shadow on either
        // side of the philtrum. Keep the lighter centre and broken edge.
        const whisker = front * bell((y + 0.413 + 1.26 * u * u) / 0.041) * bell((u - 0.121) / 0.109)
        const grain = sin((131 * x) / (1 + 0.62 * (y + 0.6)) + 1.6 * sin(15 * y + 5 * x))
        ink
          .lerp(rose, 0.24 * cheek + 0.16 * side)
          .lerp(graphite, beard * (0.74 + 0.048 * grain))
          .lerp(graphite, whisker * (0.57 + 0.09 * grain))
          .multiplyScalar(
            1 +
              0.064 * arch +
              0.087 * rim +
              0.045 * browRidge -
              0.074 * plane -
              0.054 * hinge -
              0.118 * wing -
              0.092 * side -
              0.063 * cheek
          )
        point.z += 0.034 * arch - 0.016 * plane + 0.013 * browRidge + 0.013 * wing - 0.027 * cheek
        point.z +=
          0.034 * front * bell(x / 0.064) * bell((y + 0.128) / 0.25) +
          0.045 * beard * bell((y + 0.73) / 0.23) * bell(x / 0.43)
        point.x *= 1 + 0.048 * hinge - 0.028 * bell((y + 0.49) / 0.24)
        if (study) {
          const temple = front * smooth(y, 0.28, 0.86) * smooth(u, 0.24, 0.6)
          const nose = front * bell((y + 0.263) / 0.117) * bell(x / 0.128)
          const shade = front * bell((x - 0.157) / 0.176) * bell((y - 0.224) / 0.32)
          const hollow = front * bell((y + 0.555) / 0.048) * bell(x / 0.139)
          point.z += 0.019 * nose - 0.008 * hollow + 0.011 * cheek
          point.y -= 0.018 * nose
          ink
            .lerp(cool, 0.39 * beard + 0.24 * whisker)
            .lerp(shadow, 0.56 * temple + 0.28 * shade + 0.29 * hollow)
            .multiplyScalar(1 + 0.085 * arch + 0.09 * rim - 0.145 * shade - 0.11 * side)
        }
      } else if (j.getY(0) === slot + 6) ink.lerp(brow, 0.52)
      if (study && !hair && !pupil) {
        const role = j.getY(0) - slot
        if ((role === 4 || role === 5) && g.type === 'PlaneGeometry') {
          const row = Math.floor(i / (g.parameters.widthSegments + 1))
          const edge = row / g.parameters.heightSegments
          point.z -= edge * edge * (role === 5 ? 0.092 : 0.045)
          ink.lerp(flax, 0.09 * edge)
        }
        const shadowSide = smooth(x, 0.03, 0.41) * smooth(z, 0.15, 0.56)
        ink.multiplyScalar(1 - 0.18 * shadowSide)
        if (j.getX(0) === slot + 1) ink.lerp(shadow, 0.28)
        if (j.getY(0) === slot + 7 || j.getX(0) === slot + 7) {
          ink.lerp(skinLip, 0.47)
          point.y -= 0.008 * bell(x / 0.13)
        }
      }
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
  const locks = f.world.cpu ? 20 : 34
  for (const d of [-1, 1]) {
    for (let j = 0; j < locks; j++) {
      const u = (j + 0.33) / locks,
        x = d * (0.011 + 0.469 * u),
        y = -0.623 + 0.168 * u * u - 0.029 * sin(4 * j)
      const root = cheek(x, y, 0.42)
      const lock = [
        [x, y, root - 0.009],
        [x * 0.92, y - 0.091, cheek(x * 0.92, y - 0.091, root) + 0.009],
        [x * 0.78, -0.778 + 0.148 * u, cheek(x * 0.78, -0.778 + 0.148 * u, 0.47) + 0.014],
        [x * 0.63, -0.881 + 0.126 * u, 0.502 - 0.132 * u * u],
        [x * 0.52 + 0.019 * sin(j), -0.969 + 0.19 * u * u + 0.024 * cos(2 * j), 0.404 - 0.077 * u * u],
      ]
      if (study) {
        for (let k = 1; k < lock.length; k++) {
          const [a, b, z] = lock[k]
          const y = b + 0.016 * sin(j * 3.7 + k)
          lock[k] = [a + 0.009 * sin(j * 2 + k), y, cheek(a, y, z) + 0.004 * sin(j + k)]
        }
      }
      curl(
        lock,
        study ? [0.001, 0.002, 0.003, 0.003, 0.001] : [0.001, 0.004, 0.006, 0.007, 0.001],
        j % 3 === 0 ? 0x87755c : 0x75695a
      )
      if (!f.world.cpu && j % (study ? 5 : 2) === 0)
        curl(
          lock.map(([x, y, z]) => [x + 0.008, y, z + (study ? 0.004 : 0.02)]),
          [0.0004, 0.003, 0.005, 0.003, 0.0003],
          study ? 0x827364 : 0xa59882
        )
    }
    // A narrow lock over each shoulder, curling away from the collar.
    for (let j = 0; j < 7; j++) {
      const path = Array.from({ length: 19 }, (_, i) => {
        const t = i / 18,
          a = 12 * t + 0.3 * j
        return [
          d * (0.692 + 0.237 * t * t + 0.067 * sin(a) - (study ? 0.128 * (1 - t) : 0)),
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
    else {
      g.attributes.position.applyMatrix4(world)
      if (study) softenLid(g, face)
    }
  }
}

export function creator(f, start, face) {
  face.voice = ['sigh', 11, 0.14, 17, 0.82, 'silk']
  face.breathAt = 2.24
  const s = face.slot
  // Seven pieces precede head(): gown, two hem seams and the waist sash.
  const portrait = f.shapes.splice(start + 7)
  const gown = f.shapes[start]
  shapeGown(f, gown)
  gatheredSash(f.shapes[start + 3], f.shapes.slice(start + 4, start + 7))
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
  return ({ b }, time) => {
    const t = time % 13
    const inhale = pulse(t, 0.35, face.breathAt, 2.46, 4.95)
    const lift = pulse(t, 0.61, 2.37, 3.78, 5.97)
    const open = pulse(t, 1.05, 2.58, 4.36, 5.86)
    const bow = pulse(t, 2.62, 3.49, 3.87, 5.68)
    const rest = sin((3 * TAU * t) / 13)
    // The eyes leave first. Follow Eve's wrist, then dip towards the
    // seated Adam. Both movements settle back at the painted angle.
    const eveEyes = pulse(t, 0.62, 1.16, 2.91, 3.83)
    const eveHead = pulse(t, 0.97, 1.78, 2.97, 4.32)
    const adamEyes = pulse(t, 3.78, 4.45, 6.96, 8.76)
    const adamHead = pulse(t, 4.16, 5.02, 7.36, 9.44)
    const move = b[31].elements
    move[12] -= 0.83 * lift
    move[13] += 1.55 * lift + 0.14 * rest
    move[14] += 1.42 * lift
    pivot(b[34], b[31], knuckle, -0.17 * open + 0.053 * bow, 0.024 * open, 0.035 * open)
    pivot(
      b[s],
      b[0],
      neck,
      0.082 * eveHead + 0.196 * adamHead + 0.034 * bow - 0.022 * inhale,
      0.093 + 0.24 * eveHead - 0.36 * adamHead,
      0.015 * eveHead - 0.063 * adamHead - 0.019 * lift,
      0,
      0.55 * inhale + 0.09 * rest,
      0.29 * bow
    )
    const close = Math.max(blink(time, 93.3), 0.68 * pulse(t, 3.06, 3.26, 3.34, 3.77))
    expression(
      b,
      face,
      close,
      -0.62 + 1.16 * eveEyes - 0.38 * adamEyes,
      0.035 - 0.365 * eveEyes - 0.675 * adamEyes,
      0.28 * inhale - 0.15 * bow,
      0.07 * adamEyes,
      0.21 * inhale
    )
  }
}
