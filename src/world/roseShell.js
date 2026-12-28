import { ConvexHull } from 'three/addons/math/ConvexHull.js'
import { CylinderGeometry, Mesh, BufferGeometry, Float32BufferAttribute, MathUtils, Vector3 } from 'three'
import { color, TAU } from '../paint.js'
import { Model } from './art.js'
import { terrainY } from './grove.js'
import { X, Z } from './map.js'

const centre = new Vector3(X(621), 2.63, Z(929))
const radii = new Vector3(2.18, 2.04, 1.97)
const { sin, cos, atan2, hypot, min, max } = Math

// Work in the meridians through the front. The high slit continues over
// the crown so that the blue stem can enter the same opening as the faces.
function cut(n) {
  const x = n.x * radii.x
  const arc = atan2(n.y, n.z) * 2.04
  const top = hypot((x + 0.32) / 0.926, (arc - 1.35) / 0.545) - 1
  const slit = hypot((x - 0.51 - 0.18 * (arc - 1.65)) / 0.272, (arc - 2.26) / 1.05) - 1
  const eye = hypot((x + 0.795) / 0.446, (arc + 0.812) / 0.49) - 1
  const edge = atan2(arc + 1.06, x - 1.23)
  const tear =
    hypot((x - 1.23) / 0.742, (arc + 1.06) / 0.837) - 1 + 0.091 * sin(7 * edge) + 0.073 * cos(5 * edge)
  const notch = ((x - 1.18) / 0.667) ** 4 + ((arc + 1.56) / 0.665) ** 4 - 1 + 0.093 * sin(15 * x + arc)
  // The upper lip hides the back, with a narrow cut for the thorn
  // farther to the right. Keep the channel below it open for the hand.
  const lip = arc + 1.22 - 0.95 * MathUtils.smoothstep(x, 0.78, 1.47) + 0.044 * sin(18 * x)
  return (
    min(top, slit, eye, max(lip, min(tear, notch))) +
    0.018 * sin(17 * x + 13 * arc) +
    0.014 * cos(29 * arc - 7 * x)
  )
}
function folds(n) {
  return 7 * atan2(n.x, n.z) + 0.58 * sin(4 * n.y) + 0.38 * n.x
}
function bulge(n) {
  return (1 - n.y * n.y) * (0.006 * cos(2 * folds(n)) + 0.004 * sin(13 * n.y + 19 * n.z) - 0.002)
}

