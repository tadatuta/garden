import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { locate } from '../src/acoustics.js'
import { bridge } from '../src/world/city.js'
import { westBank } from '../src/world/procession/westBank.js'
import { vanguard } from '../src/world/procession/vanguard.js'
import { perform } from '../src/world/rig.js'
import { X, Z } from '../src/world/map.js'
import { partition, surface } from './mesh-contact.mjs'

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
const west = westBank(w)
const { mount, rider, walker, rein } = vanguard(w)
const { seat, feet, ears } = mount.userData
const aim = new T.Vector3()
const point = (o) => o.getWorldPosition(new T.Vector3())
const period = 21.8
function frame(t, full = false) {
  aim.set(X(1465) + 2 * Math.cos(0.4 * t), 2.52, Z(225) + 2 * Math.sin(0.4 * t))
  for (const update of w.animate) update(t, aim)
  w.scene.updateMatrixWorld()
  if (full) perform(w, t, aim)
}
frame(0, true)
const anchors = [
  seat,
  ...feet,
  ...ears,
  rider.fingertip,
  rider.mouth,
  mount.userData.mouth,
  walker.hand,
  walker.mouth,
]
const rest = anchors.map(point)
const sources = [rider.mouth, mount.userData.mouth, walker.hand, walker.mouth, ears[1]]
const cues = []
w.cue = (key, o, emitter) => {
  if (!sources.includes(o)) return
  assert(locate(emitter, new T.Vector3()).distanceTo(point(o)) < 1e-6)
  cues.push(key)
}
const solid = w.scene.getObjectByName('Мост и ворота')
const down = new T.Vector3(0, -1, 0)
for (const foot of [feet[0], feet[2], feet[3], walker.leftFoot, walker.rightFoot]) {
  const hit = new T.Raycaster(point(foot).addScaledVector(down, -0.1), down).intersectObject(
    solid,
    false
  )[0]
  assert(hit && Math.abs(hit.distance - 0.1) < 0.0001, foot.name)
}
let lifted = 0,
  reach = 0,
  answer = 0,
  maxError = 0
for (let i = 0; i <= 436; i++) {
  frame(i / 20)
  assert(point(seat).distanceTo(point(rider.seat)) < 1e-6)
  for (const j of [0, 2, 3]) assert(point(feet[j]).distanceTo(rest[j + 1]) < 1e-6)
  lifted = Math.max(lifted, point(feet[1]).y - rest[2].y)
  reach = Math.max(reach, point(rider.fingertip).distanceTo(rest[7]))
  answer = Math.max(answer, point(walker.hand).distanceTo(rest[10]))
  let length = 0
  for (const [j, p] of rein.path.entries()) if (j) length += p.distanceTo(rein.path[j - 1])
  maxError = Math.max(maxError, Math.abs(length - 0.758))
  assert(rein.line.localToWorld(rein.path.at(-1).clone()).distanceTo(point(rider.rein)) < 1e-6)
}
assert(lifted > 0.05 && answer > 0.05 && reach > 0.05 && maxError < 0.0002, [
  lifted,
  answer,
  reach,
  maxError,
])
assert.deepEqual(cues, ['fingerCall', 'shortBray', 'silverCuff', 'silverHuff', 'earBrush'])
for (const [i, o] of anchors.entries()) assert(point(o).distanceTo(rest[i]) < 1e-6, o.name)
w.cue = null

// The far and near hips share a mesh. Test each thigh against the pelvis
// separately, so that a disconnected leg cannot hide behind a good join.
function splitLegs(root, name, hip, z) {
  const legs = root.getObjectByName(name)
  const join = surface(root.getObjectByName(hip))
  join.skin()
  const test = partition(join)
  return [-1, 1].map((sign) => {
    const side = surface(legs, null, (a, b, c) => sign * ((a.z + b.z + c.z) / 3 - z) > 0)
    side.skin()
    partition(side)
    return (t) => {
      side.skin()
      join.skin()
      assert(test(side), [name, sign, t])
    }
  })
}
const hips = [
  ...splitLegs(rider.rider, 'Бёдра, колени и ступни всадника', 'Грудь, спина и таз всадника', 0),
  ...splitLegs(walker.attendant, 'Ноги на мосту', 'Согнутая спина и грудь', 0.01),
]
function parts(root, bones) {
  const out = []
  root.traverse((o) => {
    if (!o.isMesh) return
    const s = surface(o, o.geometry.attributes.joints ? bones : null)
    s.skin()
    s.hit = partition(s)
    s.name = o.name
    out.push(s)
  })
  return out
}
const animal = parts(mount),
  man = parts(rider.rider),
  silver = parts(walker.attendant),
  strap = parts(rein.line)[0]
const neighbours = [...parts(west.beast), ...w.cast.slice(0, 4).flatMap((a) => parts(a.o, a.b))]
const crowd = [...animal, ...man, ...silver, strap]
const named = (name) => {
  const s = crowd.find((a) => a.name === name)
  assert(s, name)
  return s
}
const body = named('Корпус, шея и морда')
const phases = [
  0, 0.8, 2.21, 4.16, 4.79, 5.6, 6.95, 7.47, 8.62, 9.1, 9.45, 10.32, 10.78, 10.96, 11.3, 11.82, 12.56,
  12.8, 13.18, 14.5, 15.45, 16, 16.99, 17.48, 18.67, 19.72, 20.33, 21.8,
]
let checks = 0
for (const t of phases) {
  frame(t, true)
  for (const hip of hips) hip(t)
  for (const part of [...crowd, ...neighbours]) part.skin()
  const clear = (a, b) => {
    checks++
    const hit = a.hit(b)
    if (hit) assert.fail([t, hit.a, hit.b, hit.point.toArray()].join(' '))
  }
  for (const a of crowd) for (const b of neighbours) clear(a, b)
  for (const a of silver) for (const b of [...animal, ...man]) clear(a, b)
  for (const a of man)
    for (const b of animal) {
      if (a.name === 'Грудь, спина и таз всадника' && b === body) {
        const hit = a.hit(b)
        assert(hit && hit.point.distanceTo(point(seat)) < 0.077, [a.name, t])
      } else clear(a, b)
    }
  for (const a of [...animal, ...man, ...silver]) {
    if (['Петля у угла рта', 'Кисть у дальнего бока осла'].includes(a.name))
      assert(strap.hit(a), [a.name, t])
    else clear(a, strap)
  }
  for (const ear of ears) assert(body.hit(named(ear.name)), [ear.name, t])
  for (const [a, b] of [
    ['Ноги на мосту', 'Дальняя рука'],
    ['Ноги на мосту', 'Ближняя рука с серебряным бликом'],
    ['Ноги на мосту', 'Приподнятая кисть'],
    ['Бёдра, колени и ступни всадника', 'Рука у седла'],
    ['Бёдра, колени и ступни всадника', 'Тонкая дуга за спиной всадника'],
    ['Вытянутая рука', 'Челюсть всадника'],
  ])
    clear(named(a), named(b))
  for (const group of [animal, silver]) {
    const low = Math.min(...group.map((s) => s.box.min.y))
    assert(low > 1.5645 && low < 1.567, [t, low])
  }
}
console.log({ cpu, checks, poses: phases.length, cues, lifted, reach, answer, maxError })
