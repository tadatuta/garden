import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { Model, cream, blue } from '../src/world/art.js'
import { bird, flock } from '../src/world/fauna.js'
import { tit } from '../src/world/tit.js'
import { tawny } from '../src/world/tawny.js'
import { birds } from '../src/cove/birds.js'
import { shallows } from '../src/cove/shallows.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Group(),
    rookery: new T.Group(),
    banks: { glass: new T.Group(), fruit: new T.Group() },
    covePaint: new T.ShaderMaterial(),
    paints: [],
    cast: [],
    animate: [],
    after: [],
    r: randomSeed(1),
    block() {},
  }
  const titMesh = tit(w)
  const titActor = titMesh.actor
  const eyeNear = titMesh.position.clone().add(new T.Vector3(1, 0, 1))
  assert.deepEqual(titActor.beast.voiceCue, [8, 3.1])
  assert.deepEqual(titActor.wingSound.cue, [8, 5.14])
  titMesh.updateMatrixWorld()
  titActor.update(titActor, 0, eyeNear)
  const restBones = titActor.b.map((b) => b.clone())
  for (let k = 1; k <= 480; k++) {
    titActor.update(titActor, k / 30, eyeNear)
    if (k % 240 === 0) titActor.b.forEach((bone, i) => assert(bone.equals(restBones[i])))
  }
  const { position, joints } = titMesh.geometry.attributes
  let head = 0,
    jaw = 0,
    toes = 0
  for (let i = 0; i < position.count; i++) {
    if (position.getX(i) > 1.52) {
      head++
      if (joints.getX(i) === 9) {
        assert.ok(position.getY(i) >= -0.697 && Math.abs(position.getZ(i)) < 0.114, 'jaw outside bill')
        jaw++
      }
      assert.ok(
        [3, 6, 9].includes(joints.getX(i)) && joints.getY(i) === joints.getX(i),
        'face split across bones'
      )
    }
    if (position.getY(i) > -0.08) {
      toes++
      assert.equal(joints.getX(i), 0, 'claw moving off the shell')
    }
  }
  assert.ok(head > 150 && toes > 80 && jaw > 0)
  const tip = new T.Vector3(1.706, -0.215, 0)
  const gape = () =>
    tip.clone().applyMatrix4(titActor.b[3]).distanceTo(tip.clone().applyMatrix4(titActor.b[9]))
  assert.ok(gape() < 1e-6)
  titActor.update(titActor, titActor.beast.voiceCue[1], eyeNear)
  assert.ok(gape() > 0.06 && gape() < 0.1, 'bill opening at call')
  titActor.update(titActor, 3.5, eyeNear)
  assert.ok(gape() < 1e-6)
  for (const kind of ['heron', 'jay', 'crane']) {
    const m = new Model(w, 530, 500, kind)
    bird(m, cream, blue, undefined, kind)
    m.place()
  }
  tawny(w)
  birds(w)
  shallows(w)
  w.scene.add(w.rookery)
  flock(w, 623, 425, 14, 17)
  for (const fn of w.after) fn()
  w.scene.updateMatrixWorld()
  const wings = []
  w.scene.traverse((o) => {
    if (o.userData.coveBird) {
      const pair = o.children.filter((c) => c.userData.wing)
      assert.deepEqual(pair.map((c) => c.userData.wing).sort(), [-1, 1], o.name)
    }
    if (o.userData.wing) {
      assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), o.name)
      wings.push({ o, motion: 0 })
    }
  })
  // Eight giant birds + the owl and the small pair in the cove + Eden owl.
  assert.equal(wings.length, 24)
  const flockMesh = w.scene.getObjectByName('Кружащая стая')
  const spread = Array.from({ length: flockMesh.count }, () => [Infinity, -Infinity])
  const samples = []
  for (const { o } of w.cast.filter((a) => a.beast?.kind === 'bird')) {
    const bones = o.geometry.attributes.joints
    const set = new Set()
    for (let i = 0; i < bones.count; i++) {
      set.add(bones.getX(i))
      if (bones.getZ(i) > 250) set.add(bones.getY(i))
    }
    for (const id of [4, 5, 7, 8]) {
      assert.ok(set.has(id), o.name + ' lacks bone ' + id)
      samples.push({ o, id, motion: 0 })
    }
  }
  const eye = new T.Vector3(1, 3, 0),
    relative = new T.Matrix4()
  for (let frame = 0; frame < 420; frame++) {
    const t = frame / 30
    for (const a of w.cast) a.update(a, t, eye)
    for (const fn of w.animate) fn(t)
    for (const sample of wings) {
      const q = sample.o.quaternion
      sample.rest ??= q.clone()
      sample.motion = Math.max(sample.motion, q.angleTo(sample.rest))
    }
    for (const sample of samples) {
      const b = sample.o.actor.b
      relative
        .copy(b[sample.id > 5 ? sample.id - 3 : 1])
        .invert()
        .multiply(b[sample.id])
      const rotation = new T.Quaternion().setFromRotationMatrix(relative)
      sample.rest ??= rotation.clone()
      sample.motion = Math.max(sample.motion, rotation.angleTo(sample.rest))
    }
    for (const [i, s] of spread.entries()) {
      const v = flockMesh.geometry.attributes.stroke.getX(i)
      s[0] = Math.min(v, s[0])
      s[1] = Math.max(v, s[1])
    }
  }
  for (const { motion, o } of [...wings, ...samples])
    assert.ok(motion > 0.035, o.name + ' wing stuck: ' + motion)
  for (const [min, max] of spread) assert.ok(max - min > 1, 'swift does not beat wings')
  console.log(
    cpu ? 'lite' : 'full',
    'ok',
    wings.length,
    'independent wings,',
    samples.length,
    'articulated wing joints,',
    spread.length,
    'flying birds'
  )
}
