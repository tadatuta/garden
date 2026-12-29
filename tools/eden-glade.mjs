import assert from 'node:assert/strict'
import * as T from 'three'
import { terrain } from './lib/terrain.mjs'
import { surface, partition } from './mesh-contact.mjs'
import { detail } from '../src/forms.js'
import { groundAnimals } from '../src/world/footing.js'
import { meadow, terrainY } from '../src/world/grove.js'
import { woodland } from '../src/world/woodland.js'
import { burrow } from '../src/world/pond/burrow.js'
import { rabbits } from '../src/world/bestiary.js'
import { cueSpeed } from '../src/world/events.js'
import { voices, locate } from '../src/acoustics.js'
import { X, Z, closeUps } from '../src/world/map.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    ground: terrain(),
    paint: new T.MeshBasicMaterial({ side: T.DoubleSide }),
    cast: [],
    paints: [],
    blocks: [],
    animate: [],
    scene: new T.Scene(),
    after: [],
    block(...args) {
      this.blocks.push(args)
    },
  }
  woodland(w)
  const ground = (u, v) => terrainY(w.ground, X(u), Z(v))
  const glade = ground(290, 721)
  assert(
    ground(145, 734) > glade + 1.9 && ground(357, 698) > glade + 1.1,
    'Missing shoulders above the glade'
  )
  assert.equal(w.trees.length, 29)
  for (const { x, z, r } of w.trees) {
    assert(terrainY(w.ground, x, z) > 0.2)
    for (const { x: cx, z: cz } of Object.values(closeUps.creation)) {
      assert(Math.hypot(cx - x, cz - z) > r + 0.36, 'Tree at camera')
    }
  }
  burrow(w)
  rabbits(w)
  groundAnimals(w)
  const bank = w.scene.getObjectByName('Нора под дёрном')
  meadow(w)
  const instance = new T.Matrix4()
  const root = new T.Vector3()
  w.scene.traverse((o) => {
    if (!o.isInstancedMesh) return
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, instance)
      root.setFromMatrixPosition(instance).sub(bank.position)
      assert(Math.abs(root.x) > 0.46 || Math.abs(root.z) > 0.62, 'Grass inside the passage')
    }
  })
  w.scene.updateMatrixWorld()
  const shell = surface(bank)
  shell.skin()
  const hit = partition(shell)
  const grazer = w.cast.find((a) => a.o.name === 'Кролик у норы')
  const animal = surface(grazer.o, grazer.b)
  const touch = partition(animal)
  const depth = (x, y) => {
    const origin = bank.position.clone().add(new T.Vector3(x, y, 1))
    const ray = new T.Raycaster(origin, new T.Vector3(0, 0, -1))
    return ray.intersectObject(bank, false)[0].distance
  }
  // A frontal ray must reach the blind end, but the rays immediately
  // above and beside the entrance have to stop at the face.
  const end = depth(-0.06, 0.14)
  assert(end > 1.45 && end < 1.8)
  assert(depth(-0.06, 0.54) < end - 0.65 && depth(0.33, 0.14) < end - 0.65)
  assert(w.blocks.some(([x, z, r]) => Math.hypot(x - bank.position.x, z - bank.position.z) < r))
  const rustle = voices(w).find((s) => s.detailKey === 'creation/thicket')
  assert(rustle?.event && rustle.name === 'brush')
  const [period, at] = rustle.cue
  const { x, z } = closeUps.creation.rabbits
  const eye = new T.Vector3(x, terrainY(w.ground, x, z) + 1.61, z)
  const pointAt = (t) => {
    for (const update of w.animate) update(t, eye)
    w.scene.updateMatrixWorld()
    return locate(rustle, new T.Vector3())
  }
  for (let cycle = 0; cycle < 2; cycle++) {
    const start = at + period * cycle
    const rate = rustle.pitch * cueSpeed(rustle.cueSeed, cycle)
    const a = pointAt(start),
      b = pointAt(start + 0.46 / rate),
      c = pointAt(start + 1.15 / rate)
    assert(a.distanceTo(eye) < rustle.range)
    assert(b.distanceTo(a) > c.distanceTo(a) && c.distanceTo(a) > 0.05)
    assert(pointAt(start + 0.46 / rate).distanceTo(b) < 1e-8)
    assert(pointAt(start + 2.7).distanceTo(a) < 1e-8)
  }
  const sprays = bank.children.map((branch) => {
    const mesh = surface(branch)
    partition(mesh)
    return mesh
  })
  for (let k = 0; k <= 240; k++) {
    const t = k / 10
    pointAt(t)
    grazer.update(grazer, t, eye)
    animal.skin()
    for (const spray of sprays) {
      spray.skin()
      if (animal.box.intersectsBox(spray.box)) assert(!touch(spray), 'Rabbit caught a branch at ' + t)
    }
    const overlap = hit(animal)
    assert(!overlap, 'Rabbit crossed the bank at ' + t + ' ' + overlap?.point.toArray())
  }
  console.log(cpu ? 'lite' : 'full', 'glade, burrow and rustle OK')
}
