import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { detail } from '../src/forms.js'
import { X, Z, U, V, base } from '../src/world/map.js'
import { Model } from '../src/world/art.js'
import { cantor, drumShell, drummer, shawm, triangle } from '../src/world/chorus.js'
import { spoonbill } from '../src/world/ice.js'
import { pilgrim, shell, huntsman } from '../src/world/revels.js'

const cpu = !process.argv.includes('--full')
detail(cpu)
const counts = { drum: 0, triangle: 0, herald: 0 }
const w = {
  scene: new Scene(),
  cpu,
  paints: [],
  animate: [],
  block() {},
  cue(key, o, emitter) {
    counts[key]++
    const p = new Vector3().setFromMatrixPosition(o.matrixWorld)
    assert(p.x > X(1450) && p.x < X(1630) && p.z > Z(749) && p.z < Z(810))
    const sound = emitter.point.clone().applyMatrix4(emitter.object.matrixWorld)
    assert(sound.distanceTo(p) > 0.13)
    if (key === 'triangle') {
      const stick = o.parent.getObjectByName('Палочка треугольника')
      stick.updateWorldMatrix(true, false)
      const contact = new Vector3(1.22, -0.793, 0.0483).applyMatrix4(stick.matrixWorld)
      assert(contact.distanceTo(sound) < 0.077)
    }
    if (key === 'drum') {
      assert.equal(emitter.object, o.parent)
      const tip = new Vector3(0.624, -0.746, 0.004).applyMatrix4(o.matrix)
      assert(tip.distanceTo(emitter.point) < 0.113)
      assert(Math.abs(tip.z - 0.083 - 1.041) < 0.024, 'Mallet must meet the skin')
    }
  },
}
const drum = new Model(w, 1594, 759, 'Барабан')
drumShell(drum)
shawm(drum)
drum.place(1.14, 0.31, 1)
const egg = new Model(w, 1551, 524, 'Таверна')
shell(egg)
egg.place(0.95, 0, 0, 0)
for (const build of [cantor, triangle, drummer, spoonbill, pilgrim, huntsman]) build(w)
const shoes = w.scene.getObjectsByProperty('name', 'Шнурованный конёк')
const boots = w.scene.getObjectsByProperty('name', 'Башмак на перекладине')
assert.equal(shoes.length, 2)
assert.equal(boots.length, 2)
let triangles = 0
w.scene.traverse((o) => {
  if (!o.isMesh) return
  for (const attr of Object.values(o.geometry.attributes))
    assert(attr.array.every(Number.isFinite), o.name)
  triangles += o.geometry.index.count / 3
})
const p = new Vector3()
for (let j = 0; j <= 720; j++) {
  const t = j / 25
  for (const f of w.animate) f(t)
  w.scene.updateMatrixWorld()
  let onIce = 0,
    onLadder = 0
  for (const s of shoes) {
    p.setFromMatrixPosition(s.matrixWorld)
    assert(base(U(p.x), V(p.z)) < -0.02, 'The oval must stay inside the lake')
    assert(p.y >= -1e-6)
    if (p.y < 0.0001) onIce++
  }
  for (const b of boots) {
    const k = b.position.y / 0.39
    if (Math.abs(k - Math.round(k)) < 0.001 && Math.abs(b.position.z - (4.9 - 0.086 * k)) < 0.001)
      onLadder++
  }
  assert(onIce > 0 && onLadder > 0, 'At least one planted foot at all times')
}
assert.deepEqual(counts, { drum: 18, triangle: 12, herald: 12 })
for (const jump of [0, 120, 120]) for (const f of w.animate) f(jump)
assert.deepEqual(counts, { drum: 18, triangle: 12, herald: 12 }, 'No catch-up burst after scrubbing')
console.log('Inferno', cpu ? 'lite' : 'full', triangles, 'triangles', counts)
