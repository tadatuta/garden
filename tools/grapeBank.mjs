// Two cycles of the grape bearer behind the foreground ridge.
import assert from 'node:assert/strict'
import * as T from 'three'
import { voices, locate } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { grapeBearer } from '../src/world/grapeBearer.js'
import { terrainY } from '../src/world/grove.js'
import { height } from '../src/world/map.js'
import { person } from '../src/world/people.js'
import { perform } from '../src/world/rig.js'
import { surface, partition, gap } from './mesh-contact.mjs'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    height,
    scene: new T.Scene(),
    paints: [],
    blocks: [],
    animate: [],
    block(...p) {
      this.blocks.push(p)
    },
  }
  w.ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
  const pos = w.ground.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)))
  const o = grapeBearer(w, person(w, 647, 852, 1.91, 0, 'stand', 1))
  const a = o.actor
  const prop = o.children[0]
  const body = surface(o, a.b),
    fruit = surface(prop)
  const hit = partition(fruit)
  partition(body)
  const sources = voices(w)
  const voice = sources.find((s) => s.actor === a)
  const rustle = sources.find((s) => s.object === prop)
  const face = a.body.face
  assert.equal(voice.bone, a.b[face.slot])
  assert.deepEqual(voice.cue, [face.breathPeriod, face.breathAt - 0.29])
  assert.deepEqual(rustle.cue, prop.userData.foley.cue)
  const eye = new T.Vector3(-26.56, 5.3, 42.8),
    point = new T.Vector3()
  const farthest = [0, 0]
  const step = face.breathPeriod / 32
  function visible(target) {
    for (let i = 1; i < 96; i++) {
      point.lerpVectors(target, eye, i / 96)
      if (point.y < terrainY(w.ground, point.x, point.z)) return false
    }
    return true
  }
  w.scene.updateMatrixWorld()
  for (let frame = 0; frame <= 64; frame++) {
    if (frame === 18) eye.set(-27.18, 4.67, 35.47)
    if (frame === 44) eye.set(-25.1, 4.17, 33.52)
    perform(w, frame * step, eye)
    w.scene.updateMatrixWorld()
    body.skin()
    fruit.skin()
    const intersection = hit(body)
    if (intersection) assert.fail(intersection.b + ' through bunch at ' + frame * step)
    if (!frame) {
      const head = new T.Vector3(...face.origin).applyMatrix4(a.b[face.slot]).applyMatrix4(o.matrixWorld)
      assert(visible(head), 'face below ridge')
      assert(!visible(o.position.clone().add(new T.Vector3(0, 1.8, 0))), 'torso above ridge')
    }
    if (frame % 4) continue
    for (const [i, arm] of a.body.arms.entries()) {
      const distance = gap(body, arm.id + 2, fruit)
      if (!frame) assert(distance < 0.015, 'hand at rest ' + distance)
      farthest[i] = Math.max(farthest[i], distance)
    }
    for (const { thigh } of a.body.legs) {
      let low = Infinity
      for (const { bone, tri } of body.tris)
        if (bone === thigh + 2)
          for (const p of [tri.a, tri.b, tri.c]) low = Math.min(low, p.y - terrainY(w.ground, p.x, p.z))
      assert(low > 0 && low < 0.006, 'toes ' + low)
    }
    locate(rustle, point)
    assert(fruit.box.distanceToPoint(point) < 0.02)
  }
  assert(farthest[0] < 0.005, 'upper grip released')
  assert(farthest[1] > 0.03 && farthest[1] < 0.085, 'lower palm should ease away')
  console.log(cpu ? 'lite' : 'full', farthest)
}
