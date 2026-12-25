import * as T from 'three'
import { point } from './studio.js'
import { TAU, randomSeed, color, clamp } from '../paint.js'

// Rounded, interlocking masses and individual glints of tempera. Sample
// unoccupied sections of the painted hedge, with a separate UV set per clump.
export function hedge(w) {
  const r = randomSeed(529),
    positions = [],
    normals = [],
    uv = [],
    dyes = [],
    indices = []
  function add(x, y, d, rx, ry, rz, sun, leaf = false) {
    const geo = new T.SphereGeometry(1, leaf ? 4 : 14, leaf ? 3 : 11)
    geo.scale((rx * d) / 1660, (ry * d) / 1660, (rz * d) / 1660).translate(...point(x, y, d))
    const p = geo.attributes.position,
      n = geo.attributes.normal
    const base = positions.length / 3
    const u0 = r(817, 909),
      v0 = r(182, 237)
    for (let i = 0; i < p.count; i++) {
      const a = n.getX(i),
        b = n.getY(i),
        c = n.getZ(i)
      const variation = leaf ? 1 : r(0.985, 1.015)
      positions.push(p.getX(i), p.getY(i) * variation, p.getZ(i))
      normals.push(a, b, c)
      uv.push((u0 + a * 76) / 1910, 1 - (v0 + b * 56) / 1435)
      if (leaf) dyes.push(sun * 0.53, sun * 0.528, sun * 0.154, 0.11)
      else dyes.push(0.072 + sun * 0.23, 0.075 + sun * 0.195, 0.015, 0.48)
    }
    for (const i of geo.index.array) indices.push(base + i)
  }
  const clusters = []
  for (let j = 0; j < 5; j++) {
    for (let k = -2; k < 14; k++) {
      const x = k * 162 + j * 45,
        dx = Math.max(0, x - 389)
      const y = clamp(-71 + 1.03 * dx + Math.sin(x * 0.006) * 28, -140, 874) + j * 209 + r(-31, 29)
      if (y > 909) continue
      const d = 15.88 - j * 0.82 + Math.sin(k) * 0.19
      clusters.push([x, y, d, r(158, 229), r(152, 215), r(83, 131)])
    }
  }
  for (const [x, y, d, wid, h, radius] of clusters) {
    const sun = clamp((x + 540) / 2150, 0.52, 1.15)
    add(x, y, d, wid, h, radius, sun)
    for (let i = 0; i < (w.cpu ? 28 : 69); i++) {
      const a = r(0, TAU),
        dist = r(0.38, 0.99),
        v = Math.sin(a) * dist
      const size = r(1.54, 5.47)
      add(
        x + Math.cos(a) * dist * wid,
        y + v * h,
        d * (1 - (Math.sqrt(1 - dist ** 2) * radius + 5) / 1660),
        size,
        size * 0.72,
        size * 0.77,
        sun * r(0.42, 1.31) * (0.88 - 0.37 * v),
        true
      )
    }
  }
  const g = new T.BufferGeometry()
  for (const [name, arr, n] of [
    ['position', positions, 3],
    ['normal', normals, 3],
    ['uv', uv, 2],
    ['dye', dyes, 4],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(arr, n))
  g.setIndex(indices)
  const m = new T.Mesh(g, w.varnish)
  m.name = 'Лесная кромка'
  w.rookery.add(m)
}
