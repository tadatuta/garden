import { blessing } from './gesture.js'
import * as THREE from 'three'

// Drawing coordinates in the 1024 × 685 Creation detail. The fourth number on
// a pattern is the local value of the lake glaze, from deep red to lead white.
const { cos, sin, PI, exp } = Math
const lake = ['#490a07', '#822719', '#b65e50', '#d68d7e', '#ecb6a5', '#ffe4ce', '#fff8ec'].map(
  (c) => new THREE.Color(c)
)
const brass = ['#3d1604', '#653304', '#b37722', '#dda541', '#ffdb7b', '#fff2b4', '#fffbd6'].map(
  (c) => new THREE.Color(c)
)
const bell = (x) => exp(-x * x)
const ease = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b)

// Periodic warp, weft and fine cracks of the glaze. Texture coordinates are
// measured along the cloth, including in the overturned parts of a hem.
let glaze
export function weave() {
  if (glaze) return glaze
  const n = 512,
    raster = new Uint8Array(n * n * 4)
  let seed = 341
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
  const nodes = Array.from({ length: 32 * 32 }, () => [random(), random()])
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = i / 16 + 0.083 * sin((j * PI) / 32) + 0.024 * cos((j * PI) / 4)
      const y = j / 16 + 0.061 * cos((i * PI) / 16) + 0.017 * sin((i * PI) / 4)
      let a = 8,
        b = 8
      for (let v = Math.floor(y) - 1; v <= Math.floor(y) + 1; v++)
        for (let u = Math.floor(x) - 1; u <= Math.floor(x) + 1; u++) {
          const [dx, dy] = nodes[(u & 31) + (v & 31) * 32]
          const d = (u + dx - x) ** 2 + (v + dy - y) ** 2
          if (d < a) {
            b = a
            a = d
          } else if (d < b) b = d
        }
      const crack = bell((b - a) * 23) * (0.32 + 0.21 * cos(y * 0.5 * PI) * cos(x * 0.25 * PI))
      const strokes =
        0.024 * cos(PI * x + cos(0.25 * PI * y)) + 0.018 * sin(PI * x * 0.5 + cos(0.25 * PI * y))
      const grit =
        0.818 +
        0.184 * random() +
        0.037 * cos((PI * i) / 2 + sin(0.5 * PI * y)) +
        0.031 * sin((PI * j) / 2 + cos(0.5 * PI * x)) +
        strokes -
        crack
      const k = 4 * (j * n + i)
      raster[k] = raster[k + 1] = raster[k + 2] = 255 * Math.min(1, grit)
      raster[k + 3] = 255
    }
  const map = new THREE.DataTexture(raster, n, n)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.magFilter = THREE.LinearFilter
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  glaze = map
  return map
}

// Uniform Catmull–Rom through the landmarks, with clamped ends.
function interpolate(knots, t) {
  const i = Math.min(knots.length - 2, Math.floor(t))
  const a = knots[Math.max(i - 1, 0)],
    b = knots[i],
    c = knots[i + 1],
    d = knots[Math.min(i + 2, knots.length - 1)]
  const f = t - i
  return b.map(
    (v, j) =>
      v +
      0.5 *
        f *
        (c[j] - a[j] + f * (2 * a[j] - 5 * v + 4 * c[j] - d[j] + f * (3 * (v - c[j]) + d[j] - a[j])))
  )
}

// Sample a pattern as a tensor product of splines. Each column can
// be shared by every horizontal course and its matching trim.
function cut(rows) {
  const columns = new Map()
  return (u, v) => {
    if (!columns.has(u))
      columns.set(
        u,
        rows.map((row) => interpolate(row, u * (row.length - 1)))
      )
    return interpolate(columns.get(u), v * (rows.length - 1))
  }
}

