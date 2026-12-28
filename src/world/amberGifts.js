import { Vector3 } from 'three'
import { Model, gold, blue, coral, teal } from './art.js'
import { carp } from './carousel.js'
import { TAU, color } from '../paint.js'

// Find the actual extremum of the articulated hand once. The fingers stay
// together on this load. Their matrix is restored at the end of clearance.
function support(w, o, mesh, bone, finger, hand) {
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
  const base = new Vector3(0, Infinity, 0)
  const vertices = mesh.geometry.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    p.fromBufferAttribute(vertices, i).multiply(mesh.scale).applyQuaternion(mesh.quaternion)
    if (p.y < base.y) base.copy(p)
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
  m.curl(
    [
      [0, 0, 0],
      [-0.034, 0.13, 0.007],
      [-0.06, 0.29, -0.021],
    ],
    [0.019, 0.017, 0.024],
    0x546028,
    10,
    7
  )
  for (const sign of [-1, 1])
    m.oval([sign * 0.094 - 0.04, 0.214, 0], [0.12, 0.035, 0.05], 0x66722c, [0, 0, sign * 0.48], 10)
  for (let k = 0; k < 12; k++) {
    const angle = (TAU * k) / 12
    const r = k % 2 ? 0.105 : 0.064
    m.oval(
      [-0.062 + Math.sin(angle) * r, 0.39 + 0.017 * Math.sin(5 * angle), -0.02 + Math.cos(angle) * r],
      [0.072, 0.131, 0.036],
      k % 3 === 0 ? coral : k % 2 ? 0x982f1b : 0xb8431f,
      [-0.39, angle, 0.07],
      10
    )
  }
  m.oval([-0.06, 0.446, -0.02], [0.064, 0.047, 0.064], gold, [], 9)
  support(w, o, m.place(), 15, 25, hand)
}

export function blueCalyx(w, o) {
  const m = new Model(w, 1057, 784, 'Синий венчик над лбом')
  const { position, joints } = o.geometry.attributes
  const { face } = o.actor.body
  const [x, y, z] = face.origin
  let crown = y
  for (let i = 0; i < position.count; i++)
    if (joints.getX(i) === 3) crown = Math.max(crown, position.getY(i))
  const root = new Vector3(x, crown - 0.009, z)
  m.oval([0, 0, 0], [0.091, 0.038, 0.078], 0x474c32, [], 12)
  for (const d of [-1, 1]) {
    m.curl(
      [
        [d * 0.012, 0, 0],
        [d * 0.049, 0.079, 0.012],
        [d * 0.02, 0.17, 0],
        [0, 0.27, -0.015],
      ],
      [0.026, 0.033, 0.02, 0.002],
      d > 0 ? blue : teal,
      13,
      7
    )
    m.curl(
      [
        [d * 0.027, 0.08, 0.01],
        [d * 0.086, 0.057, 0.05],
        [d * 0.15, -0.125, 0.036],
      ],
      [0.011, 0.029, 0.002],
      blue,
      12,
      7
    )
  }
  const crownMesh = m.place()
  o.add(crownMesh)
  crownMesh.position.copy(root)
  ;(w.afterHands ??= []).push(() => {
    crownMesh.quaternion.setFromRotationMatrix(o.actor.b[3])
    crownMesh.position.copy(root).applyMatrix4(o.actor.b[3])
  })
}
