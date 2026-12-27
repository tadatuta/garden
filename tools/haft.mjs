import assert from 'node:assert/strict'
import * as T from 'three'
import { locate, voices } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { arrange } from '../src/world/arrangement.js'
import { gaming } from '../src/world/hell.js'
import { height } from '../src/world/map.js'
import { perform } from '../src/world/rig.js'
import { partition, surface } from './mesh-contact.mjs'

const cpu = !process.argv.includes('--full')
detail(cpu)
const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const p = ground.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
const w = {
  cpu,
  ground,
  height,
  scene: new T.Scene(),
  cast: Array(169).fill({}),
  flesh: { defines: { ARTICULATED: 1 }, uniforms: { bones: {} } },
  r: randomSeed(2143019306),
  animate: [],
  paints: [],
  blocks: [],
  block(...ball) {
    this.blocks.push(ball)
  },
}
gaming(w)
w.cast = w.cast.slice(169)
arrange(w)
w.scene.updateMatrixWorld()
const root = w.scene.getObjectByName('Над левым краем стола')
const frame = root.matrixWorld.clone().invert()
const eye = root.localToWorld(new T.Vector3(0.34, 1.49, 3.62))
const at = new T.Vector3()
const group = w.cast.filter((a) => a.restBend)
assert.deepEqual(
  group.map((a) => a.id),
  [174, 182, 185]
)
const knife = w.scene.getObjectByName('Нож с двумя заклёпками')
assert.equal(knife.parent, group[2].o)
const marks = []
w.cue = (key, object, emitter) => {
  if (key !== 'rivet') return
  assert.equal(object, knife)
  locate(emitter, at).applyMatrix4(knife.matrixWorld.clone().invert())
  assert(at.distanceTo(new T.Vector3(0, 0.318, 0)) < 1e-6)
  marks.push(now)
}
const breath = voices(w).filter((s) => group.includes(s.actor))
assert.equal(breath.length, 3)
for (const s of breath) assert.equal(s.bone, s.actor.b[s.actor.body.face.slot])
let now
function pose(t) {
  now = t
  for (const f of w.animate) f(t, eye)
  perform(w, t, eye)
  w.throwDie(t)
  w.scene.updateMatrixWorld()
}
pose(0)
function skin(o, include) {
  let bones
  if (o.geometry.attributes.joints) {
    o.onBeforeRender(null, null, null, null, w.flesh)
    bones = w.flesh.uniforms.bones.value
    assert(bones)
  }
  const s = surface(o, bones, include)
  s.skin()
  s.test = partition(s)
  return s
}
// The two tiers and the long point are separate surfaces. Include
// the bystander at the foot of the steps and the angled table leg.
const neighbours = [
  w.scene.getObjectByName('Опрокинутый стол'),
  ...root.children,
  w.cast.find((a) => a.id === 175).o,
]
const scenery = neighbours.filter((o) => o.isMesh).map((o) => skin(o))
const people = group.map((a) => [a.o, ...a.o.children].map((o) => skin(o)))
const back = people[2][0]
const steel = skin(knife)
const free = skin(knife, (a, b, c) => Math.min(a.y, b.y, c.y) > 0.048)
const inverse = new T.Matrix4()
const poses = [
  0, 0.88, 1.16, 1.5, 2, 3.54, 4.16, 4.48, 4.97, 5.8, 6.041, 6.3, 6.72, 7.11, 8.24, 9.3, 10.7, 11.5,
  12.691, 12.98, 13.5, 14.9, 15.891, 16.14, 16.52, 17.46, 17.74, 17.82, 18.03, 18.37, 19.1, 20.5, 21,
]
let deepest = 0,
  tests = 0
for (const t of poses) {
  pose(t)
  for (const s of [...people.flat(), ...scenery, steel, free]) s.skin()
  const touch = steel.test(back)
  assert(touch, 'knife detached at ' + t)
  inverse.copy(knife.matrixWorld).invert()
  const y = at.copy(touch.point).applyMatrix4(inverse).y
  assert(y < 0.048 && y > -0.018, 'blade sunk at ' + t + ' by ' + y)
  deepest = Math.max(deepest, y)
  assert(!free.test(back), 'handle at ' + t)
  for (const [i, parts] of people.entries()) {
    let bottom = Infinity
    for (const p of parts[0].points) bottom = Math.min(bottom, at.copy(p).applyMatrix4(frame).y)
    assert(Math.abs(bottom + (i === 2 ? 0.89 : 0.48)) < 0.005, 'foot ' + i + ' at ' + t)
    for (const a of parts)
      for (const b of [...scenery, ...people.slice(0, i).flat()]) {
        tests++
        const hit = a.test(b)
        if (hit)
          assert.fail(t + ' ' + hit.a + ' / ' + hit.b + ' at ' + hit.point.applyMatrix4(frame).toArray())
      }
  }
}
for (let i = 1; i <= 630; i++) pose(21 + i / 30)
for (const t of [42, 42, 0, 0, 63]) pose(t)
assert.deepEqual(marks, [17.74, 21 + Math.ceil(17.731 * 30) / 30])
console.log({ cpu, poses: poses.length, tests, deepest, marks })
