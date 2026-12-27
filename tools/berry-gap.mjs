import assert from 'node:assert/strict'
import { birds } from '../src/cove/birds.js'
import * as T from 'three'
import { randomSeed } from '../src/paint.js'
import { figures } from '../src/cove/figures.js'
import { detail } from '../src/forms.js'
import { perform } from '../src/world/rig.js'
import { point } from '../src/cove/studio.js'
const cell = 0.08
const key = (x, y, z) => x + 541 * y + 323633 * z
const bucket = (x) => Math.floor(x / cell)
for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Scene(),
    rookery: new T.Group(),
    covePaint: new T.ShaderMaterial(),
    paints: [],
    cast: [],
    animate: [],
    after: [],
    r: randomSeed(7934),
    block() {},
  }
  w.scene.add(w.rookery)
  birds(w)
  figures(w)
  w.after.forEach((fn) => fn())
  const get = (n) => w.scene.getObjectByName(n)
  const head = get('Щегол · алая маска'),
    fruit = get('Ягода на тонком стебле')
  const faces = w.cast.filter((a) => a.o.name.startsWith('Под ягодой'))
  const anchor = point(1255, 704, 9.19),
    grip = anchor.clone().sub(point(1100, 724, 9.23))
  assert.equal(faces.length, 3)
  const spheres = []
  // Each drupelet and paint highlight has an independent vertex range.
  // Reconstruct bounding spheres directly from the indexed mesh, skipping
  // only the first connected component (the stem).
  const {
    index,
    attributes: { position },
  } = fruit.geometry
  const end = Array.from({ length: position.count }, (_, i) => i)
  for (let i = 0; i < index.count; i += 3) {
    const tri = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    const lo = Math.min(...tri)
    end[lo] = Math.max(end[lo], ...tri)
  }
  for (let first = 0; first < position.count;) {
    let last = first
    for (let i = first; i <= last; i++) last = Math.max(last, end[i])
    if (first && last - first > 3) {
      const points = Array.from({ length: last - first + 1 }, (_, i) =>
        new T.Vector3().fromBufferAttribute(position, first + i)
      )
      const { center, radius } = new T.Sphere().setFromPoints(points)
      spheres.push([center, radius])
    }
    first = last + 1
  }
  assert.ok(spheres.length > 50)
  const q = new T.Vector3(),
    closest = new T.Vector3(),
    triangle = new T.Triangle()
  const limits = faces.map(() => new T.Box3()),
    skin = faces.map(({ o }) =>
      Array.from({ length: o.geometry.attributes.position.count }, () => new T.Vector3())
    )
  const min = faces.map(() => 0.09),
    closestAt = faces.map(() => null)
  const eye = new T.Vector3(0, 2.85, -25.5)
  for (let f = 0; f <= 360; f++) {
    const t = f / 20
    for (const fn of w.animate) fn(t, eye)
    w.scene.updateMatrixWorld()
    perform(w, t, eye)
    w.scene.updateMatrixWorld()
    assert.ok(fruit.getWorldPosition(q).distanceTo(head.localToWorld(grip.clone())) < 1e-6)
    const moving = spheres.map(([local, r]) => [
      fruit.localToWorld(local.clone()),
      r * Math.max(1, head.parent.scale.y),
    ])
    for (let k = 0; k < faces.length; k++) {
      const { o, b } = faces[k],
        {
          index,
          attributes: { position, joints },
        } = o.geometry
      const vertices = skin[k],
        bounds = limits[k].makeEmpty()
      for (let i = 0; i < vertices.length; i++) {
        const p = vertices[i].fromBufferAttribute(position, i)
        q.copy(p).applyMatrix4(b[joints.getY(i)])
        p.applyMatrix4(b[joints.getX(i)])
          .lerp(q, joints.getZ(i) / 255)
          .applyMatrix4(o.matrixWorld)
        bounds.expandByPoint(p)
      }
      const inRange = moving.filter(([p, r]) => bounds.distanceToPoint(p) < r + min[k])
      if (!inRange.length) continue
      const bins = new Map()
      const id = (i) => (index ? index.getX(i) : i)
      for (let i = 0; i < (index?.count ?? vertices.length); i += 3) {
        const A = vertices[id(i)],
          B = vertices[id(i + 1)],
          C = vertices[id(i + 2)]
        for (let z = bucket(Math.min(A.z, B.z, C.z)); z <= bucket(Math.max(A.z, B.z, C.z)); z++) {
          for (let y = bucket(Math.min(A.y, B.y, C.y)); y <= bucket(Math.max(A.y, B.y, C.y)); y++) {
            for (let x = bucket(Math.min(A.x, B.x, C.x)); x <= bucket(Math.max(A.x, B.x, C.x)); x++) {
              const name = key(x, y, z)
              if (!bins.has(name)) bins.set(name, [])
              bins.get(name).push(i)
            }
          }
        }
      }
      for (const [p, r] of inRange) {
        const d = r + Math.max(0, min[k])
        const candidates = new Set()
        for (let z = bucket(p.z - d); z <= bucket(p.z + d); z++)
          for (let y = bucket(p.y - d); y <= bucket(p.y + d); y++)
            for (let x = bucket(p.x - d); x <= bucket(p.x + d); x++)
              for (const i of bins.get(key(x, y, z)) ?? []) candidates.add(i)
        for (const i of candidates) {
          triangle.set(vertices[id(i)], vertices[id(i + 1)], vertices[id(i + 2)])
          triangle.closestPointToPoint(p, closest)
          const gap = p.distanceTo(closest) - r
          if (gap < min[k]) {
            min[k] = gap
            closestAt[k] = t
          }
        }
      }
    }
  }
  console.log({ cpu, frames: 361, min, closestAt })
  assert.ok(min.every((gap) => gap > 0))
}
