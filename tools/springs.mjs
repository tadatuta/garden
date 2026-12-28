import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { terrainY } from '../src/world/grove.js'
import { X, Z } from '../src/world/map.js'
import { headwaters, sinks } from '../src/world/relief.js'
import { wellsprings, outlets } from '../src/world/wellsprings.js'
import { terrain } from './lib/terrain.mjs'

const bed = terrain()
for (const cpu of [true, false]) {
  detail(cpu)
  const blocks = []
  const w = {
    cpu,
    scene: new T.Scene(),
    animate: [],
    after: [],
    paints: Array(3).fill(new T.MeshBasicMaterial({ side: T.DoubleSide })),
    uniforms: { time: { value: 0 } },
    block: (...args) => blocks.push(args),
  }
  wellsprings(w)
  for (const after of w.after) after()
  w.scene.updateMatrixWorld()
  const jets = w.scene.getObjectsByProperty('name', 'Падающая вода')
  assert.equal(jets.length, 2)
  const rings = jets.map((jet, i) => {
    const [u, v] = headwaters[i]
    const rock = w.scene.children.find((o) => o.isMesh && o.position.x === X(u))
    assert(rock && rock.position.z === Z(v))
    // Follow the jet out of a recessed crack, with stone both above
    // and below. The entire first section must lie inside the face.
    const p = jet.geometry.attributes.position
    const origin = jet.localToWorld(new T.Vector3(0, p.getY(0), p.getZ(0)))
    const lip = origin.clone()
    lip.z = Z(v)
    const ray = (y, z) => new T.Raycaster(lip, new T.Vector3(0, y, z)).intersectObject(rock)[0]?.distance
    const flow = jet.geometry.attributes.flow
    for (let j = 0; j < p.count && flow.getW(j) === 0; j++) {
      origin.fromBufferAttribute(p, j).applyMatrix4(jet.matrixWorld)
      lip.set(origin.x, origin.y, Z(v))
      const depth = ray(0, -1)
      assert(depth > 0.1 && depth < lip.z - origin.z - 0.05)
    }
    lip.set(X(u), p.getY(0), Z(v))
    lip.z -= 0.21
    assert(ray(1, 0) > 0.09 && ray(1, 0) < 0.6 && ray(-1, 0) > 0.12 && ray(-1, 0) < 0.6)
    const ring = jet.children[1]
    const hit = ring.getWorldPosition(new T.Vector3())
    assert(terrainY(bed, hit.x, hit.z) < -0.15)
    assert(Math.abs(hit.x - X(u)) < 0.01 && hit.z - Z(v) > 0.75 && hit.z - Z(v) < 1)
    assert(blocks.every(([x, z, r]) => Math.hypot(hit.x - x, hit.z - z) > r + 0.4))
    assert(blocks.some(([x, z, r]) => Math.hypot(origin.x - x, origin.z - z) < r))
    return ring
  })
  outlets(w)
  w.scene.updateMatrixWorld()
  for (const [u, v] of sinks) {
    const ledge = w.scene.children.find((o) => o.name === 'Промоина под берегом' && o.position.x === X(u))
    for (const dx of [-0.32, 0, 0.32]) {
      const p = new T.Vector3(X(u) + dx, 0.04, Z(v))
      assert(terrainY(bed, p.x, p.z) < -0.1)
      const cast = (y, z) =>
        new T.Raycaster(p, new T.Vector3(0, y, z)).intersectObject(ledge)[0]?.distance
      assert(cast(1, 0) > 0.19 && cast(1, 0) < 0.81)
      assert(cast(0, 1) > 0.41 && cast(0, 1) < 1.34 && !cast(0, -1))
      assert(blocks.some(([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r))
    }
  }
  const count = [0, 0]
  w.pitSound = (x, z, kind, y) => {
    const point = new T.Vector3(x, y, z)
    const id = rings.findIndex((ring) => ring.getWorldPosition(new T.Vector3()).distanceTo(point) < 1e-6)
    assert(id >= 0 && rings[id].visible && rings[id].scale.x < 0.11)
    assert.equal(kind, id === 0 ? 'web' : 'fin')
    count[id]++
  }
  const sample = (t) => {
    for (const fn of w.animate) fn(t)
  }
  for (let i = 0; i <= 600; i++) sample(i / 100)
  assert(count.every((n) => n >= 4))
  const hits = count.slice()
  for (const t of [6, 0, 0.51, 0.51, 0.96, 8, 0]) sample(t)
  assert.deepEqual(count, hits)
  console.log(cpu ? 'lite' : 'full', 'Two recessed springs, wet landings, local splash counts', hits)
}
