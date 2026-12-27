import { BufferAttribute, MathUtils, Matrix4, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { color } from '../paint.js'
import { Model } from './art.js'
import { mount, resonator } from './chorus.js'
import { pulse } from './rig.js'
import { sweep } from './sculpt.js'

// Four points inside the painted cover in the 14400 x 8192 atlas. The
// foreshortening belongs to the painting, so undo it on the flat board.
function calfskin(g) {
  const { position, normal } = g.attributes
  const uv = new BufferAttribute(new Float32Array(3 * position.count), 3)
  for (let i = 0; i < position.count; i++) {
    const s = position.getX(i) / 0.86 + 0.5
    const t = 0.5 - position.getZ(i) / 0.99
    const x = MathUtils.lerp(11698 + 87 * s, 11730 + 85 * s, t)
    const y = MathUtils.lerp(5459 - 3 * s, 5416 - 7 * s, t)
    uv.setXYZ(i, (x - 11008) / 3392, 1 - y / 8192, 0.78 * Math.max(0, normal.getY(i)))
  }
  g.setAttribute('art', uv)
}

function binding(w) {
  const m = new Model(w, 1467, 683, 'Бордовый переплёт над хором')
  const slab = (p, size, ink, radius) =>
    m.ink(mergeVertices(new RoundedBoxGeometry(...size, w.cpu ? 1 : 2, radius)).translate(...p), ink)
  const hide = (x, y, z) => {
    const rub = MathUtils.smoothstep(Math.max(Math.abs(x), Math.abs(z) - 0.064), 0.394, 0.429)
    return color(0x632634)
      .lerp(color(0xb37750), rub * (0.34 + 0.2 * Math.sin(x * 37 + z * 49)))
      .multiplyScalar(0.95 + 0.095 * Math.sin(31 * x - 15 * z + y * 22))
  }
  for (const y of [0.016, 0.144]) {
    const board = slab([0, y, 0], [0.86, 0.032, 0.99], hide, 0.012)
    if (y > 0.1) calfskin(board)
  }

  // Offset folded gatherings, with narrow strokes of the bright edge
  // continuing round the corner. The endpapers recede beneath the lip.
  const count = w.cpu ? 6 : 12
  const unit = 0.096 / count
  for (let i = 0; i < count; i++) {
    const y = 0.032 + (i + 0.5) * unit
    const z = 0.464 + 0.0017 * Math.sin(28 * i) - 0.006 * Math.sin((i / count) * Math.PI)
    slab(
      [0.001, y, 0],
      [0.818 - 0.003 * Math.sin(i * 21), unit, 2 * z],
      (x, h, d) =>
        color(0xf5d085).lerp(
          color(0x805134),
          0.14 +
            0.28 * Math.abs((h - y) / unit) +
            0.085 * Math.sin(20 * x + 14 * d + 2.4 * i) +
            0.17 * (i === 0 || i === count - 1)
        ),
      unit * 0.24
    )
  }
  const sections = []
  for (let j = 0; j <= 24; j++) {
    const z = (j / 24 - 0.5) * 0.98
    const raised = j % 5 === 2 ? 0.004 : 0
    sections.push([0.41, 0.08, z, 0.079 + raised, 0.044 + raised])
  }
  sweep(
    m,
    [[0.41, 0.08, -0.495, 0.001], ...sections, [0.41, 0.08, 0.495, 0.001]],
    (x, y, z) => hide(x, y, z).multiplyScalar(0.61),
    w.cpu ? 12 : 22,
    [1, 0, 0]
  )
  for (const sign of [-1, 1]) {
    const z = 0.488 * sign
    for (const y of [0.027, 0.134]) {
      m.curl(
        [
          [-0.415, y, z],
          [-0.22, y + 0.001, z * 1.013],
          [0.18, y, z * 1.013],
          [0.4, y - 0.001, z],
        ],
        [0.001, 0.0035, 0.003, 0.001],
        y < 0.1 ? 0xb16e4f : 0x52222c,
        16,
        5
      )
    }
  }
  return m
}

// The two crowns never have to bob in unison. The underside rests on
// their common tangent, with a small roll around that line as the beast
// lifts its muzzle. No integration or cached time on pause or rewind.
export function leafBook(w, parent, human, beast) {
  const book = mount(binding(w), parent, [0, 0, 0])
  resonator(w, 'leaves', book, [-0.32, 0.08, 0.461])
  const left = new Vector3(),
    right = left.clone(),
    axis = left.clone(),
    up = left.clone(),
    edge = left.clone()
  const inverse = new Matrix4(),
    frame = new Matrix4()
  function balance(t) {
    parent.updateWorldMatrix(true, false)
    inverse.copy(parent.matrixWorld).invert()
    human.getWorldPosition(left).applyMatrix4(inverse)
    beast.getWorldPosition(right).applyMatrix4(inverse)
    axis.subVectors(right, left).normalize()
    edge.crossVectors(axis, up.set(0, 1, 0)).normalize()
    const turn = pulse(t % 7.2, 1.54, 1.98, 2.12, 2.88)
    edge.applyAxisAngle(axis, 0.014 + turn * 0.042)
    up.crossVectors(edge, axis)
    book.quaternion.setFromRotationMatrix(frame.makeBasis(axis, up, edge))
    book.position.lerpVectors(left, right, 0.5).addScaledVector(up, 0.002).addScaledVector(edge, -0.054)
  }
  balance(0)
  ;(w.afterHands ??= []).push(balance)
  return book
}
