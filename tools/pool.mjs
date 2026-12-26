// The bank in isolation, using the same ground triangles, time, wrappers,
// and skin weights as the two runtime profiles.
import * as T from 'three'
import assert from 'node:assert/strict'
import { detail } from '../src/forms.js'
import { placeAnimal } from '../src/world/fauna.js'
import { height } from '../src/world/map.js'
import { groundAnimals } from '../src/world/footing.js'
import { herd } from '../src/world/pasture.js'
import { terrainY } from '../src/world/grove.js'
import animals from '../src/world/scenes/animals.js'
import { bathers, wakes } from '../src/world/swimming.js'

const cpu = !process.argv.includes('--full')
detail(cpu)
const w = {
  cpu,
  scene: new T.Scene(),
  paints: [],
  animate: [],
  cast: [{}, {}, {}],
  blocks: [],
  block() {},
  ground: new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16),
}
const grid = w.ground.attributes.position
for (let i = 0; i < grid.count; i++) grid.setY(i, height(grid.getX(i), grid.getZ(i)))
const unicorn = placeAnimal(w, ...herd[0]).actor
const horse = placeAnimal(w, ...herd[1]).actor
const dark = placeAnimal(w, ...herd[2]).actor
animals(w)
w.scene.updateMatrixWorld()
groundAnimals(w)
bathers(w, 'near')
const eye = new T.Vector3(-65, 1.4, -27)
const v = new T.Vector3(),
  q = new T.Vector3(),
  view = unicorn.o.matrixWorld.clone().invert()
const transform = new T.Matrix4(),
  lip = new T.Vector3()
let min = Infinity,
  when,
  ripples = new Map()
// Measure the separation of the rump and muzzle along the unicorn's
// lateral axis, in bins a little smaller than a hand. Test the curled
// tail in place of the stock horse tail removed in the finished scene.
const cells = new Float32Array(256 * 128)
assert.equal(w.drinkers.length, 3)
for (const s of w.drinkers) {
  ripples.set(s.actor, 0)
  s.last = -Infinity
}
for (let i = 0; i < 275; i++) {
  const t = i * 0.2
  unicorn.update(unicorn, t, eye)
  horse.update(horse, t, eye)
  dark.update(dark, t, eye)
  w.scene.updateMatrixWorld()
  wakes(w, t, eye)
  for (const sip of w.drinkers)
    if (sip.time !== sip.last) {
      const a = sip.actor
      assert.equal(sip.time, t)
      lip.fromArray(a.beast.lip).applyMatrix4(a.b[4]).applyMatrix4(a.o.matrixWorld)
      assert(Math.abs(lip.y) < 0.035 && sip.point.distanceTo(lip) < 0.044, 'lip contact')
      assert(terrainY(w.ground, lip.x, lip.z) < 0, 'dry bank')
      assert(w.wakes.count > 0, 'missing ripple')
      sip.last = sip.time
      ripples.set(a, ripples.get(a) + 1)
    }
  cells.fill(-Infinity)
  for (const o of [unicorn.o, ...unicorn.o.children, horse.o]) {
    const { joints: j, position: p } = o.geometry.attributes
    const b = o.actor?.b
    transform.multiplyMatrices(view, o.matrixWorld)
    const other = o === horse.o
    for (let k = 0; k < p.count; k++) {
      if (!other && j && ((j.getX(k) === 10 && j.getY(k) === 11) || p.getX(k) > 0.67)) continue
      v.fromBufferAttribute(p, k)
      if (j) {
        q.copy(v).applyMatrix4(b[j.getY(k)])
        v.applyMatrix4(b[j.getX(k)]).lerp(q, j.getZ(k) / 255)
      }
      v.applyMatrix4(transform)
      if (other && v.z > 1) continue
      const x = Math.floor(v.x * 17) + 128,
        y = Math.floor(v.y * 17) + 32
      assert(x >= 0 && x < 256 && y >= 0 && y < 128)
      const id = x * 128 + y
      if (other) {
        const gap = v.z - cells[id]
        if (gap < min) {
          min = gap
          when = t
        }
      } else cells[id] = Math.max(cells[id], v.z)
    }
  }
}
for (const [a, n] of ripples) assert(n >= 3, a.beast.kind + ' missing swallows')
assert(Number.isFinite(min) && min > 0.04, 'muzzle overlaps rump at ' + when + ' s, ' + min)
console.log(cpu ? 'lite' : 'full', {
  minGapMetres: min * unicorn.o.scale.y,
  when,
  ripples: [...ripples.values()],
})
