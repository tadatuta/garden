import * as T from 'three'
import { cream, ivory } from './art.js'
import { sweep, placeParts } from './sculpt.js'
import { color, randomSeed } from '../paint.js'

// Trace the painted fracture across the actual triangles of the shell.
// The tip can be thinner than the sag between adjacent latitude rings.
function fissures(m, surface) {
  const { widthSegments: cols } = surface.parameters
  const { position: p } = surface.attributes
  const point = new T.Vector3(),
    corner = new T.Vector3(),
    centre = new T.Vector3(0, 2.27, 0)
  const sample = (u, v) => {
    const x = T.MathUtils.euclideanModulo(u, cols)
    const i = Math.floor(x),
      j = Math.floor(v),
      f = x - i,
      g = v - j
    const k = j * (cols + 1) + i
    point.set(0, 0, 0)
    point.addScaledVector(corner.fromBufferAttribute(p, k + 1), Math.min(f, 1 - g))
    point.addScaledVector(corner.fromBufferAttribute(p, k + cols + 1), Math.min(g, 1 - f))
    point.addScaledVector(corner.fromBufferAttribute(p, k), Math.max(0, 1 - f - g))
    point.addScaledVector(corner.fromBufferAttribute(p, k + cols + 2), Math.max(0, f + g - 1))
    return point.lerp(centre, -0.0016).toArray()
  }
  const fracture = (x, y, span, width, veer) => {
    const steps = span * 7
    const crack = new T.PlaneGeometry(1, 1, 1, steps)
    const path = Array.from({ length: span + 1 }, (_, i) => x + veer * i + (i ? noise(-1.23, 1.23) : 0))
    for (let j = 0; j <= steps; j++) {
      const i = Math.min(span - 1, Math.floor(j / 7)),
        v = j / 7
      const u = T.MathUtils.lerp(path[i], path[i + 1], v - i)
      const r = width * (1 - j / steps + 0.03)
      for (let side = 0; side < 2; side++)
        crack.attributes.position.setXYZ(2 * j + side, ...sample(u + (side ? 1 : -1) * r, y + v))
      if (j === 21 && span > 7) fracture(u, y + v, 4, r * 0.61, noise() > 0.5 ? 0.832 : -0.832)
    }
    crack.computeVertexNormals()
    m.ink(crack, 0x517985)
  }
  const noise = randomSeed(898)
  for (let i = 0; i < 17; i++)
    fracture(
      (cols * (i + 0.36)) / 17,
      0,
      Math.floor(noise(8, 17)),
      noise(0.069, 0.118),
      noise(-0.38, 0.38)
    )
}

