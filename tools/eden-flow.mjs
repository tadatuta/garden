import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { spring } from '../src/wings.js'
import { transplant } from '../src/world/art.js'
for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    r: randomSeed(738),
    scene: new T.Scene(),
    paints: [],
    block() {},
    after: [],
    animate: [],
    uniforms: { time: { value: 0 } },
  }
  const events = []
  transplant(w, (local) => spring(local, (...args) => events.push(args)), 216, 546, 1.07, 0, -10)
  for (const f of w.after) f()
  const jet = w.scene.getObjectByName('Падающая вода')
  const [spray, ...rings] = jet.children
  const pour = w.animate.at(-1)
  const prev = new T.Matrix4(),
    pos = new T.Vector3()
  const seen = new Set()
  assert.equal(rings.length, 15)
  const columns = cpu ? 7 : 10,
    rows = cpu ? 48 : 76
  // The open bowl and the two independent fruit stems leave daylight
  // above the globe. Check the openings from both sides of the sculpture.
  const body = new T.Mesh(
    jet.parent.children.find((o) => o.isMesh && o !== jet).geometry,
    new T.MeshBasicMaterial({ side: T.DoubleSide })
  )
  const ray = new T.Raycaster()
  const hit = (from, to, target = body) => {
    const delta = to.clone().sub(from)
    ray.far = delta.length()
    ray.set(from, delta.normalize())
    return ray.intersectObject(target, false)[0]
  }
  for (const side of [-1, 1]) {
    const across = (x) => hit(new T.Vector3(side * x, 7.11, -5), new T.Vector3(side * x, 7.11, 5))
    assert(across(1.84) && across(3.62) && !across(2.59), 'bowl or lateral pod')
  }
  const g = jet.geometry.attributes.position
  for (let i = 0; i < 5; i++) {
    const first = i * (rows + 1) * columns
    const centreAt = (k) => {
      const centre = new T.Vector3()
      for (let j = 0; j < columns; j++) centre.add(pos.fromBufferAttribute(g, first + k * columns + j))
      return centre.divideScalar(columns)
    }
    const lip = centreAt(0)
    assert(Math.abs(Math.hypot(lip.x, lip.z) - (lip.y > 9 ? 2.71 : 4.32)) < 1e-5)
    const direction = new T.Vector3(lip.x, 0, lip.z).normalize()
    const outlet = hit(
      lip.clone().addScaledVector(direction, 0.05),
      lip.clone().addScaledVector(direction, -0.04)
    )
    assert(outlet && outlet.point.distanceTo(lip) < 0.02, 'detached jet ' + i)
    // The whole centreline lies in one vertical plane. Discard
    // triangles strictly to either side once, before testing all rows.
    const {
      index,
      attributes: { position },
    } = body.geometry
    const plane = Float32Array.from(
      { length: position.count },
      (_, j) => position.getX(j) * direction.z - position.getZ(j) * direction.x
    )
    const slice = []
    for (let j = 0; j < index.count; j += 3) {
      const a = index.getX(j),
        b = index.getX(j + 1),
        c = index.getX(j + 2)
      if (
        Math.min(plane[a], plane[b], plane[c]) <= 1e-5 &&
        Math.max(plane[a], plane[b], plane[c]) >= -1e-5
      )
        slice.push(a, b, c)
    }
    const section = new T.Mesh(
      new T.BufferGeometry().setAttribute('position', position).setIndex(slice),
      body.material
    )
    let p = lip.clone().addScaledVector(direction, 0.03)
    for (let j = 1; j <= rows; j++) {
      const next = centreAt(j)
      assert(!hit(p, next, section), 'jet ' + i + ' strikes the ceramic or rocks at station ' + j)
      p = next
    }
    assert(p.distanceTo(rings[i * 3].position) < 0.024)
  }
  const last = []
  for (let n = 0; n <= 1200; n++) {
    pour(n / 100)
    for (const [x, z, kind, y] of events) {
      const i = rings.findIndex(
        (r) => r.getWorldPosition(pos).distanceTo(new T.Vector3(x, y, z)) < 0.00001
      )
      assert(i >= 0 && i % 3 === 0)
      assert(rings[i].visible && !rings[i + 1].visible && !rings[i + 2].visible)
      assert(rings[i].scale.x < 0.13)
      assert(['fin', 'web'].includes(kind))
      assert(last[i / 3].distanceTo(rings[i].position) < 0.21)
      spray.getMatrixAt(((i / 3) * spray.count) / 5, prev)
      assert(pos.setFromMatrixPosition(prev).distanceTo(rings[i].position) < 0.04)
      seen.add(i)
    }
    events.length = 0
    for (let i = 0; i < 5; i++) {
      spray.getMatrixAt((i * spray.count) / 5 + 1, prev)
      last[i] = new T.Vector3().setFromMatrixPosition(prev)
    }
    pour(n / 100)
    assert.equal(events.length, 0)
  }
  assert.equal(seen.size, 5)
  console.log(cpu ? 'lite' : 'full', seen.size, 'spouts, impact, sound and pause')
}