export function roseShell(w) {
  const m = new Model(w, 621, 929, 'Розовая скорлупа с тремя проломами')
  const sides = w.cpu ? 112 : 184
  const rose = color(0xc87e6e),
    light = color(0xefd0af),
    wine = color(0x590e19),
    red = color(0x94342c)
  const verts = [],
    dyes = [],
    triangles = []
  function vertex(p, c) {
    verts.push(...p)
    return dyes.push(c) - 1
  }
  function point(n) {
    const p = n.clone().multiply(radii).addScaledVector(n, bulge(n))
    if (p.y < -1.45) {
      const x = p.x + centre.x,
        z = p.z + centre.z
      const ground = w.ground ? terrainY(w.ground, x, z) : w.height(x, z)
      p.y = max(p.y - 0.18 * MathUtils.smoothstep(-p.y, 1.45, 2.04), ground + 0.005 - centre.y)
    }
    return p
  }
  function sample(n, d = cut(n)) {
    const p = point(n)
    const f = folds(n)
    const flush = 0.42 + 0.16 * n.y + 0.132 * cos(2 * f) + 0.125 * sin(3 * f + 2 * n.y)
    const chalk = rose
      .clone()
      .lerp(light, flush)
      .lerp(red, 0.7 * (1 - MathUtils.smoothstep(d, 0, 0.135)))
    const inside = wine
      .clone()
      .lerp(red, 0.12 + 0.09 * cos(f))
      .multiplyScalar(0.68 + n.y * 0.22)
    const out = vertex(p, chalk)
    const back = vertex(p.clone().addScaledVector(n, -0.083), inside)
    return { n, d, out, back }
  }
  // Clip triangles once for both sides. Join corresponding cut edges
  // with a second pigment so the thickness reads from inside the shell.
  function clip(a, b, c) {
    const poly = []
    let start, end
    function edge(p, q) {
      if (p.d >= 0) poly.push(p)
      if (p.d >= 0 === q.d >= 0) return
      const n = p.n
        .clone()
        .lerp(q.n, p.d / (p.d - q.d))
        .normalize()
      const v = sample(n, 0)
      if (p.d >= 0) start = v
      else end = v
      poly.push(v)
    }
    edge(a, b)
    edge(b, c)
    edge(c, a)
    for (let i = 2; i < poly.length; i++) {
      const p = poly[0],
        q = poly[i - 1],
        r = poly[i]
      triangles.push(p.out, q.out, r.out, r.back, q.back, p.back)
    }
    if (start) {
      const lip = (i, ink) => vertex(verts.slice(3 * i, 3 * i + 3), ink)
      const a = lip(end.out, red),
        b = lip(start.out, red),
        c = lip(start.back, wine),
        d = lip(end.back, wine)
      triangles.push(a, b, c, a, c, d)
    }
  }
  let prev
  for (let j = 0; j <= sides / 2; j++) {
    const h = (TAU * j) / sides - Math.PI / 2
    const row = Array.from({ length: sides }, (_, k) => {
      const t = (TAU * k) / sides
      return sample(new Vector3(sin(t) * cos(h), sin(h), cos(t) * cos(h)))
    })
    if (prev)
      for (let i = 0; i < sides; i++) {
        const k = (i + 1) % sides
        if (j > 1) clip(prev[i], prev[k], row[k])
        if (j < sides / 2) clip(prev[i], row[k], row[i])
      }
    prev = row
  }
  const g = new BufferGeometry().setIndex(triangles)
  g.setAttribute('position', new Float32BufferAttribute(verts, 3))
  g.computeVertexNormals()
  m.ink(g, (_x, _y, _z, i) => dyes[i])
  veins(m, point)
  return m.place(1, 0, 1.89, centre.y)
}
// The dark and rust-coloured lines branch and enclose unequal curved cells.
// The dual of a jittered spherical hull gives one shared line per boundary.
function veins(m, point) {
  const seeds = Array.from({ length: 405 }, (_, i) => {
    const y = (2 * i + 1) / 405 - 1
    const r = Math.sqrt(1 - y * y)
    const a = i * 2.399963
    return new Vector3(
      r * sin(a) + 0.057 * sin(77 * i),
      y + 0.048 * cos(41 * i),
      r * cos(a) + 0.051 * cos(113 * i)
    ).normalize()
  })
  const seen = new Set()
  const verts = [],
    triangles = [],
    dyes = []
  const dark = color(0x251e29),
    rust = color(0x792820),
    shell = color(0xdba388)
  function ribbon(path, ink, radius) {
    let prev
    for (let k = 0; k < path.length; k++) {
      const n = path[k]
      if (cut(n) < 0.054 || n.y < -0.91) {
        prev = null
        continue
      }
      const across = path[min(k + 1, path.length - 1)]
        .clone()
        .sub(path[max(k - 1, 0)])
        .cross(n)
        .normalize()
      const r = radius * (0.83 + 0.27 * cos(k * 0.91) + 0.16 * sin(17 * n.x + 5 * n.y))
      const index = dyes.length
      for (const side of [-1, 0, 1]) {
        const a = n
          .clone()
          .addScaledVector(across, (side * r) / 2)
          .normalize()
        verts.push(...point(a).addScaledVector(a, side ? 0.001 : 0.003))
        dyes.push(side === 1 ? ink.clone().lerp(shell, 0.41) : ink)
      }
      if (prev != null) {
        for (let j = 0; j < 2; j++) {
          const a = prev + j,
            b = index + j
          triangles.push(a, a + 1, b, b, a + 1, b + 1)
        }
      }
      prev = index
    }
  }
  const steps = m.world.cpu ? 4 : 7
  for (const f of new ConvexHull().setFromPoints(seeds).faces) {
    seen.add(f)
    let e = f.edge
    do {
      const other = e.twin.face
      if (!seen.has(other)) {
        const a = f.normal,
          b = other.normal
        const mid = a.clone().lerp(b, 0.5).normalize()
        const rib = folds(mid)
        if (cos(2 * rib) < 0.82 && mid.y > -0.94) {
          const axis = a.clone().cross(b).normalize()
          const width = 0.012 + 0.006 * sin(mid.y * 32 + mid.x * 11)
          const amount = 0.022 * sin(12 * mid.y - 8 * mid.z)
          const path = Array.from({ length: steps + 1 }, (_, i) => {
            const t = i / steps
            return a
              .clone()
              .lerp(b, t)
              .addScaledVector(axis, amount * sin(t * Math.PI))
              .normalize()
          })
          ribbon(
            path,
            rust.clone().lerp(dark, MathUtils.smoothstep(sin(rib + mid.y * 4), 0.12, 0.88)),
            width
          )
        }
      }
      e = e.next
    } while (e !== f.edge)
  }
  for (let i = 0; i < 14; i++) {
    const along = (t, offset) => {
      const h = t * 2.54 - 1.18,
        y = sin(h)
      const angle =
        (Math.PI * i + offset - 0.58 * sin(4 * y) - 0.38 * sin((Math.PI * i) / 7) * cos(h)) / 7
      return new Vector3(sin(angle) * cos(h), y, cos(angle) * cos(h))
    }
    for (const sign of [-1, 1]) {
      const path = Array.from({ length: 86 }, (_, j) => along(j / 85, 0.345 * sign))
      ribbon(path, rust.clone().lerp(shell, 0.29), 0.011)
    }
    for (let j = 0; j < 32; j++) {
      const n = along((j + 0.34 + 0.25 * sin(2.7 * j + i)) / 32, 0.18 * sin(j * 2.4))
      if (cut(n) < 0.1 || n.y < -0.81 || n.z < 0) continue
      const p = point(n)
      const r = 0.012 + 0.004 * cos(j * 4.2 + i)
      m.oval(p.toArray(), [r, r, r], j % 3 ? 0xfadc91 : 0xffebbe, [], 7)
    }
  }
  const g = new BufferGeometry().setIndex(triangles)
  g.setAttribute('position', new Float32BufferAttribute(verts, 3))
  g.computeVertexNormals()
  m.ink(g, (_x, _y, _z, i) => dyes[i])
}

