import * as T from 'three'
import { TAU, color } from '../../paint.js'
import { rings } from '../../world/sculpt.js'

// The pear-shaped hide pulls up into a horn. Build its folds in the
// rotating cross section, so the welt never leaves the inflated surface.
export function bag(w, f) {
  const profile = new T.CatmullRomCurve3(
    [
      [0.91, 11.699, 0.02],
      [0.928, 11.736, 1.094],
      [0.991, 12.057, 1.483],
      [1.097, 12.933, 1.816],
      [1.152, 13.809, 1.688],
      [1.117, 14.72, 1.421],
      [1.261, 15.483, 0.854],
      [1.269, 15.872, 0.663],
      [1.103, 16.41, 0.49],
    ].map((v) => new T.Vector3(...v))
  )
  const point = (t, a, bump = 0) => {
    const { x, y, z } = profile.getPoint(t)
    const ends = Math.pow(2 * t - 1, 4)
    const seam = Math.cos(2 * a + 0.24 * sin(5 * t))
    const flute =
      0.011 * sin(9 * a + 4 * t) + ends * (0.023 * sin(23 * a - 8 * t) + 0.011 * sin(16 * a + 2 * t))
    const rad = z * (1.036 + 0.238 * Math.sin(Math.PI * t)) * (1 + flute + 0.012 * seam) + bump
    return [x + rad * sin(a), y, rad * Math.cos(a) * 0.96]
  }
  const sin = Math.sin
  const n = w.cpu ? 50 : 86,
    rows = w.cpu ? 29 : 45
  const blush = color(0xf4a49a),
    lake = color(0xa93942)
  rings(
    f,
    rows,
    n,
    (j, a) => point(j / (rows - 1), a),
    (x, y, z, i) => {
      const a = ((i % n) * TAU) / n,
        t = Math.floor(i / n) / (rows - 1)
      return lake
        .clone()
        .lerp(blush, 0.37 + 0.37 * t + 0.111 * sin(8 * a - 3 * t) + 0.089 * sin(14 * a + t))
    }
  )
  const seam = (t, side) => point(t, side - 0.12 * sin(5 * t), 0.009)
  for (const side of [0, Math.PI]) {
    const line = Array.from({ length: 37 }, (_, j) => seam(0.079 + (0.918 * j) / 36, side))
    f.curl(
      line,
      line.map(() => 0.018),
      0x923d42,
      52,
      6
    )
    for (let j = 1; j < 37; j++) {
      const t = 0.08 + j * 0.0247
      const a = side - 0.12 * sin(5 * t)
      f.rod(
        point(t - 0.001, a - 0.021, 0.013),
        point(t + 0.003, a + 0.017, 0.013),
        0.008,
        0.006,
        0xf8b380,
        5
      )
    }
  }
  f.curl(
    [
      [1.15, 16.23, 0],
      [0.76, 17.069, 0],
      [-0.088, 17.48, 0],
      [-1.014, 17.096, 0.072],
      [-1.78, 15.834, 0.12],
    ],
    [0.517, 0.367, 0.262, 0.18, 0.124],
    (x, y, z) => color(0xe67e75).multiplyScalar(0.948 + 0.082 * sin(x * 11 - y * 18 + z)),
    58,
    22
  )
  const from = new T.Vector3(-1.73, 15.84, 0.12),
    to = new T.Vector3(-3.608, 13.974, 2.273)
  f.oval(from.toArray(), [0.364, 0.367, 0.354], 0xcd7568, [], 21)
  const joint = (t) => from.clone().lerp(to, t).toArray()
  const radius = (t) => 0.171 + 0.27 * t
  f.rod(
    from.toArray(),
    to.toArray(),
    0.171,
    0.441,
    (x, y, z) => color(0x79452a).multiplyScalar(0.897 + 0.107 * sin(37 * y + 16 * z - 12 * x)),
    27
  )
  for (const t of [0.002, 0.023, 0.064, 0.69, 0.718, 0.871, 0.913]) {
    const r = radius(t)
    f.rod(joint(t - 0.008), joint(t + 0.008), r + 0.03, r + 0.027, 0xc0935a, 28)
    f.rod(joint(t - 0.012), joint(t - 0.008), r + 0.035, r + 0.04, 0x45281d, 28)
  }
  f.rod(joint(0.964), joint(1.006), 0.446, 0.479, 0xd1796d, 28)
  f.rod(joint(1.005), joint(1.009), 0.373, 0.373, 0x651419, 28)
  const out = new T.Vector3(1, 0.36, 0).cross(to.clone().sub(from)).normalize()
  for (const t of [0.226, 0.297, 0.367, 0.439, 0.559, 0.631]) {
    const p = from
      .clone()
      .lerp(to, t)
      .addScaledVector(out, radius(t) * 0.96)
    f.oval(p.toArray(), [0.068, 0.068, 0.068], 0x261c1d, [], 9)
  }
}
