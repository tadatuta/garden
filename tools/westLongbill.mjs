import assert from 'node:assert/strict'
import { Box3, Group, Line3, Matrix4, Ray, Vector3 } from 'three'
import { locate, voices } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { crossedCue } from '../src/world/events.js'
import { beginScene, resumeCast, sceneRandom } from '../src/world/identity.js'
import { westLongbill, westLongbillBelly } from '../src/world/westLongbill.js'
import { crossing, failPose, surface } from './lib/contacts.mjs'

const up = new Vector3(0, 1, 0)
const front = new Vector3(0, 0, 1)
const point = new Vector3()
const ray = new Ray()

function faceAlong(triangles, local, direction, position) {
  ray.origin.fromArray(local).add(position).addScaledVector(direction, 0.15)
  ray.direction.copy(direction).negate()
  let near = Infinity
  const hit = new Vector3()
  for (const { tri } of triangles) {
    if (!ray.intersectTriangle(tri.a, tri.b, tri.c, false, point)) continue
    const d = point.distanceToSquared(ray.origin)
    if (d < near) {
      near = d
      hit.copy(point)
    }
  }
  return Number.isFinite(near) ? hit.sub(position) : null
}

function region(skin, geometry, accept) {
  const ids = geometry.index.array
  const joints = geometry.attributes.joints
  const p = geometry.attributes.position
  const tris = skin.tris.filter((_, i) => {
    const a = ids[3 * i],
      b = ids[3 * i + 1],
      c = ids[3 * i + 2]
    return [a, b, c].every((j) => accept(p.getX(j), p.getY(j), joints.getY(j)))
  })
  const box = new Box3()
  return {
    tris,
    box,
    update() {
      box.makeEmpty()
      for (const { tri } of tris) box.expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c)
    },
  }
}

function checkCapsules() {
  // The lower sides of the right toes close around opposite faces of the
  // horn. Their pads may compress by a few millimetres where they meet.
  const horn = new Line3(new Vector3(1.604, 0.641, 0.121), new Vector3(1.823, 0.546, 0.125))
  for (const [finger, hornRadius, toeRadius] of [
    [[1.805, 0.554, 0.188], 0.057, 0.024],
    [[1.735, 0.624, 0.017], 0.079, 0.021],
  ]) {
    const p = new Vector3(...finger)
    const gap = p.distanceTo(horn.closestPointToPoint(p, true, point)) - hornRadius - toeRadius
    assert.ok(gap > -0.022 && gap < 0.025, 'clasp capsule gap: ' + gap)
  }
}

