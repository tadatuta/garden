import * as THREE from 'three'

const { Vector3, Color, MathUtils } = THREE
const { smoothstep, lerp } = MathUtils
const { sin, cos, PI, abs, exp } = Math
const bell = (x, w) => exp(-(x * x) / (w * w))
const taper = (t) => sin(PI * t) ** 0.55

// Keep all the small, opaque brush marks of one portrait in a single draw.
function workshop(hairMap) {
  const positions = [],
    pigments = [],
    triangles = [],
    uv = []
  function surface(rows, columns, point, wrap = false, flip = false, pointed = false) {
    const first = positions.length / 3
    const stride = wrap ? columns : columns + 1
    // Both boundaries of the eye meet at a single vertex at each corner.
    const count = (i) => (pointed && (i === 0 || i === rows) ? 1 : stride)
    const triangle = (a, b, c) => (flip ? triangles.push(a, c, b) : triangles.push(a, b, c))
    let start = first
    for (let i = 0; i <= rows; i++) {
      const n = count(i),
        next = count(i + 1)
      for (let j = 0; j < n; j++) {
        const [p, c, st] = point(i / rows, j / columns)
        if (hairMap) uv.push(...(st || [j / columns, i / rows]))
        positions.push(p.x, p.y, p.z)
        pigments.push(c.r, c.g, c.b)
      }
      if (i === rows) break
      for (let j = 0; j < columns; j++) {
        const a = start + (j % n),
          b = start + ((j + 1) % n)
        const c = start + n + (j % next),
          d = start + n + ((j + 1) % next)
        if (a !== b) triangle(a, c, b)
        if (c !== d) triangle(b, c, d)
      }
      start += n
    }
  }
  // Parallel transport prevents sudden turns of the section at the inflection in a curl.
  function stroke(path, radius, dye, steps = 16, sides = 6, flatness = 1, offset = 0) {
    const line = Array.from({ length: steps + 1 }, (_, i) => path(i / steps))
    let right, up, center
    surface(
      steps,
      sides,
      (t, u) => {
        if (u === 0) {
          const i = Math.round(t * steps)
          center = line[i]
          const tangent = line[Math.min(i + 1, steps)]
            .clone()
            .sub(line[Math.max(0, i - 1)])
            .normalize()
          if (!right) right = abs(tangent.z) < 0.9 ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0)
          up = new Vector3().crossVectors(tangent, right).normalize()
          right = new Vector3().crossVectors(up, tangent)
        }
        const w = Math.max(0.001, radius(t))
        const p = center
          .clone()
          .addScaledVector(right, cos(u * PI * 2) * w * flatness)
          .addScaledVector(up, sin(u * PI * 2) * w)
        return [p, dye(t, u), [0.5 * (1 - cos(2 * PI * u)) + offset, (t * steps) / 9 + offset * 13]]
      },
      true,
      true
    )
  }
  function finish() {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(pigments, 3))
    if (hairMap) geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    geo.setIndex(triangles)
    geo.computeVertexNormals()
    const group = new THREE.Group()
    group.add(
      new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.89, map: hairMap || null })
      )
    )
    return group
  }
  return { surface, stroke, finish }
}

