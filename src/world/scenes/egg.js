import { PlaneGeometry, Vector3, CatmullRomCurve3 } from 'three'
import { Model, ink, cream } from '../art.js'
import { color } from '../../paint.js'

// The dark abdomen points down to the left of the blue flower. Use the insect's
// long axis as the hinge, and trace both lobes in pixels of the study.
const tilt = 0.47
function wing(m, side) {
  const edge = new CatmullRomCurve3(
    [
      [-24, 0, 0],
      [-94, 24, 0],
      [-106, 44, 0],
      [-104, 98, 0],
      [-88, 162, 0],
      [-70, 153, 0],
      [-49, 186, 0],
      [-12, 154, 0],
      [-2, 111, 0],
      [11, 65, 0],
      [7, 28, 0],
      [1, 0, 0],
    ].map((p) => new Vector3(...p))
  )
  const point = (u, v) => {
    const p = edge.getPoint(u)
    return [
      p.x * v - 10 * (1 - v),
      p.y * v,
      side * (3 + 8 * Math.sin(Math.PI * v) + v * (1.4 * Math.sin(u * 42) + 3)),
    ]
  }
  const g = new PlaneGeometry(1, 1, 44, 20)
  for (let i = 0; i <= 44; i++)
    for (let j = 0; j <= 20; j++) g.attributes.position.setXYZ(j * 45 + i, ...point(1 - i / 44, j / 20))
  g.computeVertexNormals()
  m.ink(g, (x, y, z, i) => {
    const u = 1 - (i % 45) / 44,
      v = Math.floor(i / 45) / 20
    const band = Math.abs(y - 0.51 * x - 116) < 11
    const mottled = band && Math.cos(x * 0.15) > 0
    return color(v > 0.92 || mottled ? 0x332d23 : band ? 0xe3cf90 : 0xbf915d).multiplyScalar(
      0.65 + 0.29 * v + 0.085 * Math.cos(u * 42)
    )
  })
  // Register the actual bands and eyespots in the resting pose before folding.
  g.rotateZ(tilt)
  g.computeBoundingBox()
  const { min, max } = g.boundingBox,
    k = 0.259
  m.wash(
    g,
    [779 + (345 + min.x) * k, 570 + (168 - max.y) * k, (max.x - min.x) * k, (max.y - min.y) * k],
    0.9
  )
  g.rotateZ(-tilt)
  const rim = Array.from({ length: 56 }, (_, i) => point(i / 55, 1))
  m.curl(rim, [0.4, 1.1, 1.6, 1.1, 0.4], ink, 64, 5)
  for (let i = 1; i < 12; i++) {
    const path = Array.from({ length: 9 }, (_, j) => point(i / 12, 0.073 + j * 0.115))
    m.curl(path, [0.86, 0.57, 0.28], i === 5 ? ink : 0x765232, 10, 5)
  }
  return m.place()
}

export default function (w) {
  const m = new Model(w, 898, 689, 'Бабочка на синем соцветии')
  m.curl(
    [
      [-80, -5, 0],
      [-63, -3, 0],
      [-35, -2, 0],
      [-11, 0, 0],
    ],
    [1.3, 6, 5, 7],
    (x, y) => color(0x615341).multiplyScalar(0.85 + y * 0.036),
    20,
    10
  )
  m.oval([-11, 0, 0], [14, 10, 9], 0x372e23)
  m.oval([3, 0, 0], [8, 7, 7], ink)
  for (const d of [-1, 1]) {
    m.oval([6, 1, 5 * d], [4, 4, 3], 0x413b2b, [], 10)
    m.oval([7, 3, 7 * d], [1, 1, 1], cream, [], 6)
    const tip = [44, 21, d * 18]
    m.curl([[6, 4, 3 * d], [20, 15, 7 * d], [37, 21, 14 * d], tip], [1, 0.6, 0.55, 1], ink, 14, 5)
    m.oval(tip, [2.9, 1.2, 1.2], ink, [], 8)
    for (let i = 0; i < 3; i++) {
      const x = 3 - i * 10
      m.curl(
        [
          [x - 4, -4, d * 4],
          [x - 9, -13, d * (10 + i * 2)],
          [x, -23 - i * 5, d * 13],
          [x + 9, -29 - i * 6, d * 10],
        ],
        [1.7, 1.1, 0.72, 0.35],
        ink,
        9,
        5
      )
    }
  }
  m.curl(
    [
      [6, -3, 0],
      [13, -9, 1],
      [21, -14, 0],
      [26, -20, 0],
    ],
    [1.5, 0.8, 0.6, 0.3],
    ink,
    13,
    5
  )
  const body = m.place(0.0156)
  body.position.add(new Vector3(-2.69, 7.13, 0.58))
  body.rotation.z = tilt
  body.userData.foley = { profile: ['silk', 8.9, 0.064, 14, 1.46, 'brush'], point: [-11, 0, 0] }
  const wings = [-1, 1].map((d) => {
    const leaf = wing(new Model(w, 898, 689, 'Крыло бабочки'), d)
    body.add(leaf)
    leaf.position.set(0, 0, 0)
    return leaf
  })
  // A brief spread followed by a smaller settling motion. The feet stay set.
  w.animate.push((t) => {
    const open = (0.5 + 0.5 * Math.sin(t * 0.83)) ** 9
    const spread = 0.13 + 0.025 * Math.sin(t * 1.3) + open * (0.28 + 0.11 * Math.sin(t * 8))
    wings[0].rotation.x = -spread
    wings[1].rotation.x = spread
  })
}
