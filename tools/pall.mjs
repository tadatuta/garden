import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { locate } from '../src/acoustics.js'
import { bridge } from '../src/world/city.js'
import { grey } from '../src/world/procession/grey.js'
import { pall } from '../src/world/procession/pall.js'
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
const { bearer, face, crest, drape } = pall(w)
const { cloth, edge, n, sides } = drape
const west = vanguard(w)
const east = grey(w)
const eye = new T.Vector3()
const point = (o) => o.getWorldPosition(new T.Vector3())
function pose(t, everybody = false) {
  eye.set(X(1492) + 1.98 * Math.cos(t), 2.57, Z(225) + 2.1 * Math.sin(t))
  for (const f of w.animate) f(t, eye)
  w.scene.updateMatrixWorld()
  if (everybody) perform(w, t, eye)
}
pose(0, true)
const pads = [...bearer.feet, ...face.feet, ...crest.feet]
const voices = new Map([
  ['giltBreath', bearer.mouth],
  ['giltPalm', bearer.hand],
  ['moonWrist', face.hand],
  ['moonGroan', face.mouth],
  ['trainFold', edge],
  ['peakClink', crest.glint],
  ['peakBreath', crest.mouth],
])
const events = []
w.cue = (key, part, emitter) => {
  if (!voices.has(key)) return
  assert.equal(voices.get(key), part)
  assert(locate(emitter, new T.Vector3()).distanceTo(point(part)) < 1e-6)
  events.push(key)
}
const deck = w.scene.getObjectByName('Мост и ворота')
const down = new T.Vector3(0, -1, 0)
for (const pad of pads) {
  const hit = new T.Raycaster(point(pad).addScaledVector(down, -0.1), down).intersectObject(
    deck,
    false
  )[0]
  assert(hit && Math.abs(hit.distance - 0.1) < 0.001, pad.name)
}
const neutral = [...pads, ...voices.values(), bearer.clasp]
const rest = neutral.map(point)
const moved = neutral.map(() => 0)
const last = new T.Vector3(),
  centre = new T.Vector3(),
  v = new T.Vector3()
function extent() {
  let total = 0
  const p = cloth.geometry.attributes.position
  for (let i = 0; i <= n; i++) {
    centre.set(0, 0, 0)
    for (let j = 0; j < sides; j++) centre.add(v.fromBufferAttribute(p, i * sides + j))
    centre.multiplyScalar(1 / sides)
    if (i) {
      assert(centre.x > last.x)
      total += centre.distanceTo(last)
    }
    last.copy(centre)
  }
  return total
}
let drift = 0
const length = extent()
for (let i = 0; i <= 436; i++) {
  pose(i / 20)
  assert(point(cloth).distanceTo(point(bearer.clasp)) < 1e-6)
  drift = Math.max(drift, Math.abs(length - extent()))
  for (const [j, o] of neutral.entries()) moved[j] = Math.max(moved[j], point(o).distanceTo(rest[j]))
}
assert.deepEqual(events, [...voices.keys()])
assert(drift < 0.00001)
assert(moved.slice(0, 6).every((d) => d < 1e-6))
assert(moved[neutral.indexOf(edge)] > 0.035)
for (const [j, o] of neutral.entries()) assert(point(o).distanceTo(rest[j]) < 1e-6, o.name)
w.cue = null
function parts(parent, bones) {
  const out = []
  parent.traverse((o) => {
    if (!o.isMesh) return
    const item = surface(o, o.geometry.attributes.joints ? bones : null)
    item.skin()
    item.hit = partition(item)
    item.name = o.name
    out.push(item)
  })
  return out
}
const front = parts(bearer.root),
  middle = parts(face.root),
  end = parts(crest.root)
const fabric = parts(cloth)[0]
const groups = [front, middle, end, [fabric]]
const nearby = [
  ...parts(west.walker.attendant),
  ...parts(east.horse),
  ...w.cast.slice(1, 7).flatMap((a) => parts(a.o, a.b)),
]
// Check the intended joints within each figure and reject contacts
// elsewhere, including fingertips touching the torso from behind.
const joints = new Map()
function links(actorParts) {
  const find = (n) => {
    const s = actorParts.find((o) => o.name === n)
    assert(s, n)
    return s
  }
  return (a, ...parts) => {
    const parent = find(a)
    if (!joints.has(parent)) joints.set(parent, new Set())
    for (const name of parts) joints.get(parent).add(find(name))
  }
}
const link = links(front)
link(
  'Корпус и затылок',
  'Золотистый профиль',
  'Опоры на мосту',
  'Ближнее плечо и предплечье',
  'Дальняя рука'
)
link('Золотистый профиль', 'Прищур', 'Нижняя губа')
link('Ближнее плечо и предплечье', 'Ближняя кисть')
link('Дальняя рука', 'Дальняя кисть')
const faceLink = links(middle)
const mask = 'Лицо с неровным светом на лбу и подбородке'
faceLink('Тёмная грудь и спина', 'Скрытые в тени ноги', 'Рука вдоль бока', 'Рука у груди', mask)
faceLink('Рука у груди', 'Кисть у груди')
faceLink(mask, 'Приоткрытый рот')
const peakLink = links(end)
const brow = 'Профиль с рваным серебряным мазком'
peakLink(
  'Спина, грудь и шея',
  brow,
  'Подвижная нижняя челюсть',
  'Рука с серебряным бликом',
  'Дальняя рука',
  'Ноги в тени'
)
peakLink(brow, 'Подвижная нижняя челюсть')
peakLink('Рука с серебряным бликом', 'Кисть и сухожилия')
peakLink('Дальняя рука', 'Кисть в тени', 'Золотистый отблеск справа')
peakLink('Золотистый отблеск справа', 'Кисть в тени')
const phases = [
  0, 0.75, 1.23, 1.81, 2.04, 2.15, 2.39, 2.58, 2.89, 3.12, 3.36, 3.57, 3.82, 4.21, 4.77, 5.18, 5.44, 5.66,
  6.18, 6.92, 7.75, 8.62, 9.86, 10.8, 11.37, 12.72, 13.91, 15.31, 16.81, 17.82, 18.22, 19.76, 20.51, 21.8,
]
let checks = 0
for (const t of phases) {
  pose(t, true)
  for (const s of [...groups.flat(), ...nearby]) s.skin()
  const check = (a, b, required = false) => {
    checks++
    const hit = a.hit(b)
    assert(Boolean(hit) === required, [t, a.name, b.name, hit?.point.toArray()])
    return hit
  }
  for (const [i, group] of groups.entries()) {
    for (const [k, a] of group.entries()) {
      for (const b of group.slice(k + 1))
        check(a, b, Boolean(joints.get(a)?.has(b) || joints.get(b)?.has(a)))
      for (const b of [...groups.slice(i + 1).flat(), ...nearby]) {
        if (b === fabric && i === 0 && a.name === 'Ближнее плечо и предплечье') {
          const seam = check(a, b, true)
          assert(seam.point.distanceTo(point(bearer.clasp)) < 0.075)
        } else check(a, b)
      }
    }
  }
  for (const [index, actor] of [bearer, face, crest].entries()) {
    const group = groups[index]
    assert(group.every((s) => s.box.min.y > 1.5635))
    for (const pad of actor.feet) {
      const at = point(pad)
      assert(
        group.some((s) =>
          s.points.some((p) => Math.abs(p.y - at.y) < 0.003 && Math.hypot(p.x - at.x, p.z - at.z) < 0.069)
        ),
        pad.name
      )
    }
  }
}
console.log({ cpu, checks, poses: phases.length, events, drift, moved })
