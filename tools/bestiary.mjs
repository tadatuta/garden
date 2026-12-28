import * as T from 'three'
import { strict as assert } from 'node:assert'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { eden } from '../src/world/eden.js'
import { terrainY } from '../src/world/grove.js'
import { height, X } from '../src/world/map.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Scene(),
    paints: [],
    animate: [],
    cast: [],
    r: randomSeed(7934),
    after: [],
    ground: new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16),
    blocks: [],
    block(...args) {
      this.blocks.push(args)
    },
  }
  const p = w.ground.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
  eden(w)
  w.scene.updateMatrixWorld()
  const actors = w.cast.filter((a) =>
    ['macaque', 'rabbit', 'porcupine', 'reader', 'flyingFish', 'elephant'].includes(a.beast?.kind)
  )
  const crane = w.cast.find((a) => a.o.name === 'Трёхголовая птица у берега' && a.o.position.x === X(259))
  assert.equal(actors.length, 7)
  assert(crane)
  const j = crane.o.geometry.attributes.joints
  for (const id of [9, 10]) assert(j.array.some((x, i) => i % 3 === 0 && x === id))
  const v = new T.Vector3()
  let verts = 0
  for (const { o, beast } of actors) {
    const { position, normal, joints } = o.geometry.attributes
    if (beast.kind !== 'elephant') verts += position.count
    for (const attr of [position, normal, joints]) assert(attr.array.every(Number.isFinite), o.name)
    if (['rabbit', 'porcupine'].includes(beast.kind)) {
      for (const d of [-1, 1]) {
        let gap = Infinity
        for (let i = 0; i < position.count; i++) {
          if (d * position.getZ(i) < 0.04) continue
          v.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld)
          gap = Math.min(gap, v.y - terrainY(w.ground, v.x, v.z))
        }
        assert(gap < 0.002 && gap > -0.038, o.name + ' ' + gap)
      }
    }
  }
  const elephant = actors.find((a) => a.beast.kind === 'elephant')
  const monkey = actors.find((a) => a.beast.kind === 'macaque')
  // Measure the standing figures above the actual path, excluding the rider.
  // Keep their relative size in the grove when changing its local units.
  const giraffe = w.scene.getObjectByName('Жираф у источника')
  const stature = (o) => {
    const bounds = new T.Box3().setFromObject(o, true)
    return bounds.max.y - bounds.min.y
  }
  const horns = stature(giraffe)
  const crown = stature(elephant.o)
  console.log({ horns, crown })
  assert(horns > 5.2 && horns < 5.9 && crown > 3.1 && crown < 3.7)
  assert(Math.abs(horns / crown - 1.63) < 0.05)
  assert(monkey.o.matrixWorld.equals(elephant.o.matrixWorld))
  const legs = giraffe.children[0]
  const soles = [Infinity, Infinity, Infinity, Infinity]
  const pos = legs.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    if (v.y > 0.4) continue
    const foot = (v.x > 0 ? 2 : 0) + (v.z > 0 ? 1 : 0)
    v.applyMatrix4(legs.matrixWorld)
    soles[foot] = Math.min(soles[foot], v.y - terrainY(w.ground, v.x, v.z))
  }
  assert(
    soles.every((gap) => gap >= -0.005 && gap <= 0.001),
    soles.join(', ')
  )
  const camera = new T.Vector3(-48, 1, 41)
  for (let i = 0; i < 231; i++) {
    for (const a of [...actors, crane]) {
      a.update(a, i * 0.113, camera)
      for (const bone of a.b) assert(bone.elements.every(Number.isFinite), a.o.name)
    }
    assert.deepEqual(monkey.b[1], elephant.b[1])
  }
  for (const a of actors) assert(!a.b[1].equals(a.b[2]), a.o.name)
  console.log(cpu ? 'lite' : 'full', { actors: actors.length, verts })
}
