import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { height, U, V } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { groundAnimals } from '../src/world/footing.js'
import { pondCreatures } from '../src/world/eden.js'
import { voices, locate } from '../src/acoustics.js'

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
    ground: new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16),
  }
  const pos = w.ground.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)))
  pondCreatures(w)
  w.scene.updateMatrixWorld()
  groundAnimals(w)
  w.cast = w.cast.slice(18)
  const birds = w.cast.filter((a) => a.beast.kind === 'bird')
  const sources = voices(w).filter((s) => s.actor)
  const eye = new T.Vector3(),
    p = eye.clone(),
    q = p.clone()
  const portraits = birds.filter((a) => a.beast.portrait)
  assert(portraits.length >= 7)
  assert.equal(new Set(portraits.map((a) => a.beast.bill)).size, portraits.length)
  for (const a of birds) {
    const { o, b, beast } = a
    const source = sources.find((s) => s.actor === a)
    const { position: v, joints: j } = o.geometry.attributes
    assert(source.bone === b[3])
    const u = Math.round(U(o.position.x)),
      dv = Math.round(V(o.position.z))
    if (!beast.portrait) continue
    assert(source.event && source.cue[0] === beast.voice[3])
    // In bind coordinates the frog is held by the upper tooth. Neither
    // the separate jaw opening nor the lagging hind legs may move the grip.
    const grip = beast.passenger && new T.Vector3(384 * 0.00162, 695 * 0.00162, 0)
    const volume = new T.Box3(),
      toe = [1, 1]
    let low = Infinity,
      bill = Infinity,
      part = -1
    for (let frame = 0; frame <= 360; frame++) {
      const t = frame / 10
      if (frame % 90 === 0) {
        eye.set(0.98, 1.2, frame % 180 ? 1.53 : -1.63).applyMatrix4(o.matrixWorld)
        a.noticedAt = t
      }
      a.update(a, t, eye)
      if (grip) {
        p.copy(grip).applyMatrix4(b[3])
        q.copy(grip).applyMatrix4(b[20])
        assert(p.distanceTo(q) < 1e-5, 'frog lost contact')
      }
      volume.expandByPoint(locate(source, p))
      for (const m of b) assert(m.elements.every(Number.isFinite))
      for (let i = 0; i < v.count; i++) {
        const k = j.getX(i)
        if (frame && k === 0 && !j.getZ(i)) continue
        p.fromBufferAttribute(v, i)
        q.copy(p).applyMatrix4(b[j.getY(i)])
        p.applyMatrix4(b[k])
          .lerp(q, j.getZ(i) / 255)
          .applyMatrix4(o.matrixWorld)
        const gap = p.y - terrainY(w.ground, p.x, p.z)
        if (gap < low) {
          low = gap
          part = k
        }
        if (k === 0) {
          const side = +(v.getZ(i) > 0)
          toe[side] = Math.min(toe[side], gap)
        } else if (k === 3 || k === 12) bill = Math.min(bill, gap)
      }
    }
    console.log(cpu ? 'lite' : 'full', u, dv, { low, bill, part, toe })
    assert(volume.getSize(q).length() > 0.08)
    assert(bill >= 0, 'buried beak')
    assert(low > -0.002, 'below hill')
    assert(
      toe.every((g) => Math.abs(g) < 0.004),
      'feet ' + toe
    )
  }
}
