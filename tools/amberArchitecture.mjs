import assert from 'node:assert/strict'
import * as T from 'three'
import { createScene } from './lib/scene.js'
import { surface, partition, failPose, assertClear } from './lib/contacts.mjs'
import { amberHouse } from '../src/world/amberHouse.js'
import { Model } from '../src/world/art.js'
import { bearing, locate, voices } from '../src/acoustics.js'
import { crossedCue } from '../src/world/events.js'

function measured(o) {
  const mesh = surface(o)
  mesh.touch = partition(mesh)
  mesh.skin()
  return mesh
}

// Keep the pre-merge pieces separate for this test. Every applied stroke
// must reach the body of the house through actual triangle contacts.
function attached(w, house) {
  const m = new Model(w, 1077, 745, house.name)
  amberHouse(m)
  const pieces = m.shapes.map((g) => measured(new T.Mesh(g)))
  const linked = new Set([pieces[0]])
  for (let size = -1; size !== linked.size;) {
    size = linked.size
    for (const piece of pieces) {
      if (linked.has(piece)) continue
      for (const other of linked) {
        if (piece.box.intersectsBox(other.box) && piece.touch(other)) {
          linked.add(piece)
          break
        }
      }
    }
  }
  for (const [i, piece] of pieces.entries())
    if (!linked.has(piece))
      failPose(
        'Detached ' + m.shapes[i].type,
        0,
        [house.name],
        piece.box.getCenter(new T.Vector3()).applyMatrix4(house.matrixWorld)
      )
  return linked.size
}

function nearest(mesh, p) {
  const q = new T.Vector3()
  let distance = Infinity
  for (const { tri } of mesh.tris)
    distance = Math.min(distance, tri.closestPointToPoint(p, q).distanceTo(p))
  return distance
}
for (const cpu of [true, false]) {
  const w = createScene('amber', { cpu })
  w.pose(0)
  const house = w.scene.getObjectByName('Янтарный дом')
  const skirt = house.getObjectByName('Прозрачный козырёк янтарного дома')
  const ornament = w.scene.getObjectByName('Полумесяц и золотые усики янтарного дома')
  const bead = w.scene.getObjectByName('Чёрная капля на золотой петле')
  const pieces = attached(w, house)
  assert.equal(skirt.material, w.film)
  assert(skirt.material.isShaderMaterial)
  assert(skirt.material.transparent)
  const walls = measured(house),
    fixed = measured(ornament),
    hanging = measured(bead)
  assert(walls.touch(measured(skirt)), 'canopy lost its seat')
  assert(walls.touch(fixed), 'crescent or branch lost its seat')
  // A clear band at both head heights even with the separate trim present.
  const probe = new T.Raycaster()
  for (const [x, y] of [
    [-0.98, 2.12],
    [0, 7.24],
  ])
    for (const offset of [-0.59, 0, 0.59]) {
      probe.set(house.localToWorld(new T.Vector3(x + offset, y, 5)), new T.Vector3(0, 0, -1))
      const first = probe.intersectObjects([house, ornament])[0]
      if (!first || first.point.z > house.position.z - 1.75)
        failPose('Obstructed opening', 0, [house.name], first?.point ?? probe.ray.origin)
    }
  const sources = voices(w).filter((v) => v.object === bead)
  assert.equal(sources.length, 1)
  const [source] = sources
  assert.equal(source.name, 'chain')
  const [period, at] = source.cue
  const camera = new T.PerspectiveCamera()
  const point = new T.Vector3()
  let previous
  for (const t of [at, at + period, at + 2 * period]) {
    assert.notEqual(crossedCue(t - 0.01, t, ...source.cue), null)
    assert.equal(crossedCue(t, t, ...source.cue), null)
    const offsets = [-0.01, 0, 0.01].map((delta) => {
      w.pose(t + delta)
      hanging.skin()
      assertClear(hanging.touch(fixed), t + delta)
      assertClear(hanging.touch(walls), t + delta)
      locate(source, point)
      if (nearest(fixed, point) > 0.014 || nearest(hanging, point) > 0.014)
        failPose('Chain sound outside the links', t + delta, [bead.name, ornament.name], point)
      if (delta === 0) {
        if (previous) assert(previous.distanceTo(point) < 1e-6)
        previous = point.clone()
        for (const side of [-1, 1]) {
          camera.position.copy(point).add(new T.Vector3(-side, 0, 2))
          const mix = bearing(camera, point, source.range)
          assert(mix.gain > 0.5 && mix.side * side > 0.3)
        }
        camera.position.copy(point).add(new T.Vector3(0, 0, source.range + 1))
        assert.equal(bearing(camera, point, source.range).gain, 0)
      }
      return bead.rotation.z
    })
    assert(offsets[1] > offsets[0] && offsets[1] > offsets[2], 'sound missed the reversal')
  }
  console.log(cpu ? 'lite' : 'full', pieces, 'connected pieces, two apertures, chain at three reversals')
}
