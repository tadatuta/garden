import * as T from 'three'
import { Model } from './art.js'
import { X, Z } from './map.js'
import { rings, sweep } from './sculpt.js'
import { roseStem } from './scenes/crystal.js'
import { clamp, color } from '../paint.js'

const u = 610
const v = 322
const pale = 0xdba79b
const rim = 0xe3bc9f
const rose = 0xc8877f
const clay = 0xa65650
const deep = 0x712b32
const ivory = 0xece0bd
const { smoothstep } = T.MathUtils

function stone(shadow, light, span = 4) {
  const a = color(shadow),
    b = color(light),
    dye = color(shadow)
  return (x, y, z) => {
    const seam = Math.sin(2.1 * x + 1.37 * y + 0.66 * Math.sin(4.8 * z))
    const brush = Math.cos(13 * x + 4.2 * z - 2.7 * y + Math.sin(7.1 * y))
    return dye.copy(a).lerp(b, clamp(0.46 + z / (3 * span) + 0.096 * seam + 0.045 * brush))
  }
}

function outline(points) {
  const s = new T.Shape()
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  s.closePath()
  return s
}

function slab(m, shape, depth, z, pigment, bevel = 0.044) {
  const g = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: m.world.cpu ? 1 : 2,
    steps: 1,
    curveSegments: m.world.cpu ? 8 : 16,
  })
  g.translate(0, 0, z)
  g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
  return m.ink(g, pigment)
}

// Sample the tapered sections of buds and calcareous folds in their local
// frames. Near the tips, a narrow end section keeps each seam continuous.
function flesh(m, rows, pigment, sides = 24, axis = [0, 0, 1]) {
  const course = new T.CatmullRomCurve3(rows.map(([x, y, z]) => new T.Vector3(x, y, z)))
  const radii = new T.SplineCurve(rows.map((p) => new T.Vector2(p[3], p[4])))
  const n = (rows.length - 1) * (m.world.cpu ? 3 : 5)
  const sections = Array.from({ length: n + 1 }, (_, i) => {
    const k = i / n
    const { x, y } = radii.getPoint(k)
    return [...course.getPoint(k).toArray(), Math.max(0.008, x), Math.max(0.008, y)]
  })
  return sweep(m, sections, pigment, m.world.cpu ? Math.ceil(sides * 0.62) : sides, axis)
}

function gateShape(x, half, foot, jamb, head, left, right, top, taper = 0) {
  const s = new T.Shape()
  s.moveTo(left, foot)
  s.lineTo(x - half, foot)
  s.lineTo(x - half, jamb)
  s.bezierCurveTo(x - half, head - 0.16, x - half * 0.39, head, x, head)
  s.bezierCurveTo(x + half * 0.45, head, x + half, head - 0.24, x + half, jamb)
  s.lineTo(x + half, foot)
  s.lineTo(right, foot)
  s.lineTo(right, top - taper)
  if (taper) {
    s.bezierCurveTo(
      right - 0.17 * taper,
      top - 0.66 * taper,
      x + 0.89 * taper,
      top,
      x + 0.23 * taper,
      top
    )
    s.bezierCurveTo(
      x - 0.67 * taper,
      top,
      left + 0.15 * taper,
      top - 0.16 * taper,
      left,
      top - 0.73 * taper
    )
  } else {
    s.lineTo(left, top)
  }
  s.closePath()
  return s
}

