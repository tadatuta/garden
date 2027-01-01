import { PlaneGeometry } from 'three'
import { Model } from './art.js'
import { color } from '../paint.js'
export function roseCup(w) {
  const m = new Model(w, 1268, 745, 'Розовый плод под совой')
  // A forked woody stem connects the split cup to the meadow.
  for (const side of [-1, 1]) {
    m.curl(
      [
        [side * 0.59, -0.32, 0],
        [side * 0.28, 0.43, 0.12],
        [0, 1.13, 0],
        [0, 1.83, 0.46 * side],
        [0, 2.29, 0.82 * side],
      ],
      [0.2, 0.21, 0.22, 0.16, 0.09],
      0x625334,
      28,
      9
    )
  }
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
