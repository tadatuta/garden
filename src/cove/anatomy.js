import * as T from 'three'
import { Forms } from '../forms.js'
import { hand } from '../world/people.js'
import { sweep } from '../world/sculpt.js'
import { clamp } from '../paint.js'
import { focal, perch, sheet } from './register.js'
import { point } from './studio.js'

const bump = (x, y) => Math.exp(-x * x - y * y)

// Portrait abscissa in the bird study -> chest, waist and hip heights in
// that same study, turns of shoulders and pelvis, and breast relief.
// In particular, the two profiles on the drake face opposite ways.
const studies = new Map([
  [396, [138, 193, 224, 2.93, 2.56]],
  [322, [191, 239, 279, 0.05, 0.36, 0.19]],
  [589, [408, 445, 478, 0.5, 1.26, 0.15]],
  [635, [592, 637, 671, 1.79, 1.64]],
  [557, [803, 848, 893, -0.55, 0.87, 0.12]],
  [475, [797, 854, 910, 1.95, 2.07]],
  [901, [697, 731, 763, -0.82, -1.33]],
  [1181, [894, 941, 990, 0.87, 0.63]],
  [1303, [894, 941, 990, -0.84, -0.68]],
  [1233, [906, 949, 988, -0.44, -0.53]],
  [1459, [888, 938, 981, -0.34, -0.97, 0.22]],
  [1380, [874, 912, 958, 1.47, 2.13]],
  [418, [561, 593, 628, 1.33, 1.69]],
  [298, [1272, 1344, 1404, -1.37, -1.02]],
  [802, [1405, 1469, 1536, -0.42, -0.99, 0.18]],
  [727, [1438, 1483, 1535, 0.91, 0.56]],
  [2072, [337, 379, 420, 0.35, 1.06]],
])

// Divide the existing loft strips along their length. This keeps
// the original silhouettes even at sharp bends such as the seated hip.
export function refineTorso(g) {
  const { widthSegments: sides, heightSegments: rows } = g.parameters
  const { uv } = g.attributes
  const stride = sides + 1
  const stations = [0]
  for (let j = 0; j < rows; j++) {
    const span = (uv.getY(j * stride) - uv.getY((j + 1) * stride)) * sheet[1]
    const count = Math.ceil(span / 7)
    for (let k = 1; k <= count; k++) stations.push(j + k / count)
  }
  const dense = new T.PlaneGeometry(1, 1, sides, stations.length - 1)
  const knots = Array.from({ length: rows + 1 }, (_, j) => j)
  for (const key of ['position', 'uv', 'dye']) {
    const { array, itemSize } = g.attributes[key]
    const width = stride * itemSize
    const curve = new T.LinearInterpolant(knots, array, width)
    const data = new Float32Array(stations.length * width)
    stations.forEach((t, j) => data.set(curve.evaluate(t), j * width))
    dense.setAttribute(key, new T.BufferAttribute(data, itemSize))
  }
  dense.setAttribute('brush', new T.BufferAttribute(new Float32Array(stations.length * stride * 4), 4))
  return dense
}

