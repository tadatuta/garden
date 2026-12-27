import assert from 'node:assert/strict'
import * as T from 'three'
import { bank, blackPool, vineBirds } from '../src/world/pond/bank.js'
import { height } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { detail } from '../src/forms.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const calls = new Map()
  const w = {
    cpu,
    animate: [],
    scene: new T.Scene(),
    ground: new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16),
    cue(key, part) {
      assert(['vineCall', 'croakBill', 'toad', 'gulp'].includes(key))
      assert(part.name.startsWith('Клюв') || part.name.startsWith('Горло'))
      calls.set(part, 1 + (calls.get(part) ?? 0))
    },
  }
  const h = w.ground.attributes.position
  for (let i = 0; i < h.count; i++) h.setY(i, height(h.getX(i), h.getZ(i)))
  bank(w)
  blackPool(w)
  const tree = new T.Group()
  w.scene.add(tree)
  vineBirds(w, tree, (y) => [0, y, 0])
  w.scene.updateMatrixWorld()
  const q = new T.Vector3()
  let count = 0
  w.scene.traverse((o) => {
    if (o.name !== 'Перепонки' && !(o.name.startsWith('Лапки') && o.parent.parent !== tree)) return
    count++
    const p = o.geometry.attributes.position
    let min = Infinity
    for (let i = 0; i < p.count; i++) {
      q.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
      min = Math.min(min, q.y - terrainY(w.ground, q.x, q.z))
    }
    assert(min > -0.019 && min < 0.006, o.name + ' ' + min)
  })
  assert.equal(count, 10)
  const eye = new T.Vector3()
  const hits = new Map()
  w.pitSound = (x, z, kind) => {
    assert.equal(kind, 'fin')
    assert(terrainY(w.ground, x, z) < 0)
    hits.set(x, (hits.get(x) ?? 0) + 1)
  }
  const swimmers = w.scene.children.filter((o) =>
    o.getObjectByProperty('type', 'Mesh')?.name.startsWith('Спина · ')
  )
  assert.equal(swimmers.length, 4)
  for (let i = 0; i <= 900; i++) {
    eye.copy(swimmers[Math.floor(i / 230)].position)
    eye.y = 1
    for (const f of w.animate) f(i / 20, eye)
    const splashes = [...hits]
    if (i % 6 === 0)
      for (const animal of swimmers) {
        animal.updateMatrixWorld()
        const p = animal.children[0].geometry.attributes.position
        for (let k = 0; k < p.count; k++) {
          q.fromBufferAttribute(p, k).applyMatrix4(animal.children[0].matrixWorld)
          assert(q.y >= terrainY(w.ground, q.x, q.z), animal.name + ' below bed ' + q.toArray())
        }
      }
    const before = [...calls]
    for (const f of w.animate) f(i / 20, eye)
    assert.deepEqual([...calls], before)
    assert.deepEqual([...hits], splashes)
  }
  assert.equal(hits.size, 4)
  assert.equal(calls.size, 13)
  for (const n of calls.values()) assert(n >= 2 && n <= 4)
  console.log(
    cpu ? 'lite' : 'full',
    count,
    'supports,',
    calls.size,
    'individual calls without repeats on pause'
  )
}
