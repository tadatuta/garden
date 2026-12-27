import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { height, X, Z } from '../src/world/map.js'
import { skaters } from '../src/world/skaters/index.js'
import { perform } from '../src/world/rig.js'
import { terrainY } from '../src/world/grove.js'
import { voices, locate } from '../src/acoustics.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const edges = []
  const w = {
    pitSound(x, z, kind, y) {
      assert.equal(kind, 'skate')
      assert(y > 0 && y < 0.006)
      edges.push(new T.Vector3(x, y, z))
    },
    cpu,
    scene: new T.Scene(),
    cast: Array(104),
    block() {},
    paints: [],
    animate: [],
    r: randomSeed(2038198029),
    ground: new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16),
  }
  const pos = w.ground.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)))
  skaters(w)
  w.cast = w.cast.slice(104)
  w.scene.updateMatrixWorld()
  // Project both paths onto the line between their centres. Check the
  // whole ellipse, including phase coincidences beyond the sampled run.
  for (const [i, a] of w.cast.entries()) {
    for (const b of w.cast.slice(0, i)) {
      const x = a.glide.path,
        y = b.glide.path
      const dx = X(x.u) - X(y.u),
        dz = Z(x.v) - Z(y.v)
      const distance = Math.hypot(dx, dz)
      const support = (p) => Math.hypot(p.rx * dx, p.rz * dz) / distance
      const gap = distance - support(x) - support(y)
      assert(gap > 0.81 * (a.o.scale.y + b.o.scale.y), 'Free arms ' + a.id + '/' + b.id + ' ' + gap)
    }
  }
  const sources = voices(w).filter((s) => s.actor)
  assert.equal(sources.length, 18)
  const eye = new T.Vector3(X(1746), 1.8, Z(571)),
    p = eye.clone(),
    m = new T.Matrix4()
  const stats = w.cast.map((a) => {
    const s = sources.find((s) => s.actor === a && s.bone === a.b[21])
    assert(s.cue && s.event)
    const runner = a.o.children.find((c) => c.name.startsWith('Лезвия'))
    const { position: v, joints: j } = runner.geometry.attributes
    const feet = [21, 24].map((k) => {
      const points = []
      for (let i = 0; i < v.count; i++)
        if (j.getX(i) === k) points.push(new T.Vector3().fromBufferAttribute(v, i))
      assert(points.length)
      return { matrix: a.b[k], points }
    })
    return { s, feet, low: 10, high: 0, water: 10, lift: 0, near: 100 }
  })
  const checked = new Set()
  for (let frame = 0; frame <= 321; frame++) {
    const t = frame * 0.089
    for (const f of w.animate) f(t)
    w.scene.updateMatrixWorld()
    perform(w, t, eye)
    for (const edge of edges) {
      const near = w.cast.find((a) => a.o.position.distanceTo(edge) < 0.59)
      const d = near.glide.swing > 0 ? 1 : 0
      const foot = near.body.legs[d]
      p.fromArray(foot.ankle)
        .applyMatrix4(near.b[foot.thigh + 2])
        .applyMatrix4(near.o.matrixWorld)
      assert(Math.hypot(edge.x - p.x, edge.z - p.z) < 0.001)
      checked.add(near)
    }
    edges.length = 0
    for (const [i, a] of w.cast.entries()) {
      const r = stats[i]
      assert(locate(r.s, p).y < 0.53)
      let stance = 10
      for (const { matrix, points } of r.feet) {
        m.multiplyMatrices(a.o.matrixWorld, matrix)
        let min = 10
        for (const v of points) {
          p.copy(v).applyMatrix4(m)
          min = Math.min(min, p.y)
          r.water = Math.min(r.water, -terrainY(w.ground, p.x, p.z))
        }
        r.low = Math.min(r.low, min)
        r.lift = Math.max(r.lift, min)
        stance = Math.min(stance, min)
      }
      for (const b of w.cast)
        if (b !== a)
          r.near = Math.min(
            r.near,
            b.o.position.distanceTo(a.o.position) - 0.38 * (a.o.scale.y + b.o.scale.y)
          )
      r.high = Math.max(r.high, stance)
    }
  }
  assert.equal(checked.size, 9)
  for (const [i, r] of stats.entries())
    console.log(
      cpu ? 'lite' : 'full',
      i + 105,
      ...[r.low, r.high, r.lift, r.water, r.near].map((y) => y.toFixed(4))
    )
  assert(
    stats.every(
      (r) => r.low > -0.001 && r.high < 0.003 && r.lift > 0.042 && r.water > 0.01 && r.near > 0.2
    )
  )
}
