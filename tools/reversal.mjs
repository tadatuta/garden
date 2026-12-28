import { terrain as makeTerrain } from './lib/terrain.mjs'
// Exercise the same gaming workshop as the world, including rigid children,
// articulated lips and emissions. No renderer, audio hardware or real timer.
import assert from 'node:assert/strict'
import * as T from 'three'
import { gaming } from '../src/world/hell.js'
import { height, X, Z } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'

const cpu = !process.argv.includes('--full')
detail(cpu)
const ground = makeTerrain()
const w = {
  cpu,
  ground,
  scene: new T.Scene(),
  paints: [],
  cast: Array(171),
  animate: [],
  blocks: [],
  height,
  block(...p) {
    this.blocks.push(p)
  },
  r: randomSeed(2143019306),
}
gaming(w)
const named = (name) => {
  const object = w.scene.getObjectByName(name)
  assert(object, name)
  return object
}
const prisoner = named('Добыча зайца-охотника')
const man = named('Игрок у опрокинутого стола')
const hunter = named('Заяц-охотник')
const trail = named('Искры под древком')
const plume = named('Горностаевый хвост')
const paw = named('Лапа у рога')
const sleeve = named('Рукав у рога')
const badge = named('Щит с рукой и игральной костью')
const nose = named('Мышь под капюшоном')
const whisker = named('Ближние вибриссы мыши')
const v = new T.Vector3(),
  point = new T.Vector3()
const keys = new Map([
  ['pip', 'Рука и игральная кость на щите'],
  ['badge', 'Нож на щите'],
  ['mouse', nose.name],
  ['player', man.name],
  ['horn', paw.parent.name],
  ['hunted', prisoner.name],
  ['singe', trail.name],
  ['sling', hunter.name],
  ['ink', 'Чернильница'],
  ['wimple', 'Должник · отказ от подписи'],
  ['visor', 'Забрало чернильщика'],
  ['vellum', 'Нижняя печать'],
  ['messenger', 'Лицо гонца'],
  ['seal', 'Письмо в ладони'],
  ['gulp', 'Горло спутника гонца'],
])
const hits = []
let now = 0
w.cue = (key, object, emitter) => {
  if (!keys.has(key)) return
  const origin = emitter?.object ?? object
  assert.equal(emitter || object === trail ? origin.name : origin.parent.name, keys.get(key))
  if (emitter) {
    point.copy(emitter.point)
    if (emitter.bone) point.applyMatrix4(emitter.bone)
    point.applyMatrix4(origin.matrixWorld)
  } else origin.getWorldPosition(point)
  assert(Number.isFinite(point.lengthSq()) && point.y > 0)
  hits.push([key, now])
}
const frame = (t) => {
  now = t
  for (const fn of w.animate) fn(t)
  w.scene.updateMatrixWorld()
}
const start = new T.Vector3(-1.729, 2.619, 0.664),
  end = new T.Vector3(1.555, 0.966, 0.754)
const axis = new T.Line3(start, end)
const origin = prisoner.position
assert(axis.closestPointToPoint(origin, true, v).distanceTo(origin) < 0.001)
assert.equal(prisoner.parent, hunter)
const floor = prisoner.geometry.attributes.position
const knob = new T.Vector3(0, -0.16, -0.101)
let brush = 0,
  wrist = 0,
  low = Infinity