function sculpt(role, points, colors) {
  const eve = role === 'eve',
    adam = role === 'adam',
    creator = role === 'creator'
  const wash = new Color(),
    tint = new Color()
  for (let n = 0; n < points.length; n += 3) {
    const x = points[n],
      y = points[n + 1],
      z = points[n + 2],
      a = abs(x)
    if (y < 151 || a > 12) continue
    const h = smoothstep(y, 151, 155)
    const front = smoothstep(z, 1.5, 6.8)
    const eye = bell(a - 3.11, 1.85) * bell(y - 164.77, 1.15) * front
    const jaw = bell(y - 155, 4.7) * smoothstep(z, -2, 4)
    const nose = bell(a, 1.7) * bell(y - 161.95, 2.04) * front
    const mouth = bell(y - 157.97, 1.87) * bell(a, 2.75) * front
    const cheek = bell(a - 4.24, 2.25) * bell(y - 161.34, 2.24) * front
    const chin = bell(y - 154.62, 1.85) * bell(a, 2.8) * front
    const brow = bell(y - 166.4, 1.4) * bell(a - 3.1, 2.4) * front
    // Shape the whole continuous mesh including the inside of the mouth and lids.
    points[n] =
      x *
      (1 -
        h *
          ((eve ? 0.092 : adam ? 0.032 : 0.021) * jaw +
            (eve ? 0.235 : adam ? 0.13 : 0.12) * nose +
            (eve ? 0.215 : adam ? 0.115 : 0.18) * mouth +
            (eve ? 0.04 : 0)))
    points[n] -= Math.sign(x) * 0.69 * smoothstep(a, 7.5, 9.5)
    points[n + 1] =
      y +
      h *
        (jaw * (eve ? 0.97 : adam ? 0.23 : -0.36) -
          (creator ? 0.77 : 0) * chin +
          (adam ? 0.03 : eve ? 0.16 : -0.15) * nose +
          0.18 * cheek)
    points[n + 2] =
      z +
      h *
        ((adam ? 0.55 : eve ? -0.68 : 0.52) * nose +
          (eve ? -0.48 : adam ? -0.2 : -0.12) * mouth +
          (adam ? 0.52 : eve ? -0.24 : 0.26) * chin +
          0.24 * cheek -
          (eve ? 0.45 : adam ? 0.29 : 0.08) * brow +
          0.36 * eye)
    // The bowed head has nearly shut eyes. Bring the two native rims together
    // and lower the outer arc instead of covering the eye with a painted disk.
    const arc = bell(a - 3.1, eve ? 1.4 : 1.04) * bell(y - 164.78, 1.22) * front
    if (eve) {
      // The vertical map must remain monotone through the folded inner rings.
      const lid = MathUtils.clamp(y - 164.28, 0, 0.98)
      points[n + 1] -=
        (0.14 + 0.824 * lid) *
        bell(a - 3.1, 1.72) *
        front *
        bell(Math.max(abs(y - 164.77) - 0.53, 0), 1.12)
      points[n + 2] += arc * 0.27
    } else if (adam) {
      points[n + 1] += arc * (smoothstep(y, 164.39, 165.14) * 0.29 - 0.025)
      points[n + 2] += arc * 0.11
    }
    const glaze = (hex, amount) => wash.lerp(tint.setHex(hex), amount)
    wash.fromArray(colors, n)
    glaze(0xb66f4a, 0.27 * smoothstep(a, 5.6, 8.1) * h)
    glaze(0xbb6443, cheek * (adam ? 0.43 + 0.15 * sin(6.1 * y - 1.8 * a) : eve ? 0.15 : 0.22))
    glaze(0xc99060, 0.18 * nose)
    glaze(0x996143, 0.3 * bell(y - 157.84, 0.46) * bell(a - 2.18, 0.45) * front)
    glaze(0x9e6c44, eye * 0.63 + brow * 0.17)
    glaze(
      0x663e28,
      0.97 *
        bell(a - 0.86, 0.56) *
        bell(y - 160.84, 0.6) *
        smoothstep(z, 7.9, 9.0) *
        (1 - smoothstep(z, 9.65, 10.33))
    )
    const nostril =
      smoothstep(y, 160.62, 160.94) *
      (1 - smoothstep(y, 161.42, 161.81)) *
      smoothstep(z, 8.24, 8.82) *
      (1 - smoothstep(z, 9.75, 10.2)) *
      (1 - smoothstep(a, 0.85, 1.2))
    glaze(0x452d19, 0.94 * nostril)
    glaze(0x8a5637, 0.33 * bell(y - 156.38, 0.43) * bell(a, 1.56) * front)
    const lipY = y - 157.91 + 0.13 * (a / 2) ** 2
    const edge = smoothstep(z, 7.5, 8.12) * (1 - smoothstep(a, 1.49, 2.47))
    const lip = edge * (1 - smoothstep(abs(lipY), 0.4, 0.95))
    glaze(lipY > 0 ? 0x9f4f33 : 0xd7835f, lip * (eve ? 0.53 : creator ? 0.67 : 0.59))
    glaze(0x502717, edge * bell(lipY, 0.17) * 0.89)
    if (creator) {
      const beard =
        (1 - smoothstep(y, 155.87 + 0.101 * a * a, 157.27 + 0.12 * a * a)) * smoothstep(z, -1, 3) * h
      glaze(0x484948, beard * 0.66)
      glaze(0x424038, 0.39 * bell(y - 153.6, 1.94) * front)
      const moustache =
        bell(y - 159.22 + 0.21 * a * a, 0.59) * smoothstep(z, 7.2, 8.54) * bell(a - 1.02, 1.31)
      glaze(0x725034, 0.87 * moustache)
    }
    wash.toArray(colors, n)
  }
}