// Two nodding blue heads. A pale collar turns into a dense fan of
// shorter and longer florets on the dark underside of a painted disk.
function thistle(m, at, size, angle, seed) {
  const r = randomSeed(seed),
    start = m.shapes.length
  m.oval([0, 0, 0], [0.934, 1.376, 0.936], 0x143149, [], 32)
  m.oval([1.12, 0.094, 0], [0.521, 0.71, 0.656], 0xd9c68f, [], 23)
  for (let i = 0; i < 348; i++) {
    const a = i * 2.39996,
      x = 1 - (2 * (i + 0.5)) / 348,
      v = Math.sqrt(1 - x * x)
    const y = v * Math.sin(a),
      z = v * Math.cos(a),
      l = r(0.13, 0.32)
    const cold = color(0x1e4964)
      .lerp(color(0x558899), 0.229 + 0.117 * y + r(0, 0.38))
      .multiplyScalar(0.875 + 0.161 * y)
    const tip = [x * (1 + l) - 0.037, y * (1.37 + l) + 0.084, z * (0.956 + l)]
    m.rod([0.81 * x, 1.15 * y, 0.79 * z], tip, r(0.045, 0.127), 0.014, () => cold, 6)
    if (i % 4 === 1) m.oval(tip, [0.023, 0.027, 0.024], i % 3 ? 0xa2b2a2 : cream, [], 6)
  }
  for (let i = 0; i < 127; i++) {
    const a = i * 2.39996,
      x = 1 - (2 * (i + 0.5)) / 127,
      v = Math.sqrt(1 - x * x)
    const y = v * Math.sin(a),
      z = v * Math.cos(a),
      l = r(0.78, 1.18)
    m.rod(
      [1.148 + x * 0.384, 0.051 + y * 0.46, z * 0.483],
      [1.156 + x * l * 0.721, 0.124 + y * l, z * l * 0.953],
      0.072,
      0.003,
      i % 3 ? cream : ivory,
      5
    )
  }
  const matrix = placeParts(m, start, at, [0, -0.24, angle], [size, size, size])
  // Model collects these records later, independently of the vertex buffers.
  // Transform the bounds once, without moving the shared station arrays.
  const move = (p) => new T.Vector3(...p).applyMatrix4(matrix).toArray()
  for (const g of m.shapes.slice(start)) {
    const shape = g.interior
    if (!shape) continue
    if (shape.centre) g.interior = { centre: move(shape.centre), radius: size * shape.radius }
    else g.interior = { from: move(shape.from), to: move(shape.to), width: size * shape.width }
  }
}
export function splitShell(m, surface) {
  fissures(m, surface)
  const ivoryVein = (x, y, z) =>
    color(0xe2d6b0).multiplyScalar(0.98 + 0.081 * Math.sin(18 * x + 14 * y + 17 * z))
  // The second, much wider strip of shell curls down below the tit.
  sweep(
    m,
    [
      [-3.042, 2.44, 0.928, 0.042, 0.11],
      [-3.16, 2.11, 0.884, 0.248, 0.531],
      [-3.163, 1.719, 1.022, 0.21, 0.831],
      [-3.482, 1.28, 1.223, 0.179, 0.889],
      [-3.998, 0.947, 1.61, 0.135, 0.76],
      [-4.568, 0.676, 1.774, 0.113, 0.621],
      [-5.204, 0.479, 1.841, 0.073, 0.49],
      [-5.836, 0.423, 1.869, 0.041, 0.284],
      [-6.533, 0.468, 1.836, 0.002, 0.019],
    ],
    ivoryVein,
    31
  )
  for (const [x, y, z] of [
    [-3.11, 1.77, 1.39],
    [-3.48, 1.34, 1.57],
    [-3.972, 0.978, 1.78],
  ]) {
    m.curl(
      [
        [x, y, z],
        [x - 0.296, y - 0.079, z + 0.133],
        [x - 0.423, y - 0.017, z + 0.191],
      ],
      [0.128, 0.073, 0.009],
      ivoryVein
    )
  }
  // Asymmetry matters here: the larger stem grows up from the far right.
  m.curl(
    [
      [2.702, 4.13, 0.334],
      [2.933, 4.553, 0.432],
      [2.151, 6.342, 0.67],
      [0.876, 7.01, 0.693],
      [0.124, 7.119, 0.653],
    ],
    [0.168, 0.134, 0.091, 0.068, 0.052],
    ivoryVein,
    32,
    12
  )
  m.curl(
    [
      [2.328, 4.583, 0.648],
      [2.476, 5.214, 0.677],
      [2.526, 5.774, 0.726],
      [2.18, 6.194, 0.719],
    ],
    [0.281, 0.154, 0.114, 0.021],
    ivoryVein
  )
  m.curl(
    [
      [2.339, 1.836, 2.361],
      [2.398, 1.487, 2.488],
      [2.543, 1.086, 2.514],
      [2.947, 0.726, 2.346],
    ],
    [0.098, 0.068, 0.054, 0.029],
    ivoryVein
  )
  thistle(m, [-1.496, 6.603, 0.467], 0.967, 0.321, 831)
  thistle(m, [3.273, 0.596, 2.426], 0.364, 2.652, 832)
}