// Sew all the panels and piping into one indexed draw. The first and
// last vertices of a loop keep distinct UVs but share a smooth normal.
function cloth(lite) {
  const xyz = [],
    indices = [],
    colors = [],
    uv = [],
    stitches = []
  const shade = new THREE.Color()
  function grid(sample, width, height, nu, nv, closed = false, gold = false) {
    const palette = gold ? brass : lake
    const start = xyz.length / 3
    if (lite) {
      nu = Math.max(5, Math.ceil(nu * 0.6))
      nv = Math.max(3, Math.ceil(nv * 0.55))
    }
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv
        const [x, y, z, q] = sample(u, v)
        xyz.push(x, -y, z)
        const k = THREE.MathUtils.clamp(q, 0, 5.999),
          lo = Math.floor(k)
        shade.copy(palette[lo]).lerp(palette[lo + 1], k - lo)
        colors.push(shade.r, shade.g, shade.b)
        uv.push((u * width) / 88, (v * height) / 88)
        const p = start + i + j * (nu + 1)
        if (i && j) indices.push(p - nu - 2, p - 1, p, p - nu - 2, p, p - nu - 1)
        if (closed && !i) stitches.push([p, p + nu])
      }
    }
  }
  function piping(path, radius, count, gold = true) {
    const vec = (t) => new THREE.Vector3(...path(t))
    const z = new THREE.Vector3(0, 0, 1),
      x = new THREE.Vector3(1, 0, 0)
    let last, center, side, normal, base
    grid(
      (u, v) => {
        if (last !== v) {
          last = v
          const p = path(v)
          center = new THREE.Vector3(...p)
          base = p[3]
          const tangent = vec(Math.min(v + 0.001, 1))
            .sub(vec(Math.max(v - 0.001, 0)))
            .normalize()
          // Transport the cross-section along the curved seam.
          if (!side) side = tangent.clone().cross(Math.abs(tangent.z) < 0.94 ? z : x)
          side.addScaledVector(tangent, -tangent.dot(side)).normalize()
          normal = side.clone().cross(tangent)
        }
        const a = u * 2 * PI
        const edge = center
          .clone()
          .addScaledVector(side, radius * sin(a))
          .addScaledVector(normal, radius * cos(a))
        return [
          ...edge.toArray(),
          gold ? 2.5 + 2.2 * cos(a) + 0.8 * sin(24 * v) : base - 0.4 + cos(a) * 0.8,
        ]
      },
      radius * 2 * PI,
      count * 3,
      6,
      count,
      true,
      gold
    )
  }
  function finish() {
    const g = new THREE.BufferGeometry()
    g.setIndex(indices)
    g.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.computeVertexNormals()
    const normals = g.attributes.normal
    for (const [a, b] of stitches) {
      const n = new THREE.Vector3()
        .fromBufferAttribute(normals, a)
        .add(new THREE.Vector3().fromBufferAttribute(normals, b))
        .normalize()
      normals.setXYZ(a, n.x, n.y, n.z)
      normals.setXYZ(b, n.x, n.y, n.z)
    }
    const wind = [],
      cuff = []
    for (let i = 0; i < xyz.length; i += 3) {
      const x = xyz[i],
        y = -xyz[i + 1],
        z = xyz[i + 2]
      // Carry the near sleeve with the blessing, fading into the hanging folds.
      const lift = bell((x - 482) / 43) * bell((y - 236) / 60) * ease(60, 110, z)
      cuff.push(1.8 * lift, 4.7 * lift, 1.4 * lift)
      const drift =
        ease(312, 450, y) * (1 - ease(555, 633, y)) * (0.75 + 0.45 * cos(x * 0.06 - z * 0.023))
      wind.push(drift, drift * 0.28, drift * sin(x * 0.043 + y * 0.015))
    }
    g.morphTargetsRelative = true
    g.morphAttributes.position = [
      new THREE.Float32BufferAttribute(wind, 3),
      new THREE.Float32BufferAttribute(cuff, 3),
    ]
    const material = new THREE.MeshStandardMaterial({
      side: THREE.DoubleSide,
      vertexColors: true,
      roughness: 0.89,
      map: weave(),
    })
    const mesh = new THREE.Mesh(g, material)
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
  return { grid, piping, finish }
}

