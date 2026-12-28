import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { voices, locate } from '../src/acoustics.js'
import { nightOwl } from '../src/world/nightOwl.js'
import branch from '../src/world/scenes/nightbird.js'
import { surface } from './mesh-contact.mjs'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = { cpu, scene: new T.Scene(), paints: [], animate: [], cast: [] }
  const face = nightOwl(w)
  branch(w)
  w.scene.updateMatrixWorld(true)
  const perch = w.scene.getObjectByName('Развилка под лапами совы')
  const fork = surface(perch)
  fork.skin()
  const q = new T.Vector3()
  const feet = w.scene.getObjectByName('Лапы совы')
  const a = feet.geometry.attributes.position
  // Curl geometries are written in rib order; recover the hook tips from their last ring.
  const samples = []
  let k = 0
  for (let foot = 0; foot < 2; foot++) {
    k += ((cpu ? 8 : 15) + 1) * ((cpu ? 5 : 10) + 1)
    for (let digit = 0; digit < 4; digit++) {
      k += ((cpu ? 6 : 11) + 1) * ((cpu ? 4 : 8) + 1)
      const n = cpu ? 4 : 8,
        step = cpu ? 5 : 10
      const point = new T.Vector3()
      for (let i = 0; i < n; i++)
        point.add(new T.Vector3().fromBufferAttribute(a, k + step * (n + 1) + i))
      samples.push(point.divideScalar(n))
      k += (step + 1) * (n + 1)
    }
  }
  assert.equal(k, a.count)

  assert.deepEqual(feet.matrixWorld.elements, perch.matrixWorld.elements)
  for (const tip of samples) {
    tip.applyMatrix4(feet.matrixWorld)
    let gap = Infinity
    for (const { tri } of fork.tris) gap = Math.min(gap, tri.closestPointToPoint(tip, q).distanceTo(tip))
    assert(gap < 0.005, 'toe gap: ' + gap)
  }
  const sound = voices(w).find((s) => s.object === face)
  assert.deepEqual(sound.cue, [13.12, 4.32])
  const torso = w.scene.getObjectByName('Сова над садом')
  const lids = face.children.map((o) => o.children[0].geometry.attributes.position)
  let difference = 0,
    breathMin = Infinity,
    breathMax = 0,
    rotation = 0
  const closed = [false, false]
  for (let i = 0; i <= 2624; i++) {
    const t = i * 0.01
    for (const update of w.animate) update(t)
    w.scene.updateMatrixWorld(true)
    assert(feet.matrixWorld.equals(perch.matrixWorld))
    const mouth = face.localToWorld(new T.Vector3(0.5, 4.6, 22.4))
    assert(locate(sound, q).distanceTo(mouth) < 1e-6)
    const mid = (lids[0].count / (cpu ? 5 : 8) - 1) / 2
    difference = Math.max(difference, Math.abs(lids[0].getY(mid) - lids[1].getY(mid)))
    for (const [j, eye] of face.children.entries()) {
      assert.equal(eye.scale.y, 1)
      if (lids[j].getY(mid) < 0) closed[j] = true
    }
    rotation = Math.max(rotation, Math.abs(face.rotation.y))
    breathMin = Math.min(breathMin, torso.scale.z)
    breathMax = Math.max(breathMax, torso.scale.z)
  }
  assert(closed.every(Boolean) && difference > 1)
  assert(rotation > 0.18 && breathMax - breathMin > 0.0018)
  for (const t of [0, 1.78, 1.93, 9.1]) {
    for (const update of w.animate) update(t)
    for (const eye of face.children)
      for (const lid of eye.children) {
        const g = lid.geometry,
          { position, normal } = g.attributes
        const a = new T.Vector3(),
          b = new T.Vector3(),
          c = new T.Vector3(),
          n = new T.Vector3()
        for (let i = 0; i < g.index.count; i += 3) {
          a.fromBufferAttribute(position, g.index.getX(i))
          b.fromBufferAttribute(position, g.index.getX(i + 1)).sub(a)
          c.fromBufferAttribute(position, g.index.getX(i + 2)).sub(a)
          n.fromBufferAttribute(normal, g.index.getX(i))
          assert.ok(b.cross(c).dot(n) > 0, 'Eyelid triangle faces inwards')
        }
      }
  }

  console.log(
    cpu ? 'lite' : 'full',
    'eight claws on the fork, independent lids, two cycles, voice at beak'
  )
}
