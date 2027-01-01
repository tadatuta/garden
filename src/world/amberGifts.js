import { Vector3 } from 'three'
import { Model, gold, coral } from './art.js'
import { carp } from './carousel.js'
import { TAU, color } from '../paint.js'

// Find the actual extremum of the articulated hand once. The fingers stay
// together on this load. Their matrix is restored at the end of clearance.
function support(w, o, mesh, bone, finger, hand, grip) {
  const { position, joints } = o.geometry.attributes
  const p = new Vector3(),
    top = new Vector3(0, -Infinity, 0)
  const a = o.actor
  o.updateWorldMatrix(true, false)
  for (let i = 0; i < position.count; i++) {
    if (joints.getX(i) !== bone && joints.getX(i) !== finger) continue
    p.fromBufferAttribute(position, i).applyMatrix4(hand).applyMatrix4(o.matrixWorld)
    if (p.y > top.y) top.copy(p)
  }
  o.worldToLocal(top).applyMatrix4(hand.clone().invert())
  const base = grip ?? new Vector3(0, Infinity, 0)
  if (!grip) {
    const vertices = mesh.geometry.attributes.position
    for (let i = 0; i < vertices.count; i++) {
      p.fromBufferAttribute(vertices, i).multiply(mesh.scale).applyQuaternion(mesh.quaternion)
      if (p.y < base.y) base.copy(p)
    }
  }
  base.y -= 0.003
  const follow = (matrix) => {
    mesh.position.copy(top).applyMatrix4(matrix).applyMatrix4(o.matrixWorld).sub(base)
    mesh.updateMatrixWorld()
  }
  follow(hand)
  ;(w.afterHands ??= []).push(() => follow(a.b[bone]))
}

export function carryFish(w, o, hand) {
  const m = new Model(w, 1003, 766, 'Рыба над плечом')
  carp(m, (x, y, z) => color(0x838873).multiplyScalar(0.93 - 0.52 * y + 0.06 * Math.sin(25 * x + 8 * z)))
  const fish = m.place(0.614, Math.PI - 0.72)
  fish.rotation.z = 0.085
  support(w, o, fish, 18, 26, hand)
}

export function redFlower(w, o, hand) {
  const m = new Model(w, 1057, 780, 'Красный цветок у янтарного дома')
  // Tiles 184 and 200. The pointed stem continues past the knuckles.
  m.curl(
    [
      [-0.235, -0.204, -0.029],
      [-0.139, -0.154, -0.035],
      [-0.051, -0.043, -0.034],
      [0, 0, 0],
      [0.054, 0.092, 0],
      [0.078, 0.161, -0.011],
    ],
    [0.002, 0.007, 0.009, 0.009, 0.007, 0.009],
    0x455524,
    24,
    7
  )
  m.curl(
    [
      [0.022, 0.037, 0],
      [0.097, 0.051, -0.012],
      [0.174, 0.081, 0.01],
    ],
    [0.007, 0.005, 0.004],
    0x47531e,
    12,
    6
  )
  for (const [x, y, z, angle] of [
    [0.021, 0.095, -0.012, 0.69],
    [0.093, 0.017, 0.001, -1.72],
    [0.105, 0.115, -0.016, -0.54],
  ]) {
    m.oval([x, y, z], [0.012, 0.071, 0.007], 0x586624, [0, 0, angle], 9)
  }
  for (const [x, y, z, r] of [
    [0.08, 0.213, 0, 0.082],
    [0.174, 0.081, 0.01, 0.047],
  ]) {
    for (let k = 0; k < 8; k++) {
      const a = (TAU * k) / 8
      const s = Math.sin(a),
        c = Math.cos(a)
      m.oval(
        [x - 0.52 * r * s, y + 0.52 * r * c, z + 0.09 * r * Math.sin(3 * a)],
        [0.34 * r, 0.55 * r, 0.27 * r],
        k % 4 === 0 ? coral : k % 2 ? 0x9e3219 : 0xbd4621,
        [0.24, 0, a],
        9
      )
    }
    m.oval([x, y, z + 0.08 * r], [r * 0.41, r * 0.37, r * 0.32], 0x8d3016, [], 9)
    for (let k = 0; k < 5; k++) {
      const a = (TAU * k) / 5
      m.oval(
        [x + 0.21 * r * Math.sin(a), y + 0.21 * r * Math.cos(a), z + 0.38 * r],
        [0.052 * r, 0.063 * r, 0.04 * r],
        gold,
        [],
        6
      )
    }
  }
  // The full hand resolves the nail above the pad. Run the lower stem
  // beside it while keeping the fork seated on the highest fingertip.
  support(w, o, m.place(), 15, 25, hand, new Vector3(w.cpu ? 0 : 0.0065, -0.01, 0))
}
