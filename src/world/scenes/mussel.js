import * as T from 'three'
import { Model } from '../art.js'
import { color, clamp } from '../../paint.js'

const { PI, sin, cos } = Math
const reach = 3.24
const pivot = 2.94

// Cross sections run from the back, over the convex valve, round the
// rolled lip and back along the nacre. Both valves meet at the left umbo.
function valve(m, d) {
  const n = 72,
    arch = 24,
    inside = 16
  const arc = (a, inset) => [sin(a) * (1 - 0.057 * inset), cos(a) * (1 - 0.19 * inset)]
  const rows = Array.from({ length: arch + 1 }, (_, j) => arc(PI * (j / arch - 0.5), 0))
  rows.push([0.99, -0.015], [0.966, -0.024])
  for (let j = 0; j <= inside; j++) rows.push(arc(PI * (0.5 - j / inside), 1))
  rows.push([-0.966, -0.024], [-0.99, -0.015], [-1, 0])
  const g = new T.PlaneGeometry(1, 1, n, rows.length - 1)
  const p = g.attributes.position
  const colors = []
  for (let i = 0; i <= n; i++) {
    const u = (1 - cos((PI * i) / n)) / 2
    const x = reach * (2 * u - 1)
    const span = sin((PI * i) / n)
    const width = span * (1.07 + 1.03 * u)
    const edge = pivot + d * (d > 0 ? 0.48 : 0.91) * u
    const depth = span * (d > 0 ? 1.26 : 0.79)
    rows.forEach(([s, h], j) => {
      const exterior = j <= arch
      // Fine, oblique growth lines fan out from the hinge on both faces.
      const growth = (105 * u) / (1 + 0.35 * h) + 0.62 * sin(15 * u + 3 * h)
      const ridge = exterior ? (0.5 + 0.5 * cos(growth)) ** 3 : 0
      const y = edge + d * depth * (h + 0.018 * ridge)
      p.setXYZ(j * (n + 1) + i, x, y, d * width * s)
      const dye = exterior
        ? color(0x080e16)
            .lerp(color(d > 0 ? 0x58696a : 0x323e46), clamp(0.92 * u + 0.16 * h))
            .lerp(color(0x919481), ridge * u * 0.34)
        : color(0x494639)
            .lerp(color(0xb2d2ca), clamp(0.2 + 0.95 * u - 0.5 * h))
            .lerp(color(0xf4e1ae), 0.23 + 0.2 * sin(25 * u + 6 * s))
      if (j === arch + 1 || j === rows.length - 2) dye.setRGB(0.1, 0.11, 0.13)
      colors[j * (n + 1) + i] = dye
    })
  }
  g.computeVertexNormals()
  m.ink(g, (x, y, z, i) => colors[i])
  m.wash(g, d > 0 ? [679, 699, 104, 38] : [679, 734, 104, 25], 0.54)
  for (let i = arch * (n + 1); i < p.count; i++) g.attributes.art.setZ(i, 0)
}

export function lowerValve(w) {
  const m = new Model(w, 729, 746, 'Две створки мидии')
  valve(m, -1)
  // Read the three pale dots in the picture as pearls caught along the lip.
  for (const [x, r] of [
    [-0.44, 0.085],
    [1.26, 0.114],
    [2.34, 0.053],
  ]) {
    const u = (x / reach + 1) / 2
    const z = 2 * Math.sqrt(u * (1 - u)) * (1.07 + 1.03 * u) * 0.965
    const y = pivot - 0.91 * u + r * 0.61
    const glaze = (_, py, pz) =>
      color(0x3e5054).lerp(color(0xc8e4d9), clamp(0.32 + (0.54 * (py - y)) / r + (0.24 * (pz - z)) / r))
    m.oval([x, y, z], [r, r, r], glaze, [], 14)
    m.oval([x - r * 0.33, y + r * 0.57, z + r * 0.73], [r * 0.18, r * 0.21, r * 0.13], 0xfff3d2, [], 8)
  }
  for (const detail of m.shapes.slice(1)) m.wash(detail, [750, 744, 3, 3], 0.13)
  m.place(1, 0.02)
}

export default function (w) {
  const shell = w.scene.getObjectByName('Две створки мидии')
  const m = new Model(w, 729, 746, 'Верхняя створка мидии')
  valve(m, 1)
  const lid = m.mesh(shell.material)
  lid.name = m.name
  lid.geometry.translate(reach, -pivot, 0)
  lid.position.set(-reach, pivot, 0)
  shell.add(lid)
  lid.userData.foley = { profile: ['creak', 8.4, 0.054, 16, 1.36, 'silk'], point: [0.19, 0, 0] }
  w.animate.push((t) => {
    lid.rotation.z = 0.013 * (0.5 + 0.5 * sin(t * 0.69)) ** 2
  })
}
