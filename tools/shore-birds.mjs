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
  const birds = w.cast.filter((a) => a.beast.kind === 'bird' && !a.beast.wader)
  const sources = voices(w).filter((s) => s.actor)
  const eye = new T.Vector3(),
    p = eye.clone(),
    q = p.clone()
  const portraits = birds.filter((a) => a.beast.portrait)
  assert.equal(portraits.length, 11)
  const grounded = portraits.filter((a) => a.ground)
  assert(grounded.every((a) => a.beast.bill.length))
  assert.equal(new Set(grounded.map((a) => a.beast.bill)).size, grounded.length)
  for (const a of birds) {
    const { o, b, beast } = a
    for (const attr of Object.values(o.geometry.attributes))
      assert(attr.array.every(Number.isFinite), o.name)
    const source = sources.find((s) => s.actor === a)
    const { position: v, joints: j } = o.geometry.attributes
    assert(source.bone === b[3])
    const u = Math.round(U(o.position.x)),
      dv = Math.round(V(o.position.z))
    if (!beast.portrait || (process.argv.includes('--spring') && dv > 800)) continue
    assert(source.event && source.cue[0] === beast.voice[3])
    // In bind coordinates the frog is held by the upper tooth. Neither
    // the separate jaw opening nor the lagging hind legs may move the grip.
    const grip = beast.passenger && new T.Vector3(384 * 0.00162, 695 * 0.00162, 0)
    const perch = u === 256 && dv === 569
    const volume = new T.Box3(),
      toe = [1, 1]
    let draft = Infinity,
      highestFoot = -Infinity,
      low = Infinity,
      bill = Infinity,
      part = -1
    let bodySeen = false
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
        if (k !== 0) bodySeen = true
        if (perch && !bodySeen) continue // skip stone facets below the toes
        if (perch && !k && !j.getZ(i) && Math.abs(v.getX(i)) < 0.144 && Math.abs(v.getZ(i)) < 0.163) {
          const corner = +(v.getZ(i) > 0)
          const distance = (v.getY(i) - 0.46 * v.getX(i) - 0.11 * v.getZ(i)) / Math.hypot(1, 0.46, 0.11)
          toe[corner] = Math.min(toe[corner], distance)
        }
        p.fromBufferAttribute(v, i)
        q.copy(p).applyMatrix4(b[j.getY(i)])
        p.applyMatrix4(b[k])
          .lerp(q, j.getZ(i) / 255)
          .applyMatrix4(o.matrixWorld)
        if (beast.paddle && k === 1 && (j.getY(i) === 1 || j.getZ(i) === 0)) draft = Math.min(draft, p.y)
        if (beast.paddle && (k === 13 || k === 14)) highestFoot = Math.max(highestFoot, p.y)
        const gap = p.y - terrainY(w.ground, p.x, p.z)
        if (gap < low) {
          low = gap
          part = k
        }
        if (k === 0 && !perch) {
          const side = +(v.getZ(i) > 0)
          toe[side] = Math.min(toe[side], gap)
        } else if (k === 3 || k === 12) bill = Math.min(bill, gap)
      }
    }
    console.log(cpu ? 'lite' : 'full', u, dv, { low, bill, part, toe })
    if (beast.paddle) {
      assert(draft < 0 && draft > -0.34, 'displacement ' + draft)
      assert(highestFoot < 0 && highestFoot > -0.35, 'paddling in air ' + highestFoot)
    }
    assert(volume.getSize(q).length() > 0.08)
    assert(bill >= 0, 'buried beak')
    assert(low > -0.002, 'below hill')
    if (a.ground || perch)
      assert(
        toe.every((g) => Math.abs(g) < 0.004),
        'feet ' + toe
      )
  }
}