const material = { defines: { ARTICULATED: 1 }, uniforms: { bones: {} } }
prisoner.onBeforeRender(null, null, null, null, material)
const bones = material.uniforms.bones.value
const joints = prisoner.geometry.attributes.joints
const startPos = (o) => o.matrixWorld.clone()
frame(0)
// Check the placed ensemble. The isolated 21 s test only sees the workshop frame.
const sow = named('Свинья в белом покрывале')
const courier = named('Гонец в розовом')
const debtor = named('Должник · отказ от подписи')
const throne = new T.Vector2(X(1718), Z(835))
for (const actor of [sow, debtor, courier, named('Лапы чернильщика')]) {
  const bounds = new T.Box3().setFromObject(actor)
  const centre = bounds.getCenter(new T.Vector3())
  const distance = throne.distanceTo(new T.Vector2(centre.x, centre.z))
  assert(distance > 7 && distance < 13 && centre.z > throne.y, actor.name)
  assert(
    w.blocks.some(([x, z, r]) => Math.hypot(x - centre.x, z - centre.z) < r + 0.42),
    actor.name
  )
}
const courierHeight = new T.Box3().setFromObject(courier).getSize(v).y
assert(courierHeight > 3 && courierHeight < 4)
const same = (a, b) => a.elements.every((x, i) => Math.abs(x - b.elements[i]) < 1e-6)
const short = [paw, sleeve, trail, prisoner, w.resonators.horn, w.resonators.hunted]
const long = [badge, nose, whisker, plume, w.resonators.player]
for (const name of [
  'Лицо гонца',
  'Письмо в ладони',
  'Горло спутника гонца',
  'Нижняя печать',
  'Верхняя печать',
  'Стопа на крюке',
  'Кисть на шнуре',
])
  long.push(named(name))
const poses = new Map([...short, ...long].map((o) => [o, startPos(o)]))
for (let i = 0; i <= 1050; i++) {
  frame(i / 25)
  for (const [key, actor] of [
    ['player', man],
    ['hunted', prisoner],
  ]) {
    assert(w.resonators[key].position.distanceTo(actor.userData.mouth) < 1e-6)
  }
  v.copy(prisoner.userData.sacrum).applyMatrix4(prisoner.matrix)
  assert(v.distanceTo(trail.position) < 1e-6)
  v.set(2.113, -1.981, 2.168).applyMatrix4(plume.matrixWorld)
  brush = Math.max(brush, Math.abs(v.y - terrainY(ground, v.x, v.z)))
  const cuff = v.set(0, 0.566, 0).applyMatrix4(sleeve.matrixWorld)
  wrist = Math.max(wrist, cuff.distanceTo(point.copy(knob).applyMatrix4(paw.matrixWorld)))
  if (i > 0 && i % 300 === 0) for (const o of short) assert(same(poses.get(o), o.matrixWorld), o.name)
  if (i > 0 && i % 525 === 0) for (const o of long) assert(same(poses.get(o), o.matrixWorld), o.name)
  if (i <= 300 && i % 5 === 0) {
    const heels = [Infinity, Infinity]
    for (let k = 0; k < floor.count; k++) {
      if (floor.getY(k) < 1.59 && floor.getY(k) > 0.31) continue
      point.fromBufferAttribute(floor, k)
      v.copy(point)
        .applyMatrix4(bones[joints.getX(k)])
        .lerp(point.applyMatrix4(bones[joints.getY(k)]), joints.getZ(k) / 255)
      if (floor.getY(k) <= 0.31) {
        v.applyMatrix4(prisoner.matrix)
        const side = Number(floor.getX(k) > 0)
        const separation = axis.closestPointToPoint(v, true, point).distanceTo(v)
        heels[side] = Math.min(heels[side], separation)
        continue
      }
      v.applyMatrix4(prisoner.matrixWorld)
      low = Math.min(low, v.y - terrainY(ground, v.x, v.z))
    }
    // The shaft tapers from 26 to 34 mm. Each foot should just graze the
    // wood at the mounting point, including during the strongest recoil.
    const radius = 0.026 + 0.008 * axis.closestPointToPointParameter(origin, true)
    for (const distance of heels) assert(distance >= radius && distance < radius + 0.003)
  }
}
const expected = {
  player: 2,
  mouse: 4,
  badge: 2,
  pip: 2,
  horn: 4,
  hunted: 4,
  sling: 8,
  singe: 7,
  ink: 4,
  wimple: 4,
  visor: 4,
  vellum: 4,
  messenger: 2,
  seal: 4,
  gulp: 2,
}
for (const [key, count] of Object.entries(expected))
  assert.equal(hits.filter(([k]) => k === key).length, count, key)
const total = hits.length
for (const t of [42, 42, 0, 0, 120, 120]) frame(t)
assert.equal(hits.length, total)
console.log({ cpu, brush, wrist, low, total })
assert(brush < 0.008 && wrist < 0.001 && low > 0.002)
