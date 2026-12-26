import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { groundAnimals } from '../src/world/footing.js'
import { rabbits, porcupine } from '../src/world/bestiary.js'
import { voices, locate } from '../src/acoustics.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    scene: new T.Scene(),
    cpu,
    paints: [],
    block() {},
    ground: new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16),
    // Keep the same motion phases as in the triptych.
    cast: Array.from({ length: 15 }, () => ({})),
  }
  const pos = w.ground.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)))
  rabbits(w)
  porcupine(w)
  w.scene.updateMatrixWorld()
  groundAnimals(w)
  const subjects = w.cast.splice(15)
  w.cast = subjects
  const cues = voices(w).filter((s) => s.actor)
  assert.equal(cues.length, 3)
  const v = new T.Vector3(),
    q = v.clone(),
    eye = v.clone()
  const [sentry, grazer] = subjects
  let clearance = Infinity
  for (const actor of subjects) {
    const { o, b } = actor
    const { position: p, joints: j } = o.geometry.attributes
    const source = cues.find((s) => s.actor === actor)
    assert(source.bone === b[1] && source.event && source.cue === actor.beast.voiceCue)
    const breath = new T.Box3()
    const pads = [1, 1, 1, 1]
    let lowest = 1,
      width = 0
    // Sample both directions of the glance plus a delayed response to the other rabbit.
    for (let frame = 0; frame <= 360; frame++) {
      const t = frame / 10
      if (frame % 120 === 0) {
        eye.set(1, 1, frame === 120 ? -0.92 : 1.1).applyMatrix4(o.matrixWorld)
        if (actor === grazer && frame === 120) sentry.noticedAt = t
        else actor.noticedAt = t
      }
      actor.update(actor, t, eye)
      for (const m of b) assert(m.elements.every(Number.isFinite))
      breath.expandByPoint(locate(source, v))
      for (let i = 0; i < p.count; i++) {
        if (frame && j.getX(i) === 0 && !j.getZ(i)) continue
        v.fromBufferAttribute(p, i)
        q.copy(v).applyMatrix4(b[j.getY(i)])
        v.applyMatrix4(b[j.getX(i)]).lerp(q, j.getZ(i) / 255)
        const foot = (v.x > 0.08 ? 2 : 0) + (v.z > 0 ? 1 : 0)
        v.applyMatrix4(o.matrixWorld)
        width = Math.max(width, Math.hypot(v.x - o.position.x, v.z - o.position.z))
        if (v.y - o.position.y > 0.54) continue
        const gap = v.y - terrainY(w.ground, v.x, v.z)
        lowest = Math.min(lowest, gap)
        if (!frame) pads[foot] = Math.min(pads[foot], gap)
        if (j.getX(i) > 0) clearance = Math.min(clearance, gap)
      }
    }
    console.log(cpu ? 'lite' : 'full', o.name, { lowest, width, pads })
    assert(lowest > -0.002, o.name)
    assert(
      pads.every((g) => Math.abs(g) < 0.004),
      o.name + ' pads ' + pads
    )
    assert(breath.getSize(q).length() > 0.02, o.name)
  }
  console.log('Moving parts above the slope', clearance)
}
