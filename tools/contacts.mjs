import { limbContacts } from './lib/limbs.js'
// Walk all named entrances. Measure finite segments in the actual
// articulated crowd, including both ends of the hand and forearm.
import { triptych } from '../src/world/index.js'
import { readLevels } from '../src/world/reductions.js'
import { views } from '../src/world/map.js'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import assert from 'node:assert/strict'
const levels = readLevels(gunzipSync(await readFile('public/world/lite.idx')))
const mode = process.argv[2] ?? 'roam'
assert.ok(['near', 'roam', 'posed'].includes(mode))
const w = triptych({ render() {}, setRenderTarget() {} }, true, undefined, levels, mode)
// The walker from the foreground could brush the flower bearer only
// on the second, longer approach. Check every segment, even between frames.
const flower = w.cast.find((a) => a.key === 'garden/@1057,780')
assert(flower, 'Missing flower bearer at 1057,780')
assert.equal(flower.pathObstacles.length, 2)
// The return path from the blue fruit used to pass through the shins
// of the kneeling figure. Check both knees and both ankles as well.
const knees = w.cast.find((a) => a.o.name === 'Синий плод · лицо между соседями')
assert.equal(knees.pathObstacles.length, 4)
for (const actor of [flower, knees]) {
  for (const anchor of actor.pathObstacles) {
    const point = anchor.clone().applyMatrix4(actor.o.matrixWorld)
    point.y = 0
    const q = new T.Vector3()
    for (const walker of w.walkers)
      for (const { points } of walker.route.alternatives)
        for (let i = 1; i < points.length; i++) {
          new T.Line3(points[i - 1], points[i]).closestPointToPoint(point, true, q)
          assert(
            point.distanceTo(q) >= walker.radius + 0.15 * actor.o.scale.y,
            'Route of ' + walker.id + ' crossed a limb of ' + actor.o.name
          )
        }
  }
}
const eye = new T.Vector3()
let seen = 0,
  tests = 0
const worst = {},
  collisions = {}
const actors = w.cast.filter((a) => a.body?.arms)
console.log(
  actors.length,
  'people',
  w.swimmers.length,
  'in water',
  w.swimmers.filter((x) => x.bather.run).length,
  'swimming'
)
// Sample actual face and prop positions after route and water updates.
// A walker can pass behind the target, so require every cue only when
// figures stay in their painted positions.
const directed = actors.filter((a) => a.study && a.focusTarget)
const acquired = new Set()
const dt = 0.49
for (const [key, start] of Object.entries(views)) {
  if (key === 'world') continue
  for (let i = 0; i < 3; i++) {
    const t = seen++ * dt
    eye.set(
      start.x + 1.2 * Math.sin(i * 2.094),
      Math.max(0, w.height(start.x, start.z)) + 1.62,
      start.z + 1.2 * Math.cos(i * 2.094)
    )
    w.uniforms.time.value = t
    for (const f of w.animate) f(t, eye)
    w.perform(t, eye)
    for (const a of directed) if (a.fixation > 0.04) acquired.add(a)
    tests += limbContacts(actors, (a, other, kind, depth) => {
      const name = [a.id, Math.round(a.u), Math.round(a.v), a.pose, kind, other.id].join('/')
      collisions[name] = (collisions[name] || 0) + 1
      worst[name] = Math.max(worst[name] || 0, Math.round(depth * 1000))
    })
  }
}
const rows = Object.entries(worst).sort((a, b) => b[1] - a[1])
for (const [name, mm] of rows.slice(0, 50)) console.log(name, mm, collisions[name])
console.log({
  mode,
  seen,
  tests,
  pairs: rows.length,
  overlap: Object.values(collisions).reduce((a, b) => a + b, 0),
})
assert.equal(seen, 69)
console.log(acquired.size, 'of', directed.length, 'gaze targets acquired')
if (mode === 'posed') {
  assert.equal(directed.filter((a) => !a.choir && !a.wager).length, 115)
  assert.equal(directed.filter((a) => a.wager).length, 17)
  assert.equal(directed.filter((a) => a.choir).length, 28)
  for (const a of directed) assert(acquired.has(a), 'target outside field of view ' + a.u + ',' + a.v)
}
w.dispose()
assert.equal(rows.length, 0, 'limbs overlap a body, a neighbour or a solid prop')
