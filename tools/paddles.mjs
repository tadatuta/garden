import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { pondCreatures } from '../src/world/eden.js'
import { bathers, wakes } from '../src/world/swimming.js'
import { height } from '../src/world/map.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    scene: new T.Scene(),
    cpu,
    paints: [],
    block() {},
    after: [],
    animate: [],
    r: randomSeed(7934),
    cast: Array.from({ length: 18 }, () => ({})),
  }
  pondCreatures(w)
  w.scene.updateMatrixWorld()
  w.cast = w.cast.filter((a) => a.beast?.portrait && a.beast.paddle)
  bathers(w, 'near')
  assert.equal(w.swimmers.length, 0)
  assert.equal(w.paddles.length, 4)
  const eye = new T.Vector3(),
    q = eye.clone()
  for (const a of w.cast) {
    if (!a.beast?.paddle) continue
    const strokes = w.paddles.filter((s) => s.actor === a)
    assert.equal(strokes.length, 2)
    const { period, first } = a.beast.paddle
    assert.equal(strokes[0].at, first)
    assert.equal(strokes[1].at, first + period / 2)
    eye.copy(a.o.position).y = 1
    const points = [q.clone(), q.clone()]
    const last = [-1, -1]
    const drink = w.drinkers.find((s) => s.actor === a)
    let hits = 0,
      splashes = 0,
      sips = 0
    w.pitSound = (x, z, kind) => {
      if (kind === 'web') splashes++
      if (kind === 'sip') {
        q.fromArray(a.beast.billTip).applyMatrix4(a.b[3]).applyMatrix4(a.o.matrixWorld)
        assert(q.y < 0.006 && q.y > -0.04)
        assert(Math.hypot(q.x - x, q.z - z) < 1e-7)
        assert(drink.raised && height(x, z) < 0)
        sips++
      }
    }
    for (let j = 0; j < 700; j++) {
      const t = j / 40
      a.update(a, t, eye)
      wakes(w, t, eye)
      assert(w.wakes.count <= w.wakes.instanceMatrix.count)
      for (const [side, s] of strokes.entries()) {
        if (t < s.at) continue
        const lap = Math.floor((t - s.at) / period)
        assert.equal(s.last, lap)
        if (last[side] !== lap) {
          assert.equal(lap, last[side] + 1)
          last[side] = lap
          q.copy(s.source).applyMatrix4(a.b[1]).applyMatrix4(a.o.matrixWorld)
          assert(Math.abs(q.y) < 0.1)
          assert(height(q.x, q.z) < 0)
          assert(s.hit.distanceTo(q.setY(0.006)) < 1e-7)
          points[side].copy(s.hit)
          hits++
        } else assert(s.hit.equals(points[side]), 'wake drifts with the chest')
      }
    }
    console.log(cpu ? 'lite' : 'full', a.o.name, hits, 'strokes')
    assert(hits > 5)
    assert.equal(splashes, hits)
    assert.equal(sips, 1)
    wakes(w, 18, eye.set(100, 1, 100))
    assert.equal(w.wakes.count, 0)
  }
}
