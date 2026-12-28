import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { detail } from '../src/forms.js'
import { locate, voices } from '../src/acoustics.js'
import { crossedCue } from '../src/world/events.js'
import { beginScene, resumeCast } from '../src/world/identity.js'
import { perform } from '../src/world/rig.js'
import { westLongbill } from '../src/world/westLongbill.js'
import { westRed } from '../src/world/westRed.js'
import { assertClear, failPose, partition, surface } from './lib/contacts.mjs'
import { gap } from './mesh-contact.mjs'

function region(mesh, filter, adjoining = false) {
  const patch = { tris: mesh.tris.filter(filter), skin() {} }
  const hit = partition(patch, adjoining)
  return { patch, hit, update: () => patch.skin() }
}

function bindPoint(o, bone, at) {
  return new Vector3(...at).applyMatrix4(o.actor.b[bone]).applyMatrix4(o.matrixWorld)
}

function panel(o, coordinate) {
  return o.localToWorld(new Vector3(...coordinate))
}

// Distances to the actual triangulated perch, rather than the height of
// its origin. The cheek and raised perimeter belong to the same mesh.
function nearest(points, patch) {
  const q = new Vector3()
  let distance = Infinity
  for (const p of points)
    for (const { tri } of patch.tris)
      distance = Math.min(distance, tri.closestPointToPoint(p, q).distanceTo(p))
  return distance
}