export function modelTorso(g, id) {
  const study = studies.get(id)
  if (!study) {
    g.computeVertexNormals()
    return
  }
  const [chest, waist, hip, shoulders, pelvis, breast = 0] = study
  const { position: p, dye, uv, normal } = g.attributes
  const sides = g.parameters.widthSegments
  const eye = new T.Vector3(perch.x, perch.y, perch.z)
  const q = new T.Vector3(),
    seam = new T.Vector3()
  for (let row = 0; row < p.count; row += sides + 1) {
    const y = (1 - uv.getY(row)) * sheet[1]
    const turn = T.MathUtils.lerp(shoulders, pelvis, T.MathUtils.smoothstep(y, chest, hip))
    const t = (y - chest) / (waist - chest),
      h = (y - waist) / (hip - waist)
    const radius = (uv.getX(row + sides / 2) - uv.getX(row)) * sheet[0] * 0.5
    for (let i = 0; i <= sides; i++) {
      const a = (2 * Math.PI * i) / sides
      const near = Math.sin(a),
        facing = Math.sin(a - turn)
      const side = -Math.cos(a - turn),
        u = Math.abs(side)
      const k = row + i
      // Wind the sternum and the sacrum with the sitter, independently
      // of which side of the figure the painter could see.
      const collar = bump((u - 0.42) / 0.42, (t + 0.54 + 0.19 * u) / 0.13)
      const sternum = bump(u / 0.14, (t + 0.13) / 0.46)
      const rib = bump((u - 0.51) / 0.39, (t - 0.3 - 0.27 * u) / 0.23)
      const breastLine = t - 0.05 * side + 0.47 * (u - 0.46) ** 2
      const chestArc = bump((u - 0.44) / 0.335, breastLine / (breastLine < 0 ? 0.39 : 0.27))
      const fold = bump((u - 0.46) / 0.33, (breastLine - 0.275) / 0.122)
      const belly = bump(u / 0.72, (h - 0.46) / 0.57)
      const navel = bump(u / 0.112, (h - 0.22) / 0.105)
      const blades = bump((u - 0.46) / 0.36, (t + 0.23 - 0.25 * u) / 0.56)
      const spine = bump(u / 0.14, (t - 0.18) / 1.06)
      const seat = bump((u - 0.415) / 0.39, (h - 1.02) / 0.52)
      const cleft = bump(u / 0.139, (h - 1.17) / 0.44)
      const flank = bump((u - 0.86) / 0.33, h / 0.48)
      const iliac = bump((u - 0.76) / 0.32, (h - 0.57 + 0.24 * u) / 0.24)
      const front =
        0.064 * collar -
        0.052 * sternum +
        (0.07 + breast) * chestArc -
        breast * 0.24 * fold +
        0.055 * rib +
        0.124 * belly -
        0.069 * navel
      const back = 0.127 * blades - 0.091 * spine + 0.184 * seat - 0.154 * cleft
      const relief = (facing > 0 ? front : back) * Math.abs(facing) + 0.062 * iliac - 0.083 * flank
      // Slide along the painted sightline. The projected contour, UV
      // registration and contacts with the hands stay at their traced x,y.
      q.fromBufferAttribute(p, k)
        .sub(eye)
        .multiplyScalar(1 - (relief * near * radius) / focal)
        .add(eye)
      p.setXYZ(k, q.x, q.y, q.z)

      // Chalk on the upper planes, warm earth in the narrow folds and
      // a thin green reflection on the side turned towards the water.
      const light = facing > 0 ? collar + 0.6 * chestArc + 0.45 * belly : 0.68 * blades + 0.48 * seat
      const shade =
        facing > 0
          ? 0.077 * sternum + (0.049 + breast * 0.51) * fold + 0.24 * navel
          : 0.108 * spine + 0.207 * cleft
      const earth = shade * Math.abs(facing) + 0.078 * flank
      const chalk = 0.072 * light * Math.abs(facing) + 0.037 * iliac
      const reflected = 0.043 * bump((h - 1.31) / 0.49, (side + 0.52) / 0.79)
      dye.setXYZW(
        k,
        dye.getX(k) * (1 + chalk - 0.8 * earth - reflected),
        dye.getY(k) * (1 + chalk - 1.13 * earth),
        dye.getZ(k) * (1 + 0.89 * chalk - 1.31 * earth + reflected),
        dye.getW(k) * T.MathUtils.smoothstep(near, -0.1, 0.79)
      )
    }
  }
  g.computeVertexNormals()
  // The duplicate loft seam must shade as a single edge after sculpting.
  for (let row = 0; row < p.count; row += sides + 1) {
    seam
      .fromBufferAttribute(normal, row)
      .add(q.fromBufferAttribute(normal, row + sides))
      .normalize()
    normal.setXYZ(row, seam.x, seam.y, seam.z)
    normal.setXYZ(row + sides, seam.x, seam.y, seam.z)
  }
}

// Interpolate the painted shoulder, elbow and wrist (or hip, knee and
// ankle) in space. Elliptical sections turn with the limb through a bend.
export function limb(s, points, d, tone, n) {
  if (points.length < 3) {
    s.hose(
      points.map(([x, y, , z = 0]) => [x, y, d + z]),
      points.map((q) => q[2]),
      tone,
      n
    )
    return
  }
  const centres = points.map(([x, y, , z = 0]) => point(x, y, d + z))
  const path = new T.CatmullRomCurve3(centres)
  const radii = points.map(([, , r, z = 0]) => (r * (d + z)) / focal)
  const rows = []
  const count = (points.length - 1) * 5
  for (let i = 0; i <= count; i++) {
    const t = i / count,
      k = t * (points.length - 1),
      j = Math.min(points.length - 2, Math.floor(k)),
      f = k - j
    const r = T.MathUtils.lerp(radii[j], radii[j + 1], f * f * (3 - 2 * f))
    const muscle = 0.102 * bump((t - 0.194) / 0.107, 0) + 0.112 * bump((t - 0.642) / 0.086, 0)
    const joint = 0.091 * bump((t - 0.47) / 0.087, 0)
    rows.push([...path.getPoint(t).toArray(), r * (1 + muscle), r * (0.872 + joint + 1.54 * muscle)])
  }
  const g = sweep(new Forms(), rows, 0xffffff, Math.max(12, n), [0.03, 0.01, 1])
  g.deleteAttribute('color')
  g.deleteAttribute('wind')
  s.apply(g, tone)
}

// Reuse the articulated figure's four fingers, thumb and nail beds.
// Match palm width and reach independently, preserving each hand contact.
export function palm(s, x, y, tx, ty, d, scale, open, skin) {
  const f = new Forms(),
    side = tx < x ? -1 : 1
  f.world = s.world
  hand(f, [-1, 1, 0], [0, 1, 0], side, skin, open < 0.7, clamp(0.83 + open * 1.88, 1, 6))
  const mesh = f.mesh(s.world.paint)
  const px = d / focal
  const length = ((Math.hypot(tx - x, ty - y) + 13 * scale) * px) / 0.17
  const width = scale * px * 205
  mesh.geometry.translate(0, -1, 0)
  // Point the palm into the painted plane and rotate about the wrist.
  mesh.geometry
    .scale(length, width, width)
    .rotateX(side * (1.2 - 0.084 * open))
    .rotateZ(Math.atan2(y - ty, tx - x))
    .rotateX(perch.pitch)
  mesh.position.copy(point(x, y, d))
  mesh.name = s.name + ' · кисть'
  return mesh
}