// A sparse depth map of the actual deformed triangles. Sample it in bind
// space so the fine marks stay on the skin when the head turns in the scene.
function cheekSurface(points, index) {
  const cells = new Map()
  const key = (x, y) => Math.floor(x) + 32 * Math.floor(y)
  for (let i = 0; i < index.length; i += 3) {
    const a = 3 * index[i],
      b = 3 * index[i + 1],
      c = 3 * index[i + 2]
    if (points[a + 1] < 152 || points[a + 1] > 172 || points[a + 2] < 1) continue
    const x = points[a],
      y = points[a + 1],
      z = points[a + 2]
    const u = points[b] - x,
      v = points[b + 1] - y,
      s = points[c] - x,
      t = points[c + 1] - y
    const det = u * t - v * s
    if (det <= 1e-7) continue
    const triangle = [x, y, z, u, v, s, t, det, points[b + 2] - z, points[c + 2] - z]
    for (let xx = Math.floor(x + Math.min(0, u, s)); xx <= x + Math.max(0, u, s); xx++)
      for (let yy = Math.floor(y + Math.min(0, v, t)); yy <= y + Math.max(0, v, t); yy++) {
        const k = key(xx, yy)
        if (!cells.has(k)) cells.set(k, [])
        cells.get(k).push(triangle)
      }
  }
  return (x, y, offset = 0) => {
    let best = 0
    for (const [x0, y0, z0, u, v, s, t, det, dz1, dz2] of cells.get(key(x, y)) || []) {
      const b = ((x - x0) * t - (y - y0) * s) / det
      const c = ((y - y0) * u - (x - x0) * v) / det
      if (b >= 0 && c >= 0 && b + c <= 1) best = Math.max(best, z0 + dz1 * b + dz2 * c)
    }
    return new Vector3(x, y, best + offset)
  }
}

