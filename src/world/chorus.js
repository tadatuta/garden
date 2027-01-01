import { CylinderGeometry, Object3D } from 'three'
import { color } from '../paint.js'
import { cream, gold } from './art.js'
import { placeParts } from './sculpt.js'
export function mount(m, parent, p) {
  const o = m.place(1, 0, 0, 0)
  parent.add(o)
  o.position.set(...p)
  return o
}

// Keep the acoustic centre with the woodwork, including all parent transforms.
export function resonator(w, name, parent, point) {
  const source = new Object3D()
  source.position.set(...point)
  source.vibration = 0
  parent.add(source)
  w.resonators ??= {}
  w.resonators[name] = source
  return source
}

// Leave a real opening under the little blue lid. The three courses
// meet on the same angular stations, including on the low-detail model.
export function drumShell(m) {
  const blue = (x, y, z) =>
    color(0x277291).multiplyScalar(0.94 + 0.1 * Math.sin(z * 28 + 5 * x) + 0.09 * Math.cos(y * 23 - z))
  for (const [a, b, n] of [
    [-1.63, -0.151, 40],
    [-0.151, 0.929, 36],
    [0.929, 1, 40],
  ]) {
    const shell = new CylinderGeometry(1, 1, b - a, n, 3, true, 0, (Math.PI * n) / 20)
    m.ink(shell.rotateX(-Math.PI / 2).translate(0, 1, (a + b) / 2), blue)
  }
}

export function shawm(m) {
  const first = m.shapes.length
  m.lathe(
    [0, 0, 0],
    [
      [0.269, -1.76],
      [0.307, -1.24],
      [0.407, -0.784],
      [0.59, -0.316],
      [0.806, -0.087],
      [0.916, -0.029],
      [0.92, 0.021],
      [0.867, 0.046],
      [0.837, 0.015],
    ],
    gold,
    40
  )
  m.lathe(
    [0, 0, 0],
    [
      [0.842, 0.021],
      [0.737, -0.104],
      [0.501, -0.371],
      [0.347, -0.91],
      [0.247, -1.389],
      [0.218, -1.706],
      [0, -1.707],
    ],
    (x, y) => color(0x542d17).multiplyScalar(Math.max(0.12, 0.93 + y)),
    40
  )
  m.ring([0, 0.024, 0], 0.891, 0.027, cream, undefined, 40)
  for (let k = 0; k < 36; k++) {
    const a = (2 * Math.PI * k) / 36
    const p = (r, y, q) => [r * Math.sin(a + q), y, r * Math.cos(a + q)]
    m.curl(
      [p(0.89, -0.039, -0.07), p(0.742, -0.158, 0), p(0.89, -0.039, 0.07)],
      [0.021, 0.009, 0.017],
      cream,
      6,
      5
    )
  }
  const angles = [-0.029, 0, -0.617]
  placeParts(m, first, [4.15, 7.41, 0.18], angles)
}
