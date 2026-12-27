import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { height } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { instruments } from '../src/world/hell.js'
import { reedCourt } from '../src/world/reedCourt.js'
import pennon from '../src/world/scenes/music.js'
import { perform } from '../src/world/rig.js'
import { locate, voices } from '../src/acoustics.js'

const ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
const p = ground.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
const v = new T.Vector3(),
  u = v.clone(),
  q = v.clone()
const lowest = (o, predicate = () => true) => {
  const p = o.geometry.attributes.position
  let gap = Infinity
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    if (!predicate(v)) continue
    v.applyMatrix4(o.matrixWorld)
    gap = Math.min(gap, v.y - terrainY(ground, v.x, v.z))
  }
  return gap
}
// Measure the claws against the posed triangles, including the arm that
// runs past the left wrist. A distance to the centre of the rib cage
// alone can miss a talon disappearing beneath the skin.
function checkGrip(victim, paws) {
  const {
    index,
    attributes: { position, joints },
  } = victim.geometry
  const b = victim.actor.b
  const points = Array.from({ length: position.count }, (_, i) =>
    new T.Vector3()
      .fromBufferAttribute(position, i)
      .applyMatrix4(b[joints.getX(i)])
      .lerp(u.fromBufferAttribute(position, i).applyMatrix4(b[joints.getY(i)]), joints.getZ(i) / 255)
      .applyMatrix4(victim.matrix)
  )
  const tris = []
  for (let i = 0; i < index.count; i += 3) {
    const t = new T.Triangle(points[index.getX(i)], points[index.getX(i + 1)], points[index.getX(i + 2)])
    const box = new T.Box3().setFromPoints([t.a, t.b, t.c])
    if (box.max.y < 3.52 || box.min.y > 4.16 || box.max.z < -1.17) continue
    tris.push([t, box.expandByScalar(0.045), t.getNormal(new T.Vector3())])
  }
  for (const paw of paws) {
    const p = paw.geometry.attributes.position
    let gap = Infinity
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(paw.matrix)
      let d = Infinity
      for (const [tri, box, n] of tris) {
        if (!box.containsPoint(v)) continue
        tri.closestPointToPoint(v, u)
        const distance = u.distanceTo(v)
        if (distance < Math.abs(d)) d = distance * (u.sub(v).dot(n) > 0 ? -1 : 1)
      }
      gap = Math.min(gap, d)
    }
    assert(gap > 0 && gap < 0.012, paw.name + ' ' + gap)
  }
}
for (const cpu of [true, false]) {
  detail(cpu)
  const w = { ground, cpu, scene: new T.Scene(), height, cast: [], paints: [], animate: [], block() {} }
  instruments(w)
  pennon(w)
  const count = w.cast.length
  reedCourt(w)
  assert(w.cast.slice(count).every((a) => a.additional))
  const play = voices(w)
  const { reed, reedLips, foldBreath, earsBreath, trumpetBow } = w.resonators
  const coords = reed.parent
  function step(t) {
    for (const f of w.animate) f(t)
    w.scene.updateMatrixWorld()
    perform(w, t, coords.position)
    w.scene.updateMatrixWorld()
  }
  step(0)
  const { coals, reedKeeper, armsBreath, drumBeast } = w.resonators
  const paws = ['Синяя лапа под опущенной рукой', 'Синяя лапа под поднятой рукой'].map((name) =>
    w.scene.getObjectByName(name)
  )
  const anchors = [
    reedLips,
    reed,
    trumpetBow,
    foldBreath,
    earsBreath,
    coals,
    reedKeeper,
    armsBreath,
    drumBeast,
  ]
  const sources = anchors.map((o, i) => {
    const matched = play.filter((s) => s.object === o)
    assert.equal(matched.length, 1)
    assert.deepEqual(matched[0].cue, [9.6, [1.85, 2.43, 3.38, 3.65, 4.85, 5.81, 6.53, 6.9, 8.24][i]])
    assert(matched[0].event)
    return matched[0]
  })
  const lips = reedLips.getWorldPosition(new T.Vector3())
  const frame = coords.matrixWorld.clone().invert()
  const pipe = trumpetBow.parent
  const supports = [
    lowest(w.scene.getObjectByName('Задние перепончатые лапы')),
    lowest(pipe, (v) => v.x < 1.2),
    lowest(pipe, (v) => v.x > 3.6),
    lowest(w.scene.getObjectByName('Тёмная одежда музыканта')),
  ]
  const floor = [Infinity, Infinity, Infinity, Infinity],
    load = [Infinity, Infinity]
  const base = new T.Vector3(-1.31, 0, 0.31),
    shaft = new T.Vector3(4.46, 6, -0.08)
  const axis = new T.Line3(base, base.clone().add(shaft))
  let wood = Infinity,
    drum = Infinity
  const eye = new T.Matrix4()
  for (let j = 0; j <= 96; j++) {
    reed.vibration = Math.sin(j * 0.123) ** 2
    step(j * 0.1)
    assert(lips.distanceTo(reedLips.getWorldPosition(v)) < 1e-7)
    for (const [i, s] of sources.entries())
      assert(locate(s, v).distanceTo(anchors[i].getWorldPosition(u)) < 1e-7)
    if ([0, 65, 72].includes(j)) checkGrip(armsBreath.parent, paws)
    if (j % 4) continue
    for (const o of [foldBreath.parent, earsBreath.parent, armsBreath.parent]) {
      const { body, b } = o.actor
      const { position: p, joints: k } = o.geometry.attributes
      const folded = o === foldBreath.parent
      eye.copy(folded ? frame : new T.Matrix4()).multiply(o.matrixWorld)
      for (let i = 0; i < p.count; i++) {
        const bone = k.getX(i)
        let foot = body.legs.findIndex((leg) => leg.thigh + 2 === bone)
        if (!folded && foot < 0) continue
        if (o === armsBreath.parent) foot += 2
        v.fromBufferAttribute(p, i)
          .applyMatrix4(b[bone])
          .lerp(u.fromBufferAttribute(p, i).applyMatrix4(b[k.getY(i)]), k.getZ(i) / 255)
          .applyMatrix4(eye)
        if (folded) {
          const along = axis.closestPointToPointParameter(v, true)
          wood = Math.min(wood, axis.at(along, q).distanceTo(v) - (0.084 + 0.194 * along))
          drum = Math.min(drum, Math.max(Math.hypot(v.x, v.y - 1) - 1.064, Math.abs(v.z + 0.315) - 1.39))
          if (foot >= 0) {
            v.applyMatrix4(coords.matrixWorld)
            pipe.worldToLocal(v)
            load[foot] = Math.min(
              load[foot],
              Math.hypot(v.y - 0.033, v.z - (body.legs[foot].d < 0 ? 0.24 : -0.27)) - 0.066
            )
          }
        } else floor[foot] = Math.min(floor[foot], v.y - terrainY(ground, v.x, v.z))
      }
    }
  }
  for (const d of [...supports, ...floor, ...load]) assert(d > 0 && d < 0.006, 'weight off support ' + d)
  assert(wood > 0.001 && wood < 0.012, 'palm to wood ' + wood)
  assert(drum > 0.01, 'folded limb in drum ' + drum)
  const hand = foldBreath.parent.actor
  step(3.74)
  const still = hand.b.map((m) => m.clone())
  step(3.74)
  assert(still.every((m, i) => m.equals(hand.b[i])))
  console.log(cpu ? 'lite' : 'full', { supports, floor, load, wood, drum })
}
