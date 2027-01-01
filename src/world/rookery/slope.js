import * as T from 'three'
import { point, sheet } from './studio.js'
import { TAU, randomSeed, color, clamp } from '../../paint.js'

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
    const geo = new T.SphereGeometry(1, leaf ? 4 : rx < 50 ? 6 : 14, leaf ? 3 : rx < 50 ? 5 : 11)
    geo.scale((rx * d) / 1660, (ry * d) / 1660, (rz * d) / 1660).translate(...point(x, y, d))
    const p = geo.attributes.position,
      n = geo.attributes.normal
    const base = positions.length / 3
    const u0 = r(821, 859),
      v0 = r(213, 243)
    for (let i = 0; i < p.count; i++) {
      const a = n.getX(i),
        b = n.getY(i),
        c = n.getZ(i)
      const variation = leaf ? 1 : r(0.985, 1.015)
      positions.push(p.getX(i), p.getY(i) * variation, p.getZ(i))
      normals.push(a, b, c)
      uv.push((u0 + a * 61) / sheet[0], 1 - (v0 + b * 41) / sheet[1])
      if (leaf) dyes.push(sun * 0.53, sun * 0.528, sun * 0.154, 0.11)
      else dyes.push(0.072 + sun * 0.136, 0.075 + sun * 0.135, 0.015, -0.48)
    }
    for (const i of geo.index.array) indices.push(base + i)
  }
  const clusters = []
  for (let j = 0; j < 5; j++) {
    for (let k = -2; k < 14; k++) {
      const x = k * 162 + j * 45,
        dx = Math.max(0, x - 389)
      const y = clamp(-71 + 1.03 * dx + Math.sin(x * 0.006) * 28, -140, 874) + j * 209 + r(-31, 29)
      if (y > 936) continue
      const d = 15.15 - Math.max(0, y) * 0.00425 + Math.sin(k) * 0.19
      clusters.push([x, y, d, r(178, 238), r(158, 210), r(65, 103)])
    }
  }
  for (let x = 630; x < 2090; x += 140) {
    clusters.push([x, 874 + r(-9, 20), 11.16, 192, x > 1470 ? 134 : 205, 77])
  }
  for (const [x, y, d, wid, h, radius] of clusters) {
    const sun = clamp((x + 540) / 2150, 0.52, 1.15)
    add(x, y, d, wid, h, radius, sun)
    for (let i = 0; i < (w.cpu ? 6 : 11); i++) {
      const a = r(0, TAU),
        v = Math.sin(a)
      const size = r(9, 31)
      add(
        x + Math.cos(a) * (wid - size * 0.52),
        y + v * (h - size * 0.46),
        d - 0.065,
        size * 1.07,
        size,
        size * 0.92,
        sun * r(0.81, 1.04)
      )
    }
    for (let i = 0; i < (w.cpu ? 37 : 85); i++) {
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
  for (const [x, y, d, wid, , radius] of clusters) {
    // Provide a continuous collision strip along the hedge at water level.
    if (y > 670 && y < 935) {
      const p = point(x, y, d)
      w.block(p.x, p.z, (Math.min(wid * 0.83, radius * 1.31) * d) / 1660)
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
  g.setAttribute('brush', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4))
  g.setIndex(indices)
  const m = new T.Mesh(g, w.covePaint)
  m.name = 'Лесная кромка'
  w.rookery.add(m)
}
