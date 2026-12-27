import * as T from 'three'
import { Model } from '../art.js'
import { color, fb, TAU } from '../../paint.js'
import { pulse } from '../rig.js'
import { bearer } from './p65.js'

const period = 21.8
const hoist = 5.46
const half = 0.455
// The streamer first rolls back toward the shaft, then opens to the right.
const course = [
  [0.012, hoist, half],
  [0.224, 5.375, 0.389],
  [0.5, 5.16, 0.312],
  [0.874, 4.91, 0.227],
  [1.343, 4.683, 0.155],
  [1.817, 4.472, 0.119],
  [2.219, 4.174, 0.098],
  [2.392, 3.858, 0.076],
  [2.254, 3.573, 0.064],
  [1.887, 3.398, 0.058],
  [1.742, 3.167, 0.056],
  [1.929, 2.956, 0.067],
  [2.312, 2.896, 0.055],
  [2.675, 2.981, 0.037],
  [2.987, 3.078, 0.002],
]
const outline = new T.CatmullRomCurve3(course.map(([x, y]) => new T.Vector3(x, y, 0)))
function station(f) {
  const p = outline.getPoint(f)
  const tangent = outline.getTangent(f)
  const root = T.MathUtils.smoothstep(f, 0, 0.12)
  const normal = new T.Vector2(-tangent.y * root, 1 + (tangent.x - 1) * root).normalize()
  return { f, root, p, normal }
}
function surface(m, samples, sides, index, shade, flame = false) {
  const g = new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(sides.length * 3), 3))
  m.ink(g, (_x, _y, _z, i) => shade(i))
  if (flame) m.luminous(g)
  const offset = m.shapes.slice(0, -1).reduce((n, shape) => n + shape.attributes.position.count, 0)
  return { samples, sides, offset }
}

function weave(m) {
  const n = m.world.cpu ? 44 : 78,
    across = m.world.cpu ? 10 : 16,
    near = across + 1
  const index = [],
    samples = [],
    sides = []
  for (let i = 0; i <= n; i++) {
    const f = i / n
    const k = f * (course.length - 1),
      j = Math.min(course.length - 2, Math.floor(k))
    const width = T.MathUtils.lerp(course[j][2], course[j + 1][2], k - j)
    const strip = station(f)
    for (let j = 0; j <= across; j++) {
      const side = (2 * j) / across - 1
      samples.push(strip)
      sides.push(width * side)
      const q = i * near + j
      if (i && j) index.push(q - near - 1, q - near, q, q - near - 1, q, q - 1)
    }
  }
  const ink = color(0x141216),
    selvedge = color(0x30271e)
  return surface(m, samples, sides, index, (i) => {
    const f = samples[i].f,
      side = (2 * (i % near)) / across - 1
    const nap = fb(21 * f, 9 * side)
    return ink
      .clone()
      .lerp(selvedge, Math.abs(side) > 0.99 ? 0.63 : 0.12 + 0.37 * Math.max(0, nap))
      .multiplyScalar(1 + 0.36 * nap + 0.1 * Math.sin(side * 21 + 19 * f))
  })
}

function fleck(m, direction) {
  const samples = [station(0.086)],
    sides = [0.064],
    index = []
  const n = m.world.cpu ? 14 : 25
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n
    const radius = 1 + 0.05 * Math.sin(a * 3 + 0.7) + 0.025 * Math.cos(a * 5)
    samples.push(station(0.086 + 0.019 * Math.cos(a) * radius))
    sides.push(0.064 + 0.078 * Math.sin(a) * radius)
    const j = ((i + 1) % n) + 1
    if (direction > 0) index.push(0, i + 1, j)
    else index.push(0, j, i + 1)
  }
  const pale = color(0xf6c965),
    old = color(0xc89b3e)
  return {
    ...surface(
      m,
      samples,
      sides,
      index,
      (i) =>
        i
          ? old
              .clone()
              .lerp(pale, 0.42 + 0.2 * Math.sin(i))
              .multiplyScalar(1.43)
          : pale.clone().multiplyScalar(1.64),
      true
    ),
    bias: direction * 0.005,
  }
}

