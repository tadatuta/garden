import assert from 'node:assert/strict'
import { DoubleSide, Raycaster, Vector3 } from 'three'
import { voices, locate } from '../src/acoustics.js'
import { cuts } from '../src/foley.js'
import { cueSpeed } from '../src/world/events.js'
import { entrance } from '../src/world/map.js'
import { createScene } from './lib/scene.js'
import { surface, partition, assertClear, failPose } from './lib/contacts.mjs'
import { gap } from './mesh-contact.mjs'

for (const cpu of [true, false]) {
  const w = createScene('cave', { cpu })
  w.pose(0)
  const get = (name) => w.scene.getObjectByName(name)
  const grotto = get('Зелёный грот')
  const origin = grotto.position
  function inspect(object, bones) {
    const mesh = surface(object, bones)
    const hits = partition(mesh)
    mesh.skin()
    return { object, mesh, hits }
  }
  const stone = inspect(grotto)
  const neck = inspect(get('Стеклянное горлышко'))
  const tube = inspect(get('Косая стеклянная трубка'))
  const birds = inspect(get('Обод стекла и две синие птицы'))
  const [seated, kneeling] = w.cast.map((a) => inspect(a.o, a.b))
  assert.deepEqual(
    w.cast.map((a) => a.key),
    ['garden/@1315,951', 'garden/@1294,956']
  )
  for (const obj of [neck, tube]) {
    const { material } = obj.object
    assert(
      material === w.film && material.transparent && !material.depthWrite && material.side === DoubleSide
    )
    assert(stone.hits(obj.mesh), 'glass detached')
  }
  // Trace a shoulder-width corridor between the piers, through both
  // openings, and check the same route against the actual collision discs.
  for (const side of [-1, 1]) {
    const x = origin.x + 3.16 * side
    assert(w.blocks.some(([u, v, r]) => Math.abs(x - u) < 0.001 && v === origin.z && r === 1.91))
    for (const angle of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
      const ray = new Raycaster(
        new Vector3(x, origin.y + 1, origin.z),
        new Vector3(Math.sin(angle), 0, Math.cos(angle))
      )
      const [hit] = ray.intersectObject(grotto)
      assert(hit && Math.abs(hit.distance - 1.91) < 0.24, 'wall outside collider')
    }
  }
  const observer = entrance('cave', 'portrait')
  for (const [x, z, r] of w.blocks) assert(Math.hypot(x - observer.x, z - observer.z) > r + 0.34)
  for (const x of [-0.31, 0, 0.31]) {
    const eye = origin.clone().add(new Vector3(x, 1.74, 5))
    const hits = new Raycaster(eye, new Vector3(0, 0, -1), 0, 10).intersectObjects([
      grotto,
      neck.object,
      tube.object,
    ])
    assert(!hits.length, 'blocked arch')
  }
  for (let dz = -4; dz < 5; dz += 0.1) {
    for (const [x, z, r] of w.blocks) assert(Math.hypot(x - origin.x, z - dz - origin.z) > r + 0.34)
  }
  // Sample the real curved surface below both sets of toes.
  for (const [y, r, a] of [
    [3.846, 0.524, -0.58],
    [2.726, 0.562, 0.32],
  ]) {
    const p = origin
      .clone()
      .add(new Vector3(-2.32 + 0.052 * y + Math.sin(a) * r, y + 0.03, 3.6 + Math.cos(a) * r))
    const hits = new Raycaster(p, new Vector3(0, -1, 0), 0, 0.045).intersectObject(
      y > 3 ? grotto : birds.object
    )
    if (!hits.length) failPose('Perch detached', 0, [birds.object.name], p)
  }
  for (const [actor, bones] of [
    [seated, [1, 21, 24]],
    [kneeling, [20, 21, 23, 24]],
  ]) {
    for (const bone of bones) {
      const space = gap(actor.mesh, bone, stone.mesh)
      if (space > 0.012)
        failPose(
          'Detached support ' + bone + ' (' + space + ')',
          0,
          [actor.object.name, grotto.name],
          actor.object.position
        )
    }
  }
  const breast = surface(birds.object, null, (a, b, c) => Math.min(a.y, b.y, c.y) > 2.77)
  partition(breast)
  breast.skin()
  assertClear(neck.hits(breast), 0)
  const open = origin.clone().add(new Vector3(-2.16, 4.5, 3.5))
  assert.equal(
    new Raycaster(open, new Vector3(0, -1, 0), 0, 1.74).intersectObjects([neck.object, grotto]).length,
    0
  )

  const singers = voices(w)
  const bird = get('Птица на стекле')
  const bill = get('Подклювье птицы на стекле')
  const head = inspect(bird)
  const jaw = inspect(bill)
  const call = singers.find((s) => s.object === bird)
  assert.equal(call.name, 'warble')
  assert.equal(call.cueSeed, 1305939)
  assert.equal(call.id, 3)
  const [period, at] = call.cue
  for (const cycle of [0, 1]) {
    const rate = call.pitch * cueSpeed(call.cueSeed, cycle)
    for (const sample of [0, 6, 13, 22, 26, 51, 64]) {
      const t = at + period * cycle + sample / (20 * rate)
      w.pose(t)
      assert(Math.abs(bill.rotation.z + 0.37 * cuts.warble[2][sample]) < 1e-8)
      for (const part of [head, jaw]) {
        part.mesh.skin()
        assertClear(neck.hits(part.mesh), t)
      }
      const tip = bill.localToWorld(new Vector3(0.114, -0.034, 0))
      assert(locate(call, new Vector3()).distanceTo(tip) < 0.062)
    }
  }
  const times = [0, 1.92, 3.1, 4.12, 5.51, 7.4, 19.399, 19.401, 21.999, 22.001, 23.46, 23.919, 23.921]
  for (const t of times) {
    w.pose(t)
    for (const actor of [seated, kneeling]) {
      actor.mesh.skin()
      for (const part of [stone, neck, tube]) assertClear(part.hits(actor.mesh), t)
    }
  }
  console.log(
    'cave',
    cpu ? 'lite' : 'full',
    times.length,
    'poses, both supports, clear arch and glass, two calls'
  )
}