// Inner tunic. The pleats fan out from the fastening and break against
// the cincture. Below the waist they fall nearly vertically to the feet.
function tunic({ grid, piping }) {
  const stations = [
    // level, centre, radii, amplitude of folds
    [142, 531, 14, 10, 0],
    [150, 531, 36, 25, 0],
    [161, 532, 52, 30, 0],
    [190, 534, 65, 42, 2],
    [224, 536, 60, 46, 4],
    [248, 537, 57, 44, 5],
    [267, 537, 58, 46, 5],
    [278, 538, 54, 47, 4],
    [281, 538, 51, 40, 2],
    [293, 539, 56, 44, 2],
    [309, 540, 63, 49, 3],
    [348, 542, 69, 57, 4],
    [433, 546, 77, 60, 6],
    [524, 549, 84, 66, 7],
    [588, 550, 87, 68, 7],
    [634, 550, 89, 70, 7],
  ]
  function sample(u, v) {
    const [y, c, w, r, d] = interpolate(stations, v * (stations.length - 1))
    const a = (u - 0.5) * 2 * PI
    const b = ease(242, 295, y),
      front = Math.max(0, cos(a))
    const chest = ease(165, 188, y) * (1 - ease(265, 304, y))
    const phase = 17 * a + 1.3 * cos(5 * a) + 0.3 * cos(y * 0.024 + 3 * a)
    const flare = sin(((w * sin(a) - 6) * 0.17 * 128) / Math.max(42, y - 125) + 0.6 * sin(a * 8))
    const pleat =
      ease(148, 185, y) *
      THREE.MathUtils.lerp(sin(phase) + 0.27 * sin(2 * phase), flare, (1 - b) * front ** 3)
    const x = c + (w + d * 0.69 * pleat) * sin(a)
    const tuck = bell((y - 278) / 17) * front
    const down = ease(534, 630, y)
    const slope = bell((x - 541) / 32) * front
    const fall =
      down *
      (19 * bell((x - 550) / 49) * front -
        41 * bell((x - 499) / 32) * front -
        28 * slope -
        5 * sin(a) +
        3 * pleat)
    const z =
      (r + d * pleat) * cos(a) -
      ease(455, 624, y) * (19 - 5 * front + 12 * bell((x - 504) / 26) * front) -
      down * 27 * slope
    const tone =
      2.6 +
      front -
      0.93 * sin(a) +
      pleat * 0.74 +
      chest * 0.59 * bell((x - 543) / 21) -
      2 * bell((y - 282) / 6) -
      chest * (0.35 + 1.35 * bell((x - 550 - (y - 183) * 0.89) / 20)) -
      1.12 * bell((y - 404) / 56) * (1 - front) -
      1.35 * bell((x - 593) / 17) * front -
      1.23 * bell((x - 497) / 16) * front * (1 - down)
    return [
      x,
      y +
        fall +
        tuck * (3 * sin(7 * a) + 2 * cos(10 * a)) +
        9 * bell((x - 536) / 18) * front * (1 - ease(143, 157, y)),
      z,
      tone,
    ]
  }
  grid(sample, 480, 528, 116, 48, true)
  piping((t) => sample(t, 1), 0.86, 144, false)
}

