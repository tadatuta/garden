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
import { gap, partition, surface } from './mesh-contact.mjs'

const ground = terrain()
for (const cpu of [true, false]) {
  detail(cpu)
  const blocks = []
  const w = {
    cpu,
    ground,
    scene: new Scene(),
    cast: [],
    animate: [],
    paints: [null, new MeshBasicMaterial({ side: DoubleSide })],
    block: (...args) => blocks.push(args),
  }
  const wall = moonPalace(w)
  w.scene.updateMatrixWorld()
  const x = X(1046),
    z = Z(185)
  const figures = w.scene.getObjectByName('На месяце и у входа во дворец')
  const stone = surface(wall)
  const intersect = partition(stone)
  const people = surface(figures)
  stone.skin()
  people.skin()
  // Locate the supporting triangles on the palace itself. A visible
  // gap can open on the simpler mesh, especially on the sickle.
  for (const [a, b, c, radius] of [
    [-5.31, 17.64, -0.035, 0.11],
    [-4.5, 16.17, 0.024, 0.12],
    [-4.51, 11.24, -0.07, 0.12],
    [-4.12, 11.16, 0.17, 0.12],
    [-4.58, 9.44, -0.028, 0.11],
    [-4.34, 9.51, 0.287, 0.13],
    [0.215, 12.128, 0.078, 0.19],
    [0.277, 12.17, 0.41, 0.2],
    [-0.465, 12.468, 1.05, 0.25],
    [2.754, 10.24, 0.785, 0.11],
    [1.522, 6.028, 1.22, 0.22],
    [1.095, 2.243, 3.95, 0.14],
    [1.584, 0.686, 3.544, 0.13],
  ]) {
    const point = wall.localToWorld(new Vector3(a, b, c))
    const tris = people.tris.filter(({ tri }) =>
      [tri.a, tri.b, tri.c].some((v) => v.distanceTo(point) < radius)
    )
    const patch = { tris, skin() {} }
    partition(patch)
    if (!intersect(patch) && gap(patch, null, stone) > 0.009)
      failPose('Lost palace support', 0, [wall.name, figures.name], point)
  }
  // Keep the full diameter of the walking capsule clear between the
  // jambs, even at the two forward-reaching hands.
  for (const p of people.points)
    if (p.y < 2 && Math.abs(p.x - x) < 0.35) failPose('Wader in channel', 0, [figures.name], p)
  for (const [a, b] of [
    [-1.686, 2.758],
    [-1.508, 2.316],
    [-0.294, 3.411],
    [-0.487, 3.805],
    [2.13, 4.409],
  ]) {
    const centre = wall.localToWorld(new Vector3(a, 0, b))
    let sole = Infinity
    for (const p of people.points)
      if (Math.hypot(p.x - centre.x, p.z - centre.z) < 0.138)
        sole = Math.min(sole, p.y - terrainY(ground, p.x, p.z))
    if (sole > 0.025 || sole < -0.028) failPose('Foot off river bed', 0, [figures.name], centre)
  }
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
    ray.set(new Vector3(X(1059) + a, 2.02, z + 5), new Vector3(0, 0, -1))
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