function undercroft(m) {
  // Separate the climbing formations at the corners from the two gate
  // panels. The entire passage below the tube is open through both walls.
  const stoneBack = stone(deep, rose),
    stoneFace = stone(rose, 0xe8bdb2)
  for (const [side, rows] of [
    [
      -1,
      [
        [-3.2, -0.82, 1.84, 2.18, 1.6],
        [-3.09, 0.05, 1.84, 1.85, 1.36],
        [-2.91, 2.38, 1.88, 1.36, 1.1],
        [-2.67, 4.83, 1.94, 0.91, 0.88],
        [-2.45, 6.98, 2.69, 0.59, 0.59],
        [-2.24, 7.69, 2.8, 0.23, 0.29],
        [-2.16, 8.13, 2.85, 0.016, 0.019],
      ],
    ],
    [
      1,
      [
        [3.71, -0.83, 1.78, 2.1, 1.59],
        [3.62, 0.09, 1.83, 1.72, 1.42],
        [3.48, 2.53, 1.83, 1.22, 1.1],
        [3.57, 4.51, 1.94, 0.81, 0.81],
        [3.67, 5.79, 2.56, 0.56, 0.58],
        [3.52, 6.68, 2.73, 0.34, 0.36],
        [3.4, 7.06, 2.78, 0.012, 0.022],
      ],
    ],
  ]) {
    flesh(m, rows, stoneFace)
    const [x, y, z] = rows.at(-1)
    m.oval([x, y + 0.12, z], [0.178, 0.17, 0.175], stone(0x6e9898, 0xc3cebc), [], 24)
    m.lathe(
      [x, y + 0.24, z],
      [
        [0, -0.014],
        [0.132, 0.006],
        [0.11, 0.091],
        [0.049, 0.199],
        [0, 0.378],
      ],
      stone(0x192e2e, 0x547575),
      23
    )
    const back = [
      [3 * side, -0.81, -1.84, 1.72, 1.56],
      [3 * side, 0.23, -1.84, 1.41, 1.35],
      [(3.18 - 0.12 * side) * side, 3.94, -1.89, 1.06, 1.05],
      [(3.65 - 0.06 * side) * side, 7.44, -1.83, 0.77, 0.71],
      [(3.22 - 0.09 * side) * side, 9.19, -1.39, 0.02, 0.021],
    ]
    flesh(m, back, stoneBack)
    // Preserve the collision footprints beside the open gates.
    for (const z of [-1.84, 1.84]) m.world.block(X(u) + 3 * side, Z(v) + z, 1.04)
  }

  slab(m, gateShape(0.62, 1.19, -0.68, 2.48, 3.82, -4.06, 4.52, 6.72), 0.47, 0.22, stoneBack)
  slab(
    m,
    gateShape(0.48, 1.32, -0.68, 2.27, 3.54, -4.02, 4.34, 7.64, 1.04),
    0.43,
    -2.21,
    stone(0x793837, 0xbc7567)
  )
  const portal = [
    [-0.57, -0.19, 0.72],
    [-0.57, 2.48, 0.72],
    [-0.35, 3.27, 0.72],
    [0.13, 3.67, 0.72],
    [0.62, 3.82, 0.72],
    [1.21, 3.61, 0.72],
    [1.68, 3.06, 0.72],
    [1.81, 2.48, 0.72],
    [1.81, -0.19, 0.72],
  ]
  m.curl(portal, [0.075, 0.059, 0.088], stone(0x954747, 0xcc8f7e), 49, 10)
  // The headers above the side passages connect the piers, leaving
  // more than a standing person's height at either approach.
  for (const x of [-3.64, 3.67]) {
    flesh(
      m,
      [
        [x, 4.16, -1.98, 0.34, 0.42],
        [x, 5.7, -1.1, 0.55, 0.54],
        [x, 5.91, 0.54, 0.55, 0.51],
        [x, 4.61, 1.89, 0.31, 0.33],
      ],
      stoneBack,
      16,
      [1, 0, 0]
    )
  }
}

