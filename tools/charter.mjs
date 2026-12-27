import { surface, crossing } from './mesh-contact.mjs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { voices, locate } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import { wimple } from '../src/world/wagers/wimple.js'
import { debtor } from '../src/world/wagers/debtor.js'
import { inkwell } from '../src/world/wagers/ink.js'
import { charter } from '../src/world/wagers/charter.js'

const cpu = !process.argv.includes('--full')
detail(cpu)
const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const p = ground.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
const w = {
  scene: new T.Scene(),
  cpu,
  ground,
  paints: [],
  animate: [],
  after: [],
  block() {},
  uniforms: { sink: { value: new T.Vector3() }, soulHem: { value: 0 } },
}
const pig = wimple(w).actor
const man = debtor(w).actor
const taps = []
w.cue = (name, o) => {
  assert.equal(name, 'ink')
  assert.equal(o.name, 'Чернильница')
  taps.push(o.getWorldPosition(new T.Vector3()))
}
inkwell(w)
const vellum = charter(w)
const mouth = voices(w).find((s) => s.actor === man)
const grunt = voices(w).find((s) => s.actor === pig)
assert.equal(grunt.bone, pig.b[4])
assert.equal(mouth.bone, man.b[man.face.slot])
assert.equal(grunt.cue[0], 21)
assert.equal(mouth.cue[0], 21)
assert(grunt.cue[1] < mouth.cue[1])
const ink = w.scene.getObjectByName('Чернильница')
const nib = new T.Vector3()
const vec = new T.Vector3()
const initial = new T.Vector3()
const start = new T.Vector3()
const base = vellum.position
let clearance = Infinity,
  separation = 0,
  stroke = 0,
  jaw = 0
const nibBind = new T.Vector3(-2.15, 1.56, 0.715)
const edge = vellum.geometry.attributes.position
let heightAtKnee = -Infinity
for (let i = 0; i < edge.count; i++) heightAtKnee = Math.max(heightAtKnee, edge.getY(i))
assert(heightAtKnee > 1.44 && heightAtKnee < 1.49)
for (let f = 0; f <= 840; f++) {
  const t = f / 20
  for (const a of w.cast) a.update(a, t)
  for (const action of w.animate) action(t)
  w.scene.updateMatrixWorld()
  const bottle = ink.getWorldPosition(vec)
  if (!f) initial.copy(bottle)
  if (f % 420 === 0) assert(initial.distanceTo(bottle) < 1e-6)
  stroke = Math.max(stroke, bottle.distanceTo(initial))
  nib.copy(nibBind).applyMatrix4(pig.b[2])
  clearance = Math.min(clearance, nib.y - heightAtKnee)
  const lip = locate(mouth, vec)
  if (!f) start.copy(lip)
  if (f % 420 === 0) assert(start.distanceTo(lip) < 1e-6)
  separation = Math.max(separation, start.distanceTo(lip))
  assert(lip.distanceTo(base) < 4)
  jaw = Math.max(jaw, Math.abs(pig.b[5].elements[1] - pig.b[4].elements[1]))
}
assert.equal(taps.length, 4)
assert(taps[0].distanceTo(taps[2]) < 1e-6)
assert(taps[0].distanceTo(taps[1]) > 0.02)
console.log({ clearance, stroke, separation, jaw })
assert(stroke > 0.08 && jaw > 0.025 && separation > 0.04)
assert(clearance > 0.012)

// Deform the real two-weight meshes and hash overlapping triangle bounds.

w.scene.updateMatrixWorld()
const upper = (...p) => !p.every((a) => a.y < 1.24) && !p.every((a) => a.x > -0.69)
const human = surface(man.o, man.b, upper),
  sow = surface(pig.o, pig.b, upper)
for (const t of Array.from({ length: 211 }, (_, i) => i * 0.1)) {
  for (const a of w.cast) a.update(a, t)
  sow.skin()
  human.skin()
  const hit = crossing(human, sow)
  if (hit) assert.fail(`${hit.a} crossed ${hit.b} at ${t}s`)
}
console.log('211 upper-body contact poses clear')