// The upper layer turns over twice at the right hip. Its low front point
// falls between Adam's toes and the Creator's near foot.
function skirt({ grid, piping }) {
  // prettier-ignore
  const fold=cut([
    [
      [467,310,6,3], [476,318,40,2], [485,322,45,3], [488,319,53,4], [496,314,55,2],
      [523,307,55,4], [541,296,54,4], [557,282,54,3], [568,271,52,4], [580,263,50,2],
      [587,255,49,3], [592,251,47,3], [596,254,45,2], [602,263,41,2], [604,276,36,3],
      [608,287,28,1], [611,308,17,1],
    ],
    [
      [460,381,11,3], [468,370,50,5], [480,360,62,3], [486,364,75,5], [498,366,68,4],
      [519,365,73,4], [536,355,72,5], [548,351,68,4], [566,333,71,5], [572,327,63,2],
      [577,316,64,3], [586,305,70,4], [589,298,59,1], [600,284,59,4], [605,277,49,2],
      [610,294,43,3], [621,315,17,2],
    ],
    [
      [458,414,18,5], [471,412,44,4], [480,404,54,3], [488,428,74,5], [497,411,69,4],
      [521,401,70,4], [539,388,71,5], [548,380,68,4], [561,364,72,5], [569,347,66,2],
      [574,356,67,3], [583,348,75,4], [590,323,55,1], [599,298,63,4], [606,321,54,1],
      [614,303,46,4], [632,343,18,2],
    ],
    [
      [467,445,25,2], [468,434,46,4], [477,434,54,4], [488,438,75,5], [505,431,70,4],
      [525,432,72,5], [540,411,78,5], [550,398,72,4], [558,385,76,4], [566,374,68,3],
      [571,390,72,5], [579,381,79,5], [590,350,59,1], [602,334,65,4], [608,351,56,1],
      [618,347,57,4], [641,372,16,3],
    ],
    [
      [459,478,21,3], [464,468,46,5], [473,480,55,4], [483,459,70,4], [501,489,79,5],
      [525,490,82,5], [538,486,74,3], [547,469,75,4], [551,456,77,5], [558,428,68,3],
      [564,437,75,5], [574,432,78,4], [588,411,67,3], [603,400,65,4], [612,414,55,1],
      [621,404,56,4], [645,416,20,3],
    ],
    [
      [449,534,13,4], [459,543,46,5], [470,552,54,4], [478,547,71,5], [497,550,78,5],
      [513,560,79,5], [532,546,73,3], [539,527,76,4], [545,510,82,5], [551,501,75,3],
      [562,489,83,5], [573,487,78,4], [586,462,73,4], [605,451,67,4], [612,467,56,1],
      [623,455,55,4], [647,445,21,3],
    ],
    [
      [449,561,11,5], [457,564,43,5], [469,571,59,4], [483,590,75,5], [497,598,82,4],
      [513,617,83,5], [526,604,75,3], [537,578,78,4], [542,554,84,5], [545,545,81,4],
      [554,533,85,5], [572,519,81,5], [589,510,75,5], [605,489,66,4], [612,488,51,1],
      [625,475,57,4], [648,468,18,3],
    ],
  ])
  function front(u, v) {
    const [x, y, z, q] = fold(u, v)
    const edge = bell((y - 369 + 0.0063 * (x - 497) ** 2) / 10)
    const crease = bell((u - 0.556) / 0.021) * bell((y - 396) / 37)
    const dimple = bell((x - 521) / 9) * bell((y - 400) / 9)
    const bright = bell((x - 511) / 34) * bell((y - 486) / 64)
    const stitch = bell((x - 492 + 0.048 * (y - 392)) / 2.2) * bell((y - 404) / 37)
    const tuck = bell((x - 593 - 0.031 * (y - 350)) / 3) * bell((y - 343) / 51)
    const hook = bell((x - 473) / 13) * bell((y - 442) / 32)
    return [
      x - hook * 7,
      y,
      z - 3 * crease - 2 * dimple - 2 * stitch - 2 * tuck,
      q - edge - 1.15 * crease - dimple * 0.68 + bright * 0.45 - stitch * 0.92 - 1.45 * tuck,
    ]
  }
  grid(front, 246, 239, 80, 30)
  // prettier-ignore
  const hem=[
    [
      [466,602,57,5], [476,604,69,5], [487,608,77,4], [498,611,76,2], [501,603,88,3],
      [511,614,88,5], [520,618,86,4], [527,618,83,3], [533,602,86,5], [540,584,87,4],
      [550,573,90,5], [565,567,87,5], [586,555,79,5], [607,535,66,4], [612,528,54,2],
    ],
    [
      [471,609,58,4], [482,610,63,4], [489,613,71,4], [497,617,66,3], [505,618,76,4],
      [512,620,80,5], [521,625,78,4], [527,634,79,3], [532,635,82,5], [540,622,88,5],
      [548,606,91,5], [563,587,87,5], [585,567,80,4], [603,548,68,4], [612,536,59,3],
    ],
    [
      [466,616,58,4], [473,616,63,3], [481,620,62,4], [492,621,59,3], [503,622,67,4],
      [514,623,65,4], [522,633,66,4], [526,645,68,3], [532,653,66,3], [541,648,75,4],
      [551,632,80,5], [567,610,83,5], [583,581,79,4], [597,552,69,4], [612,537,60,3],
    ],
    [
      [463,618,64,3], [470,622,65,4], [479,623,58,2], [490,625,57,4], [504,626,66,4],
      [516,626,64,4], [523,640,63,4], [527,656,61,3], [530,668,58,2], [541,659,72,4],
      [556,640,79,5], [570,618,84,5], [585,584,80,4], [597,555,70,4], [612,538,61,3],
    ],
  ]
  function lower(u, v) {
    const [x, y, z, q] = interpolate(
      [front((2 + 12 * u) / 16, 1), ...hem.map((row) => interpolate(row, u * (row.length - 1)))],
      v * 4
    )
    // The grassy rise beneath the toes pushes the long point back,
    // under the hanging cloth. Do not let it pass through the bank.
    const slope = ease(513, 525, x) * (1 - ease(548, 573, x)) * ease(597, 668, y)
    return [x, y - 9.8 * slope, z - 74 * slope, q - 0.36 * slope]
  }
  grid(lower, 174, 96, 60, 14)
  piping((t) => lower(t, 1), 0.57, 56)
  piping((t) => lower(0, t), 0.65, 14, false)
  // Narrow reverse of the fold, visible below the lifted right edge.
  // prettier-ignore
  const turn=cut([
    [[611,479,51,2],[614,477,42,1],[619,475,43,2],[625,474,45,3],[629,473,37,2]],
    [[612,488,51,2],[614,490,46,1],[619,493,45,2],[625,494,46,3],[629,492,38,2]],
    [[612,517,51,2],[614,521,48,2],[619,520,47,3],[625,519,46,3],[629,516,38,2]]
  ])
  grid(turn, 26, 40, 14, 8)
  piping((t) => turn(t, 1), 0.68, 16, false)
  // The sides turn in behind the tunic instead of ending on a cut edge.
  for (const side of [0, 1]) {
    const flank = (u, v) => {
      const [x, y, z, q] = front(side, v)
      const sign = side ? 1 : -1
      const span = 28 + 21 * v
      return [
        x + sign * (4 * sin(PI * u) - (side ? 20 : 8) * u * u),
        y - (side ? 21 : 37) * u * v + 5 * sin(u * PI),
        z - span * u,
        q - 0.82 * u + 0.51 * sin(8 * u + v * 2),
      ]
    }
    grid(flank, 56, 208, 12, 30)
    piping((t) => flank(t, 1), 0.71, 14, false)
    piping((t) => front(side ? t / 8 + 0.875 : t / 8, 1), 0.71, 14, false)
  }
}

