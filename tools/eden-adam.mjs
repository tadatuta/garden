import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { creation } from '../src/world/creation.js'
import { terrainY } from '../src/world/grove.js'
import { height } from '../src/world/map.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Scene(),
    paints: [],
    cast: [],
    animate: [],
    after: [],
    block() {},
    r: randomSeed(7934),
    ground: new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16),
  }
  const ground = w.ground.attributes.position
  for (let i = 0; i < ground.count; i++) ground.setY(i, height(ground.getX(i), ground.getZ(i)))
  creation(w)
  w.scene.updateMatrixWorld()

  const actor = w.cast[0],
    { o, b } = actor,
    face = actor.faces[1],
    { position: p, joints: j } = o.geometry.attributes,
    point = new T.Vector3()
  const supports = Array.from({ length: 5 }, () => ({ i: -1, gap: Infinity }))
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + 232,
      z = p.getZ(i)
    if (x > 232 || p.getY(i) > 56) continue
    const zone = x < 130 ? 0 : x < 173 ? 1 + Number(z > 0) : 3 + Number(z > 4)
    point.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
    const gap = point.y - terrainY(w.ground, point.x, point.z)
    if (gap < supports[zone].gap) supports[zone] = { i, gap }
  }
  for (const support of supports) {
    assert.ok(Math.abs(support.gap) < 0.005, `support gap ${support.gap}`)
    support.at = new T.Vector3().fromBufferAttribute(p, support.i)
  }

  const rib = new T.Vector3(-91, 69, 0),
    first = new T.Vector3(),
    second = new T.Vector3(),
    faceFrame = new T.Matrix4(),
    eye = new T.Matrix4()
  function pose(t) {
    actor.update(actor, t)
    const lift = point.copy(rib).applyMatrix4(b[32]).y - rib.y
    faceFrame.multiplyMatrices(b[face.slot], face.frame).invert()
    const iris = eye.multiplyMatrices(faceFrame, b[face.slot + 2]).multiply(face.frame).elements[13]
    return { lift, iris }
  }
  for (let frame = 0; frame <= 520; frame++) {
    const t = frame / 20
    pose(t)
    for (const { i, at } of supports) {
      first.copy(at).applyMatrix4(b[j.getX(i)])
      second.copy(at).applyMatrix4(b[j.getY(i)])
      assert.ok(first.lerp(second, j.getZ(i) / 255).distanceTo(at) < 0.001, `support slips at ${t}s`)
    }
  }
  for (const start of [0, 13]) {
    const rest = pose(start),
      before = pose(start + 2.58),
      crest = pose(start + face.breathAt)
    assert.ok(before.iris > rest.iris + 0.04, 'eyes lead the breath')
    assert.ok(crest.lift > before.lift + 1, 'sternum rises after the glance')
    assert.ok(crest.lift > pose(start + face.breathAt - 0.05).lift, 'breath crests at the cue')
    assert.ok(crest.lift > pose(start + face.breathAt + 0.05).lift, 'breath releases after the cue')
    assert.ok(Math.abs(pose(start + 12.999).lift - pose(start + 13).lift) < 0.001, 'cycle joins smoothly')
  }
  console.log(cpu ? 'lite' : 'full', 'Adam’s five supports remain planted through two breaths')
}