// The left opening extends into a clear, open cylinder. The dark disk,
// droplets and fine highlights are opaque and visible through either wall.
export function roseTube(w) {
  const m = new Model(w, 621, 929, 'Стеклянное горло с тёмными каплями')
  const start = new Vector3(-23.115, 1.925, 42.28)
  const end = new Vector3(-24.6, 0.946, 44.84)
  const axis = end.clone().sub(start).normalize()
  const length = start.distanceTo(end)
  const right = axis
    .clone()
    .cross(new Vector3(0, 1, 0))
    .normalize()
  const up = right.clone().cross(axis)
  const local = (t, a = 0, r = 0) =>
    start
      .clone()
      .sub(centre)
      .addScaledVector(axis, t * length)
      .addScaledVector(right, r * cos(a))
      .addScaledVector(up, r * sin(a))
      .toArray()
  const tube = new Mesh(new CylinderGeometry(0.433, 0.419, length, w.cpu ? 32 : 60, 1, true), w.film)
  tube.name = 'Прозрачная трубка у лица'
  tube.position.lerpVectors(start, end, 0.5)
  tube.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), axis)
  w.after.push(() => w.scene.add(tube))
  m.rod(local(0.985), local(1.009), 0.444, 0.446, 0x102733, 42)
  m.rod(local(1.009), local(1.012), 0.422, 0.421, 0x153639, 42)
  m.rod(local(1.012), local(1.037), 0.209, 0.201, 0x060e11, 29)
  m.rod(local(1.037), local(1.139), 0.203, 0.004, 0x100f0e, 32)
  m.rod(local(1.046, 2.22, 0.184), local(1.113, 2.22, 0.055), 0.012, 0.002, 0x92845d, 6)
  for (let j = 0; j < 5; j++) {
    const a = j * 1.3 + 0.32
    for (let i = 0; i < 6; i++) {
      const t = 0.085 + 0.158 * i + 0.049 * sin(j * 2.37 + i * 1.9)
      const b = a + 0.15 * sin(i + 4 * j)
      const r = 0.42 + 0.014 * t,
        size = 0.026 + 0.009 * cos(i * 1.38 + j * 2.3)
      m.oval(local(t, b, r), [size, size * 1.18, size], 0x213638, [], 11)
      m.oval(local(t + 0.005, b + 0.016, r + 0.018), [0.011, 0.014, 0.009], 0xbde1d5, [], 8)
    }
  }
  for (const a of [0.34, 2.37, 3.41, 5.46]) {
    for (const [t, u] of [
      [0.06, 0.31],
      [0.58, 0.94],
    ]) {
      m.rod(
        local(t, a, 0.42 + 0.014 * t),
        local(u, a, 0.42 + 0.014 * u),
        0.003,
        0.007,
        a > 3 ? 0x97b1a6 : 0xe4debd,
        6
      )
    }
  }
  for (const t of [0.16, 0.4, 0.66, 0.92]) {
    const v = axis
      .clone()
      .multiplyScalar(t * length)
      .add(start)
    w.block(v.x, v.z, 0.417)
  }
  return { tube, glass: m.place(1, 0, 0, centre.y) }
}