// A deep swag gathered up from the waist. The doubled edge is rolled
// round the forearm on the left and pinched at the opposite hip.
function gather({ grid, piping }) {
  // prettier-ignore
  const sash=cut([
    [
      [459,295,73,3], [471,295,80,2], [489,291,77,2], [503,297,72,3], [521,289,68,2],
      [548,275,66,4], [569,262,61,4], [586,253,55,4], [594,250,43,2],
    ],
    [
      [461,307,80,4], [476,307,86,3], [490,307,80,3], [504,309,81,4], [521,297,77,3],
      [544,281,74,5], [567,266,70,5], [586,256,61,4], [593,251,49,2],
    ],
    [
      [456,332,91,5], [474,331,100,3], [492,319,88,4], [502,313,86,5], [523,299,82,5],
      [548,283,79,5], [567,276,76,5], [584,265,67,4], [594,252,58,1],
    ],
    [
      [463,344,86,4], [473,337,96,3], [493,326,93,4], [509,324,91,4], [520,323,90,4],
      [548,304,87,5], [566,281,80,5], [580,277,73,4], [596,253,65,4],
    ],
    [
      [472,354,79,3], [481,346,95,3], [490,337,98,5], [508,333,94,5], [526,333,94,5],
      [552,315,91,5], [567,298,84,5], [581,282,77,4], [601,259,64,3],
    ],
    [
      [480,364,76,4], [485,354,92,4], [496,342,94,3], [512,340,89,3], [532,335,90,4],
      [551,325,90,5], [563,313,86,4], [581,295,79,4], [605,266,59,3],
    ],
    [
      [482,369,74,4], [489,370,86,4], [503,369,91,4], [521,365,92,5], [542,357,91,5],
      [555,349,87,5], [568,335,84,4], [586,312,77,4], [605,270,54,3],
    ],
  ])
  function wrap(u, v) {
    const [x, y, z, q] = sash(u, v)
    const crease = bell((u - 0.47) / 0.09) * bell((v - 0.745) / 0.15)
    const tuck = bell((u - 0.33) / 0.17) * bell((v - 0.373) / 0.12)
    const gather = bell((x - 502) / 12) * bell((y - 327) / 13)
    return [
      x,
      y,
      z - 3 * crease - 3 * tuck + 3 * gather,
      q - crease - 0.88 * tuck + 0.42 * gather - 0.76 * bell((y - 294) / 17) * bell((x - 500) / 21),
    ]
  }
  grid(wrap, 169, 82, 40, 26)
  piping((t) => wrap(t, 1), 0.7, 60, false)
  piping((t) => wrap(1, t), 0.69, 24, false)
  // Fold the upper edge back to the girdle on the hidden side. The
  // corner goes under the arm, where the outer layer is tucked up.
  function lining(u, v) {
    const [x, y, z, q] = wrap(u, 0)
    const dart = bell((u - 0.9) / 0.26)
    return [x + (526 - x) * 0.34 * v, y + v * (12 + dart * 4), z - v * (46 - 17 * dart), q - 0.86 * v]
  }
  grid(lining, 166, 42, 40, 7)
  const corner = wrap(1, 0)
  grid(
    (u, v) => {
      const outer = wrap(1, u),
        inner = lining(1, v)
      return [
        outer[0] + inner[0] - corner[0],
        outer[1] + inner[1] - corner[1],
        outer[2] + inner[2] - corner[2],
        outer[3] - v,
      ]
    },
    38,
    40,
    26,
    7
  )
}