// Ordered SOMA-X lid loops from the lacrimal corner to the temple.
const upper = [221, 4726, 618, 4798, 219, 4869, 232, 4945, 234, 5034, 236, 5132, 231]
const lower = [221, 4682, 619, 4733, 223, 4805, 225, 4876, 227, 4952, 229, 5040, 231]
function eye(role, points, side, { surface, stroke }) {
  const eve = role === 'eve',
    adam = role === 'adam'
  const rim = (ids) => {
    const row = ids.map((i) => new Vector3().fromArray(points, 3 * i))
    return (t) => {
      const x = lerp(row[0].x, row.at(-1).x, t)
      let j = 1
      while (j < row.length - 1 && x > row[j].x) j++
      const a = row[j - 1],
        b = row[j],
        p = a.clone().lerp(b, (x - a.x) / (b.x - a.x))
      p.x *= side
      return p
    }
  }
  const high = rim(upper),
    low = rim(lower)
  const irisX = (eve ? 2.98 : 3.11) * side + (adam ? -0.44 : -0.39)
  const irisY = adam ? 164.975 : 164.79
  surface(
    52,
    20,
    (u, v) => {
      const p = low(u).lerp(high(u), v)
      p.z += 0.01 + 0.102 * sin(PI * u) * sin(PI * v)
      const dx = p.x - irisX,
        dy = p.y - irisY
      const r = Math.hypot(dx * 1.05, dy)
      const rays = 0.56 + 0.11 * cos(19 * Math.atan2(dy, dx))
      const iris = new Color(0x191711).lerp(
        new Color(0x735432),
        bell(r - 0.44, 0.116) * (rays - 0.43 * dy)
      )
      iris.lerp(new Color(0x090906), 1 - smoothstep(r, 0.26, 0.4))
      const paint = new Color(0xe2d6bb).lerp(iris, 1 - smoothstep(r, 0.555, 0.63))
      paint.multiplyScalar((0.32 + 0.59 * taper(u)) * (0.45 + 0.49 * sin(PI * v)))
      paint.lerp(new Color(0xe9e1c2), bell(dx + 0.135, 0.07) * bell(dy - 0.16, 0.07))
      if (eve) paint.setHex(0x705333)
      return [p, paint]
    },
    false,
    side === -1,
    true
  )
  const umber = new Color(eve ? 0x6f5032 : adam ? 0x543c20 : 0x402919)
  stroke(
    (t) => {
      const p = high(t)
      p.z += 0.035
      return p
    },
    (t) => (eve ? 0.073 : 0.065) * taper(t),
    () => umber,
    34
  )
  stroke(
    (t) => {
      const p = low(t)
      p.z += 0.01
      return p
    },
    (t) => 0.032 * taper(t),
    () => new Color(0xa77550),
    30
  )
  for (let i = 0; i < 14; i++) {
    const u = 0.28 + i * 0.049
    const p = high(u)
    stroke(
      (t) => p.clone().add(new Vector3(side * 0.11 * t * u, (eve ? -0.155 : 0.115) * t * t, 0.24 * t)),
      (t) => 0.018 * (1 - t),
      () => umber,
      4,
      4
    )
  }
}
function eyebrows(role, skin, side, { stroke }) {
  const eve = role === 'eve',
    adam = role === 'adam'
  const mark = (t, d) =>
    skin(
      side * (1.34 + 3.9 * t),
      166.58 + (adam ? -0.06 : eve ? 0.65 : -0.7) + 0.59 * sin(PI * t) - 0.14 * t + d,
      0.025
    )
  const color = new Color(eve ? 0xbaa16b : adam ? 0xac8c55 : 0x89613e)
  stroke(
    (t) => mark(t, 0),
    (t) => (eve ? 0.1 : adam ? 0.14 : 0.15) * taper(t) * (1.3 - 0.8 * t),
    () => color,
    26,
    8,
    0.45
  )
  for (let j = 0; j < 22; j++) {
    const s = (0.92 * j) / 22
    stroke(
      (t) => mark(s + 0.08 * t, (-0.106 + 0.21 * t + 0.076 * sin(j * 1.8)) * taper(s)),
      (t) => 0.021 * taper(t),
      () => color.clone().multiplyScalar(0.65 + 0.2 * sin(j * 4)),
      4,
      4
    )
  }
}
export function likeness(role, points, colors, index) {
  const shop = workshop()
  sculpt(role, points, colors)
  const skin = cheekSurface(points, index)
  for (const side of [-1, 1]) {
    eye(role, points, side, shop)
    eyebrows(role, skin, side, shop)
    if (role === 'creator') beard(skin, side, shop)
  }
  const group = shop.finish()
  group.add(coiffure(role))
  return group
}

