import { Group, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { color, fb } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'

// Work in the table's frame, with (0,0,0) directly below the centre
// of the upper bevel. The reverse is obscured on the panel. A pegged
// oak stretcher carries the figures clear of the lower rails.
export function brace(w, table) {
  const group = new Group()
  group.name = 'За краем стола'
  group.position.set(-0.531, 2.17, 0.64)
  table.add(group)
  const m = new Model(w, 1483, 936, 'Дубовая поперечина')
  const oak = (x, y, z) => {
    const knot = Math.hypot((x + 0.37) * 0.54, z + 1.48)
    const channel =
      83 * z + 6 * fb(1.12 * x, 1.91 * z) + 4.6 * Math.sin(17 * knot) * Math.exp(-knot * 2.8)
    const wear = 0.15 * Math.sin(channel) + 0.063 * Math.cos(2.6 * channel) + 0.1 * fb(x * 5, z * 58)
    return color(0x895234).multiplyScalar(0.87 + wear + 0.38 * y)
  }
  function timber(at, size, angle = 0) {
    const g = mergeVertices(new RoundedBoxGeometry(...size, w.cpu ? 2 : 4, 0.012))
    m.ink(g.rotateX(angle).translate(...at), oak)
  }
  for (let i = 0; i < 3; i++) {
    const z = -1.104 - 0.346 * i
    timber([-0.7, -0.059, z], [4.376, 0.118, 0.344])
    for (const x of [-2.237, -1.61, 1.246]) {
      const head = [x, 0.0002, z - 0.01 * Math.sin(x * 52)]
      m.oval(head, [0.024, 0.003, 0.022], 0x362519, [], 10)
      m.oval([x - 0.003, 0.0021, head[2]], [0.017, 0.002, 0.019], 0x906039, [], 10)
    }
    for (let j = 0; j < 9; j++) {
      const x = -2.37 + 0.337 * j + 0.089 * Math.sin(5 * j + i)
      const r = z + 0.131 * Math.sin(j * 1.68 + 3 * i)
      m.curl(
        [
          [x, 0, r],
          [x + 0.14, 0, r + 0.005],
          [x + 0.41, 0, r + 0.011],
          [x + 0.822, 0, r + 0.002],
        ],
        [0.00002, 0.00015, 0.00013, 0.00001],
        j % 2 ? 0x4a2613 : 0xa96a35,
        9,
        4
      )
    }
  }
  // The helmet is visible behind the bird, between its arms.
  // Only the two rails underneath them continue to the back.
  for (const z of [-2.142, -2.488]) {
    timber([-2.02, -0.059, z], [1.736, 0.118, 0.344])
    for (const x of [-2.64, -1.61]) m.oval([x, 0.0003, z], [0.018, 0.0017, 0.018], 0x4b2a14, [], 10)
  }
  for (const x of [-2.64, -1.61]) {
    timber([x, -0.192, -2.269], [0.144, 0.149, 0.727])
    timber([x, -0.479, -2.152], [0.087, 0.095, 0.841], 0.616)
  }
  for (const x of [-2.64, -2.237, -1.61, 1.246]) {
    timber([x, -0.192, -1.321], [0.144, 0.149, 1.263])
    const dz = 0.744,
      dy = 0.638
    timber(
      [x, -0.26 - dy * 0.5, -1.684 + dz * 0.5],
      [0.134, 0.125, Math.hypot(dz, dy) + 0.088],
      Math.atan2(dy, dz)
    )
    timber([x, -0.574, -0.871], [0.18, 1.05, 0.107], 0.34)
    for (const side of [-1, 1])
      m.oval([x + side * 0.074, -0.192, -1.651], [0.008, 0.039, 0.038], 0x53301a, [], 12)
  }
  mount(m, group, [0, 0, 0])
  group.updateWorldMatrix(true, false)
  for (let j = 0; j < 5; j++) {
    const p = group.localToWorld(new Vector3(-2.06 + j * 0.792, 0, -1.521))
    w.block(p.x, p.z, 0.668)
  }
  for (const x of [-2.49, -1.67]) {
    const p = group.localToWorld(new Vector3(x, 0, -2.246))
    w.block(p.x, p.z, 0.625)
  }
  return group
}
