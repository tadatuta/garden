import {
  Vector3,
  InstancedMesh,
  DynamicDrawUsage,
  Matrix4,
  OctahedronGeometry,
  MeshBasicMaterial,
  Sphere,
} from 'three'
import { color } from '../../paint.js'
import { Model, ink, ivory } from '../art.js'
import { X, Z } from '../map.js'
import { sweep } from '../sculpt.js'
import { penitent } from '../costume.js'
import { person } from '../people.js'
import { balance, hold, accents } from './balance.js'
import p190 from './p190.js'

// The broken skate is seen from the side in the panel. Its toe emerges
// obliquely. Only the head, one shoulder and the two reaching arms clear
// the black water. No second exposed deck or seated passenger.
export function fracture(w) {
  const u = 1544,
    v = 591,
    yaw = -1.512,
    s = 1.038
  const rider = person(w, u, v, s, yaw, 'stand', 4, -1.426 * s)
  rider.scale.setScalar(s)
  penitent(w, rider, p190, 15.31, 8.54)
  const a = rider.actor
  a.sled = true
  balance(a, [0, 1.756, 0.89])
  const m = new Model(w, u, v, 'Нос конька в полынье')
  const sections = [
    [-0.25, -0.36, 0.22, 0.071],
    [0.29, -0.17, 0.286, 0.073],
    [0.54, -0.066, 0.289, 0.064],
    [0.704, 0.047, 0.273, 0.062],
    [0.912, 0.271, 0.246, 0.052],
    [1.081, 0.497, 0.189, 0.041],
    [1.152, 0.608, 0.127, 0.032],
    [1.175, 0.661, 0.04, 0.017],
    [1.176, 0.667, 0.004, 0.003],
  ]
  sweep(
    m,
    sections.map(([z, y, b, h]) => [0, y, z, b, h]),
    0xb38848,
    24,
    [0, 1, 0]
  )
  for (const d of [-1, 1]) {
    m.curl(
      sections.map(([z, y, b]) => [d * b, y, z]),
      sections.map((_, j) => (j === 8 ? 0.002 : 0.015)),
      ivory,
      28,
      7
    )
  }
  m.curl(
    sections.map(([z, y, , h]) => [0, y - h - 0.024, z + 0.026]),
    sections.map((_, j) => (j === 8 ? 0.002 : 0.021)),
    0x798989,
    35,
    8
  )
  m.rod([-0.273, 0.159, 0.599], [0.273, 0.03, 0.599], 0.016, 0.019, ink, 10)
  for (const d of [-1, 1]) {
    m.curl(
      [
        [d * 0.252, 0.017, 0.698],
        [d * 0.273, 0.0945 - d * 0.0645, 0.599],
        [d * 0.244, 0.204 - d * 0.061, 0.61],
        [d * 0.252, 0.012, 0.77],
      ],
      [0.019, 0.015, 0.014, 0.006],
      0x472216,
      16,
      7
    )
    m.oval([d * 0.273, 0.0945 - d * 0.0645, 0.599], [0.026, 0.029, 0.028], 0x33231d, [], 10)
  }
  const nose = m.place(s, yaw, 0.525, 0)
  w.block(X(u) - 0.87, Z(v), 0.529)
  const grips = a.body.arms.map((arm) => {
    const d = arm.d
    return hold(
      a,
      arm,
      [d * 0.176, 1.5205 - d * 0.0416, 0.599],
      [0, 0.12, 1],
      [d * 0.78, d > 0 ? -0.236 : 0.47, -0.2]
    )
  })
  a.ice.grips = grips
  a.ice.nose = nose
  chips(w, nose, 8.54, 15.31)
  const delta = new Vector3()
  ;(w.afterHands ??= []).push((t) => {
    if (a.last !== t) return
    delta.y = (nose.position.y - rider.position.y) / s - 1.426
    for (const bar of grips) bar.place(delta)
  })
  const sound = accents(w, a, [
    [-0.39, 'floe', nose, [-0.25, 0.012, 0.81]],
    [0.18, 'wash', nose, [0.21, 0.031, 0.23]],
    [1.61, 'wash', nose, [-0.19, 0.027, 0.31]],
  ])
  w.animate.push((t) => {
    const phase = (2 * Math.PI * (t - 8.54)) / 15.31
    const strain = Math.pow(0.5 + 0.5 * Math.cos(phase), 23)
    a.lurch = Math.sin(phase * 4)
    a.ice.beat = phase * 4
    const lift = 0.018 * Math.sin(phase * 5) + 0.009 * Math.sin(phase * 9)
    nose.position.y = s * (lift - 0.027 * strain)
    rider.position.y = s * (-1.375 + 0.53 * lift - 0.031 * strain + 0.007 * a.lurch)
    sound(t)
  })
}