// Pigment is combed along each curved section. Fine lights break up into
// short gold strokes on the convex side of a wave, like the panel detail.
let strandMap
function comb() {
  if (strandMap) return strandMap
  const size = 256,
    data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const v = (y / size) * 2 * PI,
        u = (x / size + 0.006 * sin(v) + 0.003 * sin(v * 3)) * 2 * PI
      const fine = sin(31 * u + 1.7 * sin(v + 2 * u)) + cos(19 * u + cos(3 * v - 3 * u))
      const ribbon = sin(7 * u + sin(v)) + cos(11 * u + 2.5 * cos(v - 3 * u))
      const glint = bell(sin(v + cos(u * 3)), 0.51) * Math.max(0, fine)
      const k = MathUtils.clamp(0.65 + 0.142 * fine + 0.075 * ribbon + 0.26 * glint, 0.19, 1)
      const n = 4 * (y * size + x)
      data[n] = 255 * k
      data[n + 1] = 255 * k * (0.96 + 0.04 * k)
      data[n + 2] = 255 * k * (0.85 + 0.15 * k)
      data[n + 3] = 255
    }
  strandMap = new THREE.DataTexture(data, size, size)
  strandMap.wrapS = strandMap.wrapT = THREE.RepeatWrapping
  strandMap.generateMipmaps = true
  strandMap.minFilter = THREE.LinearMipmapLinearFilter
  strandMap.magFilter = THREE.LinearFilter
  strandMap.needsUpdate = true
  return strandMap
}

function guide(role, side, u) {
  const eve = role === 'eve',
    adam = role === 'adam'
  const angle = (start) => lerp(start, PI, u)
  const root = lerp(adam ? 0.745 : 0.65, -1.21, u)
  const ring = (y, a, w, d) => new Vector3(side * w * sin(angle(a)), y, -1 + d * cos(angle(a)))
  const knots = [
    new Vector3(-0.14 * side, 166 + 10.18 * cos(root), -0.79 + 9.96 * sin(root)),
    new Vector3(
      side * 2.47 * (1 - u ** 5),
      166 + 9.94 * cos(root - 0.043),
      -0.79 + 9.93 * sin(root - 0.043)
    ),
    ring(173.1 - 3.16 * u ** 2, 0.71, 5.95, 7.56),
    ring(169.6 - 2.58 * u, adam ? 1.08 : 0.97, 7.99, 9.94),
    ring(165.8 - 2.16 * u, adam ? 1.21 : eve ? 1.105 : 0.98, 8.69, 10.34),
    ring(161.2 - 1.01 * u, adam ? 1.31 : eve ? 1.135 : 1, 8.69, 10.47),
  ]
  const phase = side * 0.7 + u * 13
  if (adam) {
    knots.push(
      ring(157.3, 1.47, 8.27, 10.96),
      ring(153.7 + sin(phase), 1.81, 8.42, 10.54),
      ring(152.18 + 0.7 * sin(phase * 2), 1.99, 8.23, 10.15)
    )
  } else if (!eve) {
    // The red mantle sits higher on the side turned toward Eve.
    const crown =
      side < 0 ? 2.03 * bell(u - 0.21, 0.105) : 1.94 * bell(u - 0.52, 0.17) + 0.68 * bell(u - 0.21, 0.15)
    const shoulder = ring(
      149.51 + 1.4 * bell(u - 0.42, 0.225) + 2.1 * bell(u - 0.74, 0.25) + 0.3 * crown,
      0.82,
      11.45 + 1.6 * bell(u - 0.59, 0.21),
      16.3 + 2.2 * bell(u - 0.7, 0.16)
    )
    const tip = ring(
      143.1 + 0.75 * sin(phase * 2) + 4.55 * bell(u - 0.37, 0.215) + 3.2 * bell(u - 0.7, 0.18) + crown,
      0.68,
      14.9 + 1.9 * bell(u - 0.61, 0.2),
      15.2 + 3.3 * smoothstep(u, 0, 0.56) + 3.4 * bell(u - 0.68, 0.22)
    )
    // The last turn of each curl falls back toward the cloth.
    const back = smoothstep(u, 0.62, 0.88)
    tip.z += back * (side > 0 ? 1.34 : 0.66) * (1 - 0.73 * smoothstep(u, 0.84, 0.97))
    tip.y -=
      side > 0
        ? 0.54 * bell(u - 0.446, 0.128)
        : 0.26 * bell(u - 0.34, 0.07) - 0.37 * bell(u - 0.465, 0.055)
    tip.x -= side * (side > 0 ? 0.75 : 0.36) * bell(u - 0.34, 0.085)
    shoulder.y -= 0.14 * bell(u - 0.426, 0.22)
    if (side < 0) shoulder.z -= 0.34 * bell(u - 0.815, 0.08)
    if (side > 0) {
      tip.z -= 1.29 * bell(u, 0.062)
      tip.x -= 0.91 * bell(u, 0.072)
    }
    knots.push(ring(156.9, 1.06, 9.63, 10.15), ring(152.3, 1.02, 10.16, 12.32), shoulder, tip)
  } else {
    knots.push(ring(155, 1.28, 9.89, 10.42), ring(149, 2.05, 11.72, 17.62))
    for (const [y, width, depth] of [
      [142, 15, 20.1],
      [133, 17.3, 21.8],
      [123, 18.5, 21.5],
      [113, 19, 20.6],
      [103, 18.9, 19.5],
      [93, 18.8, 17.4],
      [83, 17.6, 17.4],
      [74, 16.6, 17.1],
    ]) {
      knots.push(
        new Vector3(
          side * (width + (side < 0 ? 5 : 1.8)) * (1 - u),
          y + (3.2 * sin(phase) + 1.7 * sin(phase * 2.4)) * smoothstep(106 - y, 0, 32),
          -depth +
            (1 - u) ** 2 * (side < 0 ? 4.5 : 1.6 - 9.6 * (1 - smoothstep(y, 117, 149))) -
            (side > 0 ? 4.8 : 0) * (1 - smoothstep(y, 88, 106)) * (1 - u)
        )
      )
    }
  }
  const spline = new THREE.CatmullRomCurve3(knots)
  return (t) => {
    const p = spline.getPoint(t)
    const r = Math.hypot(p.x / 7.83, (p.y - 166) / 9.75, (p.z + 0.8) / 9.72)
    const rear = smoothstep(-p.z, -3, 3)
    const minimum = 1.051 + 0.096 * rear * bell(p.y - 172, 4.0) * smoothstep(abs(p.x), 0.4, 4)
    const k = 1 + Math.max(0, minimum / r - 1) * smoothstep(p.y, 163, 168)
    return p.set(p.x * k, 166 + (p.y - 166) * k, -0.8 + (p.z + 0.8) * k)
  }
}