function galleries(m) {
  const wall = stone(clay, rose)
  // Floor and sharp perimeter of the occupied terrace, behind the sloping
  // mineral plate. The opening appears between the plate and the upper deck.
  slab(
    m,
    outline([
      [-3.23, -1.23],
      [-2.66, -1.92],
      [2.71, -2],
      [3.26, -1.49],
      [3.43, 0.29],
      [2.94, 1.76],
      [-2.82, 1.8],
      [-3.47, 0.61],
    ]),
    0.26,
    0,
    stone(0xa3635b, 0xdca48f),
    0.055
  )
    .rotateX(-Math.PI / 2)
    .translate(0, 8.77, 0)
  // The shallow parapet has its own, gentler slope above the mineral
  // face. Both sitters turn their feet in towards the gallery floor.
  slab(
    m,
    outline([
      [-2.36, 9.59],
      [3.54, 8.01],
      [3.54, 9.16],
      [-2.36, 10.04],
    ]),
    0.51,
    1.82,
    stone(rose, pale)
  )
  m.rod([-2.36, 10.04, 2.34], [3.54, 9.16, 2.34], 0.045, 0.045, rim, 12)
  const front = [
    [-2.36, 9.59],
    [5.21, 7.57],
    [4.03, 5.5],
    [-3.92, 7.06],
  ]
  slab(m, outline(front), 0.47, 1.89, stone(0xbe7f78, 0xd7a295), 0.088)
  const [a, b, c] = [
    [-3.92, 7.12, 2.406],
    [-2.34, 9.59, 2.406],
    [5.18, 7.59, 2.395],
  ]
  m.rod(a, b, 0.07, 0.066, stone(0xbb8678, rim), 12)
  m.rod(b, c, 0.066, 0.051, stone(0xbb8678, rim), 12)
  m.oval(b, [0.066, 0.066, 0.066], rim, [], 12)
  const seam = new T.Shape()
  seam.moveTo(0.34, 8.53)
  seam.bezierCurveTo(-0.25, 8.75, -0.38, 8.31, -0.55, 7.84)
  seam.bezierCurveTo(-0.72, 7.31, -0.36, 6.82, 0.16, 6.7)
  seam.lineTo(4.8, 6.54)
  seam.lineTo(5.28, 7.48)
  seam.closePath()
  slab(m, seam, 0.034, 2.438, stone(0xbd8f83, 0xcfa395), 0.029)
  // Mineral veins on the inset light face. They are hairline seams,
  // unlike the blue glazed tubes below it.
  for (const points of [
    [
      [0.4, 8.41],
      [0.71, 7.92],
      [1.2, 7.8],
      [1.57, 7.43],
      [1.76, 6.75],
    ],
    [
      [2.27, 8.04],
      [1.82, 7.96],
      [1.53, 7.6],
      [1.57, 7.43],
    ],
    [
      [-0.23, 7.21],
      [0.4, 7.43],
      [0.71, 7.92],
    ],
    [
      [2.71, 6.69],
      [3.02, 7.27],
      [3.47, 7.32],
      [3.92, 7.73],
    ],
    [
      [3.47, 7.32],
      [3.68, 6.92],
      [4.08, 6.66],
    ],
  ]) {
    m.curl(
      points.map(([x, y]) => [x, y, 2.475]),
      [0.005, 0.014, 0.005],
      0x91a3a0,
      19,
      5
    )
  }

  const back = gateShape(0.27, 0.91, 8.9, 9.6, 10.37, -3.27, 3.31, 11.36, 1.58)
  slab(m, back, 0.44, -2.43, wall)
  for (const [x, z, width] of [
    [-3.17, -0.65, 0.72],
    [2.67, -0.76, 0.83],
    [2.33, 1.23, 0.61],
  ]) {
    flesh(
      m,
      [
        [x, 8.76, z, width, width],
        [0.95 * x, 10.05, z, width * 0.89, width * 0.83],
        [0.83 * x, 11.33, z, width * 0.73, width * 0.69],
      ],
      wall,
      22
    )
  }
  // Dark interior stays open behind the curved overhanging upper sill.
  m.lathe(
    [0.04, 0, -0.3],
    [
      [0, 10.87],
      [1.56, 10.85],
      [2.73, 10.97],
      [2.98, 11.11],
      [2.97, 11.24],
      [2.53, 11.41],
      [1.37, 11.52],
      [0, 11.59],
    ],
    stone(0xc3897c, 0xdda894),
    52
  )
  m.box([-0.26, 10.02, -0.39], [0.13, 2.12, 0.18], stone(0x95676b, 0xbc9d9c))
  m.box([0.4, 10.01, -0.38], [0.09, 2.12, 0.13], stone(0x987a80, 0xcfb5b1))

  // The pale sleeve is open at its mouth, with a floor and a darker wall
  // inside. It grows downward from the small aperture in the upper room.
  const collar = m.lathe(
    [0, 0, 0],
    [
      [0.49, 0.7],
      [0.54, 0.6],
      [0.62, 0.4],
      [0.65, 0.12],
      [0.58, 0],
      [0.437, 0],
      [0.446, 0.2],
      [0.428, 0.54],
      [0.29, 0.7],
    ],
    stone(0xa86161, pale),
    30
  )
  collar.rotateX(-1.16).rotateZ(-0.21).translate(0.39, 12.06, 1.61)
  slab(
    m,
    gateShape(-0.07, 0.8, 11.58, 12.91, 14.03, -1.67, 1.73, 15.54, 1.65),
    0.58,
    -1.66,
    stone(deep, clay)
  )
  m.box([-0.12, 11.78, -0.27], [2.74, 0.17, 2.34], stone(clay, rose))
  // Continue both jambs into the lip of the crown. Seen from the river
  // the rear wall reads as a thick split casing around the opening.
  for (const side of [-1, 1]) {
    const outer = side < 0 ? 1.93 : 1.71
    flesh(
      m,
      [
        [outer * side, 10.82, -1.49, 0.22, 0.24],
        [(outer - 0.11) * side, 11.93, -1.52, 0.54, 0.53],
        [(outer - 0.52) * side, 13.16, -1.55, 0.52, 0.43],
        [0.96 * side, 14.42, -1.34, 0.38, 0.39],
        [0.37 * side, 15.43, -0.62, 0.27, 0.24],
        [0.21 * side, 15.78, -0.39, 0.04, 0.04],
      ],
      stone(0x913f40, 0xc28174),
      23
    )
  }
}

