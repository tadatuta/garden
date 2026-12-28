import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { terrain } from './lib/terrain.mjs'
import { terrainY } from '../src/world/grove.js'
import { bridge } from '../src/world/city.js'
import { X, Z, closeUps } from '../src/world/map.js'

const bed = terrain()
for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    scene: new T.Scene(),
    paints: [],
    cast: Array(53),
    animate: [],
    cpu,
    r: randomSeed(2143019306),
    blocks: [],
    block(...p) {
      this.blocks.push(p)
    },
  }
  bridge(w)
  w.scene.updateMatrixWorld()
  const arch = w.scene.getObjectByName('Мост и ворота')
  // The bridge was widened in both horizontal axes for the adult column.
  // Cast through the whole deck at the same sample spacing in stonework
  // coordinates. Keep distances from the walker in world metres.
  const span = 1.5
  assert.deepEqual(arch.scale.toArray(), [span, 1, span])
  const x = X(1518),
    z = Z(225)
  const through = new T.Vector3(0, 0, -1),
    down = new T.Vector3(0, -1, 0)
  const ray = new T.Raycaster()
  let openings = 0,
    width = 0,
    open = false
  for (let k = -106; k <= 106; k++) {
    const u = x + 0.05 * k * span
    ray.set(new T.Vector3(u, 0.232, z + 1.8 * span), through)
    const clear = !ray.intersectObject(arch, false).length
    if (clear && !open) openings++
    if (clear) width += 0.05 * span
    open = clear
    for (const v of [z - 0.88 * span, z, z + 0.88 * span]) {
      ray.set(new T.Vector3(u, 2, v), down)
      const hit = ray.intersectObject(arch, false)[0]
      assert(hit && Math.abs(hit.point.y - 1.565) < 0.0001, [u, v, hit?.point.y])
      assert(w.blocks.some(([a, b, r]) => Math.hypot(u - a, v - b) < r + 0.31))
    }
  }
  assert(openings === 1 && width > 2.7 * span && width < 3.05 * span)
  for (const [key, p] of Object.entries(closeUps.fire)) {
    assert(
      w.blocks.every(([a, b, r]) => Math.hypot(p.x - a, p.z - b) > r + 0.4),
      key
    )
  }
  // Roll and drift have different periods. Sample the hull, mast and cloth
  // against the outermost stones and the actual triangles of the riverbed.
  const boat = w.scene.getObjectByName('Красный парус')
  const edge = new T.Box3().setFromObject(arch).min.z
  const p = new T.Vector3()
  const vertices = boat.geometry.attributes.position
  let clearance = Infinity,
    underKeel = Infinity
  for (let t = 0; t <= 100; t += 0.25) {
    for (const animate of w.animate) animate(t)
    boat.updateMatrixWorld()
    let keel = Infinity
    for (let i = 0; i < vertices.count; i++) {
      p.fromBufferAttribute(vertices, i).applyMatrix4(boat.matrixWorld)
      clearance = Math.min(clearance, edge - p.z)
      keel = Math.min(keel, p.y)
      underKeel = Math.min(underKeel, p.y - terrainY(bed, p.x, p.z))
    }
    assert(keel < 0 && underKeel > 0 && clearance > 0, JSON.stringify({ t, keel, underKeel, clearance }))
  }
  console.log({ cpu, openings, width, landings: Object.keys(closeUps.fire).length, clearance, underKeel })
}
