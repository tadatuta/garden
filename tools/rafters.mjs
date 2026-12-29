import { Scene, Vector3, MeshBasicMaterial, Box3 } from 'three'
import assert from 'node:assert/strict'
import { detail } from '../src/forms.js'
import { X, Z } from '../src/world/map.js'
import { crossings } from '../src/world/skyline.js'
import { rafters } from '../src/world/embers/rafters.js'

const a = new Vector3(),
  b = new Vector3()
function check(actor, span, period) {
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
      a.y -= span.y + span.slope * a.x
      box.expandByPoint(a)
      contact = Math.min(contact, a.y)
      if (a.y < 0.002) assert(Math.abs(a.z) < 0.171, actor.key + ' foot beyond the timber')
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
  const boxes = w.cast.map((actor, i) => check(actor, crossings[[0, 1, 1][i]], [16, 21, 21][i]))
  assert(boxes[1].max.x < boxes[2].min.x, 'overlap on the sloping beam')
}