function staff(m) {
  const lacquer = color(0x392821),
    ridge = color(0x57402e)
  m.rod([0, 0.011, 0], [0, 5.989, 0], 0.024, 0.013, (x, y, z) =>
    lacquer.clone().lerp(ridge, 0.3 + 0.46 * fb(y * 4.9 + 16 * x, 68 * z))
  )
  m.rod([0, 0.001, 0], [0, 0.148, 0], 0.025, 0.027, 0x292423)
  m.rod([0, 5.925, 0], [0, 6.2, 0], 0.024, 0.001, 0x514338)
  // Two bindings catch both cloth and wood, with one turn at the socket.
  for (const y of [hoist - half + 0.024, hoist + half - 0.024])
    for (const turn of [-0.012, 0, 0.012])
      m.ring([0.004, y + turn, 0], 0.021, 0.005, 0x57422d, undefined, 12)
  m.ring([0, 5.958, 0], 0.019, 0.005, 0x4a3d31, undefined, 12)
}

function wind(s, width, angle, gust, slack, point) {
  const { f, root, p, normal } = s
  const phase = 3 * angle - 10 * f
  const ripple = Math.sin(phase)
  const reach = f * f
  const roll = root * (0.21 * Math.sin(phase - 0.86) + 0.22 * gust * Math.sin(11 * f + 0.4))
  const edge = width * Math.cos(roll)
  return point.set(
    p.x + normal.x * edge + reach * (0.14 * ripple + 0.18 * gust - 0.14 * slack),
    p.y + normal.y * edge + reach * (0.1 * Math.sin(phase + 1.21) + 0.16 * gust - 0.15 * slack),
    root * (0.098 * Math.sin(8.7 * f - 0.41) + (0.046 + 0.34 * reach) * ripple) +
      f * (0.19 * gust - 0.16 * slack) +
      width * Math.sin(roll)
  )
}

export function pennon(w, guard) {
  const a = guard.actor
  bearer(guard, period)
  const m = new Model(w, a.u, a.v, 'Чёрное знамя')
  staff(m)
  const panels = [weave(m), fleck(m, 1), fleck(m, -1)]
  for (const g of m.shapes) if (!g.hasAttribute('normal')) g.computeVertexNormals()
  const mesh = m.place(guard.scale.y)
  const p = mesh.geometry.attributes.position.setUsage(T.DynamicDrawUsage)
  mesh.geometry.attributes.normal.setUsage(T.DynamicDrawUsage)

  const cloth = new T.Object3D(),
    grip = new T.Object3D()
  mesh.add(cloth, grip)
  const flutter = station(0.645)
  const work = new T.Vector3(),
    contact = new T.Vector3()
  const foot = new T.Vector3(),
    axis = new T.Vector3()
  const up = new T.Vector3(0, 1, 0)
  const shaft = new T.Vector3(0.3, 0, 0.325)
  guard.updateMatrixWorld()
  const rest = shaft.clone().applyMatrix4(guard.matrixWorld).sub(guard.position)
  const height = a.body.arms[1].wrist[1] + 0.025
  rest.x -= 0.15 * height * guard.scale.y
  rest.z += 0.026 * height * guard.scale.y

  // The heel stays on the stone. The shaft follows the closed grasp
  // after crowd clearance, which can redirect the wrist in a tight rank.
  const support = () => {
    foot.copy(guard.position).add(rest)
    contact.set(shaft.x, height, shaft.z).applyMatrix4(a.b[18]).applyMatrix4(guard.matrixWorld)
    axis.subVectors(contact, foot)
    grip.position.set(0, axis.length() / guard.scale.y, 0)
    mesh.quaternion.setFromUnitVectors(up, axis.normalize())
    mesh.position.copy(foot)
    mesh.updateMatrixWorld(true)
  }
  support()
  ;(w.afterHands ??= []).push(support)

  let last
  function follow(t) {
    if (t === last) return
    last = t
    const phase = ((t % period) + period) % period
    const angle = (phase * TAU) / period
    const gust = pulse(phase, 8.42, 9.61, 9.89, 11.42)
    const slack = pulse(phase, 14.1, 15.91, 16.73, 19.23)
    for (const { samples, sides, offset, bias = 0 } of panels)
      for (let i = 0; i < samples.length; i++) {
        wind(samples[i], sides[i], angle, gust, slack, work)
        p.setXYZ(offset + i, work.x, work.y, work.z + bias)
      }
    wind(flutter, 0, angle, gust, slack, cloth.position)
    p.needsUpdate = true
    mesh.geometry.computeVertexNormals()
    cloth.updateMatrixWorld()
  }
  follow(0)
  mesh.geometry.computeBoundingSphere()
  mesh.geometry.boundingSphere.radius += 0.39
  w.animate.push(follow)
  return { cloth, grip }
}
