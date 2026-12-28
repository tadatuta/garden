import assert from 'node:assert/strict'
import * as T from 'three'
import { birds } from '../src/cove/birds.js'
import { figures } from '../src/cove/figures.js'
import { point, project } from '../src/cove/studio.js'
import { randomSeed } from '../src/paint.js'
import { detail } from '../src/forms.js'
import { surface, partition } from './mesh-contact.mjs'

// Measure the seated weight separately from the toes. A contact at one
// end of a figure can hide a gap of several centimetres at the other.
const probe = new T.Vector3()
function nearest(p, tree, best) {
  if (tree.bounds.distanceToPoint(p) >= best) return best
  if (tree.items) {
    for (const { tri } of tree.items)
      best = Math.min(best, tri.closestPointToPoint(p, probe).distanceTo(p))
    return best
  }
  return nearest(p, tree.lo, nearest(p, tree.hi, best))
}
for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Scene(),
    rookery: new T.Group(),
    cast: [],
    animate: [],
    after: [],
    paints: [],
    r: randomSeed(7934),
    block() {},
    covePaint: new T.ShaderMaterial(),
  }
  w.scene.add(w.rookery)
  birds(w)
  figures(w)
  for (const fn of w.after) fn()
  w.scene.updateMatrixWorld(true)
  const find = (s) => w.scene.getObjectByName(s)
  const listener = find('Слушатель на крыле щегла'),
    [head, right, left] = listener.children
  const close = find('На спине селезня · ближняя фигура'),
    far = find('На спине селезня · дальняя фигура')
  const { duck, finchWing } = w.perches
  const wings = duck.children.filter((x) => x.userData.wing)
  assert.equal(wings.length, 2)
  const meshes = new Map(),
    checks = []
  function mesh(o) {
    if (!meshes.has(o)) {
      const skin = surface(o)
      skin.hit = partition(skin)
      meshes.set(o, skin)
    }
    return meshes.get(o)
  }
  function clear(a, b) {
    const first = mesh(a),
      second = mesh(b)
    checks.push((t) => {
      const hit = first.hit(second)
      if (hit) assert.fail(hit.a + ' crosses ' + hit.b + ' at ' + t + ' s, ' + project(hit.point))
    })
  }
  function contact(a, b, select = () => true) {
    const source = mesh(a),
      target = mesh(b)
    const pos = a.geometry.attributes.position
    const samples = source.points.filter((_, i) =>
      select(...project(probe.fromBufferAttribute(pos, i).applyMatrix4(a.matrixWorld)))
    )
    assert(samples.length > 0)
    checks.push((t) => {
      let gap = 0.1
      for (const p of samples) gap = nearest(p, target.tree, gap)
      assert(gap < 0.016, a.name + ' lost ' + b.name + ' at ' + t + ' s by ' + gap)
    })
  }
  clear(listener, finchWing)
  contact(listener, finchWing, (u, v) => u > 900 && v >= 727)
  contact(listener, finchWing, (u, v) => u < 835 && v > 873)
  contact(listener, finchWing, (u, v) => u >= 835 && v > 885)
  for (const hand of [right, left]) {
    clear(head, hand)
    contact(hand, head)
  }
  clear(close, far)
  for (const rider of [close, far]) for (const support of [duck, ...wings]) clear(rider, support)
  contact(close, wings[1], (u, v) => u < 500 && v > 885)
  contact(far, duck, (u, v) => u < 610 && v > 897)
  const hand = close.children[1]
  clear(hand, far)
  contact(hand, far)
  const eye = point(901, 631, 6.32)
  for (let step = 0; step <= 54; step++) {
    const t = step / 3
    for (const f of w.animate) f(t, eye)
    w.scene.updateMatrixWorld(true)
    for (const m of meshes.values()) m.skin()
    for (const check of checks) check(t)
  }
  console.log(cpu ? 'lite' : 'full', 'three seats, feet, temples and shoulder on two rolls')
}
