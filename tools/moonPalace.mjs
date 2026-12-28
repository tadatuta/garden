import assert from 'node:assert/strict'
import { DoubleSide, MeshBasicMaterial, PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three'
import { detail } from '../src/forms.js'
import { X, Z } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { moonPalace } from '../src/world/moonPalace.js'
import { bearing, locate, voices } from '../src/acoustics.js'
import { crossedCue } from '../src/world/events.js'
import { terrain } from './lib/terrain.mjs'
import { failPose } from './lib/contacts.mjs'
import { partition, surface } from './mesh-contact.mjs'

const ground = terrain()
for (const cpu of [true, false]) {
  detail(cpu)
  const blocks = []
  const w = {
    cpu,
    scene: new Scene(),
    cast: [],
    animate: [],
    paints: [null, new MeshBasicMaterial({ side: DoubleSide })],
    block: (...args) => blocks.push(args),
  }
  const wall = moonPalace(w)
  w.scene.updateMatrixWorld()
  const x = X(1011),
    z = Z(213)
  // Test the actual triangles above the heightfield and the walking
  // cylinders independently. The bed slopes up at the rear portal.
  const up = new Vector3(0, 1, 0)
  const ray = new Raycaster()
  let clearance = Infinity
  for (let i = -12; i <= 12; i++) {
    const b = z + i * 0.25
    for (const a of [x - 0.36, x, x + 0.36]) {
      const p = new Vector3(a, terrainY(ground, a, b), b)
      if (blocks.some(([u, v, r]) => Math.hypot(a - u, b - v) < r))
        failPose('River blocked', 0, [wall.name], p)
      ray.set(p, up)
      const hit = ray.intersectObject(wall, false)[0]
      if (!hit || hit.distance < 1.96)
        failPose('Insufficient vault clearance', 0, [wall.name], hit?.point ?? p)
      clearance = Math.min(hit.distance, clearance)
    }
  }
  // A recess in the right pier must have a rim, a real cavity and a back.
  function depth(a) {
    ray.set(new Vector3(X(1024) + a, 2.02, z + 5), new Vector3(0, 0, -1))
    return ray.intersectObject(wall, false)[0]?.distance
  }
  const inside = depth(1.88)
  for (const edge of [1.02, 2.74]) assert(inside > depth(edge) + 0.71 && inside < 3)
  const [voice] = voices(w).filter((v) => v.detail && v.name === 'brush')
  assert(voice.event && voice.cue)
  const [period, start] = voice.cue
  assert.equal(crossedCue(start - 0.1, start, ...voice.cue), 0)
  const tree = voice.object
  const root = tree.getWorldPosition(new Vector3())
  // The moving trunk must keep penetrating the seed lip throughout
  // the rustle. Restrict triangle tests to this joint, clear of the crown.
  const seed = surface(wall, null, (a, b, c) =>
    [a, b, c].some((p) => p.x > 1 && p.x < 2.5 && p.y > 10.45 && p.y < 11.83)
  )
  const trunk = surface(tree, null, (a, b, c) => Math.min(a.y, b.y, c.y) < 0.59)
  const contact = partition(seed)
  partition(trunk)
  seed.skin()
  const sample = (t) => {
    for (const animate of w.animate) animate(t)
    w.scene.updateMatrixWorld()
    assert(root.distanceTo(tree.getWorldPosition(new Vector3())) < 1e-6)
    trunk.skin()
    if (!contact(trunk)) failPose('Root detached from seed', t, [tree.name, wall.name], root)
    return locate(voice, new Vector3())
  }
  for (let i = 0; i <= 40; i++) sample(start + i / 20)
  const rest = sample(start),
    gust = sample(start + 0.85)
  assert(rest.y > 12 && rest.distanceTo(gust) > 0.08)
  assert(gust.distanceTo(sample(start + 0.85 + period)) < 1e-6)
  const listener = new PerspectiveCamera()
  listener.position.set(x, 1.6, z)
  assert.equal(bearing(listener, gust, voice.range).gain, 0)
  listener.position.copy(gust).add(new Vector3(-2, 0, 1))
  const near = bearing(listener, gust, voice.range)
  assert(near.side > 0 && near.gain > 0.5 && voice.gain < 0.15)
  console.log(cpu ? 'lite' : 'full', clearance.toFixed(2), 'm clear, recessed oval, rustling canopy')
}
