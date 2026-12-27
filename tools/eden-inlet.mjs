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
      assert(/^(Морда|Клюв|Гребень|Лазурный)/.test(part.name))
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
  const contacts = ['Голубой панцирь', 'Ящерица на стене', 'Завиток под навесом'].map((name) =>
    w.scene.getObjectByName(name)
  )
  const minima = [Infinity, Infinity, Infinity],
    names = []
  w.scene.traverse((o) => {
    if (o.geometry)
      for (const attr of Object.values(o.geometry.attributes))
        assert(attr.array.every(Number.isFinite), o.name)
  })
  // The seating planes must be present on the sculpted rock itself,
  // including the two outer rows of feet beside the rounded corners.
  w.scene.updateMatrixWorld()
  const cave = contacts[0].parent
  for (const [name, axis, expected] of [
    ['Лазурный многоногий · лапки', 'y', 16],
    ['Лапы на стене', 'z', 4],
  ]) {
    const mesh = w.scene.getObjectByName(name)
    const p = mesh.geometry.attributes.position
    const pads = []
    for (let i = 0; i < p.count; i++) {
      q.fromBufferAttribute(p, i)
      if (q[axis] > 0.001 || pads.some((a) => a.distanceTo(q) < (axis === 'y' ? 0.088 : 0.157))) continue
      pads.push(q.clone())
    }
    const dir = new T.Vector3()
    dir[axis] = -1
    const ray = new T.Raycaster()
    for (const pad of pads) {
      ray.set(pad.applyMatrix4(mesh.matrixWorld).addScaledVector(dir, -0.07), dir)
      const hit = ray.intersectObject(cave, false)[0]
      assert(hit && Math.abs(hit.distance - 0.07) < 0.002, name + ' ' + hit?.distance)
    }
    assert.equal(pads.length, expected, name)
  }
  for (let n = 0; n <= 900; n++) {
    for (const f of w.animate) f(n / 20)
    const total = count
    for (const f of w.animate) f(n / 20)
    assert.equal(total, count)
    if (n % 10) continue
    w.scene.updateMatrixWorld()
    for (const [i, root] of contacts.entries()) {
      const inv = root.parent.matrixWorld.clone().invert()
      root.traverse((o) => {
        if (!o.geometry) return
        const p = o.geometry.attributes.position
        const mat = inv.clone().multiply(o.matrixWorld)
        for (let j = 0; j < p.count; j++) {
          q.fromBufferAttribute(p, j).applyMatrix4(mat)
          const d =
            i === 0
              ? Math.max(q.y - 3.12, q.z - 1.4)
              : i === 1
                ? q.z - 1.225
                : Math.max(q.z - 1.224, -2.04 - q.x)
          if (d < minima[i]) {
            minima[i] = d
            names[i] = o.name
          }
        }
      })
    }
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
  console.log(minima, names)
  assert(minima.every((d) => d > -0.001 && d < 0.009))
  assert.equal(calls.size, shore.length + 8)
  assert(low.every((d) => d > -0.022))
}
