import { MathUtils, Vector3 } from 'three'
import { color, TAU } from '../paint.js'
import { Model } from './art.js'
import { terrainY } from './grove.js'
import { rings } from './sculpt.js'

const up = new Vector3(0, 1, 0)
const grass = (w, x, z) => (w.ground ? terrainY(w.ground, x, z) : w.height(x, z))

// Keep the bottom on the sloping bank while fitting the upper surface to
// the elbow or fingers. Work on the final vertices, including the flecks.
function groundFruit(w, model, x, z, radius, top) {
  const o = model.place(1, 0, 0, 0)
  const p = o.geometry.attributes.position
  let high = -Infinity
  for (let i = 0; i < p.count; i++) high = Math.max(high, p.getY(i))
  let h = Infinity
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) >= high) continue
    const floor = grass(w, x + radius * p.getX(i), z + radius * p.getZ(i))
    h = Math.min(h, (top - floor - 0.003) / (high - p.getY(i)))
  }
  o.scale.set(radius, h, radius)
  o.position.set(x, top - high * h, z)
  o.updateMatrixWorld()
  w.block(x, z, 0.91 * radius)
  return o
}

// Atlas 229/230. Each pink scale stands proud of a shared dark membrane.
// Intersect the tangent rays with the bisectors of the neighbouring seeds.
export function mottledFruit(w, x, z, radius, top) {
  const m = new Model(w, 712, 929, 'Пёстрый плод под локтем')
  const seeds = Array.from({ length: 48 }, (_, i) => {
    const y = (2 * i + 1) / 48 - 1
    const r = Math.sqrt(1 - y * y)
    const a = i * 2.39996 + 0.14 * Math.sin(1.7 * i)
    return new Vector3(r * Math.cos(a), y, r * Math.sin(a))
  })
  m.oval([0, 0, 0], [0.955, 0.955, 0.955], 0x252137, [], 44)
  const warm = color(0xc87c69),
    light = color(0xf0b997),
    rim = color(0x813d43)
  const n = w.cpu ? 22 : 38
  for (const [i, axis] of seeds.entries()) {
    const u = new Vector3().crossVectors(axis, up).normalize()
    const v = new Vector3().crossVectors(u, axis)
    const planes = seeds.filter((p) => p !== axis).map((p) => p.clone().sub(axis))
    const rose = warm.clone().lerp(light, 0.4 + 0.26 * axis.y + 0.14 * Math.sin(i * 23))
    const outline = Array.from({ length: n }, (_, k) => {
      const a = (TAU * k) / n
      const ray = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a))
      let limit = Infinity
      for (const plane of planes) {
        const d = ray.dot(plane)
        if (d > 0) limit = Math.min(limit, -axis.dot(plane) / d)
      }
      return ray.multiplyScalar(limit * (0.944 + 0.022 * Math.cos(5 * a + 3 * i)))
    })
    const bands = [
      [0, 1],
      [0.32, 1.002],
      [0.65, 0.997],
      [0.86, 0.989],
      [0.96, 0.981],
      [1, 0.969],
      [1, 0.932],
    ]
    rings(
      m,
      bands.length,
      n,
      (j, a) => {
        const [width, r] = bands[j]
        return axis
          .clone()
          .addScaledVector(outline[Math.round((a * n) / TAU)], width)
          .normalize()
          .multiplyScalar(r)
          .toArray()
      },
      (x, y, z, k) => {
        const t = Math.floor(k / n)
        return rose
          .clone()
          .lerp(rim, MathUtils.smoothstep(t, 3, 6) * 0.58)
          .multiplyScalar(1 + 0.046 * Math.sin(32 * x + 17 * y - 24 * z + i))
      }
    )
    for (let j = 0; j < 4; j++) {
      const angle = j * 2.4 + 3 * i,
        size = 0.052 + 0.026 * j
      const p = axis
        .clone()
        .addScaledVector(u, size * Math.cos(angle))
        .addScaledVector(v, size * Math.sin(angle))
        .normalize()
      m.oval(p.multiplyScalar(0.998).toArray(), [0.014, 0.014, 0.014], j % 2 ? 0xf4ce7c : 0xffdfa3, [], 7)
    }
  }
  return groundFruit(w, m, x, z, radius, top)
}

