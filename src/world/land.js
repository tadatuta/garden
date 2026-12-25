import * as T from 'three'
import { Forms, radial } from '../forms.js'
import { color, fb, clamp, TAU } from '../paint.js'
import { X, Z, height, base } from './map.js'
import { Model, teal, blue, ink } from './art.js'
import { blade } from '../land.js'
export function land(w) {
  const r = w.r
  const f = new Forms()
  const g = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
  const p = g.attributes.position,
    art = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
  for (let i = 0; i < p.count; i++) {
    p.setY(i, height(p.getX(i), p.getZ(i)))
    art.setZ(i, -1)
  }
  g.computeVertexNormals()
  g.setAttribute('art', art)
  f.ink(g, (x, y, z) => {
    const soot = clamp((x - 34) / 6),
      stain = clamp(0.67 + 0.51 * fb(x * 0.124, z * 0.143))
    const warm = color(x < -37 ? 0x9eaa43 : 0xbcb04c).lerp(color(0xad6432), soot)
    return color(0x525d25)
      .lerp(color(0x1b2022), soot)
      .lerp(warm, stain * (1 - 0.93 * soot * clamp((-z + 19) * 0.035)))
      .multiplyScalar(1 + 0.11 * fb(x * 1.4, z * 1.45))
  })
  w.ground = g
  w.scene.add(f.mesh(w.paint))
  // Blue mountains along the back of the panel, and receding lateral ranges.
  const far = new Forms()
  for (let i = 0; i < 112; i++) {
    const x = r(-132, 132),
      z = r(-134, -80),
      k = r(5, 21)
    far.oval(
      [x, 0, z],
      [k * 1.39, r(6, 19), k],
      x > 37 ? 0x242229 : i % 3 ? 0x538297 : 0x467777,
      [0, 0, r(-0.35, 0.35)],
      14
    )
  }
  for (let i = 0; i < 72; i++) {
    const x = (i % 2 ? 1 : -1) * r(89, 115)
    far.oval([x, 1, r(-70, 94)], [r(7, 16), r(7, 17), r(7, 21)], x < 0 ? 0x43716b : 0x242025, [], 12)
  }
  w.scene.add(far.mesh(w.paint))
  // Scalloped hedges frame the three basins without closing their shores.
  for (const [u, v, du, dv, n, k] of [
    [60, 601, 336, 24, 39, 1.2],
    [453, 345, 267, 2, 21, 1],
    [1000, 355, 314, -12, 19, 1],
    [773, 599, 510, -20, 38, 0.67],
    [1213, 573, 135, -56, 21, 1.44],
    [9, 221, 393, -31, 35, 1.1],
    [456, 201, 897, -31, 61, 1.38],
    [74, 300, 218, 79, 16, 0.7],
    [432, 478, 67, 213, 23, 0.88],
    [1374, 244, -6, 608, 44, 1.18],
  ]) {
    const hedge = new Forms()
    for (let i = 0; i < n; i++) {
      const x = X(u + (du * i) / n) + r(-0.7, 0.7),
        z = Z(v + (dv * i) / n) + r(-1.1, 1.1)
      const y = height(x, z),
        s = k * r(0.43, 1.51)
      if ((v === 601 && Math.abs(x - X(185)) < 6) || (v === 345 && Math.abs(x - X(625)) < 5)) continue
      if (y < 0.23 || Math.abs(x) < 1.52) continue
      hedge.rod([x, y - 0.3, z], [x, y + s * 1.8, z], s * 0.136, s * 0.092, 0x4a341b, 7)
      hedge.oval([x, y + s * 2.13, z], [s, s * 1.55, s], 0x485224, [], 17)
      for (let j = 0; j < 8; j++) {
        const a = j * 2.4
        hedge.oval(
          [x + Math.sin(a) * s * 0.77, y + s * r(1.67, 2.91), z + Math.cos(a) * s * 0.73],
          [s * 0.56, s * 0.69, s * 0.55],
          j % 3 ? 0x5d6823 : 0x66782d,
          [],
          8
        )
      }
      for (let j = 0; j < (w.cpu ? 10 : 28); j++) {
        const a = r(0, TAU),
          b = r(0.22, 2.17)
        hedge.oval(
          [
            x + Math.sin(a) * Math.sin(b) * s * 1.18,
            y + s * (2.2 + 1.47 * Math.cos(b)),
            z + Math.cos(a) * Math.sin(b) * s * 1.18,
          ],
          [0.049, 0.114, 0.034],
          j % 3 ? 0xb3ad42 : 0x989537,
          [r(-1, 1), a, r(-1, 1)],
          5,
          0.036
        )
      }
      w.block(x, z, 0.13 * s)
    }
    if (hedge.shapes.length) w.scene.add(hedge.mesh(w.paint))
  }
  // Blooming ridge on either side of the descent.
  for (const sign of [-1, 1]) {
    const turf = new Forms()
    for (let i = 0; i < 154; i++) {
      const x = sign * r(0.8, 11),
        z = r(83, 106)
      const y = height(x, z) - 0.08
      const scale = r(0.21, 0.67) * clamp(Math.abs(x) * 0.46)
      for (let j = 0; j < 8; j++)
        blade(
          turf,
          x,
          y,
          z,
          (TAU * j) / 8,
          r(0.47, 1.42) * scale,
          scale * 0.107,
          scale * 0.81,
          j % 2 ? 0x50613a : 0x425128
        )
      if (i % 3 === 0) continue
      const end = [x + 0.05, y + scale * 1.54, z]
      turf.rod([x, y, z], end, 0.012, 0.007, 0x3e5123, 5)
      radial(6, (dx, dz, a) =>
        turf.oval(
          [x + 0.05 + dx * 0.069, end[1], z + dz * 0.069],
          [0.052, 0.022, 0.089],
          i % 2 ? 0xe9deb4 : 0xc34022,
          [-0.34, a, 0],
          6
        )
      )
      turf.oval(end, [0.043, 0.048, 0.043], 0xebad41, [], 6)
    }
    w.scene.add(turf.mesh(w.paint))
  }
  for (let i = 0; i < 8; i++) {
    const grass = new Forms()
    for (let j = 0; j < 205; j++) {
      const x = r(-74, 37),
        z = r(-54, 62)
      if ((x > -35 && x < -17 && z < 15 && z > 1) || height(x, z) < -0.2) continue
      const y = height(x, z) - 0.041
      const s = y < 0.19 ? r(0.32, 0.97) : r(0.07, 0.31)
      for (let k = 0; k < 5; k++)
        blade(
          grass,
          x,
          y,
          z,
          r(0, TAU),
          s * r(0.53, 1.44),
          s * 0.093,
          s * r(0.23, 0.92),
          k % 2 ? 0x586124 : 0x858731
        )
      if (j % 8 === 0)
        grass.oval([x, y + s, z], [0.073, 0.055, 0.071], j % 3 ? 0xf6e4ac : 0xa33721, [], 7, 0.019)
    }
    w.scene.add(grass.mesh(w.paint))
  }
}
