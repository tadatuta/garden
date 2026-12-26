import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { marsh } from '../src/world/marsh/index.js'
import { groundAnimals } from '../src/world/footing.js'
import { height } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { bathers, wakes } from '../src/world/swimming.js'
import { voices, locate } from '../src/acoustics.js'
import { randomSeed } from '../src/paint.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Scene(),
    cast: Array.from({ length: 31 }, () => ({})),
    r: randomSeed(7934),
    paints: [],
    block() {},
    ground: new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16),
  }
  const pos = w.ground.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)))
  marsh(w)
  w.scene.updateMatrixWorld()
  groundAnimals(w)
  w.cast = w.cast.slice(31)
  bathers(w, 'near')
  const sound = voices(w)
  assert.equal(w.cast.length, 22)
  assert.equal(new Set(w.cast.map((a) => a.o.name)).size, 22)
  assert.equal(w.paddles.length, 30)
  const eye = new T.Vector3(),
    p = eye.clone(),
    q = eye.clone(),
    stats = []
  const moving = w.cast.map((a) => {
    const source = sound.find((s) => s.actor === a)
    assert(source.event && source.bone === a.b[a.beast.voiceJoint ?? 3])
    assert.deepEqual(source.cue, a.beast.voiceCue)
    assert(Number.isFinite(a.beast.eye + a.beast.reach))
    return {
      a,
      source,
      range: new T.Box3(),
      box: new T.Box3(),
      parts: a.b.map(() => new T.Box3()),
      soles: [1, 1],
      gap: 1,
      low: 1,
      high: -1,
      wet: 0,
    }
  })
  const pairs = new Set()
  let events = 0
  w.pitSound = (x, z, k) => {
    assert(terrainY(w.ground, x, z) < 0, k + ' on land')
    events++
  }
  for (let j = 0; j <= 300; j++) {
    const t = j * 0.12
    eye.set(-66 + 2 * Math.sin(t), 1, -14 + Math.cos(t))
    for (const item of moving) {
      const { a, range, box, source, soles } = item
      const { b, o, beast } = a
      if (j % 76 === 0) a.noticedAt = t
      a.update(a, t, eye)
      range.expandByPoint(locate(source, p))
      const { position: v, joints } = o.geometry.attributes
      box.makeEmpty()
      for (const part of item.parts) part.makeEmpty()
      for (let i = 0; i < v.count; i++) {
        const k = joints.getX(i)
        p.fromBufferAttribute(v, i)
        q.copy(p).applyMatrix4(b[joints.getY(i)])
        p.applyMatrix4(b[k])
          .lerp(q, joints.getZ(i) / 255)
          .applyMatrix4(o.matrixWorld)
        box.expandByPoint(p)
        item.parts[joints.getZ(i) > 127 ? joints.getY(i) : k].expandByPoint(p)
        if (p.y > 0.03) continue
        const gap = p.y - terrainY(w.ground, p.x, p.z)
        item.gap = Math.min(item.gap, gap)
        if (beast.wader && k === 0) {
          const side = +(v.getZ(i) > 0)
          soles[side] = Math.min(soles[side], gap)
        }
      }

      if (beast.billTip) {
        const y = p.fromArray(beast.billTip).applyMatrix4(b[3]).applyMatrix4(o.matrixWorld).y
        item.low = Math.min(item.low, y)
        item.high = Math.max(item.high, y)
        if (y < 0) item.wet++
      }
    }
    for (let i = 1; i < moving.length; i++)
      for (let k = 0; k < i; k++) {
        const a = moving[i],
          b = moving[k]
        if (!a.box.intersectsBox(b.box)) continue
        for (const [ai, part] of a.parts.entries()) {
          if (part.isEmpty()) continue
          for (const [bi, other] of b.parts.entries()) {
            if (!other.isEmpty() && part.intersectsBox(other))
              pairs.add([i + 32, ai, k + 32, bi].join('/'))
          }
        }
      }
    wakes(w, t, eye)
    assert(w.wakes.count <= w.wakes.instanceMatrix.count)
    const count = events
    wakes(w, t, eye)
    assert.equal(events, count)
  }
  console.log(cpu ? 'lite' : 'full', events, 'events, overlapping boxes', [...pairs])
  assert.equal(pairs.size, 0, 'possible contact ' + [...pairs].join(', '))
  for (const { a, gap, soles, low, high, wet, range } of moving) {
    stats.push([
      a.id,
      Math.round(gap * 1000),
      ...soles.map((s) => Math.round(s * 1000)),
      low.toFixed(3),
      high.toFixed(3),
      wet,
    ])
    assert(range.getSize(p).length() > 0.01, a.o.name)
  }
  console.log(stats.map((s) => s.join(' ')).join('\n'))
  for (const { a, gap, soles, wet, high } of moving) {
    assert(gap >= -0.002, a.o.name + ' low ' + gap)
    if (a.beast.wader)
      assert(
        soles.every((x) => Math.abs(x) < 0.004),
        a.o.name + ' ' + soles
      )
    if (a.id === 35) assert(wet > 0 && high > 0.02, 'spoonbill skimming')
  }
  assert(events > 10)
}
