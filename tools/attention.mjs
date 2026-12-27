// A moving prop, a visitor and a returning partner exercise the same
// local-space transforms as the crowd, independent of the scene camera.
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { person } from '../src/world/people.js'
import { actorAt, study } from '../src/world/acting.js'
import { perform } from '../src/world/rig.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = { cpu, scene: new T.Scene(), paints: [], block() {}, nextGlance: Infinity }
  person(w, 900, 590, 1, 0, 'stand', 1, 0)
  person(w, 913, 591, 1, 0, 'stand', 3, 0)
  const a = actorAt(w, 900, 590),
    b = actorAt(w, 913, 591)
  const fruit = new T.Group()
  a.o.position.set(8, 1, 4)
  a.o.rotation.y = 1.2
  a.o.add(fruit)
  const face = new T.Vector3(...a.body.face.origin)
  fruit.position.copy(face).add(new T.Vector3(-0.9, 0.08, 1))
  w.scene.updateMatrixWorld()
  const visitor = a.o.localToWorld(face.clone().add(new T.Vector3(-0.75, 0, 1.2)))
  study(w, 900, 590, () => ({ fix: 1, part: 0.29, squint: 0.22 }), fruit)
  const step = (i) => perform(w, i / 60, visitor)
  for (let i = 0; i < 60; i++) step(i)
  assert(a.fixation > 0.99 && a.yaw < -0.58 && a.chestYaw < -0.48)
  fruit.position.x += 1.8
  // Strip the head and bind transforms from the pupil to read eye travel.
  const { frame, inverse } = a.body.face
  const iris = () =>
    inverse.clone().multiply(a.b[3].clone().invert()).multiply(a.b[5]).multiply(frame).elements[12]
  step(60)
  assert(iris() > 0 && a.yaw < -0.4 && a.chestYaw < a.yaw)
  for (let i = 61; i < 119; i++) step(i)
  assert(a.yaw > 0.6 && a.chestYaw > 0.5)
  a.noticedAt = 2
  for (let i = 119; i < 181; i++) step(i)
  assert(a.fixation === 0 && a.yaw < -0.35)
  for (let i = 181; i < 300; i++) step(i)
  assert(a.fixation > 0.99 && a.yaw > 0.55)
  a.focusTarget = () => a.o.localToWorld(face.clone().add(new T.Vector3(0, 0, -1)))
  step(300)
  assert.equal(a.fixation, 0)
  a.focusTarget = b
  b.o.position.copy(a.o.localToWorld(new T.Vector3(-0.74, 0, 1.2)))
  w.scene.updateMatrixWorld()
  for (let i = 301; i < 361; i++) step(i)
  assert(a.fixation > 0.99 && a.yaw < -0.4)
  console.log(
    cpu ? 'lite' : 'full',
    'eyes lead head and chest, visitor takes precedence, prop and partner reacquired'
  )
}