// Tilt alternate slabs into the water. The two larger splashes occur
// on opposite shoulders, with a short delay between individual droplets.
function chips(w, nose, at, period) {
  const m = new Model(w, 1544, 591, 'Сколы льда у проруби')
  for (let i = 0; i < 18; i++) {
    const a = i * 2.39996
    const r = 1.01 - 0.039 * Math.sin(7 * a) - 0.031 * Math.cos(13 * a) - 0.022 * Math.sin(21 * a)
    const x = -0.47 + 1.43 * Math.cos(a) * r,
      z = 0.87 * Math.sin(a) * r
    const tilt = 0.057 + 0.24 * Math.sin(19 * a)
    const g = m.box(
      [x, -0.011, z],
      [0.073 + 0.048 * Math.cos(a * 3), 0.037, 0.185 + 0.095 * Math.cos(17 * a)],
      (u, y, v) =>
        color(0x344351).lerp(
          color(0xb0bcb5),
          Math.min(0.86, Math.max(0.04, 0.21 + 9 * y + 0.176 * Math.cos(83 * u + 73 * v)))
        ),
      [tilt, -a, 0.07]
    )
    const pos = g.attributes.position
    for (let j = 0; j < pos.count; j++) {
      const lift = pos.getZ(j) - z
      pos.setX(j, pos.getX(j) + 0.036 * Math.sin(16 * lift + i))
    }
    g.computeVertexNormals()
  }
  m.place(1, 0, 0, 0)
  const n = w.cpu ? 9 : 19
  const spray = new InstancedMesh(
    new OctahedronGeometry(1),
    new MeshBasicMaterial({ color: 0xa0b8b7, opacity: 0.67, transparent: true, depthWrite: false }),
    n
  )
  spray.name = 'Капли у носа конька'
  spray.instanceMatrix.setUsage(DynamicDrawUsage)
  spray.boundingSphere = new Sphere(new Vector3(), 1.25)
  const transform = new Matrix4()
  spray.position.copy(nose.position)
  w.scene.add(spray)
  function scatter(t) {
    const local = t - at - period * Math.floor((t - at) / period)
    const second = local > 1
    const time = local - (second ? 1.61 : 0.18)
    spray.visible = time >= 0 && time < 0.59
    if (!spray.visible) return
    let count = 0
    for (let j = 0; j < n; j++) {
      const age = time - 0.017 * (j % 7)
      if (age <= 0) continue
      const speed = 1.55 + 0.68 * Math.sin(j * 7.53)
      const y = age * (speed - 4.905 * age)
      if (y <= 0) continue
      const size = 0.007 + 0.003 * Math.cos(j * 15.44)
      const a = 2.39996 * j
      const x = (second ? -0.37 : -0.25) + 0.51 * age * Math.cos(a)
      const z = (second ? -1 : 1) * (0.237 + age * (0.56 + 0.33 * Math.sin(a)))
      transform.makeScale(size, size * (1 + Math.abs(speed - 9.81 * age)), size).setPosition(x, y, z)
      spray.setMatrixAt(count++, transform)
    }
    spray.count = count
    spray.instanceMatrix.needsUpdate = true
  }
  scatter(0)
  w.animate.push(scatter)
}