for (const cpu of [true, false]) {
  detail(cpu)
  const shift = cpu ? 0 : 2
  const w = { cpu, scene: new Group(), cast: [], paints: [] }
  beginScene(w, 'garden')
  const random = sceneRandom('garden', cpu)
  resumeCast(w, 609 + shift, 28)
  const o = westLongbill(w)
  const a = o.actor
  w.scene.updateMatrixWorld()
  assert.deepEqual(w.cast, [a])
  assert.equal(a.id, 610 + shift)
  assert.equal(a.key, 'garden/@536,432.5')
  assert.equal(w.r(), random(), 'Long bill changed the Garden random sequence')
  assert.ok(a.carrier)
  assert.deepEqual(o.position.toArray(), [-29.12, 2.74, -18.9])
  assert.deepEqual(o.scale.toArray(), [1, 1, 1])
  assert.deepEqual(o.quaternion.toArray(), [0, 0, 0, 1])

  const { crown, cheek, farCrown, bill, toe, billGrip, billTip } = o.userData.perches
  const model = surface(o, a.b)
  assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
  assert.ok(o.geometry.attributes.normal.array.every(Number.isFinite))
  const contacts = [
    [crown, up, 0.001],
    [cheek, front, 0.005],
    [farCrown, up, 0.006],
    ...bill.map((p) => [p, up, 0.001]),
    ...toe.map((p) => [p, up, 0.004]),
    [[billGrip[0], -0.271, billGrip[2]], up, 0.001],
    [[billGrip[0], -0.3052, billGrip[2]], up.clone().negate(), 0.001],
    [[billTip[0], -0.9287, billTip[2]], up, 0.002],
  ]
  for (const [x, z] of [
    [0, 0],
    [0.4, 0.25],
    [-0.35, -0.28],
    [0.5, 0],
    [0, 0.45],
    [0.54, 0.2],
    [-0.59, 0.23],
    [-0.61, -0.18],
    [0.2, 0.55],
  ]) {
    contacts.push([[x, westLongbillBelly(x, z), z], up.clone().negate(), 0.002])
  }
  const { beast } = a
  const [period, cue] = beast.voiceCue
  const [source] = voices(w).filter(({ actor }) => actor === a)
  assert.equal(source.object, o)
  assert.equal(source.bone, a.b[beast.voiceJoint])
  assert.deepEqual(source.cue, beast.voiceCue)
  assert.equal(source.name, 'croak')
  assert.ok(source.gain < 0.1)
  const initialVoice = locate(source, new Vector3()).clone()
  const listener = new Vector3(-27.82, 4.28, -17.4)
  const rest = a.b.map((b) => b.clone())
  const jaw = region(
    model,
    o.geometry,
    (x, y, joint) => joint === beast.voiceJoint && x > 0.43 && x < 0.783 && y > 1.02
  )
  const roof = region(
    model,
    o.geometry,
    (x, y, joint) => joint === 0 && x > 0.43 && x < 0.783 && y > 1.08
  )
  assert.ok(jaw.tris.length && roof.tris.length)
  const fixed = new Matrix4()
  let jawTravel = 0,
    breathTravel = 0,
    glanceTravel = 0
  for (let cycle = 0; cycle < 2; cycle++) {
    for (let frame = 0; frame <= 1760; frame++) {
      const t = cycle * period + period * (frame / 1760)
      a.noticedAt = cycle * period + 10.9
      a.update(a, t, listener)
      assert.ok(a.b[0].equals(fixed), 'moved fixed bone')
      jawTravel = Math.max(jawTravel, initialVoice.distanceTo(locate(source, point)))
      breathTravel = Math.max(breathTravel, Math.abs(a.b[1].elements[14]))
      glanceTravel = Math.max(glanceTravel, Math.abs(a.b[5].elements[12]))
      const checkTime = t - cycle * period
      if (frame % 440 !== 0 && !(frame % 5 === 0 && checkTime >= cue && checkTime <= cue + 0.6)) continue
      model.skin()
      for (const [expected, direction, tolerance] of contacts) {
        const target = new Vector3(...expected)
        const hit = faceAlong(model.tris, expected, direction, o.position)
        if (!hit || hit.distanceTo(target) > tolerance)
          failPose('Потеря опоры длинноклювой птицы', t, [a.key], target.add(o.position))
      }
      jaw.update()
      roof.update()
      const hit = crossing(jaw, roof)
      if (hit) failPose('Створки клюва пересеклись у раскрывающегося участка', t, [a.key], hit.point)
    }
    a.b.forEach((b, i) => assert.ok(b.equals(rest[i]), 'pose does not return at cycle join: ' + i))
    assert.equal(crossedCue(cue + cycle * period - 0.01, cue + cycle * period, ...source.cue), cycle)
  }
  assert.ok(jawTravel > 0.01 && jawTravel < 0.02, 'jaw travel: ' + jawTravel)
  assert.ok(breathTravel > 0.01 && breathTravel < 0.012, 'breath travel: ' + breathTravel)
  assert.ok(glanceTravel > 0.01 && glanceTravel < 0.032, 'glance travel: ' + glanceTravel)
  checkCapsules()
  console.log(cpu ? 'lite' : 'full', 'опоры, створки, капсулы лапы, источник звука и два цикла по 17.6 с')
}
