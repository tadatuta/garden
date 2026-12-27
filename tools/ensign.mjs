import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { locate } from '../src/acoustics.js'
import { bridge } from '../src/world/city.js'
import { glimmer } from '../src/world/procession/glimmer.js'
import { cinder } from '../src/world/procession/cinder.js'
import { perform } from '../src/world/rig.js'
import { X, Z } from '../src/world/map.js'
import { parts, position, joints } from './mounted.mjs'

const cpu = !process.argv.includes('--full')
detail(cpu)
const w = {
  cpu,
  scene: new T.Scene(),
  cast: Array(53),
  animate: [],
  paints: [],
  r: randomSeed(2143019306),
  block() {},
}
bridge(w)
w.cast = w.cast.slice(53)
const visitor = glimmer(w)
const last = cinder(w)
const flag = w.scene.getObjectByName('Чёрное знамя')
const deck = w.scene.getObjectByName('Мост и ворота')
const bearer = w.cast[11],
  listener = w.cast[12]
const eye = new T.Vector3()
function pose(t, all = false) {
  eye.set(X(1558) + 0.9 * Math.cos(t), 2.47, Z(225) + 2 + 0.63 * Math.sin(t))
  for (const fn of w.animate) fn(t, eye)
  w.scene.updateMatrixWorld()
  if (all) perform(w, t, eye)
}
pose(0, true)
const down = new T.Vector3(0, -1, 0)
const planted = [flag, ...visitor.feet]
const rest = planted.map(position)
for (const p of rest) {
  const hit = new T.Raycaster(p.clone().addScaledVector(down, -0.1), down).intersectObject(deck, false)[0]
  assert(hit && Math.abs(hit.distance - 0.1) < 1e-5)
}
assert(listener.focusTarget().distanceTo(position(bearer.o).add(new T.Vector3(0, 0.86, 0))) < 0.24)
const cues = {
  goldBreath: visitor.mouth,
  goldPalm: visitor.hand,
  pennonSilk: w.accents.pennonSilk.emitter.object,
  shaftBrush: w.accents.shaftBrush.emitter.object,
}
const events = []
w.cue = (key, part, source) => {
  if (!cues[key]) return
  assert(part === cues[key], key)
  assert(locate(source, new T.Vector3()).distanceTo(position(part)) < 1e-6)
  events.push(key)
}
const moving = Object.values(cues)
const hand = new T.Vector3()
const palm = bearer.body.arms[1]
const fold = cues.pennonSilk.position.clone()
const start = moving.map(position),
  travel = moving.map(() => 0)
for (let f = 0; f <= 436; f++) {
  pose(f / 20, true)
  // Sample after crowds have adjusted the arms, including the gust.
  hand
    .set(0.3, palm.wrist[1] + 0.025, 0.325)
    .applyMatrix4(bearer.b[18])
    .applyMatrix4(bearer.o.matrixWorld)
  assert(position(cues.shaftBrush).distanceTo(hand) < 1e-6)
  for (const [i, p] of planted.entries()) assert(position(p).distanceTo(rest[i]) < 1e-6, p.name)
  for (const [i, p] of moving.entries()) travel[i] = Math.max(travel[i], position(p).distanceTo(start[i]))
}
assert(fold.distanceTo(cues.pennonSilk.position) < 1e-6)
w.cue = null
assert.deepEqual(events, Object.keys(cues))
for (const [i, p] of moving.slice(0, 3).entries()) {
  assert(travel[i] > [0.006, 0.01, 0.025][i], p.name)
  // The pennon follows an independently breathing wrist. Its own
  // deformation must close exactly, regardless of the actor's phase.
  if (i < 2) assert(position(p).distanceTo(start[i]) < 1e-6, p.name)
}

const group = parts(visitor.root)
const near = w.cast
  .filter((a) => a.u > 1523 && a !== listener && a !== bearer)
  .flatMap((a) => parts(a.o, a.b))
const guard = parts(bearer.o, bearer.b)
const other = parts(listener.o, listener.b)
const [fabric] = parts(flag)
const horse = parts(last.root)
const { connections, connect } = joints(group)
const gold = (n) => 'Золотой профиль · ' + n
connect(gold('корпус'), gold('голова'))
connect(gold('голова'), gold('нижняя губа'))
for (const close of [true, false]) {
  const side = close ? 'ближняя' : 'дальняя',
    digit = close ? 'ближний' : 'дальний'
  const palm = gold(side + ' ладонь')
  const arm = gold(close ? 'протянутая рука' : 'дальняя рука')
  connect(gold('корпус'), gold(side + ' опора'), arm)
  connect(gold('голова'), gold(digit + ' глаз'))
  connect(arm, palm)
  connect(palm, gold(digit + ' большой палец'))
  for (let i = 2; i <= 5; i++) connect(palm, gold(digit + ' палец ' + i))
}
const failures = new Map()
let checks = 0
const phases = [
  0, 0.93, 2.42, 3.78, 4.15, 4.47, 4.9, 5.35, 5.97, 6.37, 7.54, 8.35, 8.64, 9.02, 9.45, 9.61, 10.05,
  10.46, 11.41, 12.66, 13.04, 13.56, 14.37, 14.84, 15.12, 15.57, 16.07, 16.72, 17.81, 18.96, 20.7, 21.8,
]
for (const t of phases) {
  pose(t, true)
  for (const p of [...group, ...near, ...guard, ...other, fabric, ...horse]) p.skin()
  const check = (a, b, link = false) => {
    const hit = a.hit(b)
    checks++
    if (Boolean(hit) !== Boolean(link)) {
      const key = a.name + ' / ' + b.name + (hit ? ' collision' : ' gap')
      if (!failures.has(key)) failures.set(key, [t, hit?.a, hit?.b, hit?.point.toArray()])
    }
    return hit
  }
  for (const [i, a] of group.entries()) {
    for (const b of group.slice(i + 1))
      check(a, b, connections.get(a)?.has(b) || connections.get(b)?.has(a))
    for (const b of [...near, ...horse]) check(a, b)
    assert(a.box.min.y > 1.5644, [a.name, a.box.min.y])
  }
  for (const [i, a] of near.entries()) for (const b of near.slice(i + 1)) check(a, b)
  for (const a of [...guard, ...other, fabric]) for (const b of near) check(a, b)
  for (const a of other) for (const b of [...guard, fabric]) check(a, b)
  const grip = position(cues.shaftBrush)
  const contact = check(guard[0], fabric, true)
  if (contact && contact.point.distanceTo(grip) > 0.078)
    failures.set('shaft off hand', [t, contact.a, contact.point, grip])
}
console.log({ cpu, checks, phases: phases.length, events, travel })
assert.deepEqual(failures, new Map())