// Sleeves, including a shaded return inside each open bell. The axis at
// the opening follows the forearm rather than the fall of the mantle.
function sleeves({ grid, piping }) {
  for (const blessing of [true, false]) {
    // x, y, z, half-width, upper radius, drop below arm
    const sections = blessing
      ? [
          [476, 187, 13, 15, 14, 16],
          [470, 213, 26, 15, 15, 20],
          [461, 236, 41, 16, 17, 21],
          [455, 248, 54, 16, 19, 26],
          [458, 246, 69, 17, 20, 30],
          [463, 244, 79, 18, 21, 30],
          [469, 241, 90, 18, 20, 36],
          [474, 239, 100, 18, 19, 41],
          [481, 237, 108, 18, 18, 47],
          [480, 237, 107, 16, 16, 45],
          [473, 239, 97, 15, 15, 32],
          [454, 247, 60, 11, 10, 11],
        ]
      : [
          [587, 171, -14, 14, 14, 16],
          [597, 195, 5, 15, 17, 18],
          [609, 220, 24, 16, 18, 21],
          [619, 236, 39, 16, 19, 24],
          [630, 255, 59, 19, 20, 26],
          [634, 267, 72, 19, 20, 35],
          [636, 275, 81, 19, 20, 48],
          [638, 281, 89, 19, 18, 56],
          [639, 288, 97, 19, 17, 68],
          [639, 287, 96, 18, 16, 65],
          [637, 281, 88, 17, 15, 46],
          [625, 250, 55, 14, 10, 12],
        ]
    function section(u, t) {
      const [x, y, z, width, top, bottom] = interpolate(sections, t)
      const angle = 2 * PI * u
      const a = sin(angle),
        b = cos(angle)
      const turn = ease(1, 4, t)

      const hang = b * (b < 0 ? bottom : top)
      const pinch =
        bell((t - 5.65 - 0.47 * a) / 0.18) +
        1.35 * bell((t - 6.66 + 0.49 * a) / 0.2) +
        bell((t - 7.35 + 0.15 * a) / 0.12)
      const crease = pinch * (0.5 + 0.5 * b)
      const across = a * (width - 1.25 * crease)
      const xx = x + across * (blessing ? 0.878 : 0.952) + turn * hang * (blessing ? -0.095 : 0.2)
      const yy =
        y -
        hang * turn * (blessing ? 0.98 : b > 0 ? 0.755 : 0.95) +
        (1 - turn) * a * (blessing ? 8 : -9) +
        crease * 1.4
      const zz =
        z -
        (1 - turn) * hang +
        turn * hang * (blessing ? -0.174 : b > 0 ? 0.624 : 0.535) -
        turn * across * (blessing ? 0.478 : 0.306) -
        1.5 * crease
      const tone =
        (blessing ? 4.1 : 3.4) +
        b * 0.67 -
        a * 0.51 -
        2.35 * crease -
        2.55 * ease(8, 9.4, t) -
        0.85 * bell((t - 7.63) / 0.25)
      const cuff = blessing ? 0 : ease(5, 8, t) * (1 - ease(8, 10, t)) * ease(-0.58, 0.22, b)
      // Sweep the loose lining back behind the opposed thumb.
      const fold = blessing
        ? 0
        : ease(5.8, 7.8, t) * (1 - ease(8.1, 10, t)) * ease(0.15, 0.77, a) * (1 - ease(-0.55, 0.15, b))
      return [
        xx + fold * 2,
        yy + cuff * (8 - 3 * a) + fold * 3,
        zz + cuff * 10 - fold * 23,
        tone + 1.04 * ease(8.4, 9.1, t),
      ]
    }
    grid((u, v) => section(u, v * 11), 147, 220, 32, 50, true)
    piping((t) => section(t, 8), 0.8, 48, false)
    piping((t) => section(t, 7.78), 0.35, 48)
  }
}

