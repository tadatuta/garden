import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { springBlue } from '../src/world/pond/springBlue.js'
import { Model } from '../src/world/art.js'
import spur from '../src/world/scenes/source.js'
import { voices, locate } from '../src/acoustics.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    scene: new T.Scene(),
    cpu,
    paints: [],
    tableau: new T.MeshBasicMaterial(),
    cast: [],
    animate: [],
    block() {},
  }
  spur(w)
  const [bird] = w.scene.children
  const [source] = voices(w).filter((s) => s.detail)
  assert.equal(bird.material, w.tableau)
  assert.equal(source.name, 'warble')
  const m = new Model(w, 255.8, 569, 'ответ')
  const {
    voiceCue: [period, reply],
  } = springBlue(m)
  let last = -Infinity,
    count = 0
  const point = new T.Vector3(),
    extent = new T.Box3()
  const call = (t) => {
    w.cue = (kind, o) => {
      assert.equal(kind, 'detail')
      assert.equal(o, source.object)
      assert(t - last > period - 0.05)
      assert(Math.abs((t % period) + 3.23 - reply) < 0.051)
      last = t
      count++
    }
    for (const pose of w.animate) pose(t)
    w.scene.updateMatrixWorld()
    extent.expandByPoint(locate(source, point))
  }
  for (let frame = 0; frame < 1100; frame++) {
    call(frame / 20)
    call(frame / 20)
  }
  assert.equal(count, 3)
  call(64)
  assert.equal(count, 3, 'no backlog')
  const span = extent.getSize(point).length()
  console.log(cpu ? 'lite' : 'full', count, 'replies', span, 'm')
  assert(span > 0.08)
}