function folds(m) {
  // The left lobe is rounded and cool. Its right partner is wider,
  // keeled, and curls outward into the thin olive-red end of the skirt.
  flesh(
    m,
    [
      [-2.72, 9.13, 1.7, 0.028, 0.042],
      [-2.72, 9.68, 1.51, 0.76, 0.53],
      [-2.33, 11.3, 1.23, 0.9, 0.67],
      [-1.53, 12.85, 0.9, 0.84, 0.54],
      [-0.92, 14.51, 0.41, 0.56, 0.4],
      [-0.43, 15.83, 0.08, 0.18, 0.19],
    ],
    stone(0xb47e7c, 0xdcc4b5),
    34
  )
  const edge = [
    [0.69, 15.58, 0.52, 0.024, 0.031],
    [1.05, 15.1, 0.55, 0.55, 0.33],
    [1.49, 13.77, 0.9, 0.82, 0.43],
    [2.15, 12.35, 1.13, 0.94, 0.47],
    [2.8, 11.0, 1.42, 0.67, 0.36],
    [3.47, 9.76, 1.51, 0.29, 0.19],
    [4.09, 9.02, 1.4, 0.093, 0.09],
    [5.04, 9.21, 1.24, 0.008, 0.009],
  ]
  const skirt = stone(0xa56362, 0xe3b9a8),
    turn = color(0x5e4d38)
  flesh(m, edge, (x, y, z) => skirt(x, y, z).lerp(turn, 0.81 * smoothstep(x, 3.24, 4.59)), 36)
  m.curl(
    [
      [0.76, 15.35, 0.7],
      [0.96, 14.39, 0.91],
      [1.42, 13.4, 1.35],
      [2.22, 12.3, 1.55],
      [2.82, 12.12, 1.51],
    ],
    [0.043, 0.071, 0.082, 0.068, 0.006],
    stone(0xb57770, 0xeab9a5),
    47,
    9
  )
  const welt = [
    [0.7, 15.33, 0.53],
    [0.89, 14.34, 0.95],
    [1.12, 13.11, 1.19],
    [1.76, 11.95, 1.48],
    [2.76, 10.68, 1.68],
    [3.43, 9.74, 1.62],
  ]
  const bound = m.curl(welt, [0.036, 0.047, 0.032, 0.014], stone(clay, rim), 49, 8)
  const path = bound.parameters.path
  const dots = m.world.cpu ? 14 : 23
  for (let i = 0; i < dots; i++) {
    const p = path.getPointAt((i + 0.5) / dots)
    const r = 0.025 + 0.012 * Math.cos(i * 2.7)
    m.oval([p.x + 0.014, p.y, p.z + 0.034], [r, 1.31 * r, 0.85 * r], ivory, [], 7)
  }

  // Long right horn with a finer septum descending from its far edge.
  flesh(
    m,
    [
      [1.77, 13.93, 0.28, 0.35, 0.3],
      [2.33, 14.81, 0.37, 0.44, 0.3],
      [3.16, 15.71, 0.58, 0.35, 0.232],
      [4.14, 16.61, 0.73, 0.272, 0.2],
      [5.22, 17.45, 0.68, 0.166, 0.135],
      [6.08, 17.93, 0.47, 0.05, 0.049],
      [6.45, 17.82, 0.43, 0.008, 0.008],
    ],
    stone(clay, rose),
    28
  )
  m.curl(
    [
      [5.685, 17.71, 0.554],
      [5.26, 17.19, 0.63],
      [4.99, 16.38, 0.59],
      [5.29, 15.89, 0.42],
    ],
    [0.068, 0.052, 0.022, 0.007],
    stone(clay, pale),
    24,
    8
  )
  m.curl(
    [
      [2.01, 14.12, 0.53],
      [2.91, 15.52, 0.76],
      [4.2, 16.71, 0.91],
      [5.64, 17.69, 0.69],
    ],
    [0.049, 0.065, 0.045, 0.008],
    stone(rose, rim),
    39,
    9
  )

  // Thin independent left buttress, including the undercut of the
  // pale cap and the darker thorn beside it.
  flesh(
    m,
    [
      [-3.51, 9.65, 0.73, 0.22, 0.27],
      [-2.35, 11.3, 0.51, 0.62, 0.56],
      [-2.16, 12.62, 0.53, 0.53, 0.46],
      [-2.28, 14.36, 0.48, 0.36, 0.35],
      [-2.21, 15.88, 0.46, 0.32, 0.32],
      [-2.18, 16.18, 0.46, 0.24, 0.24],
    ],
    stone(0x985756, 0xe2b6a7),
    29
  )
  m.lathe(
    [-2.21, 0, 0.47],
    [
      [0.2, 15.77],
      [0.52, 15.74],
      [0.678, 15.82],
      [0.69, 15.91],
      [0.61, 16.16],
      [0.49, 16.4],
      [0.35, 16.6],
      [0.12, 16.66],
      [0, 16.651],
    ],
    stone(0xa26460, 0xdfb8a7),
    36
  )
  flesh(
    m,
    [
      [-3.11, 10.23, -0.13, 0.18, 0.2],
      [-3.03, 12.12, -0.17, 0.39, 0.29],
      [-3.14, 13.17, -0.12, 0.27, 0.25],
      [-3.38, 14.62, -0.09, 0.07, 0.08],
      [-3.39, 16.04, -0.07, 0.021, 0.019],
    ],
    stone(0x54272b, 0x9b5146),
    19
  )
  m.oval([-3.39, 16.07, -0.07], [0.068, 0.105, 0.06], stone(0x936359, rim), [], 12)

  flesh(
    m,
    [
      [-4.74, 6.1, 0.36, 0.34, 0.47],
      [-4.55, 7.02, 0.56, 0.58, 0.69],
      [-4.72, 8.22, 0.77, 0.85, 0.78],
      [-4.58, 9.29, 0.64, 0.87, 0.63],
      [-4.09, 10.08, 0.14, 0.57, 0.56],
      [-3.66, 10.27, 0.06, 0.043, 0.045],
    ],
    stone(0x9a514a, 0xca867e),
    26
  )
  const filaments = [
    [
      [-4.92, 9.63, 0.58],
      [-5.64, 10.51, 0.67],
      [-5.57, 11.56, 0.62],
      [-4.8, 11.75, 0.58],
      [-4.26, 11.07, 0.51],
      [-4.38, 10.47, 0.43],
    ],
    [
      [-4.99, 9.09, 0.81],
      [-5.51, 8.43, 0.93],
      [-6.06, 8.18, 0.89],
      [-6.15, 8.59, 0.83],
      [-5.82, 8.71, 0.79],
    ],
  ]
  for (const spine of filaments)
    m.curl(spine, [0.136, 0.099, 0.055, 0.011], stone(0x662f2e, 0xbd7868), 47, 10)
  for (const [x, y, z, bend] of [
    [-4.83, 9.52, 1.29, 0.32],
    [-4.48, 9.85, 1.18, 0.26],
    [-4.23, 9.49, 1.27, -0.31],
    [-3.98, 9.76, 1.13, -0.2],
    [-5.2, 9.01, 1.25, -0.48],
  ]) {
    m.oval([x, y, z], [0.068, 0.19, 0.021], 0x4e3a2c, [0, 0, bend], 16)
  }
}