function coiffure(role) {
  const eve = role === 'eve',
    adam = role === 'adam'
  const { stroke, surface, finish } = workshop(comb())
  const base = new Color(eve ? 0xac812b : adam ? 0x74491a : 0x82562a)
  const shade = new Color(eve ? 0x77531e : adam ? 0x492c16 : 0x513320)
  const shine = new Color(eve ? 0xffdf6f : adam ? 0xc99344 : 0xc59559)
  const count = eve ? 12 : 14
  const steps = eve ? 83 : adam ? 68 : 56
  for (const side of [-1, 1]) {
    hairline(role, side, stroke, base, shine)
    const support = Array.from({ length: count + 1 }, (_, i) => guide(role, side, i / count))
    // Underpainting between the locks.
    surface(
      eve ? 55 : 20,
      count,
      (t, u) => {
        const p = support[Math.round(u * count)](t * (eve ? 0.785 + 0.014 * sin(u * 19) : 0.78))
        p.x *= 0.989
        p.z *= p.z < 0 ? 1.012 : 0.989
        if (eve && p.y < 156) {
          const wave = 0.455 * p.y + 0.27 * (side * 1.58 + (u * count - 0.5) * 2.39)
          p.x += 0.54 * cos(wave)
          p.z += 0.61 * sin(wave)
        }
        return [p, shade, [u * count, t]]
      },
      false,
      side < 0
    )
    for (let j = 0; j < count; j++) {
      const u = (j + 0.5) / count
      const curve = guide(role, side, u)
      const phase = side * 1.58 + j * 2.39
      const width = (eve ? 1.12 : adam ? 0.96 : 1.04) + 0.12 * sin(phase * 7)
      const path = (t) => {
        const p = curve(t)
        const wave = eve
          ? 0.455 * p.y + 0.27 * phase
          : adam
            ? 1.69 * p.y + 0.6 * phase
            : 1.13 * p.y + phase
        const f = smoothstep(170 - p.y, 0, eve ? 20 : 13)
        const move = eve ? 0.68 : adam ? 0.52 : 0.48
        p.x += move * f * cos(wave)
        p.z += move * f * sin(wave + phase * 0.05)
        return p
      }
      const radius = (t) =>
        width *
        (0.5 + 0.5 * smoothstep(t, 0, eve ? 0.18 : 0.37)) *
        (1 - smoothstep(t, eve ? 0.84 + 0.042 * cos(phase) : adam ? 0.82 : 0.866, 1))
      const dye = (t, k) => {
        const t0 = 1 - (eve ? 0.36 : adam ? 0.74 : 0.55) * smoothstep(t, 0.33, 1)
        const glint =
          bell(cos(t * (eve ? 28 : adam ? 15 : 10) + 0.32 * phase), 0.45) * (0.58 + 0.42 * sin(phase * 4))
        return base
          .clone()
          .lerp(shine, glint * (eve ? 0.78 : adam ? 0.46 : 0.39))
          .multiplyScalar(t0 * (1.08 + 0.27 * cos(k * 4 * PI) + 0.22 * cos(phase * 1.85)))
      }
      stroke(path, radius, dye, steps, 9, 1, phase)
      // A bright filament along the crest of each lock, irregular in length
      // and tone. The ends separate into finer, less orderly curls.
      const fine = (t) => {
        const r = 0.19 + 0.81 * t
        const p = path(r)
        const ang = lerp(0.68, PI, u) + 0.36 * sin(t * 14 + phase)
        const lift = (radius(r) + 0.31 * sin(t * 11 + phase)) * smoothstep(r, 0.19, 0.42)
        p.x += side * lift * sin(ang)
        p.z += lift * cos(ang)
        p.y += 0.37 * sin(phase) * t * t
        return p
      }
      stroke(
        fine,
        (t) => (0.059 + 0.027 * cos(phase)) * taper(t),
        (t) => dye(0.19 + 0.81 * t, 0.5).lerp(shine, 0.36 + 0.29 * sin(phase + t * 11)),
        eve ? 48 : adam ? 41 : 31,
        4,
        1,
        phase
      )
    }
  }
  const hair = finish().children[0]
  hair.userData.drape = true
  return hair
}