// The grey point projects through the notch above the folded legs. A
// second, finer thorn turns back on itself and carries a single black berry.
export function roseThorn(w) {
  const m = new Model(w, 621, 929, 'Раздвоенный шип с петлёй и чёрной ягодой')
  const p = (x, y, z) => [x - centre.x, y - centre.y, z - centre.z]
  const dark = color(0x191a16),
    silver = color(0xbfc0a1)
  const iron = (x, y, z) =>
    silver
      .clone()
      .lerp(dark, MathUtils.smoothstep(x, 1.3, 3.1))
      .multiplyScalar(0.82 + 0.18 * sin(23 * y + 3 * x))
  // Curl the thicker end back into the inner wall above the notch.
  m.curl(
    [p(-21.78, 2.49, 42.54), p(-21.64, 2.47, 42.19), p(-21.52, 2.38, 41.98), p(-21.37, 2.3, 41.99)],
    [0.102, 0.084, 0.066, 0.051],
    iron,
    18,
    12
  )
  const spine = [
    p(-21.39, 2.31, 41.98),
    p(-20.52, 2.01, 42.38),
    p(-19.68, 1.64, 42.68),
    p(-18.72, 1.19, 42.95),
  ]
  m.curl(spine, [0.054, 0.046, 0.036, 0.003], iron, 30, 12)
  m.curl(
    [p(-20.8, 2.11, 42.26), p(-20.5, 2.28, 42.29), p(-20.11, 2.6, 42.3)],
    [0.032, 0.024, 0.003],
    0xccbc97,
    14,
    9
  )
  m.curl(
    [p(-19.52, 1.56, 42.73), p(-19.4, 1.385, 42.742), p(-19.32, 1.14, 42.76)],
    [0.029, 0.018, 0.002],
    0x231b13,
    12,
    7
  )
  m.curl(
    [
      p(-20.69, 2.07, 42.29),
      p(-20.47, 1.67, 42.57),
      p(-20.04, 1.51, 42.71),
      p(-19.73, 1.59, 42.83),
      p(-19.747, 1.933, 42.8),
      p(-20.01, 1.99, 42.7),
      p(-20.15, 1.81, 42.64),
      p(-20.123, 1.64, 42.67),
    ],
    [0.018, 0.021, 0.026, 0.021, 0.024, 0.022, 0.015, 0.004],
    iron,
    46,
    9
  )
  m.curl(
    [p(-20.02, 1.797, 42.57), p(-19.88, 1.45, 42.42), p(-19.96, 1.306, 42.32)],
    [0.013, 0.009, 0.011],
    0x211d18,
    17,
    8
  )
  m.oval(p(-19.96, 1.19, 42.32), [0.113, 0.132, 0.108], 0x121718, [], 19)
  m.oval(p(-19.986, 1.248, 42.41), [0.026, 0.03, 0.016], 0x717260, [], 9)
  m.rod(p(-20.02, 1.107, 42.35), p(-20.05, 1.044, 42.37), 0.029, 0.002, 0x100f0d, 8)
  return m.place(1, 0, 0, centre.y)
}