// The cape is one open surface from the blessing arm around the back
// to the lowered arm. The two selvages meet at the brooch.
function mantle({ grid, piping }) {
  // prettier-ignore
  const pattern=cut([
    [
      [537,149,16,3], [526,144,16,3], [519,138,14,3], [514,134,10,3], [511,131,8,3],
      [510,128,5,3], [511,127,-6,3], [516,125,-12,2], [521,124,-14,2], [526,124,-16,2],
      [533,124,-17,2], [539,124,-15,2], [545,125,-10,2], [549,126,-5,2], [550,128,0,2],
      [549,131,8,2], [546,136,12,3], [543,144,15,3], [537,149,16,2],
    ],
    [
      [540,161,46,2], [527,154,43,3], [513,146,38,3], [500,138,31,3], [495,136,24,3],
      [490,134,11,3], [491,134,-8,3], [498,134,-20,3], [510,131,-30,3], [527,130,-32,3],
      [544,128,-31,3], [554,127,-24,2], [564,128,-14,2], [568,129,-4,1], [565,132,13,2],
      [560,138,26,2], [555,146,35,3], [549,155,41,3], [540,161,46,2],
    ],
    [
      [540,177,53,3], [527,172,51,4], [509,163,48,4], [492,154,43,4], [478,146,34,4],
      [474,142,14,3], [477,141,-11,3], [486,142,-30,3], [508,141,-42,3], [528,141,-43,3],
      [551,139,-44,3], [571,136,-35,2], [578,135,-22,2], [582,136,-6,1], [579,142,19,2],
      [569,155,35,3], [561,172,47,2], [555,178,52,4], [543,177,54,2],
    ],
    [
      [533,193,57,4], [520,192,56,4], [499,185,52,5], [482,177,48,5], [466,168,36,5],
      [462,159,12,4], [468,155,-16,3], [484,161,-41,3], [507,162,-47,4], [530,158,-47,3],
      [555,158,-49,3], [581,153,-44,3], [595,149,-30,2], [600,152,-5,1], [593,166,23,3],
      [588,185,39,3], [581,190,46,2], [571,192,53,3], [555,193,56,3],
    ],
    [
      [514,214,69,4], [498,209,69,4], [482,207,64,5], [465,200,56,5], [455,195,42,5],
      [453,188,17,4], [458,185,-16,4], [481,188,-48,4], [506,191,-54,3], [531,187,-52,3],
      [560,182,-56,3], [587,177,-51,3], [604,173,-34,2], [611,173,-3,1], [606,191,27,3],
      [600,202,40,3], [594,205,45,2], [584,208,53,3], [572,214,57,3],
    ],
    [
      [465,226,127,5], [459,224,116,5], [451,217,108,5], [444,218,76,5], [441,226,51,5],
      [446,222,27,4], [450,216,-13,4], [476,220,-49,3], [509,222,-59,4], [532,219,-53,3],
      [562,216,-61,3], [591,207,-47,3], [616,201,-36,2], [630,202,0,1], [629,208,29,2],
      [619,215,38,2], [615,217,42,1], [602,224,53,4], [593,234,58,3],
    ],
    [
      [467,265,131,5], [461,270,123,4], [454,268,110,5], [441,269,92,5], [432,258,65,4],
      [438,252,35,4], [444,253,-8,3], [473,258,-50,3], [508,255,-63,4], [533,257,-54,3],
      [568,250,-65,3], [598,245,-50,3], [623,236,-36,1], [644,224,1,1], [644,227,32,2],
      [632,230,42,2], [627,236,49,1], [619,243,55,4], [612,250,61,3],
    ],
    [
      [469,315,126,5], [462,311,109,4], [459,304,103,5], [449,291,89,4], [434,277,68,3],
      [433,276,39,4], [439,286,-9,3], [467,294,-47,3], [507,299,-65,4], [536,292,-58,3],
      [573,297,-70,3], [607,290,-54,3], [638,275,-33,1], [652,236,10,1], [657,253,36,2],
      [656,255,49,2], [644,256,57,2], [637,262,65,4], [632,267,67,3],
    ],
    [
      [474,350,104,4], [456,333,106,5], [454,342,98,4], [446,317,89,4], [439,312,65,4],
      [439,311,34,3], [449,333,-7,3], [468,344,-45,3], [506,353,-70,4], [540,339,-63,3],
      [576,351,-71,3], [615,334,-57,3], [647,312,-20,2], [653,258,18,1], [661,267,43,2],
      [661,272,54,1], [658,279,65,2], [655,282,81,3], [646,285,87,3],
    ],
    [
      [482,369,82,4], [463,349,83,3], [456,360,80,5], [450,364,68,4], [447,363,48,4],
      [453,374,29,2], [463,387,-5,2], [478,401,-49,3], [503,397,-73,4], [541,409,-65,3],
      [580,412,-74,3], [626,412,-58,3], [661,375,-14,2], [661,323,35,1], [665,303,58,1],
      [665,299,70,1], [663,298,77,2], [659,300,85,2], [656,300,89,2],
    ],
  ])
  function sample(u, v) {
    const [x, y, z, q] = pattern(u, v)
    const back = ease(0.29, 0.39, u) * (1 - ease(0.61, 0.72, u)) * ease(0.22, 0.87, v)
    const pleat = sin(u * 154 - 2.3 * v + 0.85 * sin(48 * u + 3 * v)) + 0.31 * cos(u * 222 + 3 * v)
    const lapel = ease(0.7, 0.8, u) * ease(0.13, 0.34, v) * (1 - ease(0.82, 1, v))
    const crease = bell((u - 0.88) / 0.029) + 0.56 * bell((u - 0.76) / 0.028)
    const shroud = bell((x - 481) / 35) * bell((y - 230) / 35)
    const raised = bell((x - 479) / 21) * bell((y - 218) / 18) * ease(75, 97, z)
    const reach = ease(0.62, 0.84, u) * ease(0.37, 0.64, v)
    const collar = bell((y - 147) / 34) * (1 - ease(-29, 0, z))
    const shoulder = bell((x - 477) / 28) * bell((y - 170) / 42)
    const slash = bell((y - 155 - 0.643 * (x - 540)) / 3.7) * ease(542, 572, x) * ease(15, 45, z)
    const high = bell((y - 161 - 0.643 * (x - 540)) / 3.8) * ease(542, 572, x) * ease(15, 45, z)
    const neck = bell((x - 536) / 25) * bell((y - 162) / 18)
    const blessing = bell((x - 466) / 21) * bell((y - 260) / 37) * ease(107, 125, z)
    return [
      x + reach * 2 + blessing * 10,
      y - raised * 7,
      z -
        pleat * back * 7 -
        lapel * crease * 4 +
        shroud * 4 +
        reach * 38 -
        collar * 15 -
        1.7 * slash +
        high +
        blessing * 5,
      q +
        back * pleat * 0.82 -
        lapel * crease * 0.74 -
        shroud * 0.58 +
        0.58 * shoulder -
        1.03 * slash +
        0.35 * high -
        1.13 * neck,
    ]
  }
  grid(sample, 560, 297, 110, 38)
  for (const side of [0, 1]) {
    piping((t) => sample(side, t), 0.92, 56, false)
    piping(
      (t) => {
        const [x, y, z, q] = sample(side, t)
        return [x, y, z + 0.78, q]
      },
      0.38,
      56
    )
  }
  piping((t) => sample(t, 1), 0.84, 100, false)
}

