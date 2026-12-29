import { Vector3, BufferGeometry, Float32BufferAttribute } from 'three'
import { clamp, color, fb } from '../paint.js'
import { rings } from './sculpt.js'

// The sphere is 488 units wide on the detail of the panel. Its centre
// is above the water. The opening looks slightly down, into the river.
const radius = 244 / 65,
  centre = 168 / 65,
  mouth = 72 / 65
const pitch = 0.62,
  axis = new Vector3(1, 0, 0)
const tilt = (x, y, z) =>
  new Vector3(x, y, z)
    .applyAxisAngle(axis, pitch)
    .add(new Vector3(0, centre, 0))
    .toArray()
const edge = Math.sqrt(radius * radius - mouth * mouth)
const theta = Math.asin(mouth / radius)
const navy = 0x0e2232

// A broken, tapering stroke lies on the glass, including where the
// painted fissure turns away from the observer at the silhouette.
function split(f, path, back) {
  const vertices = [],
    indices = []
  let count = 0
  const project = ([x, y]) => {
    const a = (x - 350) / 244,
      b = (1216 - y) / 244
    return new Vector3(a, b, back * Math.sqrt(Math.max(0, 1 - a * a - b * b))).normalize()
  }
  const sides = path.map(project)
  for (let i = 1; i < sides.length; i++) {
    const a = sides[i - 1],
      b = sides[i],
      n = Math.ceil(a.distanceTo(b) * 40)
    const across = new Vector3().crossVectors(a, b).normalize()
    for (let j = i === 1 ? 0 : 1; j <= n; j++) {
      const p = a
        .clone()
        .lerp(b, j / n)
        .normalize()
      const taper = Math.min(1, (sides.length - i - j / n) * 1.5)
      const w = 0.012 * taper * (1 + 0.3 * Math.sin(count * 3.4))
      const jog = 0.01 * Math.sin(13.2 * i + j * 2.4) * Math.sin((Math.PI * j) / n)
      for (const d of [-1, 1]) {
        const q = p
          .clone()
          .multiplyScalar(radius + 0.001)
          .addScaledVector(across, jog + w * d)
        vertices.push(q.x, centre + q.y, q.z)
      }
      const k = 2 * count++
      if (k) indices.push(k - 2, k - 1, k, k - 1, k + 1, k)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  f.ink(g, 0x102636)
}

export function riverGlass(f, cpu) {
  const rows = cpu ? 66 : 106,
    sides = cpu ? 104 : 160
  rings(
    f,
    rows + 1,
    sides,
    (j, a) => {
      const t = theta + ((Math.PI - theta) * j) / rows
      const d = radius * Math.sin(t)
      return tilt(d * Math.cos(a), -d * Math.sin(a), radius * Math.cos(t))
    },
    (x, y, z) => {
      const vein = fb(1.4 * x + 0.3 * z, 1.7 * y) * 0.11
      const sheen = clamp(0.22 + 0.18 * x + 0.12 * y + vein + 0.05 * z)
      const spark = Math.exp(-((x - 0.61) ** 2 + (y - 3.54) ** 2 + (z - 3.57) ** 2) * 1.8)
      return color(0x091829)
        .lerp(color(0x306c8c), sheen)
        .lerp(color(0xc7d6bd), spark * 0.84)
    }
  )
  const lining = [
    [mouth, 0],
    [mouth - 0.023, -0.037],
    [mouth - 0.039, -0.12],
    [mouth - 0.014, -0.38],
    [mouth + 0.08, -0.72],
    [mouth, -1.31],
    [0.81, -1.39],
    [0.001, -1.41],
  ]
  rings(
    f,
    lining.length,
    sides,
    (i, a) => {
      const [r, z] = lining[i]
      // The mouth tilts towards the water, but the recess continues
      // horizontally into the sphere. Keep its floor below the bathers.
      const p = tilt(r * Math.cos(a), Math.sin(a) * r, z + edge)
      if (i >= 2) {
        p[1] += (z + 0.12) * Math.sin(pitch)
        // Widen only the submerged return on the inside of the rim.
        if (p[1] < 0.55) {
          const recess = Math.min(1, (-z - 0.12) / 0.34)
          p[0] *= 1 + recess * 0.24
          p[1] -= (0.55 - p[1]) * 0.49 * recess
        }
      }
      return p
    },
    (x, y, z, i) => color(navy).multiplyScalar(1.04 - 0.098 * Math.floor(i / sides))
  )
  f.ring(tilt(0, 0, edge - 0.02), mouth, 0.026, 0x13273a, [pitch, 0, 0], 100)
  // Branches meet on the broad shoulder, then split above the gallery.
  const cracks = [
    [
      [289, 980],
      [302, 1004],
      [333, 1022],
      [315, 1068],
      [277, 1083],
      [241, 1063],
      [225, 1040],
      [187, 1035],
    ],
    [
      [333, 1022],
      [345, 1006],
      [368, 995],
      [384, 976],
    ],
    [
      [315, 1068],
      [360, 1076],
      [391, 1096],
      [421, 1104],
      [472, 1092],
      [499, 1105],
      [540, 1118],
      [570, 1155],
    ],
    [
      [472, 1092],
      [483, 1065],
      [524, 1058],
    ],
    [
      [421, 1104],
      [407, 1158],
      [425, 1191],
      [412, 1217],
      [426, 1257],
      [403, 1297],
      [388, 1302],
    ],
    [
      [407, 1158],
      [376, 1167],
      [348, 1194],
      [324, 1185],
      [298, 1186],
      [271, 1162],
      [245, 1152],
      [201, 1162],
      [152, 1141],
      [128, 1132],
    ],
    [
      [271, 1162],
      [255, 1114],
      [277, 1083],
    ],
    [
      [201, 1162],
      [216, 1190],
      [205, 1221],
      [229, 1260],
      [203, 1304],
      [206, 1346],
    ],
    [
      [205, 1221],
      [168, 1239],
      [122, 1221],
    ],
    [
      [425, 1191],
      [465, 1181],
      [476, 1151],
      [508, 1142],
    ],
    [
      [465, 1181],
      [501, 1207],
      [547, 1198],
      [575, 1223],
      [592, 1220],
    ],
    [
      [501, 1207],
      [489, 1246],
      [500, 1276],
      [483, 1324],
      [443, 1338],
    ],
    [
      [500, 1276],
      [533, 1295],
      [569, 1291],
    ],
    [
      [229, 1260],
      [258, 1264],
      [277, 1290],
      [302, 1306],
    ],
  ]
  for (const path of cracks) {
    split(f, path, 1)
    split(
      f,
      path.map(([x, y]) => [700 - x, y]),
      -1
    )
  }
  // Thin enough to leave light between the upper lip and the sill.
  f.lathe(
    [0, 0, 0],
    [
      [3.67, 1.76],
      [3.79, 1.78],
      [4.175, 1.842],
      [4.208, 1.952],
      [4.18, 2.006],
      [3.7, 2.014],
    ],
    (x, y, z) => color(0x693d1a).lerp(color(0xd39c47), clamp((y - 1.82) * 4 + 0.14 * fb(6 * x, z))),
    128
  )
  f.ring([0, 1.966, 0], 4.191, 0.024, 0xe0b56b, undefined, 144)
}
