import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { creation } from '../src/world/creation.js'
import mantle from '../src/world/scenes/creation.js'
import { worldClock } from '../src/world/clock.js'
import { height } from '../src/world/map.js'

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
    ground: new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16),
  }
  const land = w.ground.attributes.position
  for (let i = 0; i < land.count; i++) land.setY(i, height(land.getX(i), land.getZ(i)))
  creation(w)
  mantle(w)
  w.scene.updateMatrixWorld()
  const [group] = w.cast
  const { o, b, faces } = group
  const { position: p, joints: j } = o.geometry.attributes
  const wrist = new T.Vector3(40, 99, 22),
    point = new T.Vector3()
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