const details = process.argv.includes('--lite') ? [true] : [true, false]
for (const cpu of details) {
  detail(cpu)
  const w = {
    cpu,
    scene: new Scene(),
    cast: [],
    paints: [],
    block() {
      assert.fail('The figure on the bird must not have a ground collider')
    },
  }
  beginScene(w, 'garden')
  const shift = cpu ? 0 : 2
  resumeCast(w, 522 + shift, 28)
  const o = westRed(w)
  const a = o.actor
  resumeCast(w, 609 + shift, 28)
  const bird = westLongbill(w)
  w.scene.updateMatrixWorld()
  assert.equal(a.id, 523 + shift)
  assert.equal(a.key, 'garden/@535.6875,432.125')
  assert(a.carrier)
  const roof = panel(bird, bird.userData.perches.crown)
  const cheek = panel(bird, bird.userData.perches.cheek)
  const lip = [0, -0.49, 0.73].map((n) => n * a.body.face.h)
  const mouth = new Vector3(...lip).applyMatrix4(a.body.face.frame).toArray()
  const vocal = voices(w).find((voice) => voice.actor === a)
  const [period, at] = vocal.cue
  assert.equal(vocal.name, 'sigh')
  assert.equal(vocal.bone, a.b[a.body.face.slot])
  assert.equal(crossedCue(at - 0.04, at, period, at), 0)
  assert.equal(crossedCue(period + at - 0.04, period + at, period, at), 1)

  const skin = surface(o, a.b)
  const shell = surface(o.shell)
  const plumage = surface(bird, bird.actor.b)
  plumage.skin()
  shell.skin()
  const birdHead = region(plumage, ({ tri }) => Math.max(tri.a.y, tri.b.y, tri.c.y) > 3.85)
  const body = (bones) => region(skin, ({ bone }) => bones.includes(bone), true)
  const face = body([3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  const leftLeg = body([19, 20, 21]),
    rightLeg = body([22, 23, 24])
  const leftArm = body([13, 14, 15, 25]),
    rightArm = body([16, 17, 18, 26])
  const wallLength = o.shell.userData.wallTriangles
  partition(skin)
  partition(shell)
  const span = partition(plumage)
  const wall = region(shell, (_triangle, i) => i < wallLength)
  const basin = region(shell, (_triangle, i) => i >= wallLength)
  const crown = region(plumage, ({ tri }) =>
    [tri.a, tri.b, tri.c].every(
      (p) => p.y > roof.y - 0.011 && Math.hypot(p.x - roof.x, p.z - roof.z) < 0.345
    )
  )
  const underside = shell.points.filter((p) => p.y < roof.y + 0.051)
  const eye = o.position.clone().add(new Vector3(-0.6, -1.2, -2.1))
  const point = new Vector3()
  let saved
  const initialMouth = new Vector3()
  let mouthTravel = 0
  let torsoGap = 0,
    palmGap = 0,
    forearmGap = 0,
    gripGap = 0
  const samples = [0, 1.55, 5.12, at, 6.12, 8.82, 9.2, 10.5, 13.29, period - 0.002, period]
  const times = [...samples, ...samples.map((t) => t + period), 2 * period + 0.002]
  for (const t of times) {
    perform(w, t, eye)
    w.scene.updateMatrixWorld()
    skin.skin()
    shell.skin()
    plumage.skin()
    for (const part of [face, leftLeg, rightLeg, leftArm, rightArm, wall, basin, birdHead, crown])
      part.update()
    assertClear(wall.hit(skin), t)
    assertClear(span(skin), t)
    assertClear(span(shell), t)
    assertClear(basin.hit(skin), t)
    assertClear(basin.hit(face.patch), t)
    assertClear(leftLeg.hit(rightLeg.patch), t)
    assertClear(leftArm.hit(rightArm.patch), t)
    assertClear(leftLeg.hit(leftArm.patch), t)
    assertClear(leftLeg.hit(rightArm.patch), t)
    assertClear(rightLeg.hit(leftArm.patch), t)
    assertClear(rightLeg.hit(rightArm.patch), t)

    // The articulated meshes and the capsule endpoints must agree at
    // each elbow, wrist, knee and ankle, including after clearance.
    for (const { id, elbow, wrist } of a.body.arms)
      for (const [bone, joint] of [
        [id, elbow],
        [id + 1, wrist],
      ])
        if (bindPoint(o, bone, joint).distanceTo(bindPoint(o, bone + 1, joint)) > 0.002)
          failPose('Separated arm joint', t, [a.key, bone], bindPoint(o, bone, joint))
    for (const { thigh, knee, ankle } of a.body.legs)
      for (const [bone, joint] of [
        [thigh, knee],
        [thigh + 1, ankle],
      ])
        if (bindPoint(o, bone, joint).distanceTo(bindPoint(o, bone + 1, joint)) > 0.002)
          failPose('Separated leg joint', t, [a.key, bone], bindPoint(o, bone, joint))
    assert(a.outline.every(({ centre, radius }) => centre.toArray().every(Number.isFinite) && radius > 0))
    assert(locate(vocal, point).distanceTo(bindPoint(o, a.body.face.slot, mouth)) < 1e-7)
    if (t === 0) {
      saved = a.b.map((bone) => bone.toArray())
      initialMouth.copy(point)
    }
    mouthTravel = Math.max(mouthTravel, initialMouth.distanceTo(point))
    if (t === period || t === 2 * period)
      assert(
        a.b.every((bone, i) => bone.elements.every((value, j) => Math.abs(value - saved[i][j]) < 1e-7))
      )

    if ([0, 5.12, 6.12, period].includes(t)) {
      torsoGap = Math.max(torsoGap, Math.min(gap(skin, 1, basin.patch), gap(skin, 2, basin.patch)))
      palmGap = Math.max(palmGap, gap(skin, 15, birdHead.patch))
      forearmGap = Math.max(forearmGap, gap(skin, 17, birdHead.patch))
      gripGap = Math.max(gripGap, gap(skin, 18, wall.patch))
    }
  }
  assert(mouthTravel > 0.001)
  const crownGap = nearest(underside, crown.patch)
  if (crownGap > 0.004)
    failPose('Shell lifted off the crown ' + crownGap, 0, [o.shell.name, bird.name], roof)
  if (palmGap > 0.006) failPose('Palm lifted off the cheek ' + palmGap, 0, [a.key, bird.name], cheek)
  if (forearmGap > 0.006)
    failPose('Far forearm lifted off the crown ' + forearmGap, 0, [a.key, bird.name], roof)
  if (torsoGap > 0.009)
    failPose('Shoulders lifted off the shell ' + torsoGap, 0, [a.key, o.shell.name], roof)
  if (gripGap > 0.008)
    failPose('Fingers lifted off the red wall ' + gripGap, 0, [a.key, o.shell.name], roof)
  console.log(
    cpu ? 'lite' : 'full',
    times.length,
    'poses over two cycles. Gaps in mm',
    [crownGap, torsoGap, palmGap, forearmGap, gripGap].map((n) => +(n * 1000).toFixed(2))
  )
}
