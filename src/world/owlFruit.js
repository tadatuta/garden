import { Matrix4, PlaneGeometry, Vector3 } from 'three'
import { Model, ink, cream } from './art.js'
import { color } from '../paint.js'

// The blue fruit crosses the temple. Continue its shaded underside behind
// the cheek and keep the short dark stalk upright as the head turns.
export function plum(w, o) {
  const m = new Model(w, 1259, 742, 'Слива у виска')
  const cool = color(0x247eaa),
    deep = color(0x092035),
    bloom = color(0x5796ae)
  m.oval(
    [0, 0, 0],
    [0.292, 0.357, 0.259],
    (x, y, z) => {
      const fleck = 0.043 * Math.sin(62 * x + 12 * y) * Math.cos(51 * y - 19 * z)
      const glaze = Math.exp(-(((x - 0.057) / 0.088) ** 2 + ((y - 0.05) / 0.147) ** 2))
      return deep
        .clone()
        .lerp(cool, 0.47 - 0.82 * y + 0.77 * z - 0.2 * x + fleck)
        .lerp(bloom, 0.71 * glaze)
    },
    [0, 0, -0.44],
    24
  )
  m.curl(
    [
      [0.115, 0.27, 0],
      [0.16, 0.39, 0.04],
      [0.214, 0.57, 0.018],
    ],
    [0.02, 0.015, 0.003],
    ink,
    12,
    6
  )
  for (const side of [-1, 1])
    m.oval(
      [0.144 + side * 0.057, 0.301, 0.099],
      [0.102, 0.018, 0.049],
      0x193630,
      [0.59, 0, -side * 0.52],
      12
    )
  const fruit = m.place()
  // Keep the cheek behind the fruit as the nearer head turns. The
  // other face in tile 170 belongs to the companion just behind it.
  const rest = new Matrix4().multiplyMatrices(o.matrixWorld, o.actor.b[3]).invert()
  const offset = new Vector3(-0.08, w.cpu ? 0.185 : 0.191, 0.36)
  const center = o.actor.owlBerryPoint().add(offset).applyMatrix4(rest)
  const head = new Matrix4()
  const turn = new Matrix4()
  const follow = () => {
    head.multiplyMatrices(o.matrixWorld, o.actor.b[3])
    fruit.position.copy(center).applyMatrix4(head)
    turn.multiplyMatrices(head, rest)
    fruit.quaternion.setFromRotationMatrix(turn).normalize()
    fruit.updateMatrixWorld()
  }
  ;(w.afterHands ??= []).push(follow)
  follow()
  return fruit
}

export function cherry(w, u, v, radius, at) {
  const m = new Model(w, u, v, 'Вишня у совы')
  const light = color(0xb04527),
    shadow = color(0x671e17)
  m.oval(
    [0, 0, 0],
    [1, 0.98, 0.94],
    (x, y, z) => shadow.clone().lerp(light, 0.48 + 0.24 * y + 0.21 * z - 0.16 * x),
    [],
    18
  )
  m.oval([-0.41, 0.57, 0.667], [0.094, 0.058, 0.063], cream, [], 8)
  const pin = new Vector3(),
    grip = new Vector3()
  if (v === 747) {
    at(pin, grip)
    const stem = grip
      .sub(pin)
      .divideScalar(radius)
      .multiplyScalar(u < 1268 ? 0.737 : 0.817)
    // The far stalk leans into the pad between the thumb and index.
    if (u > 1268) stem.z += 0.012 / radius
    const mid = stem.clone().multiplyScalar(0.57)
    mid.y += 0.006
    m.curl(
      [stem.clone().multiplyScalar(0.55).toArray(), mid.toArray(), stem.toArray()],
      [0.073, 0.055, 0.032],
      0x454224,
      12,
      6
    )
  }
  const fruit = m.place(radius)
  const follow = () => {
    at(pin)
    fruit.position.copy(pin)
    fruit.updateMatrixWorld()
  }
  ;(w.afterHands ??= []).push(follow)
  follow()
  return fruit
}

