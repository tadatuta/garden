import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { groundAnimals } from '../src/world/footing.js'
import { ridge } from '../src/world/ridge.js'
import { voices } from '../src/acoustics.js'
for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Scene(),
    paints: [],
    animate: [],
    block() {},
    cast: [],
    ground: new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16),
  }
  const pos = w.ground.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)))
  ridge(w)
  groundAnimals(w)
  assert.equal(w.additionalActors, 6)
  const eye = new T.Vector3(),
    p = eye.clone(),
    q = eye.clone()
  const sounds = voices(w)
  for (const a of w.cast) {
    assert.equal(sounds.find((s) => s.actor === a).bone, a.b[4])
    const { position: v, joints: j } = a.o.geometry.attributes
    const points = []
    for (let i = 0; i < v.count; i++)
      if (a.beast.kind === 'cat' || v.getY(i) < 0.45 || i % 37 === 0) points.push(i)
    let lowest = Infinity,
      clearance = Infinity
    const prey = w.scene.getObjectByName('Добыча на склоне')
    prey.updateWorldMatrix(true, false)
    const inv = prey.matrixWorld.clone().invert()
    for (let step = 0; step <= 280; step++) {
      a.update(a, step / 10, eye)
      let contact = Infinity
      for (const i of points) {
        p.fromBufferAttribute(v, i)
        q.copy(p).applyMatrix4(a.b[j.getY(i)])
        p.applyMatrix4(a.b[j.getX(i)])
          .lerp(q, j.getZ(i) / 255)
          .applyMatrix4(a.o.matrixWorld)
        if (a.beast.kind === 'cat' && (j.getX(i) === 4 || j.getX(i) === 5)) {
          q.copy(p).applyMatrix4(inv)
          let gap = Math.hypot(q.x / 0.52, (q.y - 0.12) / 0.144, q.z / 0.159)
          if (gap < clearance) clearance = gap
        }
        contact = Math.min(contact, p.y - terrainY(w.ground, p.x, p.z))
      }
      lowest = Math.min(lowest, contact)
      assert(contact < 0.024, a.o.name + ' floating ' + contact)
    }
    if (a.beast.kind === 'cat')
      assert(clearance > 0.98 && clearance < 1.35, 'muzzle / flank ' + clearance)
    console.log(cpu ? 'lite' : 'full', a.o.name, lowest)
    assert(lowest > -0.04)
  }
}
