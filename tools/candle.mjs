import assert from 'node:assert/strict'
import * as T from 'three'
import { locate, bearing } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { diceTable } from '../src/world/hell.js'
import { behind } from '../src/world/wagers/behind.js'
import { surface, partition } from './mesh-contact.mjs'
const cpu = !process.argv.includes('--full')
detail(cpu)
const flesh = { defines: { ARTICULATED: 1 }, uniforms: { bones: {} } }
const w = {
  cpu,
  scene: new T.Scene(),
  flesh,
  paints: [],
  block() {},
  animate: [],
  uniforms: { candle: { value: new T.Vector4() } },
}
const board = diceTable(w)
const { root, bearer, bent, die, beast } = behind(w, board)
const frame = (t) => {
  for (const f of w.animate) f(t)
  w.scene.updateMatrixWorld()
}
frame(0)
const inverse = root.matrixWorld.clone().invert()
const sets = [[], [], [], [], [], []]
const bones = []
const actors = [bearer, bent, beast, die]
function visit(o, group = 0) {
  const id = actors.includes(o) ? 2 + actors.indexOf(o) : o === root ? 1 : group
  if (o.isMesh) {
    let rig
    if (o.geometry.attributes.joints) {
      flesh.uniforms.bones.value = null
      o.onBeforeRender(null, null, null, null, flesh)
      rig = flesh.uniforms.bones.value
      assert(rig, o.name)
      bones.push(...rig)
    }
    const s = surface(o, rig)
    s.skin()
    s.test = partition(s)
    if (id < 2) s.skin = () => {}
    s.name = o.name
    sets[id].push(s)
  }
  for (const c of o.children) visit(c, id)
}
visit(board)
const round = (p) =>
  p
    .clone()
    .applyMatrix4(inverse)
    .toArray()
    .map((v) => +v.toFixed(4))
const aim = new T.Vector3()
// The hand, mouth and plate edges decorate the actors, so use the
// actual posed triangles. The die in flight is tested against a
// conservative bound for the entire group in tools/wagers.mjs.
const envelope = new T.Box3(new T.Vector3(-1.5, -0.01, -1.9), new T.Vector3(1.35, 3.2, 0.62))
const soles = [Infinity, Infinity, Infinity, Infinity]
function probe(t) {
  for (const set of sets) for (const s of set) s.skin()
  for (let i = 2; i < sets.length; i++) {
    for (const b of sets[i]) {
      for (const v of b.points) {
        aim.copy(v).applyMatrix4(inverse)
        assert(envelope.containsPoint(aim), b.name)
        if (i < 4 && aim.y < 0.04) {
          assert(aim.y >= 0 && aim.z < -0.93 && aim.z > -1.99, b.name)
          const foot = (i - 2) * 2 + Number(aim.x > (i === 2 ? 0.52 : -0.45))
          soles[foot] = Math.min(soles[foot], aim.y)
        }
      }
      for (let j = 0; j < i; j++)
        for (const a of sets[j]) {
          const hit = a.test(b)
          if (hit) assert.fail(t + 's ' + hit.a + ' / ' + hit.b + ' ' + round(hit.point))
        }
    }
  }
}
const camera = new T.PerspectiveCamera()
camera.position.copy(root.localToWorld(new T.Vector3(-0.2, 2, 2)))
camera.lookAt(root.localToWorld(new T.Vector3(-0.2, 2, 0)))
const side = (key) => bearing(camera, locate(w.accents[key].emitter, aim), 9).side
assert(side('wick') * side('hood') < 0)
const events = []
w.cue = (key, object, emitter) => {
  assert.equal(object, emitter.object)
  assert(envelope.containsPoint(locate(emitter, aim).applyMatrix4(inverse)))
  events.push(key)
}
const matrices = bones.slice()
root.traverse((o) => matrices.push(o.matrixWorld))
const start = matrices.map((m) => m.clone())
const light = w.uniforms.candle.value
let low = Infinity,
  high = 0
for (let i = 0; i <= 1260; i++) {
  const t = i / 30
  frame(t)
  const tip = bearer.userData.flame.getWorldPosition(aim)
  tip.y += 0.074
  assert(tip.distanceTo(light) < 1e-6)
  low = Math.min(low, light.w)
  high = Math.max(high, light.w)
  if (i % 630 === 0)
    matrices.forEach((m, j) =>
      assert(m.elements.every((v, k) => Math.abs(v - start[j].elements[k]) < 1e-6))
    )
}
assert(high - low > 0.2)
const expected = [
  'stifle',
  'yelp',
  'pitcher',
  'wick',
  'lament',
  'yelp',
  'hood',
  'stifle',
  'pitcher',
  'wick',
  'lament',
  'knuckle',
  'hood',
]
for (const t of [42, 42, 0, 84, 84, 0]) frame(t)
assert.deepEqual(events, [...expected, ...expected])
w.cue = null
const samples = [
  0, 0.96, 1.3, 2.15, 3.22, 5.9, 6.041, 6.36, 7.1, 8.24, 9.3, 10.2, 11.63, 12.691, 13.19, 13.94, 15.72,
  15.891, 16.211, 16.53, 17.36, 19.11,
]
for (const t of samples) {
  frame(t)
  probe(t)
}
assert(
  soles.every((y) => y < 0.002),
  soles.join(',')
)
console.log({ cpu, soles, poses: samples.length, events: events.length, low, high })
