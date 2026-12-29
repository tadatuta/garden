import { checkStudy } from './lib/study.mjs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { bridge } from '../src/world/city.js'
import { voices, locate } from '../src/acoustics.js'
import { cuts } from '../src/foley.js'
import { perform } from '../src/world/rig.js'
import { randomSeed } from '../src/paint.js'
import { detail } from '../src/forms.js'
import { X, Z } from '../src/world/map.js'

const eye = new T.Vector3(),
  point = new T.Vector3(),
  line = new T.Line3(),
  nearest = new T.Vector3()
for (const cpu of [true, false]) {
  detail(cpu)
  // State of the atlas generator at the first span.
  const w = {
    cpu,
    r: randomSeed(2143019306),
    scene: new T.Scene(),
    cast: Array(53),
    paints: [],
    animate: [],
    block() {},
  }
  bridge(w)
  w.cast = w.cast.slice(53)
  for (const actor of w.cast) if (actor.study) checkStudy(actor)
  // Build this span first so all six shared templates originate here.
  // A fitted hand or a guard's new helmet must not reach the next group.
  for (const key of ['bend3m', 'bend5m', 'bend3f', 'bend5f', 'guard3m', 'guard5m']) {
    const template = w.poses.get(key)
    assert(template && !w.cast.some((a) => a.o === template), key + ' still points to a sitter')
    assert.equal(template.children.length, 0, key + ' retained a personal accessory')
  }
  for (const [id, key] of [
    [55, 'bend5m'],
    [61, 'guard5m'],
  ]) {
    const sitter = w.cast.find((a) => a.id === id)
    assert.notEqual(w.poses.get(key).geometry, sitter.o.geometry, key + ' retained a portrait')
  }
  w.scene.updateMatrixWorld()
  const sounds = voices(w).filter((s) => s.actor)
  assert.equal(w.cast.length, 15)
  assert.deepEqual(
    w.cast.filter((a) => a.body.feminine).map((a) => a.id),
    [59, 62, 66, 67]
  )
  assert.equal(new Set(w.cast.map((a) => a.o.name)).size, 15)
  assert.equal(new Set(sounds.map((s) => s.cue?.[1])).size, 15)
  const rests = w.cast.map((a) => {
    // Cropping a lock of hair must leave three retained vertices in
    // every triangle. The neck and the scalp can share joint numbers.
    const {
      index,
      attributes: { position },
    } = a.o.geometry
    assert.equal(index.count % 3, 0)
    const indices = index.array
    for (let i = 0; i < indices.length; i++) {
      const start = indices[i],
        end = indices[i % 3 === 2 ? i - 2 : i + 1]
      assert(start < position.count, a.o.name)
      if (a.pose !== 'guard') {
        const span = point
          .fromBufferAttribute(position, start)
          .distanceToSquared(nearest.fromBufferAttribute(position, end))
        assert(span < 0.3 * 0.3, a.o.name + ' stretched face at ' + i)
      }
    }
    const armed = a.pose === 'guard'
    assert.equal(a.o.children.length, Number(armed))
    assert.equal(a.b[27].elements[11] > 1.5, armed)
    assert.equal(!!a.character.pin, armed)
    const s = sounds.find((s) => s.actor === a)
    const vocal = !!cuts[s.name][2].length
    assert(s.event && s.bone === a.b[vocal ? 3 : 2])
    assert.equal(s.name, a.character.voice)
    const feet = a.body.legs.map(({ thigh }) => {
      const { position: p, joints: j } = a.o.geometry.attributes
      let min = Infinity
      for (let i = 0; i < p.count; i++) if (j.getX(i) === thigh + 2) min = Math.min(min, p.getY(i))
      return min * a.o.scale.y
    })
    return { feet, root: a.o.matrixWorld.clone(), source: s, vocal, lip: 0, brace: 0, travel: 0 }
  })
  // One glance goes to the palm. The others cross from one
  // person to the next, following the sound in the actual spatial order.
  const order = w.cast.slice().sort((a, b) => a.u - b.u)
  const spear = w.scene.getObjectByName('Пика латника')
  const foot = spear.position.clone()
  const [, grip] = order[7].body.arms
  const sentry = order[3]
  const pike = w.scene.getObjectByName('Пика стража с латунным крестом')
  const base = new T.Vector3(0.322, 0, 0.618).applyMatrix4(sentry.o.matrixWorld)
  const hand = sentry.body.arms[1]
  const centre = new T.Vector3(-0.029, 0.04, 0.087).add(new T.Vector3(...hand.wrist))
  const responses = [
    [0, 0, 0],
    [1, 1, 0],
    [2, 2, 0],
    [3, 3, 0],
    [3, 2, 0.67],
    [4, 4, 0.21],
    [5, 6, 0.68],
    [6, 6, 0],
    [7, 6, 0.86],
    [8, 7, 0.86],
    [14, 13, 0.86],
    [11, 11, 0],
    [11, 10, 1],
    [12, 11, 1],
    [13, 12, 1],
  ].map(([who, source, delay]) => {
    const [period, at] = order[source].character.cue
    return { who: order[who], at: at + delay, period, peak: [0, 0] }
  })
  const feet = rests.flatMap((r) => r.feet)
  console.log(cpu ? 'lite' : 'full', 'deck clearance', Math.min(...feet), Math.max(...feet))
  let worst = -1,
    who = []
  for (let frame = 0; frame <= 550; frame++) {
    const t = frame * 0.08
    eye.set(X(1518) + 5 * Math.sin(0.45 * t), 2.4, Z(225) + 2 * Math.cos(0.45 * t))
    for (const f of w.animate) f(t)
    w.scene.updateMatrixWorld()
    perform(w, t, eye)
    // After the arm's crowd correction the planted shaft must still
    // pass through the centre of the pikeman's closed fingers.
    assert(spear.position.distanceTo(foot) < 1e-6)
    line.start.copy(spear.position)
    line.end.set(0, 2.405, 0).applyMatrix4(spear.matrixWorld)
    point
      .set(0.3, grip.wrist[1] + 0.027, 0.325)
      .applyMatrix4(order[7].b[grip.id + 2])
      .applyMatrix4(order[7].o.matrixWorld)
    assert(line.closestPointToPoint(point, true, nearest).distanceTo(point) < 1e-6)
    assert(pike.position.distanceTo(base) < 1e-6)
    line.start.copy(pike.position)
    line.end.set(0, 2.66, 0).applyMatrix4(pike.matrixWorld)
    point
      .copy(centre)
      .applyMatrix4(sentry.b[hand.id + 2])
      .applyMatrix4(sentry.o.matrixWorld)
    assert(line.closestPointToPoint(point, true, nearest).distanceTo(point) < 1e-6)
    for (const { who, at, period, peak } of responses) {
      const pass = Math.floor(t / period)
      if (pass < 2 && Math.abs((t % period) - at) < 0.38) peak[pass] = Math.max(peak[pass], who.fixation)
    }
    for (const [i, a] of w.cast.entries()) {
      const r = rests[i]
      assert(a.o.matrixWorld.equals(r.root))
      for (const leg of a.body.legs) assert(a.b[leg.thigh + 2].equals(a.b[0]))
      r.lip = Math.max(r.lip, a.character.lip)
      r.brace = Math.max(r.brace, a.character.braced)
      locate(r.source, point)
      r.travel = Math.max(r.travel, point.distanceTo(r.source.point.clone().applyMatrix4(r.root)))
      for (const { id, shoulder, elbow, wrist, knuckle } of a.body.arms) {
        for (const [j, start, end, radius] of [
          [id, shoulder, elbow, 0.045],
          [id + 1, elbow, wrist, 0.04],
          [id + 2, wrist, knuckle, 0.032],
        ]) {
          line.start.fromArray(start).applyMatrix4(a.b[j]).applyMatrix4(a.o.matrixWorld)
          line.end.fromArray(end).applyMatrix4(a.b[j]).applyMatrix4(a.o.matrixWorld)
          for (const b of a.nearBodies) {
            for (const { centre, radius: r } of [...b.shell, ...(b.outline || [])]) {
              line.closestPointToPoint(centre, true, nearest)
              const depth = r * b.size + radius * a.size - nearest.distanceTo(centre)
              if (depth > worst) {
                worst = depth
                who = [a.id, b.id, j, t]
              }
            }
          }
        }
      }
    }
  }
  for (const r of rests) {
    assert(r.brace > 0.09 && r.travel > 0.003)
    assert(r.vocal ? r.lip > 0.45 : r.lip === 0)
  }
  for (const { who, at, peak } of responses) {
    console.log('glance', who.id, at, peak)
    assert(
      peak.every((value) => value > 0.04),
      who.o.name
    )
  }
  console.log('max depth', worst, who)
  assert(worst < 0.005)
  assert(feet.every((d) => Math.abs(d) < 0.012))
}
