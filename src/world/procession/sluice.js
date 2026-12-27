import { Group } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { color, fb, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { mount, accents } from '../chorus.js'
import { X, Z } from '../map.js'
import { placeParts } from '../sculpt.js'

const tar = (x, y, z) =>
  color(0x432f24).multiplyScalar(
    0.57 + 0.21 * Math.sin(36 * z + 5 * fb(x * 19, y * 14)) + 0.48 * fb(x * 7 - z * 19, y * 17)
  )
const iron = 0x241f1c
const axle = [-4.35, 1.968, 1.5]
const blades = 20

// The wall hides the left part of the wheel on the panel. Continue the
// polygon of braces inside each rim. The tips bend back against the flow.
function runner(w, root) {
  const m = new Model(w, 1408, 216, 'Лопатки под мостом')
  m.rod([0, 0, -0.83], [0, 0, 0.83], 0.131, 0.131, tar, 12)
  for (const s of [-1, 1]) {
    m.rod([0, 0, s * 0.12], [0, 0, s * 0.35], 0.278, 0.205, tar, 12)
    m.ring([0, 0, s * 0.33], 0.212, 0.029, iron, [0, 0, 0])
    m.rod([0, 0, s * 0.8], [0, 0, s * 0.842], 0.159, 0.122, iron, 12)
    m.oval([0, 0, s * 0.838], [0.063, 0.063, 0.015], 0x967656)
    // Three layers of bent oak with a raised outer iron tyre.
    for (const [r, width, dye] of [
      [1.533, 0.071, iron],
      [1.646, 0.095, tar],
      [1.737, 0.042, iron],
    ]) {
      m.ring([0, 0, 0.224 * s], r, width, dye, [0, 0, 0], 140)
    }
  }
  for (let i = 0; i < blades; i++) {
    const first = m.shapes.length
    for (const s of [-1, 1]) {
      const z = 0.224 * s
      if (!(i % 2)) {
        m.rod([0.18, 0, z], [1.604, 0, z], 0.078, 0.043, tar, 6)
        m.rod(
          [1.14, 0, z],
          [1.14 * Math.cos(TAU / 10), 1.14 * Math.sin(TAU / 10), z],
          0.028,
          0.036,
          tar,
          5
        )
        m.rod([1.14, 0, z], [1.14, 0, z + 0.072 * s], 0.053, 0.034, iron, 8)
        m.oval([1.14, 0, z + 0.072 * s], [0.018, 0.018, 0.01], 0x927358)
      }
      m.curl(
        [
          [1.58, 0, z],
          [1.78, 0.015, z],
          [1.918, 0.065, z],
          [1.982, 0.134, z],
        ],
        [0.068, 0.062, 0.045, 0.008],
        tar,
        10,
        7
      )
      m.oval([1.656, 0, 0.315 * s], [0.036, 0.036, 0.021], i % 3 ? iron : 0x8f653c)
    }
    for (const [x, y, angle, width] of [
      [1.702, 0.009, 0.08, 0.22],
      [1.855, 0.042, 0.37, 0.151],
      [1.94, 0.097, 0.84, 0.112],
    ])
      m.box([x, y, 0], [width, 0.063, 0.452], tar, [0, 0, angle])
    m.rod([1.97, 0.135, -0.24], [1.97, 0.135, 0.24], 0.015, 0.015, 0x735338, 6)
    placeParts(m, first, [0, 0, 0], [0, 0, (TAU * i) / blades + 0.094])
  }
  const wheel = mount(m, root, axle)
  // Instead of a looping sample, time the squeal to the same two
  // bearings each turn. The splash comes from the waterline below.
  const groan = accents(w, 'millAxle', wheel, 21.8, [2.01, 14.43], [0, 0, 0.69])
  const lap = accents(w, 'millBlade', root, 21.8 / blades, [0.536], [axle[0], 0, axle[2]])
  w.animate.push((t) => {
    wheel.rotation.z = (TAU * (t % 21.8)) / 21.8
    groan(t)
    lap(t)
  })
  return wheel
}

// Same top and width as the adjacent bridge deck. The edge is built in
// courses so that the wet lower stones are visible from the moat.
export function sluice(w) {
  const bank = new Group()
  bank.name = 'Левый устой'
  bank.position.set(X(1421), 0, Z(225))
  w.scene.add(bank)
  const m = new Model(w, 1417, 218, 'Чёрный камень у колеса')
  const left = -2.27,
    right = X(1518) - 5.415 - X(1421)
  const width = right - left,
    mid = (left + right) / 2
  m.box([mid, 0.53, 0], [width - 0.09, 1.988, 1.73], 0x1b1819)
  // Keep the mortar joints away from the six weight-bearing pads.
  const course = [left, -1.713, -1.071, -0.037, 0.502, 1.154, 1.769, right]
  for (let k = 0; k < 6; k++) {
    const n = k ? 6 + (k % 2) : course.length - 1
    const seam = (i) =>
      k === 0
        ? course[i]
        : left + (width * i) / n + (i === 0 || i === n ? 0 : 0.116 * Math.sin(i * 53 + k * 14))
    for (let i = 0; i < n; i++) {
      const a = seam(i),
        b = seam(i + 1)
      const g = mergeVertices(
        new RoundedBoxGeometry(
          b - a - 0.004,
          0.323,
          1.816 + 0.034 * Math.sin(27 * i + 3 * k),
          w.cpu ? 1 : 2,
          0.021
        )
      )
      const clay = color([0x44312b, 0x362a23, 0x483a33, 0x392c29][(k + 3 * i) % 4])
      m.ink(g.translate((a + b) / 2, 1.565 - 0.1615 - k * 0.324, 0), (x, y, z) =>
        clay
          .clone()
          .multiplyScalar(
            (0.36 + 0.64 * Math.min(1, Math.abs(y) * 2.8)) * (0.61 + 0.67 * fb(x * 13 + z, y * 19))
          )
      )
    }
  }
  // A low trestle on either side of the shaft, with dry clearance between
  // the collar and the rotating hub.
  for (const s of [-1, 1]) {
    const x = axle[0],
      z = axle[2] + s * 0.618
    m.box([x, 0.84, z], [0.285, 2.21, 0.225], tar)
    for (const d of [-1, 1]) m.rod([x + 0.94 * d, -0.22, z], [x, 1.74, z], 0.117, 0.097, tar, 5)
    for (const y of [0.15, 1.56, 1.73]) m.box([x, y, z], [0.32, 0.064, 0.258], iron)
    m.box([x, 1.779, z], [0.52, 0.096, 0.3], tar)
    m.ring([x, axle[1], z], 0.171, 0.037, iron, [0, 0, 0])
    for (const d of [-1, 1]) {
      m.rod([x + 0.169 * d, 1.76, z], [x + 0.166 * d, 2.005, z], 0.042, 0.037, iron, 8)
      m.oval([x + 0.176 * d, 1.78, z + 0.15 * s], [0.028, 0.028, 0.013], 0xab7644)
    }
    w.block(bank.position.x + x, bank.position.z + z, 0.32)
  }
  const pier = mount(m, bank, [0, 0, 0])
  for (let i = 0; i <= 5; i++)
    w.block(bank.position.x + left + 0.68 + ((width - 1.36) * i) / 5, bank.position.z, 0.962)
  for (let i = -4; i <= 4; i++)
    w.block(bank.position.x + axle[0] + i * 0.414, bank.position.z + axle[2], 0.456)
  const wheel = runner(w, bank)
  return { bank, pier, wheel }
}