// A dilute grey wash on the jaw is already in the base colour. A few
// individual ochre and umber marks pick up the light around the chin.
function beard(skin, side, { stroke }) {
  const brown = new Color(0x6d4a2e),
    light = new Color(0xb18c62),
    slate = new Color(0x554e41)
  for (let j = 0; j < 19; j++) {
    const u = j / 18
    const root = 0.041 + 0.91 * u + 0.12 * sin(7.39 * j)
    const shade = brown.clone().lerp(light, 0.49 + 0.15 * sin(5 * j))
    const line = (t) => {
      const x = side * (root + 1.69 * t + 0.15 * sin(3 * t + j * 0.17))
      const y = 159.08 + 0.46 * u - 0.42 * t * t - 0.96 * t * t * t + 0.14 * sin(t * 4 + u + 2.44 * j)
      return skin(x, y, 0.002 * sin(t * PI))
    }
    stroke(
      line,
      (t) => 0.026 * taper(t),
      () => shade,
      9,
      4
    )
  }
  for (let j = 0; j < 48; j++) {
    const s = (j + 0.5) / 48
    const root = 0.12 + s * 5.36
    const start = 155.55 + 0.123 * root * root + 0.39 * sin(4.16 * j)
    const shade = slate.clone().lerp(light, 0.41 + 0.14 * sin(4.88 * j))
    const line = (t) => {
      const x = side * (root - 0.71 * s * t + 0.097 * sin(4 * t + j))
      const y = start - (1.58 + 0.38 * sin(3 * j)) * t
      return skin(x, y, 0.017)
    }
    stroke(
      line,
      (t) => 0.027 * taper(t),
      () => shade,
      6,
      4
    )
  }
  for (let j = 0; j < 31; j++) {
    const u = j / 30
    const x = side * (0.04 + u * 3.18)
    const shade = slate.clone().lerp(light, 0.36 + 0.12 * sin(j * 4.1))
    const first = skin(x, 154.76 + 0.44 * u + 0.33 * sin(3 * j), -0.05)
    const last = skin(x * 0.83, 153.83 + 0.39 * u, 0.21)
    last.y = 152.32 + 1.21 * u + 0.29 * cos(j * 4.32)
    const line = (t) => {
      const p = first.clone().lerp(last, t)
      p.x += 0.19 * sin(7 * t + 3.92 * j) * t
      p.z += 0.16 * sin(t * PI) + 0.18 * t * sin(j)
      return p
    }
    stroke(
      line,
      (t) => (0.047 + 0.036 * cos(j * 4.39) ** 2) * taper(t),
      () => shade,
      7,
      5
    )
  }
}

