import { surface, crossing, assertClear } from './lib/contacts.mjs'
import { terrain as makeTerrain } from './lib/terrain.mjs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { creation } from '../src/world/creation.js'
import mantle from '../src/world/scenes/creation.js'
import { worldClock } from '../src/world/clock.js'
import { closeUps, views } from '../src/world/map.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Scene(),
    paints: [],
    cast: [],
    animate: [],
    block() {},
    r: randomSeed(7934),
    uniforms: { t: { value: 0 } },
    ground: makeTerrain(),
  }
  creation(w)
  mantle(w)
  w.scene.updateMatrixWorld()
  const [group] = w.cast
  const { o, b, faces } = group
  const { position: p, joints: j } = o.geometry.attributes
  // Three separate pigment studies follow the skin in the head frame.
  // The generic shader reserves values below -0.5 for ground and water.
  const art = o.geometry.attributes.art
  const painted = [0, 0, 0]
  for (let i = 0; i < p.count; i++) {
    const weight = art.getZ(i)
    if (weight >= 0 || Math.abs(weight + 0.22) < 0.001) continue
    assert(weight >= -0.161 && weight <= -0.009, 'portrait overlaps another material')
    const slot = j.getX(i)
    const face = faces.findIndex((f) => f.slot === slot)
    assert(face >= 0 && j.getY(i) === slot, 'pigment moves separately from the skull')
    const x = art.getX(i) * 3 - face
    const y = art.getY(i)
    assert(x > 0 && x < 1 && y > 0 && y < 1, 'sample leaves its own tile')
    if (weight < -0.135) painted[face]++
  }
  assert(
    painted.every((count) => count > 500),
    'missing cheek or forehead ' + painted
  )
  console.log('Pigment vertices', painted)
  // Only two fingers share the flexor of the blessing hand. Split the
  // connected strips by their vertex runs and test all distal triangles
  // against each other, including the bent phase of the gesture.
  const fingers = []
  for (let i = 0; i < j.count; i++) {
    if (j.getY(i) !== 34 || j.getX(i) !== 31) continue
    if (fingers.at(-1)?.at(-1) !== i - 1) fingers.push([])
    fingers.at(-1).push(i)
  }
  assert.equal(fingers.length, 2)
  const tips = fingers.map((indices, k) => {
    const first = indices[0],
      last = indices.at(-1)
    const g = new T.BufferGeometry()
    for (const [name, attr] of [
      ['position', p],
      ['joints', j],
    ])
      g.setAttribute(name, new T.BufferAttribute(attr.array.slice(3 * first, 3 * (last + 1)), 3))
    const ids = o.geometry.index.array,
      triangles = []
    for (let i = 0; i < ids.length; i += 3) {
      const a = ids[i],
        c = ids[i + 1],
        d = ids[i + 2]
      if (a >= first && c >= first && d >= first && a <= last && c <= last && d <= last)
        triangles.push(a - first, c - first, d - first)
    }
    assert(triangles.length > 240)
    g.setIndex(triangles)
    return surface({ geometry: g, name: k ? 'Index' : 'Middle', matrixWorld: o.matrixWorld }, b)
  })
  for (let i = 0; i <= 130; i++) {
    const t = i / 10
    group.update(group, t)
    for (const tip of tips) tip.skin()
    assertClear(crossing(...tips), t)
  }
  const wrist = new T.Vector3(40, 99, 22),
    point = new T.Vector3()
  // Compare the standing head and the seated heads in world units.
  // A taller dais or a change of focal length must not change the result.
  const size = o.getWorldScale(new T.Vector3())
  assert(size.x === size.y && size.y === size.z)
  const centres = faces.map((face) => new T.Vector3(...face.origin).applyMatrix4(o.matrixWorld))
  const heads = faces.map((face) => 2 * face.h * size.y)
  for (const diameter of heads) assert(diameter > 1 && diameter < 1.31)
  o.geometry.computeBoundingBox()
  const stature = o.geometry.boundingBox.max.y * size.y
  assert(stature > 8 && stature < 8.65)
  const reach = centres[1].distanceTo(centres[2])
  assert(reach > 8 && reach < 8.7)
  console.log({ stature, heads, reach })
  for (const [key, face] of [
    ['creator', 0],
    ['adam', 1],
    ['eve', 2],
  ]) {
    const view = closeUps.creation[key]
    assert(view.flight && !views.creation.flight)
    const cam = new T.PerspectiveCamera(view.portraitAngle ?? 50, 1.5, 0.04, 320)
    cam.position.set(view.x, view.y, view.z)
    cam.rotation.set(view.pitch, view.yaw, 0, 'YXZ')
    cam.updateMatrixWorld()
    for (const v of [-1, 1]) {
      point.copy(centres[face])
      point.y += v * heads[face] * 0.52
      point.project(cam)
      assert(Math.abs(point.x) < 0.75 && Math.abs(point.y) < 0.995, key + ' cropped ' + point.toArray())
    }
  }
  // The path may hide the far toes. From the panel view the whole
  // silhouette must fit, including the planted palm and the robe.
  const panel = closeUps.creation.panel
  assert(panel.flight)
  for (const aspect of [16 / 9, 4 / 3, 9 / 16]) {
    const cam = new T.PerspectiveCamera(aspect < 1 ? 81 : 62, aspect, 0.04, 320)
    cam.position.set(panel.x, panel.y, panel.z)
    cam.rotation.set(panel.pitch, panel.yaw, 0, 'YXZ')
    cam.updateMatrixWorld()
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).project(cam)
      assert(Math.abs(point.x) < 0.98 && Math.abs(point.y) < 0.98 && Math.abs(point.z) < 1)
    }
  }
  let count = 0
  for (let i = 0; i < p.count; i++) {
    if (point.fromBufferAttribute(p, i).distanceTo(wrist) > 4.5) continue
    assert((!j.getX(i) || j.getZ(i) === 255) && (!j.getY(i) || !j.getZ(i)), 'moving grip')
    count++
  }
  assert(count > 100)
  const eye = new T.Vector3()
  const viewer = (f) => eye.set(28, -21, 49).applyMatrix4(f.frame).applyMatrix4(o.matrixWorld)
  // No early neck turn, no glance at a visitor behind the sitter.
  for (const [k, f] of faces.entries()) {
    for (const phase of [9.59, 10.54, 12.6]) {
      const t = 13 * k + phase
      group.update(group, t)
      const head = b[f.slot].clone(),
        pupil = b[f.slot + 2].clone()
      group.update(group, t, viewer(f))
      assert.equal(!pupil.equals(b[f.slot + 2]), phase !== 12.6)
      assert.equal(!head.equals(b[f.slot]), phase === 10.54)
      group.update(group, t, eye.set(12, 0, -38).applyMatrix4(f.frame).applyMatrix4(o.matrixWorld))
      assert(head.equals(b[f.slot]) && pupil.equals(b[f.slot + 2]))
    }
  }
  w.perform = (t, e) => group.update(group, t, e)
  for (const mode of ['posed', 'near', 'roam', 'still']) {
    const clock = worldClock(w, mode)
    viewer(faces[0])
    const step = (dt) => clock.tick(dt, eye, () => {})
    step(0)
    const hand = b[31].clone()
    if (mode === 'still') {
      step(1)
      assert(hand.equals(b[31]))
      clock.setStill(false)
    }
    let previous, repeat
    for (let i = 0; i <= 1301; i++) {
      if (i) step(0.02)
      if (i === 112) {
        const paused = b.map((m) => m.clone())
        clock.setStill(true)
        step(0.37)
        assert(b.every((m, j) => m.equals(paused[j])))
        clock.setStill(false)
        assert(!hand.equals(b[31]))
      }
      // Test a point on every moving face, and the blessing fingertips,
      // across both seams. Blinks and resting motion needn't repeat.
      const pose = [
        ...faces.map((f) => new T.Vector3(...f.origin).applyMatrix4(b[f.slot])),
        new T.Vector3(-8, 144, 31).applyMatrix4(b[34]),
      ]
      if (previous)
        for (const [k, v] of pose.entries())
          assert(v.distanceTo(previous[k]) < 0.55, 'jump ' + k + ' at ' + i)
      if (i === 112) repeat = pose[3]
      if (i === 762) assert(pose[3].distanceTo(repeat) < 0.47)
      previous = pose
    }
    assert(Math.abs(w.uniforms.t.value - 26.02) < 1e-9)
  }
  console.log(cpu ? 'lite' : 'full', count, 'fixed wrist vertices, two cycles at 50 Hz per mode')
}
