import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { locate } from '../src/acoustics.js'
import { bridge } from '../src/world/city.js'
import { grey } from '../src/world/procession/grey.js'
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
const { root, horse, rider, walker, rein } = grey(w)
const { seat, feet, mouth, harness, ears } = horse.userData
const eye = new T.Vector3()
const position = (o) => o.getWorldPosition(new T.Vector3())
function pose(t, full = false) {
  eye.set(X(1515) + 2 * Math.cos(t), 2.84, Z(225) + 2 * Math.sin(t))
  for (const update of w.animate) update(t, eye)
  w.scene.updateMatrixWorld()
  if (full) perform(w, t, eye)
}
pose(0, true)
const supports = [...feet, ...walker.feet]
const emitters = new Map([
  ['argentBreath', rider.mouth],
  ['vambrace', rider.metal],
  ['bitRing', harness],
  ['greyBreath', mouth],
  ['amberTouch', walker.hand],
  ['amberBreath', walker.mouth],
])
const markers = [...supports, ...emitters.values(), rider.objectTip, rider.rein, ...ears]
const rest = markers.map(position)
const deck = w.scene.getObjectByName('Мост и ворота')
const down = new T.Vector3(0, -1, 0)
for (const o of supports) {
  const hit = new T.Raycaster(position(o).addScaledVector(down, -0.1), down).intersectObject(
    deck,
    false
  )[0]
  assert(hit && Math.abs(hit.distance - 0.1) < 1e-5, o.name)
}
const events = []
w.cue = (key, part, emitter) => {
  if (!emitters.has(key)) return
  assert.equal(emitters.get(key), part)
  assert(locate(emitter, new T.Vector3()).distanceTo(position(part)) < 1e-6)
  events.push(key)
}
const travel = markers.map(() => 0)
let error = 0
for (let i = 0; i <= 436; i++) {
  pose(i / 20)
  assert(position(seat).distanceTo(position(rider.seat)) < 1e-6)
  for (const [j, m] of markers.entries()) travel[j] = Math.max(travel[j], position(m).distanceTo(rest[j]))
  const { line, path } = rein
  let length = 0
  for (let k = 1; k < path.length; k++) length += path[k].distanceTo(path[k - 1])
  error = Math.max(error, Math.abs(length - 0.78))
  assert(line.localToWorld(path.at(-1).clone()).distanceTo(position(rider.rein)) < 1e-6)
}
assert.deepEqual(events, [...emitters.keys()])
w.cue = null
assert(error < 0.0001)
assert(travel.slice(0, supports.length).every((v) => v < 1e-6))
assert(travel[markers.indexOf(rider.objectTip)] > 0.025 && travel[markers.indexOf(walker.hand)] > 0.01)
for (const [j, m] of markers.entries()) assert(position(m).distanceTo(rest[j]) < 1e-6, m.name)

function parts(o, bones) {
  const surfaces = []
  o.traverse((m) => {
    if (!m.isMesh) return
    const s = surface(m, m.geometry.attributes.joints ? bones : null)
    s.skin()
    s.hit = partition(s)
    s.name = m.name
    surfaces.push(s)
  })
  return surfaces
}
const group = parts(root)
const neighbours = w.cast.slice(4, 11).flatMap((a) => parts(a.o, a.b))
// The only allowed contacts inside this group are anatomical joints,
// the grip, the two attachment points of the rein, and the saddle.
const connections = new Map()
function connect(name, ...others) {
  const get = (n) => {
    const s = group.find((o) => o.name === n)
    assert(s, n)
    return s
  }
  const a = get(name)
  for (const b of others.map(get)) {
    if (!connections.has(a)) connections.set(a, new Set())
    connections.get(a).add(b)
  }
}
const torso = 'Кираса, спина и набедренные пластины'
const back = 'Корпус, грива и сбруя'
const clasp = 'Петля у угла рта'
const strap = 'Повод дальней руки'
connect(back, 'Глаза и морда', ...ears.map((o) => o.name), clasp, 'Четыре опорные ноги', 'Хвост', torso)
connect('Глаза и морда', clasp)
connect(strap, clasp, 'Дальняя латная кисть')
connect(
  torso,
  'Наголовье, лицо и горжет',
  'Ближний наплечник',
  'Дальний наплечник',
  'Бёдра, поножи и стремена'
)
connect('Ближний наруч', 'Ближний наплечник', 'Ближняя латная кисть')
connect('Дальний наруч', 'Дальний наплечник', 'Дальняя латная кисть')
connect('Ближняя латная кисть', 'Светлая изогнутая деталь')
connect(
  'Согнутый корпус и затылок',
  'Золотистый профиль',
  'Плечо и согнутая ближняя рука',
  'Дальняя рука у бедра',
  'Опоры под согнутым корпусом'
)
connect('Золотистый профиль', 'Нижняя губа')
connect('Плечо и согнутая ближняя рука', 'Собирающиеся пальцы')
connect('Дальняя рука у бедра', 'Дальняя кисть')
// Each pair of thighs shares a mesh. Test left and right independently.
const sockets = []
for (const [legs, hip] of [
  ['Бёдра, поножи и стремена', torso],
  ['Опоры под согнутым корпусом', 'Согнутый корпус и затылок'],
]) {
  const pelvis = group.find((o) => o.name === hip)
  for (const side of [-1, 1]) {
    const leg = surface(root.getObjectByName(legs), null, (a, b, c) => side * (a.z + b.z + c.z) > 0)
    leg.skin()
    partition(leg)
    sockets.push((t) => {
      leg.skin()
      assert(pelvis.hit(leg), [legs, side, t])
    })
  }
}
const phases = [
  0, 0.73, 2.13, 3.57, 4.3, 5.67, 6.52, 7.24, 8.33, 9.47, 10.66, 11.37, 11.65, 12.26, 13.13, 14.64, 15.69,
  16.19, 16.58, 16.74, 16.91, 17.28, 17.82, 18.14, 18.69, 19.22, 19.65, 19.81, 20.15, 20.4, 21.8,
]
let checks = 0
for (const t of phases) {
  pose(t, true)
  for (const p of [...group, ...neighbours]) p.skin()
  for (const socket of sockets) socket(t)
  for (const [i, a] of group.entries()) {
    for (const b of [...group.slice(i + 1), ...neighbours]) {
      const hit = a.hit(b)
      const join = connections.get(a)?.has(b) || connections.get(b)?.has(a)
      assert(Boolean(hit) === Boolean(join), [a.name, b.name, t, hit?.point.toArray()])
      if (hit && a.name === back && b.name === torso) assert(hit.point.distanceTo(position(seat)) < 0.075)
      checks++
    }
    const pads =
      a.name === 'Четыре опорные ноги'
        ? feet
        : a.name === 'Опоры под согнутым корпусом'
          ? walker.feet
          : null
    if (pads) {
      assert(a.box.min.y >= 1.5645, a.name)
      for (const pad of pads) {
        const at = position(pad)
        const touches = a.points.some(
          (p) => Math.abs(p.y - at.y) < 0.002 && Math.hypot(p.x - at.x, p.z - at.z) < 0.056
        )
        assert(touches, [a.name, pad.name, t])
      }
    }
  }
}
console.log({ cpu, events, checks, phases: phases.length, error })
