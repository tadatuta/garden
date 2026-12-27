import assert from 'node:assert/strict'
import * as T from 'three'
import { inlet, shore } from '../src/world/pond/inlet.js'
import { height } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { detail } from '../src/forms.js'
for (const cpu of [true, false]) {
  detail(cpu)
  const calls = new Set()
  let count = 0
  const w = {
    scene: new T.Scene(),
    cpu,
    animate: [],
    paints: [],
    block() {},
    cue(kind, part) {
      assert(part.name.startsWith('Морда') || part.name.startsWith('Клюв'))
      calls.add(part)
      count++
    },
    ground: new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16),
  }
  const v = w.ground.attributes.position
  for (let i = 0; i < v.count; i++) v.setY(i, height(v.getX(i), v.getZ(i)))
  inlet(w)
  const critters = shore.map((row) => w.scene.getObjectByName(row[4]))
  const low = critters.map(() => Infinity)
  const q = new T.Vector3()
  for (let n = 0; n <= 900; n++) {
    for (const f of w.animate) f(n / 20)
    const total = count
    for (const f of w.animate) f(n / 20)
    assert.equal(total, count)
    if (n % 10) continue
    w.scene.updateMatrixWorld()
    for (const [i, root] of critters.entries())
      for (const o of root.children) {
        const p = o.geometry.attributes.position
        for (let j = 0; j < p.count; j++) {
          q.fromBufferAttribute(p, j).applyMatrix4(o.matrixWorld)
          low[i] = Math.min(low[i], q.y - terrainY(w.ground, q.x, q.z))
        }
      }
  }
  console.log(
    cpu,
    low.map((d, i) => critters[i].name + ' ' + d.toFixed(3)),
    calls.size
  )
  assert.equal(calls.size, shore.length + 4)
  assert(low.every((d) => d > -0.022))
}
