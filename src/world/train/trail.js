import { CatmullRomCurve3, DynamicDrawUsage, Sphere, Vector3 } from 'three'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { rings } from '../sculpt.js'

// A single continuous tail. The rump and the closed hand are in different
// bone frames. The lower curve can sway, the short section in the fist cannot.
export function trail(w, rider, group) {
  const a = rider.actor
  a.trackMount = true
  const knots = Array.from({ length: 14 }, () => new Vector3())
  const curve = new CatmullRomCurve3(knots)
  const grip = knots[7],
    up = new Vector3(),
    sideways = new Vector3()
  const n = w.cpu ? 5 : 8,
    sides = w.cpu ? 9 : 14
  const path = Array.from({ length: 13 * n + 1 }, () => new Vector3())
  const m = new Model(w, 786, 480, 'Хвост с петлёй в ладони')
  const brown = color(0x77391d),
    pale = color(0xf6ca83),
    umber = color(0x4b291a)
  rings(
    m,
    path.length,
    sides,
    (i, q) => [i, Math.cos(q), Math.sin(q)],
    (x, y, z, k) => {
      const u = x / n
      const hair = Math.cos((TAU * k * 4) / sides + 0.3 * u)
      return brown
        .clone()
        .lerp(pale, 0.21 + 0.18 * z + 0.13 * hair + 0.26 * Math.exp(-(((u - 2) / 2) ** 2)))
        .lerp(umber, 0.37 * Math.exp(-(((u - 4.5) / 1.2) ** 2)))
    }
  )
  const sweep = sweeper(m, group, curve, path, n, sides)
  function trace(t) {
    const pace = (a.mount.rideTime ?? t) * a.mount.pace + a.mount.phase
    const sway = (a.mount.gaitWeight ?? 1) * 0.074 * Math.sin(pace - 0.76)
    const body = a.mount.b[1]
    knots[0].set(-0.938, 1.444, 0.024).applyMatrix4(body)
    knots[1].set(-1.31, 1.426, 0.07).applyMatrix4(body)
    knots[2].set(-1.552, 1.621, 0.119 + sway).applyMatrix4(body)
    knots[3].set(-1.547, 1.987, 0.182 + 1.16 * sway).applyMatrix4(body)
    grip.copy(a.tailGrip).applyMatrix4(a.b[15]).applyMatrix4(rider.matrix)
    up.copy(a.tailAxis).transformDirection(a.b[15]).transformDirection(rider.matrix)
    sideways.set(0, 0, 1).cross(up).normalize()
    const offset = (i, h, d) => knots[i].copy(grip).addScaledVector(up, h).addScaledVector(sideways, d)
    knots[4].lerpVectors(knots[3], grip, 0.388).addScaledVector(up, 0.069)
    offset(5, -0.129, 0.079)
    offset(6, -0.063, 0)
    offset(8, 0.063, 0)
    offset(9, 0.223, 0.038)
    offset(10, 0.265, 0.184)
    offset(11, 0.145, 0.265)
    offset(12, 0.047, 0.192)
    offset(13, 0.079, 0.124)
    sweep()
  }
  ;(w.afterHands ??= []).push(trace)
  trace(0)
}

// Parallel transport avoids flipping the colour bands on vertical sections.
export function sweeper(m, group, curve, path, n, sides, radius) {
  const o = m.place(1, 0, 0, 0)
  o.position.set(0, 0, 0)
  group.add(o)
  // Model.place may merge the geometry even if there is just one shape.
  const mesh = o.geometry
  const { position: p, normal: normal } = mesh.attributes
  p.setUsage(DynamicDrawUsage)
  normal.setUsage(DynamicDrawUsage)
  mesh.boundingSphere = new Sphere(new Vector3(-1.63, 2, 0), 1.92)
  const tangent = new Vector3(),
    v = new Vector3(),
    u = new Vector3()
  return () => {
    for (let j = 0; j < path.length; j++) curve.getPoint(j / (path.length - 1), path[j])
    u.set(0, 0, 1)
    for (let j = 0; j < path.length; j++) {
      tangent.subVectors(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]).normalize()
      v.crossVectors(tangent, u).normalize()
      u.crossVectors(v, tangent)
      const s = j / n
      const tuft = radius ? 0 : Math.exp(-(((s - 4.29) / 0.91) ** 2))
      const r = radius
        ? radius(s)
        : 0.0166 + 0.028 * Math.exp(-1.77 * s) + tuft * 0.033 - 0.014 * Math.max(0, (s - 9) * 0.25)
      const centre = path[j]
      for (let i = 0; i < sides; i++) {
        const theta = (i * TAU) / sides
        const f = r * (1 + 0.17 * tuft * Math.sin(4 * theta + 1.3 * s))
        const x = f * Math.cos(theta) * (1 - 0.39 * tuft),
          y = f * Math.sin(theta)
        p.setXYZ(
          j * sides + i,
          centre.x + x * u.x + y * v.x,
          centre.y + x * u.y + y * v.y,
          centre.z + x * u.z + y * v.z
        )
      }
    }
    p.needsUpdate = true
    mesh.computeVertexNormals()
  }
}
