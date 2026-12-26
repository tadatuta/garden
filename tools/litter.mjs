import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { litter } from '../src/world/litter.js'
import { voices, locate } from '../src/acoustics.js'
import { cuts } from '../src/foley.js'
for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    scene: new T.Scene(),
    cpu,
    paints: [],
    block() {},
    ground: new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16),
  }
  const pos = w.ground.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)))
  litter(w)
  w.scene.updateMatrixWorld()
  assert.equal(w.litter.length, 5)
  assert.equal(new Set(w.litter.map((a) => a.o.name)).size, 5)
  const cues = voices(w).filter((s) => s.actor)
  assert.deepEqual(
    cues.map((v) => v.cue[1]),
    [7.6, 10.1, 13.6, 22.5, 25.4]
  )
  const v = new T.Vector3(),
    q = v.clone(),
    eye = v.clone()
  let radius = 0,
    lowest = 1,
    water = Infinity
  for (const a of w.litter) {
    const { o, b } = a
    const source = cues.find((s) => s.actor === a)
    assert(cuts[source.name] && cuts[source.second] && source.bone === b[4])
    const volume = new T.Box3()
    const { position: p, joints: j } = o.geometry.attributes
    const pads = [1, 1, 1, 1]
    for (let frame = 0; frame <= 294; frame++) {
      const t = frame / 10
      if (frame % 100 === 0) {
        eye.set(1, 1, frame === 100 ? -0.82 : 0.85).applyMatrix4(o.matrixWorld)
        a.noticedAt = t
      }
      a.update(a, t, eye)
      for (const m of b) assert(m.elements.every(Number.isFinite))
      volume.expandByPoint(locate(source, v))
      for (let i = 0; i < p.count; i++) {
        if (frame && j.getX(i) === 0 && j.getZ(i) === 0) continue
        v.fromBufferAttribute(p, i)
        q.copy(v).applyMatrix4(b[j.getY(i)])
        v.applyMatrix4(b[j.getX(i)]).lerp(q, j.getZ(i) / 255)
        radius = Math.max(radius, Math.hypot(v.x, v.z))
        const toe = (v.x > 0 ? 2 : 0) + (v.z > 0 ? 1 : 0)
        v.applyMatrix4(o.matrixWorld)
        const gap = v.y - terrainY(w.ground, v.x, v.z)
        lowest = Math.min(lowest, gap)
        water = Math.min(water, v.y)
        if (!frame) pads[toe] = Math.min(pads[toe], gap)
      }
    }
    assert(
      pads.every((d) => Math.abs(d) < 0.003),
      o.name + ' toes ' + pads
    )
    assert(volume.getSize(q).length() > 0.04, o.name)
  }
  let spacing = Infinity
  for (const { o: a } of w.litter)
    for (const { o: b } of w.litter) {
      if (a === b) continue
      const d = Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z)
      spacing = Math.min(spacing, d - radius * (a.scale.y + b.scale.y))
    }
  console.log(cpu ? 'lite' : 'full', { radius, lowest, water, spacing })
  assert(spacing > 0 && water > 0, 'overlap or submerged feet')
  assert(radius < 0.64 && lowest > -0.004, 'outside clearing or below hill')
}
