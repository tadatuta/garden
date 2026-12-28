import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { person } from '../src/world/people.js'
import { perform } from '../src/world/rig.js'
import { bathers, swim, wakes } from '../src/world/swimming.js'
detail(true)
const w = {
  cpu: true,
  scene: new T.Scene(),
  paints: [],
  blocks: [],
  block() {},
  height() {
    return -0.48
  },
}
for (const [i, pose] of ['swim', 'open', 'stand', 'reach', 'lift'].entries())
  person(w, 530 + 143 * i, 307, 0.88 + 0.075 * i, 0.3 * i, pose, i % 4, -0.89)
w.cast[1].crown = new T.Group()
const eye = new T.Vector3(-5, 1.6, -19)
const v = new T.Vector3(),
  u = v.clone()
for (const mode of ['posed', 'near', 'roam']) {
  bathers(w, mode)
  assert.equal(w.swimmers.length, 5)
  let high = -Infinity,
    low = Infinity,
    cranial = Infinity,
    drift = 0
  for (let i = 0; i < 270; i++) {
    const t = i * 0.075
    const previous = w.swimmers.map((a) => a.o.position.clone())
    swim(w, t, eye)
    if (i)
      for (const [j, a] of w.swimmers.entries()) {
        if (!a.bather.run) continue
        const step = a.o.position.clone().sub(previous[j])
        assert(
          step.x * Math.sin(a.o.rotation.y) + step.z * Math.cos(a.o.rotation.y) > 0,
          'backwards glide'
        )
      }
    w.scene.updateMatrixWorld()
    perform(w, t, eye)
    wakes(w, t, eye)
    for (const a of w.swimmers) {
      const { b, body, o, bather: s } = a
      assert(b.every((m) => m.elements.every(Number.isFinite)))
      const d = u.copy(s.home).setY(o.position.y).distanceTo(o.position)
      assert(d <= s.radius + 0.0001)
      if (a.crown) assert(d < 0.1)
      drift = Math.max(drift, d)
      cranial = Math.min(
        cranial,
        v.fromArray(body.face.origin).applyMatrix4(b[3]).applyMatrix4(o.matrixWorld).y
      )
      for (const { id, elbow, wrist } of body.arms) {
        assert(
          v
            .fromArray(elbow)
            .applyMatrix4(b[id])
            .distanceTo(u.fromArray(elbow).applyMatrix4(b[id + 1])) < 0.00001
        )
        const h = v
          .fromArray(wrist)
          .applyMatrix4(b[id + 1])
          .applyMatrix4(o.matrixWorld).y
        high = Math.max(high, h)
        low = Math.min(low, h)
      }
    }
  }
  console.log(mode, { high, low, cranial, drift })
  assert(high < 0.035 && low > -0.23 && cranial > 0.18)
  assert(mode === 'roam' ? drift > 1 : drift < 0.1)
  w.scene.remove(w.wakes)
}

// A narrow pocket in the pool leaves the companions in place even
// in roam. Follow the actual lip through contact, recovery and a repeat.
for (const cpu of [true, false]) {
  detail(cpu)
  for (const mode of ['posed', 'near', 'roam']) {
    const pool = {
      cpu,
      scene: new T.Scene(),
      paints: [],
      blocks: [],
      block() {},
      height(x, z) {
        return Math.abs(z) < 0.78 && x > -0.65 && x < 2.18 ? -0.6 : 0.3
      },
    }
    const diver = person(pool, 826, 441, 1, 0, 'swim', 1, -0.89)
    const watcher = person(pool, 844, 441, 1, -Math.PI / 2, 'swim', 0, -0.89)
    diver.position.set(0, -0.89, 0)
    watcher.position.set(1.63, -0.89, 0)
    watcher.actor.crown = new T.Group()
    bathers(pool, mode)
    const { exchange } = diver.actor.bather
    assert.equal(exchange?.watcher === watcher.actor, true)
    const { face } = diver.actor.body
    const camera = new T.Vector3(-2, 1, 3)
    let rings = 0,
      low = Infinity
    for (let i = 0; i <= (exchange.period + 3) * 30; i++) {
      const t = i / 30
      swim(pool, t, camera)
      pool.scene.updateMatrixWorld()
      perform(pool, t, camera)
      wakes(pool, t, camera)
      const lip = v
        .set(0, -0.5 * face.h, 0.73 * face.h)
        .applyMatrix4(face.frame)
        .applyMatrix4(diver.actor.b[face.slot])
        .applyMatrix4(diver.matrixWorld)
      low = Math.min(low, lip.y)
      if (exchange.time === t) {
        rings++
        assert(lip.y <= 0.003 && lip.distanceTo(exchange.point) < 0.035)
        assert(pool.wakes.count > 0)
      }
      assert(pool.wakes.count <= pool.wakes.instanceMatrix.count)
    }
    console.log(cpu ? 'lite' : 'full', mode, rings, 'contacts', low)
    assert.equal(rings, 2)
    assert(low > -0.04)
  }
}

// The high groups at the sides of the pool keep their feet on the bed
// even during a weight transfer. Both wrists must still reach the water.
for (const cpu of [true, false]) {
  detail(cpu)
  const pool = { cpu, scene: new T.Scene(), paints: [], blocks: [], block() {}, height: () => -0.48 }
  for (const [u, v, pose, k] of [
    [832, 438, 'stand', 0],
    [889, 453, 'reach', 1],
    [978, 456, 'open', 3],
  ]) {
    const o = person(pool, u, v, 0.894, 0.64 * k, pose, k, -0.63, 0, 0, true)
    if (pose === 'open') o.actor.crown = new T.Group()
  }
  bathers(pool, 'near')
  assert.equal(pool.swimmers.filter((a) => a.bather.feet).length, 3)
  const anchors = new Map()
  for (let frame = 0; frame < 120; frame++) {
    const t = frame / 16
    swim(pool, t, eye)
    pool.scene.updateMatrixWorld()
    perform(pool, t, eye)
    for (const { o, b, body } of pool.swimmers) {
      for (const { thigh, ankle } of body.legs) {
        v.fromArray(ankle)
          .applyMatrix4(b[thigh + 2])
          .applyMatrix4(o.matrixWorld)
        if (!frame) anchors.set(ankle, v.clone())
        assert(v.distanceTo(anchors.get(ankle)) < 1e-5, 'sliding foot')
        assert(Math.abs(v.y - ankle[1] * o.scale.y + 0.48) < 1e-5, 'foot above bed')
      }
      for (const { id, shoulder, wrist } of body.arms) {
        v.fromArray(shoulder).applyMatrix4(b[2]).applyMatrix4(o.matrixWorld)
        assert(v.y > 0.24, 'standing group submerged')
        v.fromArray(wrist)
          .applyMatrix4(b[id + 1])
          .applyMatrix4(o.matrixWorld)
        assert(v.y < 0.005 && v.y > -0.07, 'wrist missed surface ' + v.y)
      }
    }
  }
}
