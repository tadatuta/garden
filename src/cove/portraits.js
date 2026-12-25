import * as T from 'three'
import { point } from './studio.js'
import { clamp, randomSeed, TAU } from '../paint.js'
import { focal } from './register.js'

// Yaw of the portraits seen in profile in the original. The cap is swept
// into the nape on the far side, leaving the profile open at the temples.
const turn = new Map([
  [475, 1.08],
  [557, -1.11],
  [298, -0.83],
  [322, 0.27],
  [901, -0.44],
  [1459, -1.12],
  [1380, 0.47],
  [1181, 0.73],
  [1303, -0.83],
  [347, 0.9],
  [1233, -0.42],
  [802, -0.67],
  [727, 0.89],
  [1431, 1.05],
  [1734, -1.16],
  [589, 0.49],
  [44, 0.73],
  [98, 0.62],
  [164, 0.57],
])
const bell = (q) => Math.exp(-q * q)
export function portrait(s, x, y, d, w, h, hair = 0x5e4127, angle = 0, skin = 0xc3996e) {
  const yaw = turn.get(x) ?? -0.18
  const cs = Math.cos(yaw),
    sn = Math.sin(yaw),
    ca = Math.cos(angle),
    sa = Math.sin(angle)
  const dark = hair < 0x303030 && skin === 0xc3996e
  if (dark) skin = 0x5e5644
  const rng = randomSeed(x + 238)
  const place = (a, b, c) => {
    const u = (a * cs + c * sn) * w,
      v = b * h
    return [x + u * ca + v * sa, y + v * ca - u * sa, d * (1 - ((c * cs - a * sn) * w) / focal)]
  }
  const weight = (u, v, z) => clamp((((d - z) * focal) / d / w + 0.038) * 2.48)
  // The two sections share a head space. Sculpt the jaw, orbits, cheeks,
  // bridge and chin in that space before applying the scan to the visible face.
  const n = d > 12 ? 16 : 32,
    m = d > 12 ? 11 : 16
  function shell(cap) {
    const geo = new T.PlaneGeometry(1, 1, n, m)
    const { position } = geo.attributes
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const theta = (i / n) * TAU - Math.PI,
          front = Math.cos(theta),
          side = Math.sin(theta),
          u = j / m
        const fringe = clamp((front + 0.08) * 1.24)
        const end = cap
          ? 2.44 - 1.59 * fringe + 0.094 * Math.sin(7 * theta + 0.7) + 0.056 * Math.sin(12 * theta)
          : Math.PI
        const p = (0.002 + 0.998 * u) * end
        const v = -Math.cos(p),
          r = Math.sin(p)
        const jaw = 1 - 0.22 * clamp((v - 0.21) * 1.55)
        const relief = cap
          ? 1.061 + 0.045 * Math.cos(theta * 13 + p * 3) + 0.021 * Math.sin(theta * 21 - 4 * p)
          : 0.96
        const a = side * r * jaw * relief
        let b = v * (cap ? 1.052 : 1),
          c = front * r * relief * 0.982
        if (!cap && front > 0) {
          c +=
            front *
            (0.104 * bell((v - 0.71) * 5) +
              0.23 * bell((v - 0.16) * 5.6) * bell(a * 7.2) +
              0.068 * bell(a * 8) * bell((v + 0.08) * 5))
          c +=
            front *
            (0.062 * bell((v + 0.19) * 14) -
              0.088 * bell((v + 0.025) * 10) * bell((Math.abs(a) - 0.36) * 5.6))
          c += 0.059 * front * bell((v - 0.44) * 12) * bell(a * 3)
        }
        position.setXYZ(j * (n + 1) + i, ...point(...place(a, b, c)))
      }
    geo.computeVertexNormals()
    s.apply(geo, (u, v, z) => [cap ? hair : skin, weight(u, v, z) * (cap ? 0.86 : 1)])
    const { brush, dye, normal } = geo.attributes
    // Reject paint stretched tangentially across the opposite cheek.
    const origin = point(0, 0, 0),
      incident = new T.Vector3(),
      dir = new T.Vector3()
    for (let i = 0; i < position.count; i++) {
      incident.fromBufferAttribute(position, i).sub(origin).normalize()
      dir.fromBufferAttribute(normal, i)
      const facing = Math.abs(dir.dot(incident))
      dye.setW(i, dye.getW(i) * clamp((facing - 0.12) * 1.63))
    }
    for (let i = 0; i < position.count; i++)
      brush.setXYZW(i, (i % (n + 1)) / n, Math.floor(i / (n + 1)) / m, cap ? 4 : 6, 1)
  }
  shell(false)
  shell(true)
  if (d > 12) return yaw
  for (const sign of [-1, 1]) {
    const p = place(sign * 0.889, 0.127, 0.052)
    s.egg(...p, 0.135 * w, 0.21 * h, 0.133 * w, [skin, 0.48], angle, 11)
    const concha = place(sign * 0.991, 0.13, 0.048)
    s.egg(...concha, 0.064 * w, 0.105 * h, 0.059 * w, [dark ? 0x332828 : 0x955636, 0.39], angle, 8)
  }
  // Distinct strands are raised above the painted cap. Keep them on the
  // back and sides so that the contours of the scanned face remain legible.
  const locks = w > 34 ? 17 : 12
  for (let i = 0; i < locks; i++) {
    const a = 1.26 + ((Math.PI * 2 - 2.52) * (i + 0.1)) / locks
    const len = rng(2.31, 2.69),
      wave = rng(0.049, 0.19)
    const p = [0.18, 0.43, 0.7, 0.85, 1].map((k) => {
      const t = a + wave * Math.sin(k * 8 + i)
      const h = k * len
      const r = (1.037 + 0.041 * Math.sin(k * 12 + i)) * Math.sin(h)
      return place(Math.sin(t) * r, -Math.cos(h), Math.cos(t) * r)
    })
    const g = s.hose(
      p,
      [0.026, 0.079, 0.103, 0.117, 0.018].map((r) => r * w),
      (u, v, z) => [hair, 0.81 * weight(u, v, z)],
      5
    )
    const { brush } = g.attributes
    for (let j = 0; j < brush.count; j++)
      brush.setXYZW(j, i * 0.13 + (j % 6) * 0.016, Math.floor(j / 6) * 0.048, 4, 1)
  }
  return yaw
}