// The small fruit has a torn pink lip, a red centre and a single cherry
// on the grass. Its concealed back and the depth of the tear are inferred.
export function tornFruit(w, x, z, radius, top) {
  const m = new Model(w, 695, 950, 'Розовая кожура у вишни')
  const pearl = color(0xe6b9a9),
    red = color(0xac5248),
    wine = color(0x641b22)
  const rowCount = w.cpu ? 25 : 41
  const sides = w.cpu ? 48 : 80
  const tilt = 0.38
  const along = new Vector3(0, Math.cos(tilt), Math.sin(tilt))
  const across = new Vector3(0, -Math.sin(tilt), Math.cos(tilt))
  function sample(t, a, inset = 0) {
    const tooth = 0.055 * Math.sin(5 * a) + 0.074 * Math.cos(3 * a - 0.2) + 0.036 * Math.cos(7 * a)
    const b = (Math.PI - 0.584 + tooth) * t
    const d =
      0.98 -
      inset +
      0.034 * Math.cos(a * 4 - 0.4) * Math.sin(b) +
      0.017 * Math.sin(13 * a + 4 * b) * t * t
    const v = along.clone().multiplyScalar(-Math.cos(b) * d)
    v.addScaledVector(across, Math.cos(a) * Math.sin(b) * d)
    v.x = Math.sin(a) * Math.sin(b) * d
    return v.toArray()
  }
  rings(
    m,
    rowCount + 4,
    sides,
    (j, a) => {
      const i = j - rowCount
      if (i < 0) return sample(j / (rowCount - 1), a)
      return sample([1.008, 1.005, 0.956, 0.84][i], a, [0.021, 0.064, 0.102, 0.142][i])
    },
    (x, y, z, k) => {
      const j = Math.floor(k / sides)
      const blush = 0.24 + 0.34 * x - 0.21 * y + 0.052 * Math.cos(18 * x + 3 * y - 5 * z)
      return pearl
        .clone()
        .lerp(red, MathUtils.clamp(blush, 0, 0.86))
        .lerp(wine, MathUtils.smoothstep(j, rowCount, rowCount + 3))
    }
  )
  for (let i = 0; i < 7; i++) {
    const a = (TAU * i) / 6 + 0.3
    const p = along.clone().multiplyScalar(i === 6 ? 0.63 : 0.58)
    if (i !== 6) {
      p.x += 0.302 * Math.sin(a)
      p.addScaledVector(across, 0.302 * Math.cos(a))
    }
    m.oval(p.toArray(), [0.273, 0.25, 0.256], i % 2 ? 0x932516 : 0x882519, [], w.cpu ? 12 : 22)
  }
  for (let i = 0; i < 23; i++) {
    const a = 1.9 * Math.sin(i * 2.399)
    const t = 0.35 + 0.081 * Math.sin(13 * i) + 0.21 * (i / 23)
    const p = sample(t, a)
    m.oval(
      p,
      [0.025, 0.063, 0.019],
      i % 3 ? 0x9d5350 : 0xd09978,
      [0.2, -0.3 + a, 0.61 * Math.sin(a * 3)],
      9
    )
  }
  const fruit = groundFruit(w, m, x, z, radius, top)
  const start = fruit.localToWorld(new Vector3(...sample(0.494, 0.86, 0.03)))
  const cx = x + radius * 1.06,
    cz = z + radius * 0.84
  const y = grass(w, cx, cz) + 0.094
  const drop = new Model(w, 708, 975, 'Вишня у ног на траве')
  const stem = (u, v, d) => [u - cx, v - y, d - cz]
  drop.curl(
    [
      stem(start.x, start.y, start.z),
      [-0.053, 0.259, -0.035],
      [-0.019, 0.142, -0.014],
      [-0.012, 0.079, 0],
    ],
    [0.011, 0.008, 0.006, 0.008],
    0x644323,
    13,
    6
  )
  drop.oval([0, 0, 0], [0.09, 0.091, 0.083], 0x952b17, [], 17)
  drop.oval([-0.039, 0.043, 0.059], [0.012, 0.014, 0.01], 0xf4a55e, [], 8)
  const cherry = drop.place()
  cherry.position.set(cx, y, cz)
  cherry.updateMatrixWorld()
  return { fruit, cherry }
}
