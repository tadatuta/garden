// Run the instrument group without the landscape or other crowds. Contacts
// are measured on deformed vertices in the coordinate system of the object
// bearing the load, including the motion of the instrument on the ribs.
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { instruments, captives } from '../src/world/hell.js'
import { gurdyRider } from '../src/world/gurdyRider.js'
import { perform } from '../src/world/rig.js'
import { locate, voices } from '../src/acoustics.js'

const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const p = ground.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
for (const cpu of [true, false]) {
  detail(cpu)
  const w = { cpu, ground, cast: [], scene: new T.Scene(), animate: [], paints: [], block() {}, height }
  instruments(w)
  const rider = gurdyRider(w)
  const count = w.cast.length
  captives(w, rider)
  assert(w.cast.slice(count).every((a) => a.additional))
  const { lute, folio, neckBreath, loadBreath, pageBreath, luteCinder } = w.resonators
  const instrument = lute.parent
  const chest = w.scene.getObjectByName('Спина на раскрытом листе')
  const shins = w.scene.getObjectByName('Колени за краем книги')
  const hand = w.scene.getObjectByName('Перехваченное запястье')
  const grip = w.scene.getObjectByName('Пальцы на поднятом запястье')
  const sound = voices(w)
  const voiceNodes = [neckBreath, loadBreath, pageBreath, luteCinder, w.resonators.keeperBreath, folio]
  const sources = voiceNodes.map((node) => {
    const matches = sound.filter((s) => s.object === node)
    assert.equal(matches.length, 1, node?.name)
    assert(matches[0].event && matches[0].cue)
    return matches[0]
  })
  function step(t) {
    for (const update of w.animate) update(t)
    w.scene.updateMatrixWorld()
    perform(w, t, folio.parent.position)
    w.scene.updateMatrixWorld()
  }
  const v = new T.Vector3(),
    u = v.clone()
  step(0)
  const leg = shins.geometry.attributes.position
  for (const sign of [-1, 1]) {
    let floor = Infinity
    for (let i = 0; i < leg.count; i++) {
      if (leg.getX(i) < 2.49 || sign * (leg.getZ(i) - 0.44) < 0) continue
      v.fromBufferAttribute(leg, i).applyMatrix4(shins.matrixWorld)
      floor = Math.min(floor, v.y - terrainY(ground, v.x, v.z))
    }
    assert(floor > 0 && floor < 0.004, 'floating toe or buried heel ' + floor)
  }
  const m = instrument.matrixWorld.clone().invert().multiply(chest.matrixWorld)
  const plate = instrument.geometry
  const point = (i) => new T.Vector3().fromBufferAttribute(plate.attributes.position, plate.index.getX(i))
  const tris = []
  for (let j = 0; j < plate.index.count; j += 3) {
    const tri = new T.Triangle(point(j), point(j + 1), point(j + 2))
    const box = new T.Box3().setFromPoints([tri.a, tri.b, tri.c])
    if (box.min.y < -0.19 && box.min.z < 0.88) tris.push({ tri, box })
  }
  const ray = new T.Ray(new T.Vector3(), new T.Vector3(0, 1, 0))
  const breath = chest.geometry.attributes.position
  const samples = []
  for (let i = 0; i < breath.count; i++) {
    v.fromBufferAttribute(breath, i)
    if (v.y < 0.85 || v.x > 0 || v.x < -1.12) continue
    samples.push(i)
  }
  const joints = neckBreath.parent.geometry.attributes
  const bones = neckBreath.parent.actor.b
  const neckMatrix = new T.Matrix4(),
    axis = new T.Matrix4().makeRotationZ(0.296)
  const mid = new T.Vector3(1.42, 6.39, 1.13)
  const bounds = voiceNodes.map(() => new T.Box3())
  let low = Infinity,
    high = -Infinity
  for (let f = 0; f <= 128; f++) {
    const t = f * 0.14
    lute.vibration = f % 2
    step(t)
    assert(
      hand.matrixWorld.elements.every((n, i) => Math.abs(n - grip.matrixWorld.elements[i]) < 1e-6),
      'grip slipped'
    )
    m.copy(instrument.matrixWorld).invert().multiply(chest.matrixWorld)
    let gap = Infinity
    for (const i of samples) {
      v.fromBufferAttribute(breath, i).applyMatrix4(m)
      ray.origin.set(v.x, -2, v.z)
      for (const { tri, box } of tris) {
        if (v.x < box.min.x || v.x > box.max.x || v.z < box.min.z || v.z > box.max.z) continue
        if (ray.intersectTriangle(tri.a, tri.b, tri.c, false, u)) gap = Math.min(gap, u.y - v.y)
      }
    }
    low = Math.min(low, gap)
    high = Math.max(high, gap)
    for (const [i, source] of sources.entries()) {
      locate(source, v)
      assert(v.distanceTo(voiceNodes[i].getWorldPosition(u)) < 1e-6)
      bounds[i].expandByPoint(v)
    }
    if (f % 8) continue
    // Transform the bound hands, feet and torso into the neck's frame.
    neckMatrix.copy(instrument.matrixWorld).invert().multiply(neckBreath.parent.matrixWorld)
    const { position, joints: j } = joints
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i)
        .applyMatrix4(bones[j.getX(i)])
        .lerp(u.fromBufferAttribute(position, i).applyMatrix4(bones[j.getY(i)]), j.getZ(i) / 255)
        .applyMatrix4(neckMatrix)
      u.copy(v).sub(mid).applyMatrix4(axis)
      assert(
        Math.abs(u.x) > 0.264 || Math.abs(u.y) > 3.119 || Math.abs(u.z) > 0.204,
        'wood ' + v.toArray()
      )
      if (v.y > 7.69 && v.y < 9.31) {
        const peg = Math.round((v.y - 7.78) / 0.16)
        const d = v.x - (1.47 + peg * 0.057)
        if (peg >= 0 && peg < 10 && d > 0 && d < 0.89)
          assert(
            Math.hypot(v.y - 7.78 - peg * 0.16, v.z - 1.11) > 0.041 + (0.037 * d) / 0.89,
            'peg ' + v.toArray()
          )
      }
      const a = (v.y - 0.91) / 8.32
      if (a < 0 || a > 1) continue
      const x = v.x + 0.58 - 2.61 * a
      const course = T.MathUtils.clamp(Math.round(x / 0.052), 0, 9)
      assert(Math.hypot(x - course * 0.052, v.z - 1.49 + 0.01 * a) > 0.024, 'course ' + v.toArray())
    }
  }
  assert(low > 0 && high < 0.012, 'heel of lute ' + [low, high])
  for (const b of bounds.slice(0, 5)) assert(b.getSize(v).length() > 0.002)
  step(7.5)
  const hold = hand.matrixWorld.clone()
  const mouth = pageBreath.getWorldPosition(v)
  step(7.5)
  assert(hand.matrixWorld.equals(hold))
  assert(mouth.distanceTo(pageBreath.getWorldPosition(u)) < 1e-7)
  console.log(
    cpu ? 'lite' : 'full',
    'heel clearance mm',
    (low * 1000).toFixed(1),
    (high * 1000).toFixed(1),
    'local cues',
    sources.length
  )
}
