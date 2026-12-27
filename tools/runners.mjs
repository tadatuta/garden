import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { frozenLake } from '../src/world/ice.js'
import { perform } from '../src/world/rig.js'
import { voices, locate } from '../src/acoustics.js'
const v = () => new T.Vector3(),
  p = v(),
  q = v(),
  e = v(),
  r = v(),
  eye = new T.Vector3(54, 1.2, 0.3)
for (const cpu of [true, false]) {
  detail(cpu)
  const sounds = []
  const w = {
    cpu,
    scene: new T.Scene(),
    paints: [],
    resonators: {},
    cast: Array(188),
    animate: [],
    block() {},
    pitSound(x, z, key, y) {
      sounds.push([x, y, z, key])
    },
  }
  frozenLake(w)
  w.cast = w.cast.slice(188)
  const sources = voices(w).filter((s) => s.actor)
  const nose = w.cast[1].ice.nose
  const spray = w.scene.getObjectByName('Капли у носа конька')
  let bursts = 0,
    spraying = false
  const stats = w.cast.map((a) => {
    const { position, joints } = a.o.geometry.attributes
    for (const entry of a.ice.grips) {
      const { id, finger } = entry.arm
      entry.points = []
      for (let j = 0; j < joints.count; j++) {
        if (joints.getX(j) !== id + 2 || joints.getY(j) !== finger) continue
        entry.points.push([v().fromBufferAttribute(position, j), joints.getZ(j) / 255])
      }
      assert(entry.points.length)
    }
    return { error: 0, slots: [0, 0], grip: [0, 0], fix: 0, low: 2, high: -2 }
  })
  const move = (t) => {
    for (const f of w.animate) f(t, eye)
    w.scene.updateMatrixWorld()
    perform(w, t, eye)
  }
  const M = new T.Matrix4()
  for (let n = 0; n <= 960; n++) {
    const t = n / 30
    move(t)
    if (spray.visible && !spraying) bursts++
    spraying = spray.visible
    if (spraying)
      for (let j = 0; j < spray.count; j++) {
        spray.getMatrixAt(j, M)
        const drop = p.setFromMatrixPosition(M)
        assert(drop.y > 0 && drop.y < 0.27 && drop.length() < 1.25)
      }
    for (const [i, a] of w.cast.entries()) {
      const { b, o } = a,
        stat = stats[i]
      stat.fix = Math.max(stat.fix, a.fixation)
      const source = sources.find((s) => s.actor === a)
      const mouth = locate(source, p).y
      stat.low = Math.min(stat.low, mouth)
      stat.high = Math.max(stat.high, mouth)
      for (const [k, h] of a.ice.grips.entries()) {
        const { id, shoulder, elbow, wrist, finger } = h.arm
        const upper = p.fromArray(shoulder).distanceTo(q.fromArray(elbow)),
          fore = q.distanceTo(e.fromArray(wrist))
        p.applyMatrix4(b[2])
        q.applyMatrix4(b[id])
        e.applyMatrix4(b[id + 2])
        stat.error = Math.max(
          stat.error,
          Math.abs(upper - p.distanceTo(q)),
          Math.abs(fore - q.distanceTo(e))
        )
        const grip = r.copy(h.hook)
        if (i === 1) {
          grip.y -= 1.426
          grip.applyMatrix4(nose.matrixWorld).applyMatrix4(M.copy(o.matrixWorld).invert())
        }
        let distance = 1e3
        if (n % 4 === 0)
          for (const [pt, tension] of h.points) {
            const dy = p
              .copy(pt)
              .applyMatrix4(b[id + 2])
              .lerp(q.copy(pt).applyMatrix4(b[finger]), tension)
              .sub(grip)
            distance = Math.min(distance, Math.hypot(dy.y, dy.z))
          }
        if (n % 4 === 0) stat.grip[k] = Math.max(stat.grip[k], distance)
        stat.slots[k] = Math.max(stat.slots[k], e.distanceTo(grip))
      }
    }
  }
  for (const s of stats) {
    assert(s.fix > 0.5 && s.error < 0.0001)
    assert(s.slots.every((x) => x < 0.09))
    assert(s.grip.every((x) => x > 0.012 && x < 0.021))
  }
  assert.equal(bursts, 4)
  assert(stats[1].low > 0.15 && stats[1].high < 0.3)
  move(32)
  move(32)
  move(0)
  move(8.8)
  const cycle = ['skate', 'buckle', 'floe', 'wash', 'wash']
  assert.deepEqual(
    sounds.map((s) => s[3]),
    [...cycle, ...cycle]
  )
  for (const [x, y, z, key] of sounds) {
    assert(Math.abs(z) < 1)
    if (key === 'wash' || key === 'floe') assert(x > 50 && x < 52 && Math.abs(y) < 0.1)
    else assert(x > 59 && x < 62 && y < 1.4)
  }
  console.log(
    cpu ? 'lite' : 'full',
    stats,
    sounds.map((s) => s[3])
  )
}