function crown(m) {
  const pigment = stone(0xa75853, pale, 3)
  // Three separated, curved husk lobes frame the live trunk. The sides
  // and the undersides read as the same shell, even when the cup is empty.
  for (const [angle, reach, height, width] of [
    [-0.76, 0.83, 17.84, 0.73],
    [0.87, 0.94, 17.66, 0.71],
    [2.98, 0.82, 17.7, 0.64],
  ]) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const rows = [
      [15.42, 0.19, 0.065, 0.075],
      [15.74, 0.45, 0.36, 0.21],
      [16.21, reach * 0.97, (0.59 * width) / 0.73, 0.27],
      [16.76, reach * 1.22, width, 0.23],
      [17.22, reach * 1.25, width * 0.79, 0.171],
      [height - 0.2, reach * 1.16, width * 0.42, 0.096],
      [height, reach * 1.1, 0.009, 0.011],
    ]
    const traversal = new T.CatmullRomCurve3(rows.map(([y, r, w]) => new T.Vector3(y, r, w)))
    const depth = new T.SplineCurve(rows.map(([y, , , d]) => new T.Vector2(y, d)))
    const station = (f, t) => {
      const { x: y, y: r, z: w } = traversal.getPoint(f)
      const d = depth.getPoint(f).y
      const across = w * Math.sin(t)
      const out = r + d * Math.cos(t) - 0.11 * across ** 2
      return [out * s + c * across, y - 0.22 * across ** 2, c * out - s * across]
    }
    const rhythm = m.world.cpu ? 19 : 29
    const sections = m.world.cpu ? 24 : 40
    rings(
      m,
      sections,
      rhythm,
      (i, t) => station(i / (sections - 1), t),
      (x, y, z) => {
        const tone = 0.13 * Math.sin(y * 16 + 9.5 * (c * x - s * z))
        return pigment(x, y, z)
          .clone()
          .multiplyScalar(0.98 + tone)
      }
    )
    for (let i = 0; i < 5; i++) {
      const count = i < 1 || i > 3 ? 5 : 7
      for (let k = 0; k < count; k++) {
        const f = 0.33 + 0.127 * i + 0.019 * Math.sin(k * 2.7 + i)
        const t = (k - (count - 1) * 0.5) * 0.39 + 0.11 * Math.cos(i * 2.09)
        const p = new T.Vector3(...station(f, t))
        const normal = new T.Vector3(s, 0, c)
          .multiplyScalar(Math.cos(t))
          .addScaledVector(new T.Vector3(c, 0, -s), Math.sin(t))
          .normalize()
        const length = 0.146 + 0.16 * smoothstep(Math.abs(t), 0.27, 1.19) + 0.039 * Math.sin(k + 2 * i)
        const root = p.clone().addScaledVector(normal, -0.052)
        const tip = p.clone().addScaledVector(normal, length * 0.89)
        tip.y += length * 0.87
        const middle = root.clone().lerp(tip, 0.57)
        middle.y += 0.04
        m.curl(
          [root.toArray(), middle.toArray(), tip.toArray()],
          [0.043, 0.035, 0.002],
          k % 3 ? deep : clay,
          11,
          8
        )
      }
    }
  }
  // A low front fold closes the gap below the small face in the cup.
  flesh(
    m,
    [
      [0, 15.64, 0.43, 0.08, 0.063],
      [0, 16.1, 0.735, 0.49, 0.134],
      [0.02, 16.68, 0.895, 0.575, 0.126],
      [0.06, 16.976, 0.964, 0.404, 0.059],
      [0.079, 17.054, 0.99, 0.011, 0.009],
    ],
    pigment
  )
  // The arch retains the original section at the two foot contacts.
  // Its thick stalk follows the taper out of the rose husk.
  flesh(
    m,
    [
      [-0.49, 13.42, 0.04, 0.46, 0.43],
      [0.02, 14.92, 0.04, 0.42, 0.36],
      [0.02, 16.87, 0.03, 0.288, 0.25],
      [0.14, 18.33, 0.03, 0.167, 0.141],
      [-0.045, 19.97, 0.03, 0.063, 0.065],
    ],
    stone(clay, pale),
    24
  )
  const dark = color(0x883f40),
    blush = color(0xe2a698)
  m.curl(
    roseStem,
    [0.15, 0.102, 0.068, 0.049, 0.018],
    (x, y, z) => dark.clone().lerp(blush, clamp(0.44 + 1.76 * z + 0.13 * Math.sin(x * 12 + y * 4))),
    108,
    16
  )
}