// The two halves are separated at the sides, where the four arms emerge.
// The cut folds inwards at both lips. It also leaves the backs of the
// figures visible when the visitor comes round the tree.
export function roseCup(w) {
  const m = new Model(w, 1268, 745, 'Розовый плод под совой')
  const profile = [
    [1.98, 0.32, 0.72, 0.52],
    [2.12, 0.58, 0.82, 0.81],
    [2.37, 0.88, 0.81, 0.84],
    [2.74, 1.14, 0.91, 0.65],
    [3.06, 1.28, 0.94, 0.62],
    [3.26, 1.35, 0.95, 0.64],
    [3.47, 1.42, 0.97, 0.74],
    [3.64, 1.32, 0.94, 0.8],
    [3.79, 1.19, 0.9, 0.6],
  ]
  const width = w.cpu ? 22 : 44
  for (const side of [-1, 1]) {
    const lip = [[], []]
    const rim = new PlaneGeometry(1, 1, width, 1)
    for (const inner of [false, true]) {
      const g = new PlaneGeometry(1, 1, width, profile.length - 1)
      const p = g.attributes.position
      for (const [row, [y, rx, rz, spread]] of profile.entries()) {
        for (let i = 0; i <= width; i++) {
          const a = spread * ((2 * i) / width - 1)
          // The fork rests above the cut. Let the front edge rise at
          // the sides with the branch, below the outermost talons.
          const notch = side > 0 ? Math.max(0, (y - 2.74) / 1.05) : 0
          const v = [
            (rx - (inner ? 0.05 : 0)) * Math.sin(a),
            y - notch * (0.33 - 0.18 * Math.sin(a) ** 2),
            side * (rz - (inner ? 0.048 : 0)) * Math.cos(a),
          ]
          if (row === profile.length - 1) rim.attributes.position.setXYZ(+inner * (width + 1) + i, ...v)
          p.setXYZ(row * (width + 1) + i, ...v)
          if (!inner && (i === 0 || i === width)) lip[+(i === width)].push(v)
        }
      }
      if ((side === 1) !== inner) g.index.array.reverse()
      g.computeVertexNormals()
      const base = color(inner ? 0x582616 : 0xb84839)
      const pale = color(inner ? 0x833829 : 0xf0bb93)
      m.ink(g, (x, y, z) =>
        base
          .clone()
          .lerp(
            pale,
            Math.max(0, Math.min(1, 1 - (y - 2.05) * 0.39 - 0.32 * x * x + 0.044 * Math.sin(41 * x + y)))
          )
      )
      if (!inner && side === 1) m.wash(g, [1250, 681, 52, 56], 0.48)
    }
    if (side > 0) rim.index.array.reverse()
    rim.computeVertexNormals()
    m.ink(rim, 0xab5841)
    for (const edge of lip)
      m.curl(edge, [0.009, 0.022, 0.014, 0.033, 0.04, 0.037, 0.05, 0.027, 0.009], 0x914335, 28, 7)
  }
  const shell = m.place(1, 0, 0.71)
  return shell
}

// The side shoots turn behind the open palms. One stalk runs behind
// the raised knees, bringing the lowest cherry back between the legs.
export function shoots(w) {
  const twig = new Model(w, 1268, 745, 'Ветви и плоды совы')
  const green = (x, y, z) =>
    color(0x484923).multiplyScalar(0.93 + 0.22 * Math.cos(x * 16 + z * 12) + 0.1 * y)
  function hanging(x, y, z) {
    twig.oval(
      [x, y, z],
      [0.173, 0.192, 0.176],
      (u, v, h) => color(0x731c12).lerp(color(0xb44b20), 0.47 + (v - y) * 1.4 + (h - z) * 1.3),
      [],
      16
    )
    twig.oval([x - 0.066, y + 0.1, z + 0.134], [0.023, 0.04, 0.011], 0xe6bf8b, [0, -0.34, -0.45], 8)
  }
  for (const side of [-1, 1]) {
    const path = [
      [0.8, 3.67, side < 0 ? 0.6 : 0.69],
      [1.68, 3.94, side < 0 ? -0.48 : 0.18],
      [2.06, 3.61, -0.64],
      [2.24, 2.74, -0.82],
      [1.92, 1.83, -0.93],
      [1.16, 0.58, -1.06],
    ].map(([x, y, z]) => [x * side, y, z])
    twig.curl(path, [0.05, 0.093, 0.048, 0.035, 0.02, 0.003], green, 26, 8)
    const x = side * 1.39,
      y = 1.94 + side * 0.08
    twig.curl(
      [path[3], [1.77 * side, 2.92, -0.97], [x, 2.69, -1.04], [x, y + 0.14, -1.04]],
      [0.025, 0.02, 0.015, 0.012],
      green,
      18,
      6
    )
    hanging(x, y, -1.04)
    for (let i = 0; i < 6; i++) {
      const angle = side * (0.57 + i * 0.31)
      twig.oval(
        [side * 2.06 - 0.23 * Math.sin(angle), 3.61 + 0.24 * Math.cos(angle), -0.63 + i * 0.017],
        [0.072, 0.28, 0.036],
        i % 2 ? 0x515929 : 0x7c8037,
        [0, 0.27, angle],
        10
      )
    }
  }
  twig.curl(
    [
      [2.24, 2.74, -0.82],
      [2.52, 1.95, -0.19],
      [1.81, 1.24, -0.62],
      [0.27, 0.91, -0.92],
    ],
    [0.012, 0.032, 0.026, 0.016],
    green,
    24,
    6
  )
  hanging(0.23, 0.78, -0.92)
  twig.place()
}
