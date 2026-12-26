import * as T from 'three'
import assert from 'node:assert/strict'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { bathers, wakes } from '../src/world/swimming.js'
import { reader, flyingFish } from '../src/world/bestiary.js'
import { height } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { voices } from '../src/acoustics.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    scene: new T.Scene(),
    paints: [],
    cpu,
    r: randomSeed(7934),
    block() {},
    cast: Array.from({ length: 29 }, () => ({})),
    ground: new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16),
  }
  const g = w.ground.attributes.position
  for (let i = 0; i < g.count; i++) g.setY(i, height(g.getX(i), g.getZ(i)))
  reader(w)
  flyingFish(w)
  w.scene.updateMatrixWorld()
  w.cast = w.cast.slice(29)
  bathers(w, 'near')
  assert.equal(w.trails.length, 2)
  const eye = new T.Vector3(),
    p = eye.clone(),
    q = eye.clone()
  const sources = voices(w)
  for (const trail of w.trails) {
    w.trails = [trail]
    const { actor: a, hit } = trail
    const { o, b, beast } = a
    const source = sources.find((s) => s.actor === a)
    assert.equal(source.bone, b[beast.kind === 'reader' ? 2 : 1])
    assert.deepEqual(source.cue, beast.voiceCue)
    const { bone, tip } = beast.fin
    const { position: v, joints: j } = o.geometry.attributes
    let count = 0,
      low = Infinity,
      last = -Infinity
    const anchor = hit.clone()
    w.pitSound = (x, z, kind) => {
      assert.equal(kind, 'fin')
      p.fromArray(tip).applyMatrix4(b[bone]).applyMatrix4(o.matrixWorld)
      assert(Math.abs(p.y) < 0.29)
      assert(height(x, z) < 0)
      assert(Math.hypot(p.x - x, p.z - z) < 1e-6)
      assert(trail.time - last > 0.64)
      last = trail.time
      anchor.copy(hit)
      count++
    }
    eye.copy(o.position).y = 1
    for (let step = 0; step < 720; step++) {
      const t = step / 20
      if (step % 165 === 0) a.noticedAt = t
      a.update(a, t, eye)
      wakes(w, t, eye)
      assert(hit.equals(anchor))
      assert.equal(w.wakes.count, +(t - last < 1.06))
      const calls = count
      wakes(w, t, eye)
      assert.equal(calls, count, 'paused fin makes a sound')
      if (step % 3) continue
      for (let i = 0; i < v.count; i++) {
        if (v.getY(i) > 0.08 && step % 30 !== 0) continue
        p.fromBufferAttribute(v, i)
        q.copy(p).applyMatrix4(b[j.getY(i)])
        p.applyMatrix4(b[j.getX(i)])
          .lerp(q, j.getZ(i) / 255)
          .applyMatrix4(o.matrixWorld)
        low = Math.min(low, p.y - terrainY(w.ground, p.x, p.z))
      }
    }
    console.log(cpu ? 'lite' : 'full', beast.kind, { count, low })
    assert(count >= 12 && count < 49)
    assert(low >= 0, 'below bottom')
    wakes(w, 36, eye.set(200, 1, 100))
    assert.equal(w.wakes.count, 0)
  }
}