function clasp() {
  const group = new THREE.Group()
  group.name = 'Brooch'
  group.position.set(540, -161, 49)
  group.rotation.set(-0.41, -0.24, 0.22)
  group.scale.set(0.94, 1.06, 0.85)
  const metal = new THREE.MeshStandardMaterial({ color: 0xad762c, roughness: 0.36, metalness: 0.48 })
  const bronze = new THREE.MeshStandardMaterial({ color: 0x623506, roughness: 0.39, metalness: 0.34 })
  const gleam = new THREE.MeshStandardMaterial({ color: 0xffe597, roughness: 0.22, metalness: 0.12 })
  const add = (geometry, material, z) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.z = z
    group.add(mesh)
    return mesh
  }
  add(new THREE.CylinderGeometry(9.5, 10, 4, 36), bronze, 1).rotation.x = PI / 2
  add(new THREE.TorusGeometry(9.62, 0.51, 8, 40), metal, 1.52)
  add(new THREE.TorusGeometry(8.1, 1.04, 10, 40), metal, 3.2)
  add(new THREE.TorusGeometry(5.5, 0.6, 8, 36), metal, 3.7)
  add(new THREE.SphereGeometry(5.12, 28, 16), bronze, 3.4).scale.z = 0.66
  for (const r of [8.1, 5.42]) {
    add(new THREE.TorusGeometry(r, 0.37, 6, 20, 1.23), gleam, r > 7 ? 4.15 : 4.31).rotation.z = PI * 1.02
    add(new THREE.TorusGeometry(r, 0.24, 6, 15, 0.74), gleam, r > 7 ? 4.15 : 4.31).rotation.z = -0.31
  }
  return group
}

export function vestment(lite = false) {
  const group = new THREE.Group()
  group.name = 'Vestment'
  const fabric = cloth(lite)
  tunic(fabric)
  skirt(fabric)
  gather(fabric)
  sleeves(fabric)
  mantle(fabric)
  const robe = fabric.finish()
  robe.name = 'Tunic and mantle'
  group.add(robe, clasp())
  group.userData.update = (t) => {
    robe.morphTargetInfluences[1] = blessing(t)
    robe.morphTargetInfluences[0] = 0.79 * sin(1.18 * t) + 0.21 * sin(0.74 * t)
  }
  return group
}
