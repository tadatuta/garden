import { BoxGeometry, Matrix4, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { color, fb } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { terrainY } from '../grove.js'
import { height } from '../map.js'

// The frame crops the left tip of the tilted board. Follow the visible
// rim under the fingers, then turn the hidden side back to the table.
export function corner(w, root) {
  const m = new Model(w, 1416, 875, 'Зарубки под пальцами')
  const rim = new Matrix4().makeRotationZ(0.557)
  rim.multiply(new Matrix4().makeRotationX(-0.228)).setPosition(0.025, -1.24, 5.295)
  function wood(x, y, z) {
    const curl = fb(x * 1.85, 25 * y)
    const v = Math.sin(198 * y + 8 * curl + 0.76 * Math.sin(7 * x))
    const knot = Math.hypot(0.43 * (x + 0.61), y + 0.162)
    const grain =
      0.73 + 0.057 * v + 0.38 * fb(x * 1.3, 93 * y) + 0.12 * Math.cos(237 * knot) * Math.exp(-16 * knot)
    return color(y > -0.011 ? 0xd4a86c : y > -0.155 ? 0xa86f41 : 0x92552f).multiplyScalar(grain)
  }
  const foot = (x, z) => {
    const pt = root.localToWorld(new Vector3(x, 0, z))
    return (w.ground ? terrainY(w.ground, pt.x, pt.z) : height(pt.x, pt.z)) - pt.y
  }
  const start = new Vector3(-1.263, 0, 0).applyMatrix4(rim)
  const joint = new Vector3(0.769, 0, 0).applyMatrix4(rim)
  const end = new Vector3(1.426, 0.074, 2.108)
  const at = new Vector3(),
    across = new Vector3()
  const vertical = new Vector3(0, 1, 0).transformDirection(rim)
  const n = w.cpu ? 40 : 76
  function leaf(a, b, left, right) {
    const g = new BoxGeometry(1, 1, 1, n, 18, 3)
    const p = g.attributes.position
    const dye = []
    for (let i = 0; i < p.count; i++) {
      const t = p.getX(i) + 0.5,
        v = p.getY(i) - 0.5,
        z = p.getZ(i) * 0.178
      at.lerpVectors(a, b, t).addScaledVector(across.lerpVectors(left, right, t), z)
      const full = (at.y - foot(at.x, at.z) + 0.018) / vertical.y
      const h =
        ((at.y - foot(at.x - full * vertical.x, at.z - full * vertical.z) + 0.018) * v) / vertical.y
      dye.push(wood(t * 2, h, z))
      at.addScaledVector(vertical, h)
      p.setXYZ(i, ...at)
    }
    g.computeVertexNormals()
    m.ink(g, (x, y, z, i) => dye[i])
  }
  const front = new Vector3(0, 0, 1).transformDirection(rim)
  const side = new Vector3(0.97, 0, 0.23)
  leaf(start, joint, front, front)
  leaf(joint, end, front, side)
  const first = m.shapes.length
  m.ink(
    mergeVertices(new RoundedBoxGeometry(2.037, 0.104, 0.206, 3, 0.008).translate(-0.247, -0.052, 0)),
    wood
  )
  for (const d of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const x = -0.247 + d * (0.873 - 0.054 * k)
      m.oval([x, -0.049, 0.102], [0.009, 0.011, 0.003], 0x4a291d)
      m.oval([x, -0.047, 0.104], [0.004, 0.004, 0.002], 0xc99965)
    }
  }
  for (let k = 0; k < 5; k++) {
    const x = -0.119 + k * 0.051
    const from = k === 4 ? [-0.21, -0.279] : [x, -0.168 + 0.011 * Math.cos(3 * k)]
    const to = k === 4 ? [0.122, -0.243] : [x + 0.008, -0.34 + 0.014 * Math.sin(4 * k)]
    for (const [dy, tint] of [
      [-0.006, 0x482516],
      [0, 0xf1dbad],
    ]) {
      m.curl(
        [
          [from[0], from[1] + dy, 0.092],
          [(from[0] + to[0]) / 2 + 0.002, (from[1] + to[1]) / 2 + dy, 0.096],
          [to[0], to[1] + dy, 0.093],
        ],
        [0.001, 0.006, 0.001],
        tint,
        10,
        6
      )
    }
  }
  for (const g of m.shapes.slice(first)) g.applyMatrix4(rim)
  mount(m, root, [0, 0, 0])
  for (const [a, b, count] of [
    [start, joint, 5],
    [joint, end, 7],
  ])
    for (let i = 0; i <= count; i++) {
      const p = root.localToWorld(at.lerpVectors(a, b, i / count))
      w.block(p.x, p.z, 0.373)
      w.block(p.x - 0.57 * vertical.x, p.z - 0.57 * vertical.z, 0.411)
    }
  return rim
}