// The small curls at Adam's temple and the centre parting are distinct
// silhouette details, especially in profile.
function hairline(role, side, stroke, base, shine) {
  const adam = role === 'adam',
    eve = role === 'eve'
  const rim = guide(role, side, 0)
  const end = eve ? 0.433 : adam ? 0.72 : 0.69
  for (let i = 0; i < 17; i++) {
    const seed = i * 3.66 + side
    const extent = 0.64 + 0.36 * cos(seed * 1.43)
    const path = (t) => {
      const r = t * end * extent
      const p = rim(r)
      const q = sin(13 * t + seed)
      p.x += side * (0.5 * cos(seed) + 0.31 * sin(8 * t + seed)) * (1 - t * 0.22)
      p.y += 0.36 * sin(7 * t + seed)
      p.z += 0.09 + (0.36 + 0.3 * sin(seed)) * (1 + q * 0.42)
      return p
    }
    const shade = base.clone().lerp(shine, 0.38 + 0.32 * sin(7 * seed))
    stroke(
      path,
      (t) => taper(t) * (0.041 + 0.034 * sin(seed) ** 2),
      () => shade,
      24,
      4,
      1,
      seed
    )
  }
  if (adam) {
    for (let i = 0; i < 9; i++) {
      const phase = 3.412 * i + 1.42 * side
      const curve = new THREE.CatmullRomCurve3(
        [
          [5.75, 170.9, 4.8],
          [7.08, 167.75, 3.34],
          [7.52, 165.27, 2.21],
          [7.9, 162.65, 3.12],
          [7.8, 161.3, 2.66],
          [7.61, 159.91, 3.08],
          [7.84, 160.32, 4.27],
          [7.87, 161.32, 3.82],
          [7.63, 160.93, 3.12],
        ].map(
          ([x, y, z], k) =>
            new Vector3(
              side * (x + 0.41 * sin(phase)),
              y + 0.28 * sin(k * 0.76 + phase),
              z + 0.24 * cos(phase + k * 0.77)
            )
        )
      )
      const shade = base.clone().lerp(shine, 0.14 + 0.11 * cos(phase))
      stroke(
        (t) => curve.getPoint(t),
        (t) => (0.073 + 0.037 * cos(phase)) * taper(t),
        () => shade,
        28,
        5,
        1,
        phase
      )
    }
    for (let i = 0; i < 5; i++) {
      const curve = new THREE.CatmullRomCurve3(
        [
          [-1.35, 174.27, 5.54],
          [-0.41, 174.94, 5.52],
          [0.31, 175.16, 6.06],
          [1.22, 174.32, 6.94],
          [1.01, 173.03, 7.24],
          [0.29, 173.05, 6.6],
          [-0.14, 173.74, 6.67],
        ].map(
          ([x, y, z], k) =>
            new Vector3(
              x * side + 0.24 * sin(i * 2.1),
              y + 0.21 * cos(i * 2 + k),
              z + 0.2 * cos(i + k * 0.3)
            )
        )
      )
      stroke(
        (t) => curve.getPoint(t),
        (t) => 0.054 * taper(t),
        () => base,
        21,
        5
      )
    }
  }
}