function tubes(m) {
  // Thin glass with open rims and a broad refracted stroke. The stone
  // around each socket remains opaque and supports its entire tube.
  const mat = new T.MeshBasicMaterial({
    vertexColors: true,
    opacity: 0.32,
    transparent: true,
    depthWrite: false,
  })
  const joints = [
    [[-3.55, 4.78, 2.01], [5.51, 4.78, 1.83], 0.24],
    [[-4.14, 2.93, 3.01], [-1.7, 2.34, 3.18], 0.268],
  ]
  for (const [a, b, r] of joints) {
    const first = new T.Vector3(...a)
    const last = new T.Vector3(...b)
    const dir = last.clone().sub(first)
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize())
    const wall = new T.CylinderGeometry(r, r, dir.length(), m.world.cpu ? 16 : 28, 1, true)
    wall.applyQuaternion(q).translate(...first.clone().lerp(last, 0.5))
    m.ink(wall, 0xadcacc)
    for (const end of [first, last]) {
      const lip = new T.TorusGeometry(r, 0.024, m.world.cpu ? 4 : 6, m.world.cpu ? 16 : 28)
      lip
        .rotateX(-Math.PI / 2)
        .applyQuaternion(q)
        .translate(...end)
      m.ink(lip, 0xb4c9c3)
    }
    for (const phi of [0.65, 1.72, 4.65]) {
      const delta = new T.Vector3(r * Math.cos(phi), 0, r * Math.sin(phi)).applyQuaternion(q)
      m.rod(
        first.clone().add(delta).toArray(),
        last.clone().add(delta).toArray(),
        0.011,
        0.009,
        phi < 1 ? 0xe3d5bb : 0xadd0c7,
        6
      )
    }
  }
  const o = m.place(1, 0, 0, 0)
  o.material = mat
}

export function vault(w) {
  const m = new Model(w, u, v, 'Полый розовый дворец')
  undercroft(m)
  galleries(m)
  folds(m)
  crown(m)
  const palace = m.place(1, 0, 0, 0)
  tubes(new Model(w, u, v, 'Стеклянные трубы розового дворца'))
  return palace
}
