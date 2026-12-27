// The three figures at the breach are additions to the original dinner
// rig. Keep their sound, held pose and support points in the same frame.
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { voices, locate } from '../src/acoustics.js'
import { Model } from '../src/world/art.js'
import { X, Z } from '../src/world/map.js'
import { shell, pilgrim } from '../src/world/revels.js'
import { drawer } from '../src/world/tavern/drawer.js'
import { beak } from '../src/world/tavern/beak.js'
import { peeper } from '../src/world/tavern/peeper.js'
import { lip } from '../src/world/tavern/lip.js'

for (const cpu of [true, false]) {
  detail(cpu)
  let t = 0
  const events = []
  const w = {
    cpu,
    scene: new T.Scene(),
    paints: [],
    cast: [],
    animate: [],
    block() {},
    pitSound(x, z, kind, y) {
      assert.equal(kind, 'jug')
      assert(Math.abs(x - X(1551) + 0.95 * 4.222) < 1e-6)
      assert(Math.abs(z - Z(524) - 0.95 * 3.62) < 1e-6)
      assert(Math.abs(y - 0.95 * 6.97) < 1e-6)
      events.push(t)
    },
  }
  const m = new Model(w, 1551, 524, 'Скорлупа')
  shell(m)
  lip(m)
  m.place(0.95, 0, 0, 0)
  pilgrim(w)
  drawer(w)
  peeper(w)
  beak(w)
  const sources = voices(w)
  assert.equal(w.cast.length, 3)
  assert(w.cast.every((a) => a.additional))
  const feet = sources.find((s) => s.owner?.userData.rungCues && s.name === 'creak')
  assert.equal(feet.object.name, 'Башмак на перекладине')
  assert.deepEqual(feet.cue, [19, 3.72])
  assert(sources.some((s) => s.owner === feet.owner && s.name === 'huff'))
  const stream = w.scene.getObjectByName('Вино из крана')
  const drops = w.scene.getObjectsByProperty('name', 'Капля над горлом кувшина')
  const position = new T.Vector3()
  const sample = (seconds) => {
    t = seconds
    for (const f of w.animate) f(t)
    for (const a of w.cast) a.update(a, t)
    w.scene.updateMatrixWorld()
  }
  sample(0)
  const rest = w.cast.map((a) => a.b.map((b) => b.clone()))
  const tracked = w.cast.map((a) => {
    const s = sources.find((s) => s.actor === a)
    assert(s && s.event && s.bone === a.b[a.masque.joint])
    const { position: p, joints: j } = a.o.geometry.attributes
    assert(p.array.every(Number.isFinite))
    const points = []
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      if ((x < -4.7 && y < 6.77) || (z > 5.86 && y < 6.21 && y > 6.12)) {
        points.push([new T.Vector3(x, y, z), a.b[j.getX(i)], a.b[j.getY(i)], j.getZ(i) / 255])
      }
    }
    return { s, base: locate(s, new T.Vector3()), points, travel: 0 }
  })
  const v = new T.Vector3(),
    u = v.clone()
  for (let i = 0; i <= 1934; i++) {
    sample(i / 100)
    if (i === 372) assert(Math.abs(feet.object.position.y - 6 * 0.39) < 1e-6)
    if (i === 740) {
      assert(stream.visible && Math.abs(stream.position.y - stream.scale.y - 6.961 * 0.95) < 1e-5)
      for (let j = 0; j < 4; j++) sample(t)
    }
    if (i === 875) assert(!stream.visible && drops.some((d) => d.visible))
    if (i % 5) continue
    for (const [k, r] of tracked.entries()) {
      r.travel = Math.max(r.travel, locate(r.s, position).distanceTo(r.base))
      if (k > 1) continue
      const gaps = [Infinity, Infinity]
      for (const [p, b, c, f] of r.points) {
        v.copy(p).applyMatrix4(b).lerp(u.copy(p).applyMatrix4(c), f)
        if (k && v.z < 5.845) continue
        const side = Number(k ? v.x > -0.72 : v.z > 3.4)
        gaps[side] = Math.min(gaps[side], v.y - (k ? 6.173 : 6.6985))
      }
      for (const gap of gaps) assert(gap > -0.002 && gap < 0.01, [k, i, gap].join(' '))
    }
  }
  assert.equal(events.length, 8)
  assert(events[0] > 6.37 && events[0] < 6.39)
  assert(events.at(-1) > 9.08 && events.at(-1) < 9.1)
  for (const [k, a] of w.cast.entries()) {
    assert(tracked[k].travel > 0.001)
    for (const [j, b] of a.b.entries())
      assert(
        b.elements.every((x, i) => Math.abs(x - rest[k][j].elements[i]) < 1e-6),
        [a.o.name, j]
      )
  }
  console.log(
    cpu ? 'lite' : 'full',
    'both knees, elbow and palm, three voices, footfall, stream and two late drops'
  )
}
