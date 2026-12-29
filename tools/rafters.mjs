import { Scene, Vector3, MeshBasicMaterial, Box3 } from 'three'
import assert from 'node:assert/strict'
import { voices } from '../src/acoustics.js'
import { cuts } from '../src/foley.js'
import { detail } from '../src/forms.js'
import { X, Z } from '../src/world/map.js'
import { crossings, abutment } from '../src/world/skyline.js'
import { Model } from '../src/world/art.js'
import { loft, landing } from '../src/world/embers/loft.js'
import { quayGable } from '../src/world/harbour.js'
import { loftFigures, rafters } from '../src/world/embers/rafters.js'

const a = new Vector3(),
  b = new Vector3()
function check(actor, span, period, sill) {
  const { o } = actor
  const { joints: j, position: p } = o.geometry.attributes
  const mid = X((span.left + span.right) * 0.5)
  const box = new Box3()
  const dt = period / 96
  let still,
    min = Infinity,
    max = -Infinity,
    sway = 0
  for (let frame = 0; frame <= 96; frame++) {
    actor.update(actor, frame * dt)
    const matrices = actor.b.flatMap((b) => b.elements)
    if (!frame) still = matrices
    const travel = Math.max(...matrices.map((x, i) => Math.abs(x - still[i])))
    assert(Number.isFinite(travel))
    if (frame === 96) assert(travel < 1e-5, actor.key + ' cycle seam ' + travel)
    sway = Math.max(sway, travel)
    o.updateWorldMatrix(true, false)
    let contact = Infinity
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i)
      b.copy(a).applyMatrix4(actor.b[j.getY(i)])
      a.applyMatrix4(actor.b[j.getX(i)])
        .lerp(b, j.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      a.x -= mid
      a.z -= Z(span.v)
      if (sill) {
        a.y -= abutment(span, sill.side) + sill.height
        a.x -= X(sill.side < 0 ? span.left : span.right) - mid + sill.dx
        a.z -= 0.95
        if (Math.abs(a.x) > 0.26 || Math.abs(a.z) > 0.25) continue
      } else a.y -= span.y + span.slope * a.x
      box.expandByPoint(a)
      contact = Math.min(contact, a.y)
      if (!sill && a.y < 0.002) assert(Math.abs(a.z) < 0.171, actor.key + ' foot beyond the timber')
    }
    min = Math.min(min, contact)
    max = Math.max(max, contact)
  }
  assert(sway > 0.001, actor.key + ' frozen rig')
  assert(min > -0.001 && max < 0.004, actor.key + ' foot clearance ' + [min, max])
  console.log(
    actor.key,
    box.min.toArray().map((x) => x.toFixed(3)),
    box.max.toArray().map((x) => x.toFixed(3))
  )
  return box
}
for (const cpu of [true, false]) {
  detail(cpu)
  const material = new MeshBasicMaterial()
  const w = {
    cpu,
    sceneKey: 'city',
    scene: new Scene(),
    paints: [, , material],
    flesh: material,
    cast: [],
  }
  rafters(w)
  const sounds = voices(w).filter((source) => source.actor)
  assert.equal(sounds.length, 6)
  assert.equal(new Set(sounds.map((source) => source.id)).size, 6)
  const checkPose = (name, span, period, sill) => {
    const actor = w.cast.find((a) => a.key === 'city/' + name)
    assert(actor, 'Missing ' + name)
    const [sound] = sounds.filter((source) => source.actor === actor)
    assert(sound?.event && cuts[sound.name], name + ' missing cue')
    assert.equal(sound.object, actor.o)
    assert(actor.o.geometry.boundingBox.containsPoint(sound.point), name + ' sound off model')
    assert.equal(sound.cue[0], period)
    assert(sound.cue[1] > 0 && sound.cue[1] < period)
    return check(actor, crossings[span], period, sill)
  }
  checkPose('west-beam', 0, 16)
  const pale = checkPose('pale-beam', 1, 21)
  const east = checkPose('east-beam', 1, 21)
  checkPose('sill-watch', 2, 18, { side: 1, height: 0.78, dx: -0.885 })
  checkPose('ledge-watch', 2, 18, { side: -1, height: 0.4, dx: 0.9 })
  checkPose('staff-beam', 2, 18)
  assert(pale.max.x < east.min.x, 'overlap on the sloping beam')
  const m = new Model(w, loft.u, loft.v, 'Круглое окно')
  quayGable(m, loft.b, loft.d, loft.h)
  const house = m.place(1, loft.yaw, 0)
  house.updateMatrixWorld()
  const inverse = house.matrixWorld.clone().invert()
  const first = w.cast.length
  loftFigures(w, house)
  const neighbours = w.cast.slice(first)
  assert.equal(neighbours.length, 4)
  const sources = voices(w).filter((s) => neighbours.includes(s.actor))
  assert.equal(sources.length, neighbours.length)
  const row = []
  for (const actor of neighbours) {
    const { o } = actor
    const { joints: j, position: p } = o.geometry.attributes
    const top = actor.key === 'city/round-climber'
    const origin = landing(top)
    const box = new Box3()
    const sound = sources.find((s) => s.actor === actor)
    assert(sound.event && cuts[sound.name] && sound.object === o)
    const [period, at] = sound.cue
    const pose = () => actor.b.flatMap((bone) => bone.elements)
    o.updateMatrixWorld()
    actor.update(actor, 0)
    const still = pose()
    let swing = 0
    for (const t of [...Array.from({ length: 97 }, (_, i) => (period * i) / 96), at]) {
      actor.update(actor, t)
      const change = Math.max(...pose().map((x, i) => Math.abs(x - still[i])))
      if (t === period) assert(change < 1e-5, actor.key + ' seam')
      swing = Math.max(swing, change)
      let min = Infinity
      for (let i = 0; i < p.count; i++) {
        a.fromBufferAttribute(p, i)
        b.copy(a).applyMatrix4(actor.b[j.getY(i)])
        a.applyMatrix4(actor.b[j.getX(i)]).lerp(b, j.getZ(i) / 255)
        a.applyMatrix4(o.matrixWorld).applyMatrix4(inverse).sub(origin).divideScalar(loft.b)
        min = Math.min(min, a.y)
        box.expandByPoint(a)
        if (a.y < 0.002) {
          assert(a.x > (top ? -0.32 : -1.18) && a.x < (top ? 0.32 : 0.36), actor.key + ' beyond platform')
          assert(a.z > (top ? -0.33 : -0.83) && a.z < (top ? 0.07 : 0.27), actor.key + ' beyond edge')
        }
      }
      assert(min > -0.001 && min < 0.004, actor.key + ' foot height ' + min)
    }
    assert(swing > 0.001, actor.key + ' stationary')
    if (top) assert(box.min.z > -0.17, actor.key + ' inside masonry')
    else {
      // The outside ladder rail reaches leftmost at x=-.115 with radius .019.
      assert(box.max.x < -0.134, actor.key + ' on ladder rail')
      row.push(box)
    }
    console.log(
      actor.key,
      box.min.toArray().map((x) => x.toFixed(3)),
      box.max.toArray().map((x) => x.toFixed(3))
    )
  }
  row.sort((a, b) => a.min.x - b.min.x)
  for (let i = 1; i < row.length; i++) assert(row[i - 1].max.x < row[i].min.x, 'overlap below ladder')
}
